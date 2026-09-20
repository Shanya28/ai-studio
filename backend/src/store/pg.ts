import pg from "pg";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import type { Store, User, PaymentRow, CreditLedgerEntry, SubscriptionRow, PaymentStatus, PaymentProviderId } from "./index.js";
import type { Project } from "../ai/orchestrator.js";
import { creditBalance } from "../domain/billing.js";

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
  const toUser = (r: any): User => ({ id: r.id, email: r.email, passwordHash: r.password_hash, name: r.name, prefs: r.prefs, createdAt: r.created_at.toISOString() });
  const toPayment = (r: any): PaymentRow => ({
    id: r.id, userId: r.user_id, kind: r.kind, planCode: r.plan_code, period: r.period, packId: r.pack_id,
    amountFcfa: r.amount_fcfa, provider: r.provider, providerRef: r.provider_ref, status: r.status, method: r.method,
    createdAt: r.created_at.toISOString(), updatedAt: r.updated_at.toISOString(),
  });
  const toLedgerEntry = (r: any): CreditLedgerEntry => ({
    id: String(r.id), userId: r.user_id, delta: r.delta, reason: r.reason, paymentId: r.payment_id, createdAt: r.created_at.toISOString(),
  });
  return {
    async createUser(u) {
      const { rows } = await pool.query(
        `insert into users (email, password_hash, name, prefs) values ($1,$2,$3,$4) returning *`,
        [u.email.toLowerCase(), u.passwordHash, u.name, u.prefs]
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
    async updatePassword(id, passwordHash) {
      await pool.query(`update users set password_hash=$2 where id=$1`, [id, passwordHash]);
    },
    async deleteUser(id) {
      // Les autres tables ont "on delete cascade"/"on delete set null" vers users(id) : une
      // seule suppression ici nettoie projects, subscriptions, payments, credit_ledger,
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
    async recordAiCall(c) {
      await pool.query(
        `insert into ai_calls (user_id, module, ms, input_tokens, output_tokens, cost_usd, repaired)
         values ($1,$2,$3,$4,$5,$6,$7)`,
        [c.userId ?? null, c.module, c.ms, c.inputTokens, c.outputTokens, c.costUsd, c.repaired]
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
        `insert into payments (id, user_id, kind, plan_code, period, pack_id, amount_fcfa, provider, provider_ref, status, method)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning *`,
        [paymentId, p.userId, p.kind, p.planCode, p.period, p.packId, p.amountFcfa, p.provider, p.providerRef, p.status, p.method]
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

    async getCreditBalance(userId) {
      const { rows } = await pool.query(`select delta from credit_ledger where user_id=$1`, [userId]);
      // Un seul endroit calcule le solde (voir domain/billing.ts), que la source soit
      // la mémoire ou Postgres : pas d'arithmétique dupliquée en SQL.
      return creditBalance(rows as { delta: number }[]);
    },
    async spendCredits(userId, delta, reason) {
      const { rows } = await pool.query(
        `with bal as (select coalesce(sum(delta),0) as b from credit_ledger where user_id=$1)
         insert into credit_ledger (user_id, delta, reason)
         select $1, $2, $3 from bal where bal.b >= $4
         returning id`,
        [userId, -delta, reason, delta]
      );
      return rows.length > 0;
    },
    async addCreditLedgerEntry(e) {
      const { rows } = await pool.query(
        `insert into credit_ledger (user_id, delta, reason, payment_id) values ($1,$2,$3,$4) returning *`,
        [e.userId, e.delta, e.reason, e.paymentId]
      );
      return toLedgerEntry(rows[0]);
    },
    async listCreditLedger(userId, limit = 50) {
      const { rows } = await pool.query(`select * from credit_ledger where user_id=$1 order by created_at desc limit $2`, [userId, limit]);
      return rows.map(toLedgerEntry);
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
  };
}
