import { state, esc, relativeTime } from "../state";
import { studioLabel } from "../lib/palettes";
import { AdminShell } from "./admin-shell";

/* ---------- COMPTES ET SERVICE (espace de gestion) ----------
   Comptes : qui s'est inscrite, confirmée ou non, combien de projets ; renvoyer un code,
   supprimer un compte de test. Service : santé des dernières 24 h, coût réel,
   interrupteurs. Jamais le contenu d'un projet : il reste privé, même pour la gestion. */

const usd = (n: number) => `${n.toFixed(n < 1 ? 3 : 2).replace(".", ",")} $`;
const day = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

export function AdminAccounts(): string {
  const rows = state.adminAccounts;
  const del = state.adminDelete;
  const pending = rows.filter((u) => !u.emailVerified).length;
  return AdminShell("admin-comptes", `<h1 class="hi">Comptes</h1>
    <p class="sub">${rows.length} compte${rows.length > 1 ? "s" : ""}${pending ? `, dont ${pending} pas encore confirmé${pending > 1 ? "s" : ""}` : ""}.</p>
    <div style="display:grid;gap:10px;margin-top:16px;max-width:720px">${rows.map((u) => `
      <div class="card fb-row">
        <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">
          <b>${esc(u.email)}</b><span style="color:var(--gris);font-size:12.5px">inscrite le ${day(u.createdAt)}</span>
        </div>
        <div style="color:var(--gris);font-size:13px;margin-top:4px">${u.isAdmin ? "Compte de gestion · " : ""}${u.emailVerified ? "Confirmée" : "Pas confirmée"} · ${u.projects} projet${u.projects > 1 ? "s" : ""}${u.mission ? ` · mission ${esc(u.mission)}` : ""}${u.isAdmin ? "" : ` · ${usd(u.spentUsd)} dépensés`}</div>
        ${del?.id === u.id ? `<div class="adm-del">
            <label for="adm-del-email" style="font-size:13px">Suppression définitive de ce compte et de tous ses projets. Retape son email pour confirmer :</label>
            <input id="adm-del-email" class="inp" autocomplete="off" value="${esc(del.email)}" placeholder="${esc(u.email)}">
            ${del.error ? `<p class="fb-error">${esc(del.error)}</p>` : ""}
            <div style="display:flex;gap:8px;margin-top:8px"><button class="btn sm adm-danger" data-adm-del-confirm="${u.id}">Supprimer</button><button class="btn ghost sm" data-adm-del-cancel>Annuler</button></div>
          </div>`
        : u.isAdmin ? "" : `<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">
            ${u.emailVerified ? "" : `<button class="btn sm" data-adm-resend="${u.id}">Renvoyer le code</button>`}
            <button class="btn ghost sm" data-adm-del="${u.id}">Supprimer</button>
          </div>`}
      </div>`).join("") || `<p class="note">Aucun compte pour le moment.</p>`}</div>`);
}

