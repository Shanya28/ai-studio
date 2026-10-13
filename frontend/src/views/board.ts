import type { Project as ProjectType, BoardNote } from "../types";
import { PALETTES, fcfa } from "../lib/palettes";
import { invitationCard, logoCard } from "../lib/cards";
import { photo, photoUrl } from "../lib/photo";
import { invitationView } from "../lib/invitation";
import { esc } from "../state";

/** Cartes de création réelles du projet, jamais fabriquées pour l'occasion : chaque carte
    lit un module déjà généré et validé. S'il manque, la carte ne s'affiche simplement pas. */
function creationTiles(p: ProjectType): string {
  const c = PALETTES[p.palette].c;
  const swatchTile = (label: string) => `<div class="tile txt"><b class="tile-lab">${label}</b>
    <div class="pv-sw" style="margin-top:8px">${c.map(x => `<i style="background:${x}"></i>`).join("")}</div>
    <em style="display:block;margin-top:6px;font-size:11.5px;color:var(--gris)">${esc(PALETTES[p.palette].name)}</em></div>`;

  if (p.studio === "brand") {
    const m = p.modules, logo = m.visual?.logo || "wordmark";
    return [
      m.strategy ? `<div class="tile big txt"><b class="tile-lab">Positionnement</b><p>${esc(m.strategy.positionnement || m.strategy.cible || "")}</p></div>` : "",
      `<div class="tile" style="background:var(--fond-carte);display:grid;place-items:center">${logoCard(p.title, c, logo, 260, photoUrl(p, "brand"))}</div>`,
      m.packaging ? `<div class="tile">${photo(p, "packaging", `Packaging de ${p.title}`)}<b>Packaging</b></div>` : "",
      m.products?.products?.[0] ? `<div class="tile">${photo(p, "product", `Photo produit : ${m.products.products[0].name}`)}<b>${esc(m.products.products[0].name)}</b></div>` : "",
      m.names?.names?.length ? `<div class="tile txt"><b class="tile-lab">Noms proposés</b>${m.names.names.slice(0, 3).map((n: any) => `<div class="pv-tl"><u>·</u>${esc(n.name)}</div>`).join("")}</div>` : "",
      swatchTile("Palette"),
    ].filter(Boolean).join("");
  }
  if (p.studio === "tech") {
    const m = p.modules;
    if (p.type === "etude-de-cas") return [
      m.story ? `<div class="tile big">${photo(p, "mockup", `Ton projet ${m.story.titre} sur un écran`)}<b>${esc(m.story.titre)}</b></div>` : "",
      m.story ? `<div class="tile txt"><b class="tile-lab">Le problème</b><p>${esc(m.story.probleme)}</p></div>` : "",
      m.pitch ? `<div class="tile txt"><b class="tile-lab">Version orale</b>${m.pitch.parts.map((x: any) => `<div class="pv-tl"><u>·</u>${esc(x.label)}</div>`).join("")}</div>` : "",
    ].filter(Boolean).join("");
    if (p.type === "candidature") return [
      m.cv ? `<div class="tile big">${photo(p, "desk", "Espace de travail pour préparer ta candidature")}<b>${esc(p.techPoste || "Candidature")}</b></div>` : "",
      m.cv ? `<div class="tile txt"><b class="tile-lab">Compétences</b>${m.cv.competences.slice(0, 4).map((s: string) => `<div class="pv-tl"><u>·</u>${esc(s)}</div>`).join("")}</div>` : "",
      m.lettre ? `<div class="tile txt"><b class="tile-lab">Lettre</b><p>${esc(m.lettre.objet)}</p></div>` : "",
    ].filter(Boolean).join("");
    return [
      m.skills ? `<div class="tile big">${photo(p, "desk", "Espace de travail pour préparer l'entretien")}<b>${esc(p.techPoste || "Entretien")}</b></div>` : "",
      m.skills ? `<div class="tile txt"><b class="tile-lab">Ce qu'ils évaluent</b>${m.skills.skills.slice(0, 4).map((s: any) => `<div class="pv-tl"><u>·</u>${esc(s.name)}</div>`).join("")}</div>` : "",
      m.questions ? `<div class="tile txt"><b class="tile-lab">Question probable</b><p>${esc(m.questions.questions[0]?.question || "")}</p></div>` : "",
    ].filter(Boolean).join("");
  }
  if (p.studio === "beauty") {
    const m = p.modules, nails = m.looks?.nails || [], look = m.looks?.looks?.[0];
    return [
      look ? `<div class="tile big">${photo(p, "look", `Look ${look.name}`)}<b>${esc(look.name)}</b></div>` : "",
      nails[0] ? `<div class="tile">${photo(p, "nail0", `Nail art ${nails[0].name}`)}<b>${esc(nails[0].name || "Ongles")}</b></div>` : "",
      nails[1] ? `<div class="tile">${photo(p, "nail1", `Nail art ${nails[1].name}`)}<b>${esc(nails[1].name || "Ongles")}</b></div>` : "",
      m.routine ? `<div class="tile txt"><b class="tile-lab">Routine matin</b>${(m.routine.matin || []).slice(0, 3).map((s: any) => `<div class="pv-tl"><u>·</u>${esc(typeof s === "string" ? s : s.step)}</div>`).join("")}</div>` : "",
    ].filter(Boolean).join("");
  }
  if (p.studio === "money") {
    const m = p.modules;
    if (p.type === "budget" && m.budgetPlan) {
      const b = m.budgetPlan;
      return [
        `<div class="tile big txt"><b class="tile-lab">Répartition Budget</b><p style="font-size:16px;font-weight:600">Règle 50/30/20</p><p style="margin-top:4px">Revenu mensuel : ${fcfa(b.revenuEstime)}</p></div>`,
        `<div class="tile txt"><b class="tile-lab">Besoins (${Math.round(b.partBesoins * 100)}%)</b><p>${fcfa(Math.round(b.revenuEstime * b.partBesoins))}</p><div class="pv-tl"><u>·</u>${esc(b.postes?.filter((x: any) => x.categorie === "besoins").slice(0, 2).map((x: any) => x.label).join(", ") || "Dépenses courantes")}</div></div>`,
        `<div class="tile txt"><b class="tile-lab">Épargne (${Math.round(b.partEpargne * 100)}%)</b><p>${fcfa(Math.round(b.revenuEstime * b.partEpargne))}</p><div class="pv-tl"><u>·</u>${esc(b.postes?.filter((x: any) => x.categorie === "epargne").slice(0, 2).map((x: any) => x.label).join(", ") || "Fonds d'urgence")}</div></div>`,
        b.conseilsOptimisation?.length ? `<div class="tile txt"><b class="tile-lab">Conseil clé</b><p>${esc(b.conseilsOptimisation[0])}</p></div>` : "",
        swatchTile("Palette"),
      ].filter(Boolean).join("");
    }
    if (p.type === "business" && m.businessPlan) {
      const bp = m.businessPlan;
      return [
        `<div class="tile big txt"><b class="tile-lab">Rentabilité Business</b><p style="font-size:16px;font-weight:600">${esc(bp.activite)}</p><p style="margin-top:4px">Prix conseillé : ${fcfa(bp.prixVenteConseille)}</p></div>`,
        `<div class="tile txt"><b class="tile-lab">Marge unitaire</b><p style="font-size:16px;font-weight:700;color:var(--rose)">+${fcfa(bp.margeUnitaireFcfa)} (${bp.tauxMargePourcent}%)</p></div>`,
        `<div class="tile txt"><b class="tile-lab">Point mort</b><p>${bp.pointMortUnitesParMois} ventes / mois</p><p style="font-size:11.5px;color:var(--gris)">CA seuil : ${fcfa(bp.chiffreAffairesSeuil)}</p></div>`,
        bp.leviersRentabilite?.length ? `<div class="tile txt"><b class="tile-lab">Levier clé</b><p>${esc(bp.leviersRentabilite[0])}</p></div>` : "",
        swatchTile("Palette"),
      ].filter(Boolean).join("");
    }
    if (p.type === "savings" && m.savingsPlan) {
      const sp = m.savingsPlan;
      return [
        `<div class="tile big txt"><b class="tile-lab">Objectif Épargne</b><p style="font-size:16px;font-weight:600">${esc(sp.objectif)}</p><p style="margin-top:4px">Cible : ${fcfa(sp.montantCible)} en ${sp.dureeMois} mois</p></div>`,
        `<div class="tile txt"><b class="tile-lab">Effort mensuel</b><p style="font-size:16px;font-weight:700;color:var(--rose)">${fcfa(sp.effortMensuel)} / mois</p></div>`,
        `<div class="tile txt"><b class="tile-lab">Coussin de sécurité</b><p>${fcfa(sp.coussinSecuriteConseille)}</p><p style="font-size:11.5px;color:var(--gris)">Fonds de prévoyance</p></div>`,
        sp.reglesAntiDepenses?.length ? `<div class="tile txt"><b class="tile-lab">Règle d'or</b><p>${esc(sp.reglesAntiDepenses[0])}</p></div>` : "",
        swatchTile("Palette"),
      ].filter(Boolean).join("");
    }
  }
  const m = p.modules, mood = m.mood?.tiles || [];
  return [
    mood[0] ? `<div class="tile big">${photo(p, "mood0", `Moodboard de ${p.title} : ${mood[0].label || ""}`)}<b>${esc(mood[0].label || "Moodboard")}</b></div>` : "",
    mood[1] ? `<div class="tile">${photo(p, "mood1", `Moodboard de ${p.title} : ${mood[1].label || ""}`)}<b>${esc(mood[1].label || "")}</b></div>` : "",
    `<div class="tile inv-tile">${invitationCard({ invitation: invitationView(p) }, 150, undefined, photoUrl(p, "invitation"))}</div>`,
    m.theme ? `<div class="tile txt"><b class="tile-lab">${esc(m.theme.name)}</b><p>${esc(m.theme.concept || "")}</p></div>` : "",
    swatchTile("Palette"),
  ].filter(Boolean).join("");
}

