import { state, esc, relativeTime } from "../state";
import { STUDIOS } from "../lib/palettes";
import { FEEDBACK_KINDS } from "./feedback";
import { MISSIONS, missionOf } from "../lib/missions";
import { AdminShell } from "./admin-shell";

/* ---------- RETOURS DE TEST (#/admin-retours) ----------
   Même garde que les paiements (views/admin-payments.ts) : réservée à ADMIN_EMAILS côté
   serveur, une liste vide pour toute autre. */
export function AdminFeedback(): string {
  const all = state.adminFeedback;
  const fresh = all.filter((f) => f.status === "nouveau").length;
  const rows = state.adminFeedbackFilter === "nouveau" ? all.filter((f) => f.status === "nouveau") : all;
  const kind = (k: string) => FEEDBACK_KINDS.find((x) => x.id === k)?.label ?? k;
  const studio = (s: string | null) => (s ? STUDIOS.find((x) => x.id === s)?.name ?? s : "");
  return AdminShell("admin-retours", `
    <h1 class="hi">Retours de test</h1>
    <p class="sub">${fresh} à lire sur ${all.length} reçus. Coche « Traité » une fois corrigé ou répondu.</p>
    <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">
      <button class="chip ${state.adminFeedbackFilter === "nouveau" ? "on" : ""}" data-fb-filter="nouveau">À lire</button>
      <button class="chip ${state.adminFeedbackFilter === "tous" ? "on" : ""}" data-fb-filter="tous">Tous</button>
      ${all.length ? `<button class="btn ghost sm" data-act="adm-export-csv" style="margin-left:auto">Exporter en tableur</button>` : ""}
    </div>
    ${state.adminFeedbackLoading && all.length === 0 ? `<p class="note" style="margin-top:20px">Chargement…</p>`
      : rows.length === 0 ? `<p class="note" style="margin-top:20px">${all.length ? "Tout est traité." : "Aucun retour pour le moment."}</p>`
      : `<div style="display:grid;gap:12px;margin-top:18px;max-width:720px">${rows.map((f) => `
        <div class="card fb-row ${f.status === "traite" ? "is-done" : ""}">
          <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">
            <b>${esc(kind(f.kind))} · ${esc(f.userEmail)}</b><span style="color:var(--gris);font-size:12.5px">${relativeTime(f.createdAt)}</span>
          </div>
          ${f.mission ? `<div style="font-size:13px;margin-top:4px">Mission ${esc(f.mission)} · ${esc(missionOf(f.mission)?.title ?? "inconnue")}${f.step ? ` · étape ${f.step} : ${esc(missionOf(f.mission)?.steps[f.step - 1] ?? "")}` : ""}</div>` : ""}
          <div style="color:var(--gris);font-size:12.5px;margin-top:4px">Écran : ${esc(f.view)}${f.studio ? ` · ${esc(studio(f.studio))}` : ""}${!f.mission && f.step ? ` · étape ${f.step}` : ""}</div>
          <p style="margin:10px 0;white-space:pre-wrap">${esc(f.message)}</p>
          ${f.screenshot ? `<a href="${esc(f.screenshot)}" target="_blank" rel="noopener"><img class="fb-shot" src="${esc(f.screenshot)}" alt="Capture jointe"></a>` : ""}
          <details style="font-size:12px;color:var(--gris);margin-top:8px"><summary>Téléphone</summary>${esc(f.device || "non renseigné")}</details>
          <div style="margin-top:10px">${f.status === "nouveau"
            ? `<button class="btn sm" data-fb-status="${f.id}" data-status="traite">Traité</button>`
            : `<button class="btn ghost sm" data-fb-status="${f.id}" data-status="nouveau">Remettre à lire</button>`}</div>
        </div>`).join("")}</div>`}`);
}

/** Avancement par mission (#/admin-missions) : qui a pris quel code, combien d'étapes cochées.
    Une mission sans personne reste affichée, pour voir d'un coup d'oeil les codes pas encore utilisés. */
export function AdminMissions(): string {
  const byCode = new Map<string, typeof state.adminTesters>();
  for (const t of state.adminTesters) if (t.mission) byCode.set(t.mission, [...(byCode.get(t.mission) ?? []), t]);
  return AdminShell("admin-missions", `<h1 class="hi">Missions</h1>
    <p class="sub">Chaque testeuse tape son code dans « Mon avis » et coche ses étapes.</p>
    <div class="card" style="padding:6px 18px;border-radius:16px;max-width:720px;margin-top:16px">${MISSIONS.map((m) => {
      const who = byCode.get(m.code) ?? [];
      return `<div class="kv" style="flex-direction:column;align-items:flex-start;gap:4px;padding:10px 0">
        <div><b>${esc(m.code)}</b> · ${esc(m.title)}</div>
        ${who.length ? who.map((t) => `<div style="font-size:13px;color:var(--gris)">${esc(t.email)} · ${t.done.length} sur ${m.steps.length} étapes${t.done.length ? ` (${t.done.join(", ")})` : ""}</div>`).join("")
          : `<div style="font-size:13px;color:var(--gris)">Code pas encore utilisé</div>`}
      </div>`;
    }).join("")}</div>`);
}
