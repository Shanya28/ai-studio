import pg from "pg";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import type { Store, User, PaymentRow, SubscriptionRow, PaymentStatus, PaymentProviderId, FeedbackRow } from "./index.js";
import type { Project } from "../ai/orchestrator.js";
import { MAX_VERIFICATION_ATTEMPTS, MAX_PENDING_VERIFICATIONS } from "../domain/emailVerification.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * schema.sql n'est que des "create table/index if not exists", donc sans risque à rejouer
 * à chaque démarrage : pas de framework de migration dans ce projet (voir CLAUDE.md), et
 * certains hébergeurs sur plan gratuit (ex. Render) n'offrent pas de shell pour lancer un
 * script manuellement. Appelée une fois via top-level await dans store/index.ts, avant que
 * le store ne serve la moindre requête : pas de course entre la création des tables et le
 * premier appel. Lue depuis src/ (pas dist/) : tsc ne copie pas les fichiers .sql, mais le
 * code source reste présent à côté de dist/ dans un déploiement Node standard.
 */
export async function migrate(connectionString: string): Promise<void> {
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    const sql = readFileSync(join(__dirname, "../../../src/store/schema.sql"), "utf8");
    for (const stmt of sql.split(/;\s*\n/).map((s) => s.trim()).filter(Boolean)) {
      await client.query(stmt);
    }
  } finally {
    await client.end();
  }
}