function noteCard(n: BoardNote): string {
  return `<div class="board-note" data-note="${n.id}" style="left:${n.x}%;top:${n.y}%;background:${esc(n.color)}">
    <div class="board-note-top"><i class="board-note-drag" data-note-drag="${n.id}">⠿⠿</i>
      <button class="board-note-del" data-note-del="${n.id}" aria-label="Supprimer la note">×</button></div>
    <textarea data-note-text="${n.id}" placeholder="Écris une idée, une référence…" maxlength="280">${esc(n.text)}</textarea>
  </div>`;
}

export function Board(p: ProjectType): string {
  return `
  <div class="board-sec"><h2>Ce que ton studio a déjà créé</h2>
    <p class="note">L'univers visuel, les chartes et les documents composés pour ce projet, réunis au même endroit.</p>
    <div class="mood board-mood">${creationTiles(p)}</div></div>

  <div class="board-sec board-notes-head">
    <h2>Tes notes</h2>
    <button class="btn ghost sm" data-act="board-add-note">+ Ajouter une note</button></div>
  <div class="board-notes" id="board-notes">
    ${p.notes.length ? p.notes.map(noteCard).join("") : `<p class="board-notes-empty">Glisse une idée ici : une référence, une couleur à ne pas oublier, une inspiration.</p>`}
  </div>

  <div class="board-cta">
    <button class="btn" data-act="board-create">Créer depuis ce board</button>
    <p class="note">L'assistant regarde ce qui existe déjà sur ce projet et propose de nouvelles créations cohérentes avec le reste.</p>
  </div>

  ${p.history.length ? `<div class="board-sec"><h2>Historique</h2>
    <p class="note">Les 5 derniers changements. Restaure une version si tu préfères ce qu'il y avait avant.</p>
    <div class="history-list">${p.history.map(v => `
      <div class="history-row"><span>${esc(v.label)}</span>
        <span class="history-date">${new Date(v.createdAt).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span>
        <button class="btn ghost sm" data-restore="${v.id}">Restaurer</button></div>`).join("")}</div>
  </div>` : ""}`;
}