export function AdminService(): string {
  const h = state.adminHealth, c = state.adminCosts, s = state.adminSettings;
  if (!h || !c || !s) return AdminShell("admin-service", `<h1 class="hi">Service</h1><p class="note" style="margin-top:20px">Chargement…</p>`);
  const mode = (label: string, value: string, ok: boolean, note: string) =>
    `<div class="kv"><span>${label}</span><span>${ok ? esc(value) : `<b>${esc(value)}</b> · ${note}`}</span></div>`;
  const studioName = (id: string | null) => (id ? studioLabel(id) : "Sans projet (lecture de la demande, photos fixes)");
  // Les anciens studios n'ont plus qu'une ligne : leurs dépenses passées restent dans le total.
  const merged = new Map<string, typeof c.rows[number]>();
  for (const r of c.rows) {
    const key = studioName(r.studio), m = merged.get(key);
    merged.set(key, m ? { ...m, projects: m.projects + r.projects, textUsd: m.textUsd + r.textUsd, imageUsd: m.imageUsd + r.imageUsd, calls: m.calls + r.calls } : r);
  }
  const rows = [...merged.values()].sort((a, b) => (b.textUsd + b.imageUsd) - (a.textUsd + a.imageUsd));
  const total = rows.reduce((t, r) => t + r.textUsd + r.imageUsd, 0);
  const l = h.last24h;
  return AdminShell("admin-service", `<h1 class="hi">Service</h1>
    <p class="sub">Serveur démarré ${relativeTime(h.upSince).toLowerCase()}${h.version ? ` · version ${esc(h.version)}` : ""}.</p>

    <h2 class="adm-h2">Santé</h2>
    <div class="card adm-block">
      ${mode("Textes (Gemini)", h.modes.ai === "gemini" ? "actifs" : "maquette", h.modes.ai === "gemini", "pas de clé GEMINI_API_KEY")}
      ${mode("Photos", h.modes.images === "gemini" ? "actives" : "coupées", h.modes.images === "gemini", "clé absente ou IMAGE_GENERATION=off")}
      ${mode("Base de données", h.modes.store === "postgres" ? "Postgres" : "mémoire", h.modes.store === "postgres", "rien n'est gardé au redémarrage")}
      ${mode("Emails", h.modes.email === "resend" ? "Resend" : "maquette", h.modes.email === "resend", "personne ne reçoit de code")}
      ${mode("Paiements", h.modes.payments, h.modes.payments !== "sandbox", "aucun paiement réel")}
      ${mode("Dépense Gemini du jour", `${usd(h.budget.spentTodayUsd)}${h.budget.dailyBudgetUsd > 0 ? ` sur ${usd(h.budget.dailyBudgetUsd)}` : " (sans plafond)"}`, !(h.budget.dailyBudgetUsd > 0 && h.budget.spentTodayUsd >= h.budget.dailyBudgetUsd), "plafond atteint : plus de génération jusqu'à demain")}
      <div class="kv"><span>Enveloppe par personne</span><span>${h.budget.userBudgetUsd > 0 ? `${usd(h.budget.userBudgetUsd)} depuis le ${day(h.budget.userBudgetSince + "T00:00:00Z")}` : "aucune"}</span></div>
      ${mode("Dépense Gemini du mois", `${usd(h.budget.spentMonthUsd)}${h.budget.monthlyBudgetUsd > 0 ? ` sur ${usd(h.budget.monthlyBudgetUsd)}` : " (sans plafond)"}`, !(h.budget.monthlyBudgetUsd > 0 && h.budget.spentMonthUsd >= h.budget.monthlyBudgetUsd), "plafond atteint : plus de génération ce mois-ci")}
    </div>
    <div class="card adm-block" style="margin-top:10px">
      <div class="kv"><span>Textes générés (24 h)</span><span>${l.textCalls}${l.textFailed ? ` · <b>${l.textFailed} rejetés</b>` : ""}${l.textRepaired ? ` · ${l.textRepaired} réparés` : ""}</span></div>
      <div class="kv"><span>Photos demandées (24 h)</span><span>${l.imageCalls}${l.imageFailed ? ` · <b>${l.imageFailed} non obtenues</b>` : ""}</span></div>
      <div class="kv"><span>Emails depuis le démarrage</span><span>${h.email.sent} envoyés${h.email.failed ? ` · <b>${h.email.failed} échoués</b>` : ""}</span></div>
      ${h.email.lastError ? `<p class="note" style="margin:8px 0 0">Dernière erreur d'email (${relativeTime(h.email.lastErrorAt!).toLowerCase()}) : ${esc(h.email.lastError)}</p>` : ""}
    </div>

    <h2 class="adm-h2">Coût réel</h2>
    <div style="display:flex;gap:8px;margin-bottom:10px">${[7, 30, 90].map((n) => `<button class="chip ${c.jours === n ? "on" : ""}" data-adm-days="${n}">${n} jours</button>`).join("")}</div>
    <div class="card adm-block">
      ${rows.length ? rows.map((r) => {
        const sum = r.textUsd + r.imageUsd;
        return `<div class="kv" style="flex-direction:column;align-items:flex-start;gap:2px;padding:10px 0">
          <div style="display:flex;justify-content:space-between;width:100%"><b>${esc(studioName(r.studio))}</b><b>${usd(sum)}</b></div>
          <span style="font-size:13px;color:var(--gris)">${r.studio ? `${r.projects} projet${r.projects > 1 ? "s" : ""} · ${r.projects ? `${usd(sum / r.projects)} par projet · ` : ""}` : ""}textes ${usd(r.textUsd)} · photos ${usd(r.imageUsd)}</span>
        </div>`;
      }).join("") + `<div class="kv"><b>Total</b><b>${usd(total)}</b></div>` : `<p class="note" style="margin:10px 0">Aucun appel sur la période.</p>`}
    </div>
    <p class="note" style="margin-top:8px">Le coût d'un projet comprend sa création et tout ce qui a été régénéré ou ajusté ensuite. Les appels faits avant le 23 octobre 2026 ne sont rattachés à aucun projet.</p>

    <h2 class="adm-h2">Réglages</h2>
    <div class="card adm-block">
      <div class="kv"><span>Bouton « Mon avis »</span><span>${s.feedbackOpen ? "ouvert" : "fermé"} <button class="btn ghost sm" data-act="adm-feedback-toggle" style="margin-left:8px">${s.feedbackOpen ? "Fermer" : "Rouvrir"}</button></span></div>
      <div class="kv" style="flex-wrap:wrap;gap:8px"><label for="adm-budget-user">Enveloppe par personne pour la période (dollars, 0 = aucune)</label>
        <span style="display:flex;gap:8px;flex-wrap:wrap"><input id="adm-budget-user" class="inp" type="number" min="0" max="100" step="0.1" value="${s.aiUserBudgetUsd}" style="width:90px;padding:7px 10px">
          <input id="adm-budget-since" class="inp" type="date" value="${esc(s.aiUserBudgetSince)}" aria-label="Début de la période" style="width:160px;padding:7px 10px">
          <button class="btn sm" data-act="adm-budget-user-save">Enregistrer</button></span></div>
      <div class="kv" style="flex-wrap:wrap;gap:8px"><label for="adm-budget">Plafond pour tout le monde, par jour (dollars, 0 = sans plafond)</label>
        <span style="display:flex;gap:8px"><input id="adm-budget" class="inp" type="number" min="0" max="500" step="0.5" value="${s.aiDailyBudgetUsd}" style="width:90px;padding:7px 10px"><button class="btn sm" data-act="adm-budget-save">Enregistrer</button></span></div>
      <div class="kv" style="flex-wrap:wrap;gap:8px"><label for="adm-budget-month">Plafond pour tout le monde, par mois (dollars, 0 = sans plafond)</label>
        <span style="display:flex;gap:8px"><input id="adm-budget-month" class="inp" type="number" min="0" max="5000" step="1" value="${s.aiMonthlyBudgetUsd}" style="width:90px;padding:7px 10px"><button class="btn sm" data-act="adm-budget-month-save">Enregistrer</button></span></div>
    </div>
    <p class="note" style="margin-top:8px">Ces réglages priment sur les variables de Render et sont gardés en base.</p>`);
}