export function pgStore(connectionString: string): Store {
  const pool = new pg.Pool({ connectionString, max: 10 });
  const toUser = (r: any): User => ({ id: r.id, email: r.email, passwordHash: r.password_hash, name: r.name, prefs: r.prefs, emailVerified: r.email_verified ?? false, passwordChangedAt: r.password_changed_at ? r.password_changed_at.toISOString() : null, freeEventProjectId: r.free_event_project_id ?? null,
    referralCode: r.referral_code ?? null, referredBy: r.referred_by ?? null, referralRewardAt: r.referral_reward_at ? r.referral_reward_at.toISOString() : null, createdAt: r.created_at.toISOString() });
  const toFeedback = (r: any): FeedbackRow => ({
    id: r.id, userId: r.user_id, kind: r.kind, message: r.message, mission: r.mission ?? null, step: r.step, view: r.view,
    projectId: r.project_id, studio: r.studio, device: r.device, screenshot: r.screenshot,
    status: r.status, createdAt: new Date(r.created_at).toISOString(),
  });
  const toPayment = (r: any): PaymentRow => ({
    id: r.id, userId: r.user_id, kind: r.kind, planCode: r.plan_code, period: r.period, projectId: r.project_id,
    amountFcfa: r.amount_fcfa, provider: r.provider, providerRef: r.provider_ref, status: r.status, method: r.method,
    createdAt: r.created_at.toISOString(), updatedAt: r.updated_at.toISOString(),
  });
  return {
    async createUser(u) {
      const { rows } = await pool.query(
        `insert into users (email, password_hash, name, prefs, email_verified, referred_by) values ($1,$2,$3,$4,$5,$6) returning *`,
        [u.email.toLowerCase(), u.passwordHash, u.name, u.prefs, u.emailVerified ?? false, u.referredBy ?? null]
      );
      return toUser(rows[0]);
    },
    async findUserByEmail(email) {
      const { rows } = await pool.query(`select * from users where email=$1`, [email.toLowerCase()]);
      return rows[0] ? toUser(rows[0]) : null;
    },
    async findUserById(id) {
      const { rows } = await pool.query(`select * from users where id=$1`, [id]);
      return rows[0] ? toUser(rows[0]) : null;
    },
    async updatePrefs(id, prefs) {
      await pool.query(`update users set prefs=$2 where id=$1`, [id, prefs]);
    },
    async ensureReferralCode(id, code) {
      const { rows } = await pool.query(
        `update users set referral_code = coalesce(referral_code, $2) where id=$1 returning referral_code`, [id, code]);
      return rows[0]?.referral_code ?? code;
    },
    async findUserByReferralCode(code) {
      const { rows } = await pool.query(`select * from users where referral_code=$1`, [code]);
      return rows[0] ? toUser(rows[0]) : null;
    },
    async countQualifiedReferrals(id) {
      const { rows } = await pool.query(
        `select count(*)::int as n from users u
         where u.referred_by=$1 and u.email_verified
           and exists (select 1 from projects p where p.user_id = u.id)`, [id]);
      return rows[0]?.n ?? 0;
    },
    async claimReferralReward(id) {
      const { rowCount } = await pool.query(
        `update users set referral_reward_at=now() where id=$1 and referral_reward_at is null`, [id]);
      return (rowCount ?? 0) > 0;
    },
    async claimFreeEvent(id, projectId) {
      const { rows } = await pool.query(
        `update users set free_event_project_id = coalesce(free_event_project_id, $2) where id=$1 returning free_event_project_id`,
        [id, projectId]
      );
      return rows[0]?.free_event_project_id ?? null;
    },
    async updatePassword(id, passwordHash) {
      await pool.query(`update users set password_hash=$2, password_changed_at=now() where id=$1`, [id, passwordHash]);
    },
    async deleteUser(id) {
      // Les autres tables ont "on delete cascade"/"on delete set null" vers users(id) : une
      // seule suppression ici nettoie projects, subscriptions, payments,
      // password_resets, et anonymise ai_calls (voir schema.sql).
      await pool.query(`delete from users where id=$1`, [id]);
    },
    async createPasswordReset(userId, tokenHash, expiresAt) {
      await pool.query(`insert into password_resets (token_hash, user_id, expires_at) values ($1,$2,$3)`, [tokenHash, userId, expiresAt]);
    },
    async consumePasswordReset(tokenHash) {
      // "delete ... returning" en une seule requête : à usage unique même sous concurrence,
      // pas de fenêtre entre une lecture et une suppression séparées. Supprimé qu'il soit
      // expiré ou non (jamais réutilisable), mais un jeton expiré ne renvoie personne.
      const { rows } = await pool.query(
        `delete from password_resets where token_hash=$1 returning user_id, expires_at`,
        [tokenHash]
      );
      const r = rows[0];
      if (!r || new Date(r.expires_at).toISOString() < new Date().toISOString()) return null;
      return { userId: r.user_id };
    },
    async createEmailVerification(userId, email, code, tokenHash, expiresAt) {
      const normEmail = email.toLowerCase();
      // Les codes déjà envoyés restent valables (MAX_PENDING_VERIFICATIONS), et le nouveau hérite
      // des essais faux déjà comptés : redemander un code ne remet pas le compteur à zéro.
      await pool.query(`delete from email_verifications where email=$1 and expires_at < now()`, [normEmail]);
      await pool.query(
        `delete from email_verifications where email=$1 and id not in
           (select id from email_verifications where email=$1 order by created_at desc limit $2)`,
        [normEmail, MAX_PENDING_VERIFICATIONS - 1]
      );
      await pool.query(
        `insert into email_verifications (user_id, email, code, token_hash, expires_at, attempts)
         values ($1,$2,$3,$4,$5,(select coalesce(max(attempts),0) from email_verifications where email=$2))`,
        [userId, normEmail, code, tokenHash, expiresAt]
      );
    },
    async consumeEmailVerificationToken(tokenHash) {
      const { rows } = await pool.query(
        `delete from email_verifications where token_hash=$1 returning user_id, expires_at`,
        [tokenHash]
      );
      const r = rows[0];
      if (!r || new Date(r.expires_at).getTime() < Date.now()) return null;
      await pool.query(`delete from email_verifications where user_id=$1`, [r.user_id]);
      await pool.query(`update users set email_verified=true where id=$1`, [r.user_id]);
      return { userId: r.user_id };
    },
    async consumeEmailVerificationCode(email, code) {
      const normEmail = email.toLowerCase();
      // "delete ... returning" : à usage unique même sous concurrence (même motif que
      // consumePasswordReset). Un code faux est compté, et détruit au bout du maximum.
      const { rows } = await pool.query(
        `delete from email_verifications where email=$1 and code=$2 returning user_id, expires_at`,
        [normEmail, code]
      );
      const r = rows[0];
      if (!r) {
        await pool.query(`update email_verifications set attempts = attempts + 1 where email=$1`, [normEmail]);
        await pool.query(`delete from email_verifications where email=$1 and attempts >= $2`, [normEmail, MAX_VERIFICATION_ATTEMPTS]);
        return null;
      }
      if (new Date(r.expires_at).getTime() < Date.now()) return null;
      await pool.query(`delete from email_verifications where user_id=$1`, [r.user_id]);
      await pool.query(`update users set email_verified=true where id=$1`, [r.user_id]);
      return { userId: r.user_id };
    },
    async setEmailVerified(userId) {
      await pool.query(`update users set email_verified=true where id=$1`, [userId]);
    },
    async saveProject(p) {
      await pool.query(
        `insert into projects (id, user_id, studio, title, link, data, updated_at)
         values ($1,$2,$3,$4,$5,$6, now())
         on conflict (id) do update set title=excluded.title, link=excluded.link, data=excluded.data, updated_at=now()`,
        [p.id, p.userId, p.studio, p.title, p.link, p]
      );
      return p;
    },
    async listProjects(userId) {
      const { rows } = await pool.query(`select data from projects where user_id=$1 order by updated_at desc limit 100`, [userId]);
      return rows.map((r) => r.data as Project);
    },
    async getProject(id, userId) {
      const { rows } = await pool.query(
        userId ? `select data from projects where id=$1 and user_id=$2` : `select data from projects where id=$1`,
        userId ? [id, userId] : [id]
      );
      return rows[0]?.data ?? null;
    },
    async getProjectByLink(link) {
      const { rows } = await pool.query(`select data from projects where link=$1`, [link]);
      return rows[0]?.data ?? null;
    },
    async deleteProject(id, userId) {
      const { rowCount } = await pool.query(`delete from projects where id=$1 and user_id=$2`, [id, userId]);
      return (rowCount ?? 0) > 0;
    },
    async listDueReminders(nowIso) {
      // ->> lit une clé JSONB comme texte : les dates ISO se comparent correctement en tant
      // que chaînes (format à largeur fixe), pas besoin de caster en timestamp ici.
      const { rows } = await pool.query(
        `select data from projects
         where data->>'reminderScheduledAt' is not null
           and data->>'reminderSentAt' is null
           and data->>'reminderScheduledAt' <= $1`,
        [nowIso]
      );
      return rows.map((r) => r.data as Project);
    },
    async aiSpendSince(iso) {
      const { rows } = await pool.query(`select coalesce(sum(cost_usd), 0) as usd from ai_calls where created_at >= $1`, [iso]);
      return Number(rows[0]?.usd ?? 0);
    },
    async aiSpendByUserSince(iso) {
      const { rows } = await pool.query(`select user_id, sum(cost_usd)::float as usd from ai_calls where created_at >= $1 and user_id is not null group by user_id`, [iso]);
      return Object.fromEntries(rows.map((r) => [r.user_id, r.usd]));
    },
    async recordAiCall(c) {
      await pool.query(
        `insert into ai_calls (user_id, module, ms, input_tokens, output_tokens, cost_usd, repaired, project_id, studio, failed)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [c.userId ?? null, c.module, c.ms, c.inputTokens, c.outputTokens, c.costUsd, c.repaired, c.projectId ?? null, c.studio ?? null, c.failed ?? false]
      );
    },

    async getSubscription(userId) {
      const { rows } = await pool.query(`select * from subscriptions where user_id=$1`, [userId]);
      if (!rows[0]) return { userId, planCode: "free", status: "active", startedAt: null, expiresAt: null, period: null, lastPaymentId: null };
      const r = rows[0];
      return {
        userId: r.user_id, planCode: r.plan_code, status: r.status,
        startedAt: r.started_at?.toISOString() ?? null, expiresAt: r.expires_at?.toISOString() ?? null,
        period: r.period, lastPaymentId: r.last_payment_id,
      } as SubscriptionRow;
    },
    async upsertSubscription(row) {
      await pool.query(
        `insert into subscriptions (user_id, plan_code, status, started_at, expires_at, period, last_payment_id)
         values ($1,$2,$3,$4,$5,$6,$7)
         on conflict (user_id) do update set plan_code=excluded.plan_code, status=excluded.status,
           started_at=excluded.started_at, expires_at=excluded.expires_at, period=excluded.period,
           last_payment_id=excluded.last_payment_id`,
        [row.userId, row.planCode, row.status, row.startedAt, row.expiresAt, row.period, row.lastPaymentId]
      );
    },

    async createPayment(p) {
      const paymentId = Math.random().toString(36).slice(2, 12);
      const { rows } = await pool.query(
        `insert into payments (id, user_id, kind, plan_code, period, project_id, amount_fcfa, provider, provider_ref, status, method)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning *`,
        [paymentId, p.userId, p.kind, p.planCode, p.period, p.projectId, p.amountFcfa, p.provider, p.providerRef, p.status, p.method]
      );
      return toPayment(rows[0]);
    },
    async getPayment(id) {
      const { rows } = await pool.query(`select * from payments where id=$1`, [id]);
      return rows[0] ? toPayment(rows[0]) : null;
    },
    async updatePaymentStatus(id, status: PaymentStatus, providerRef) {
      const { rows } = await pool.query(
        providerRef !== undefined
          ? `update payments set status=$2, provider_ref=$3, updated_at=now() where id=$1 returning *`
          : `update payments set status=$2, updated_at=now() where id=$1 returning *`,
        providerRef !== undefined ? [id, status, providerRef] : [id, status]
      );
      if (!rows[0]) throw new Error("Paiement introuvable");
      return toPayment(rows[0]);
    },
    async listPayments(userId, limit = 50) {
      const { rows } = await pool.query(`select * from payments where user_id=$1 order by created_at desc limit $2`, [userId, limit]);
      return rows.map(toPayment);
    },

    async claimWebhookEvent(provider: PaymentProviderId, eventId, paymentId) {
      // La clause "returning" ne renvoie une ligne que si l'insertion a réellement eu lieu :
      // c'est la contrainte unique (provider, event_id) qui tranche entre deux appels concurrents,
      // pas une lecture préalable qui laisserait une fenêtre de course.
      const { rows } = await pool.query(
        `insert into webhook_events (provider, event_id, payment_id) values ($1,$2,$3) on conflict do nothing returning provider`,
        [provider, eventId, paymentId]
      );
      return rows.length > 0;
    },

    async listPaymentsByStatus(status, provider) {
      const { rows } = await pool.query(
        `select * from payments where status=$1 and provider=$2 order by created_at asc`,
        [status, provider]
      );
      return rows.map(toPayment);
    },

    async createFeedback(f) {
      const { rows } = await pool.query(
        `insert into feedback (user_id, kind, message, mission, step, view, project_id, studio, device, screenshot)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning *`,
        [f.userId, f.kind, f.message, f.mission, f.step, f.view, f.projectId, f.studio, f.device, f.screenshot]
      );
      return toFeedback(rows[0]);
    },
    async listFeedback(limit = 200) {
      const { rows } = await pool.query(`select * from feedback order by created_at desc limit $1`, [limit]);
      return rows.map(toFeedback);
    },
    async aiCostByStudio(since) {
      const { rows } = await pool.query(
        `select studio, count(distinct project_id)::int as projects, count(*)::int as calls,
                coalesce(sum(cost_usd) filter (where module not like 'image:%'), 0)::float as text_usd,
                coalesce(sum(cost_usd) filter (where module like 'image:%'), 0)::float as image_usd
         from ai_calls where created_at >= $1 group by studio`, [since]);
      return rows.map((r) => ({ studio: r.studio, projects: r.projects, calls: r.calls, textUsd: r.text_usd, imageUsd: r.image_usd }));
    },
    async aiHealth(since) {
      const { rows } = await pool.query(
        `select count(*) filter (where module not like 'image:%')::int as text_calls,
                count(*) filter (where module not like 'image:%' and failed)::int as text_failed,
                count(*) filter (where module not like 'image:%' and repaired)::int as text_repaired,
                count(*) filter (where module like 'image:%')::int as image_calls,
                count(*) filter (where module like 'image:%' and failed)::int as image_failed
         from ai_calls where created_at >= $1`, [since]);
      const r = rows[0];
      return { textCalls: r.text_calls, textFailed: r.text_failed, textRepaired: r.text_repaired, imageCalls: r.image_calls, imageFailed: r.image_failed };
    },
    async listAccounts() {
      const { rows } = await pool.query(
        `select u.id, u.email, u.name, u.created_at, u.email_verified, u.prefs->>'mission' as mission,
                (select count(*)::int from projects p where p.user_id = u.id) as projects
         from users u order by u.created_at desc`);
      return rows.map((r) => ({ id: r.id, email: r.email, name: r.name, createdAt: new Date(r.created_at).toISOString(),
        emailVerified: !!r.email_verified, projects: r.projects, mission: r.mission ?? null }));
    },
    async getSettings() {
      const { rows } = await pool.query(`select key, value from settings`);
      return Object.fromEntries(rows.map((r) => [r.key, r.value]));
    },
    async setSetting(key, value) {
      await pool.query(`insert into settings (key, value) values ($1,$2) on conflict (key) do update set value=excluded.value, updated_at=now()`, [key, value]);
    },
    async countOverview() {
      const [u, p, r, s] = await Promise.all([
        pool.query(`select count(*)::int as users, count(*) filter (where email_verified)::int as verified,
          count(*) filter (where referred_by is not null and email_verified)::int as referred from users`),
        pool.query(`select studio, count(*)::int as n from projects group by studio`),
        pool.query(`select count(*)::int as n from (
            select user_id from (
              select user_id, (created_at at time zone 'UTC')::date as d from ai_calls where user_id is not null and not failed
              union select user_id, (created_at at time zone 'UTC')::date from projects
            ) a group by user_id having count(distinct d) >= 2
          ) t`),
        pool.query(`select count(*)::int as n from projects
          where exists (select 1 from jsonb_array_elements(coalesce(data->'guestList', '[]'::jsonb)) g where g->>'via' = 'lien')`),
      ]);
      const byStudio: Record<string, number> = {};
      for (const r of p.rows) byStudio[r.studio] = r.n;
      return {
        users: u.rows[0].users, verifiedUsers: u.rows[0].verified, projects: Object.values(byStudio).reduce((a, b) => a + b, 0), byStudio,
        returnedUsers: r.rows[0].n, sharedProjects: s.rows[0].n, referredUsers: u.rows[0].referred,
      };
    },
    async listTesters() {
      const { rows } = await pool.query(`select email, prefs from users where prefs ? 'mission' order by email`);
      return rows.map((r) => ({ email: r.email, prefs: r.prefs }));
    },
    async setFeedbackStatus(id, status) {
      const { rowCount } = await pool.query(`update feedback set status=$2 where id::text=$1`, [id, status]);
      return (rowCount ?? 0) > 0;
    },
  };
}
