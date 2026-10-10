import { PALETTES, DNA_STYLES, fcfa } from "../lib/palettes";
import { paletteUiPhoto, uiPhoto } from "../lib/cards";
import { whatsappUrl } from "../lib/whatsapp";
import { THEMES, getTheme } from "../lib/theme";
import { state, esc } from "../state";
import { Side } from "./side";

const VIBES = ["Élégant", "Festif", "Cosy et intime", "Bohème"];

export function Profile(): string {
  const d = state.draft, c = PALETTES[d.palette].c;
  return `<div class="shell">${Side("profile")}<main class="main"><h1 class="hi">Profil & préférences</h1>
    <p class="sub">Ton espace créatif : plus AI Studio te connaît, plus ses propositions te ressemblent.</p>

    <div class="card" style="margin-top:26px"><h3>Toi</h3><p class="note">Utilisé dans les invitations et les messages.</p>
      <label style="font-size:12.5px;color:var(--gris)">Prénom</label><input class="inp" id="pf-name" value="${esc(state.user?.name || d.host)}">
      <label style="font-size:12.5px;color:var(--gris);margin-top:12px;display:block">Devise</label>
      <select class="inp" id="pf-cur"><option>FCFA (XOF)</option><option>EUR</option><option>USD</option></select></div>

    <div class="grid2" style="margin-top:14px">
      <div class="card"><h3>Ton Creative DNA</h3><p class="note">Ce qu'AI Studio propose par défaut à chaque nouveau projet, modifiable à chaque création.</p>
        <label style="font-size:12.5px;color:var(--gris)">Couleurs que tu aimes</label>
        <div class="pf-swatches">${Object.entries(PALETTES).map(([key, p]) => `
          <button class="pf-sw ${d.palette === key ? "on" : ""}" data-draft-palette="${key}" title="${esc(p.name)}">${p.c.slice(0, 3).map(x => `<i style="background:${x}"></i>`).join("")}</button>`).join("")}</div>
        <label style="font-size:12.5px;color:var(--gris);margin-top:16px;display:block">Ambiance</label>
        <div class="chips">${VIBES.map(v => `<button class="chip ${d.vibe === v ? "on" : ""}" data-draft-vibe="${esc(v)}">${esc(v)}</button>`).join("")}</div>
        <label style="font-size:12.5px;color:var(--gris);margin-top:16px;display:block">Style</label>
        <div class="chips">${DNA_STYLES.map(s => `<button class="chip ${d.styleDNA === s ? "on" : ""}" data-draft-dna="${esc(s)}">${esc(s)}</button>`).join("")}</div></div>

      <div class="card visual-dna"><h3>Ton univers</h3>
        <div class="dna-preview on" style="margin-top:10px">
          <div class="dna-preview-visual">${uiPhoto(paletteUiPhoto(d.palette), `Aperçu de la palette ${PALETTES[d.palette].name}`)}</div>
          <div class="dna-preview-meta"><b>${esc(PALETTES[d.palette].name)}</b>
            <div class="pv-sw">${c.map(x => `<i style="background:${x}"></i>`).join("")}</div>
            <span>${esc(d.vibe)}${d.styleDNA ? ` · ${esc(d.styleDNA)}` : ""}</span></div></div></div>
    </div>

    <div class="card" style="margin-top:14px"><h3>Ce qu'AI Studio a compris de toi</h3><p class="note">Déduit de tes projets, modifiable à tout moment.</p>
      <div class="kv"><span>Budget habituel</span><b>${fcfa(d.budget)}</b></div>
      <div class="kv"><span>Taille d'événement</span><b>${d.guests} personnes</b></div></div>

    <button class="btn" style="margin-top:18px" id="pf-save">Enregistrer</button>

    <div class="card" style="margin-top:24px">
      <h3>Thème d'affichage</h3>
      <p class="note">Choisis l'ambiance visuelle qui t'accompagne au quotidien dans l'Atelier.</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(210px, 1fr));gap:10px;margin-top:14px">
        ${THEMES.map(t => {
          const isSel = t.id === getTheme();
          return `
          <button class="theme-choice-card ${isSel ? "on" : ""}" data-act="select-theme" data-theme-id="${t.id}" style="
            display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px;
            border-radius:14px;border:1.5px solid ${isSel ? "var(--bois)" : "var(--trait)"};
            background:${isSel ? "var(--fond-carte-subtil)" : "var(--fond-carte)"};
            cursor:pointer;text-align:left;width:100%;transition:border-color .15s,background .15s
          ">
            <div style="display:flex;align-items:center;gap:10px;min-width:0">
              <div style="display:flex;gap:3px;padding:4px;border-radius:8px;background:rgba(0,0,0,.04);border:1px solid var(--trait);flex-shrink:0">
                ${t.colors.map(col => `<span style="width:10px;height:20px;border-radius:3px;background:${col};display:inline-block"></span>`).join("")}
              </div>
              <div style="min-width:0">
                <b style="font-size:13px;color:var(--encre);display:block">${esc(t.name)}</b>
                <span class="pill" style="font-size:9.5px;padding:1px 6px;margin-top:2px">${esc(t.badge)}</span>
              </div>
            </div>
            <div style="color:${isSel ? "var(--bois)" : "var(--trait)"};flex-shrink:0">
              ${isSel ? `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>` : `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/></svg>`}
            </div>
          </button>`;
        }).join("")}
      </div>
    </div>

    <div class="card" style="margin-top:28px"><h3>Compte & Paramètres</h3>
      <div class="kv"><span>Mon offre</span><button class="btn ghost sm" data-go="subscription">${state.billing?.plan === "creator" ? "Créatrice (Actif)" : "Passer à Créatrice"}</button></div>
      <div class="kv"><span>Administration</span><button class="btn ghost sm" data-go="admin-paiements">Valider les paiements MoMo</button></div>
      ${whatsappUrl() ? `<div class="kv"><span>Besoin d'aide ?</span><a href="${whatsappUrl("Bonjour, j'ai besoin d'aide sur AI Studio for Girls.")}" target="_blank" rel="noopener" class="btn ghost sm" style="text-decoration:none">Aide WhatsApp</a></div>` : ""}
      <div class="kv"><span>Légal</span><span style="display:flex;gap:12px;font-size:13.5px"><a href="#/cgu" data-go="cgu">CGU</a> · <a href="#/confidentialite" data-go="confidentialite">Confidentialité</a></span></div>
      <div class="kv"><span>Session</span><button class="btn ghost sm" data-act="logout">Se déconnecter</button></div>
    </div>

    <div class="card" style="margin-top:34px;border-color:#E7B9B9"><h3 style="color:#A6555E">Zone dangereuse</h3>
      ${!state.accountDelete.confirming ? `
      <p class="note">Supprime ton compte et tout ce qu'il contient : projets, invitations, historique. Irréversible.</p>
      <button class="btn ghost sm" style="margin-top:10px;color:#A6555E;border-color:#E7B9B9" data-act="account-delete-start">Supprimer mon compte</button>` : `
      <p class="note">Cette action est <strong>irréversible</strong>. Entre ton mot de passe pour confirmer.</p>
      <input class="inp" id="ad-pass" type="password" placeholder="Mot de passe" style="margin-top:10px;max-width:280px">
      ${state.accountDelete.error ? `<p style="color:#A6555E;font-size:13.5px;margin-top:10px">${esc(state.accountDelete.error)}</p>` : ""}
      <div style="display:flex;gap:8px;margin-top:12px">
        <button class="btn sm" style="background:#A6555E" data-act="account-delete-confirm" ${state.accountDelete.busy ? "disabled" : ""}>${state.accountDelete.busy ? "…" : "Confirmer la suppression"}</button>
        <button class="btn ghost sm" data-act="account-delete-cancel">Annuler</button>
      </div>`}
    </div></main></div>`;
}
