import { PALETTES, fcfa } from "../lib/palettes";
import { state, esc } from "../state";
import { Side } from "./side";

export function Profile(): string {
  const d = state.draft;
  return `<div class="shell">${Side("profile")}<main class="main"><h1 class="hi">Profil & préférences</h1>
    <p class="sub">L'IA s'en sert pour proposer des choses qui te ressemblent.</p>
    <div class="grid2" style="margin-top:26px">
      <div class="card"><h3>Toi</h3><p class="note">Utilisé dans les invitations et les messages.</p>
        <label style="font-size:12.5px;color:var(--gris)">Prénom</label><input class="inp" id="pf-name" value="${esc(state.user?.name || d.host)}">
        <label style="font-size:12.5px;color:var(--gris);margin-top:12px;display:block">Devise</label>
        <select class="inp" id="pf-cur"><option>FCFA (XOF)</option><option>EUR</option><option>USD</option></select></div>
      <div class="card"><h3>Ce que l'IA a appris</h3><p class="note">Déduit de tes projets, modifiable à tout moment.</p>
        <div class="kv"><span>Palette favorite</span><b>${PALETTES[d.palette].name}</b></div>
        <div class="kv"><span>Ambiance</span><b>${d.vibe}</b></div>
        <div class="kv"><span>Budget habituel</span><b>${fcfa(d.budget)}</b></div>
        <div class="kv"><span>Taille d'événement</span><b>${d.guests} personnes</b></div></div></div>
    <button class="btn" style="margin-top:18px" id="pf-save">Enregistrer</button></main></div>`;
}
