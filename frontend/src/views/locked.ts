import type { Project, ProjectTeaser } from "../types";
import { PALETTES, priceFcfa } from "../lib/palettes";
import { photo } from "../lib/photo";
import { esc } from "../state";

/* Projet verrouillé (deuxième Event, ou Brand sans paiement ni offre Créatrice) : à la place
   des onglets, une seule page qui montre la structure réelle de ce qui est prêt (le serveur
   n'envoie que ça, voir backend/src/billing/access.ts, teaserOf) avec les valeurs masquées.
   Rien n'est inventé pour l'occasion : chaque nombre et chaque libellé vient du projet. */

/** Valeur masquée : une barre floue de largeur variable, jamais un faux chiffre. */
const blur = (w = 64) => `<span class="blur-val" style="width:${w}px" aria-label="masqué"></span>`;
const H = (t: string, s: string) => `<div class="zone-h"><h2>${t}</h2><span>${s}</span></div>`;
const lockedTile = (label: string, c: string[]) =>
  `<div class="tile locked" style="background:linear-gradient(135deg,${c[1]},${c[3]})"><span class="lock-mark">Photo verrouillée</span><b>${esc(label)}</b></div>`;

function cta(p: Project, where: string): string {
  const price = p.access?.priceFcfa ?? 0;
  return `<div class="credit-gate" style="margin-top:14px"><p>${where}</p>
    <div class="credit-gate-actions">
      <button class="btn" data-act="unlock-project">Débloquer ce projet, ${priceFcfa(price)}</button>
      <button class="btn ghost" data-go="pricing">Passer à Créatrice</button></div></div>`;
}

function eventLocked(p: Project, t: ProjectTeaser): string {
  const c = PALETTES[p.palette].c, mood = p.modules.mood?.tiles || [];
  return `
    ${H("Moodboard", `${mood.length} vignettes, ${t.photos} photos générées`)}
    <div class="card"><div class="mood">${mood.slice(0, 4).map((tile: any, i: number) =>
      i === 0 ? `<div class="tile big">${photo(p, "mood0", `Moodboard de ${p.title}`, { regen: false })}<b>${esc(tile.label)}</b></div>` : lockedTile(tile.label, c)).join("")}</div></div>

    ${H("Invitation", "carte, page de réponse, lien à envoyer")}
    <div class="card"><div class="kv"><span>Carte d'invitation</span><b>${blur(90)}</b></div>
      <div class="kv"><span>Page de réponse pour tes invitées</span><b>${blur(120)}</b></div>
      <div class="kv"><span>Messages prêts à coller</span><b>${t.messages.join(" · ") || blur(160)}</b></div></div>

    ${H("Budget", `${priceFcfa(p.budget ?? 0)} répartis en ${t.budgetCategories.length} catégories`)}
    <div class="card">${t.budgetCategories.map(cat => `<div class="kv"><span>${esc(cat)}</span><b>${blur(70)}</b></div>`).join("")}</div>

    ${H("Liste de courses", `${t.shoppingGroups.reduce((n, g) => n + g.count, 0)} articles, quantités calculées pour ${p.guests ?? "?"} invitées`)}
    <div class="card">${t.shoppingGroups.map(g => `<div class="list-group"><h4>${esc(g.group)} · ${g.count} article${g.count > 1 ? "s" : ""}</h4>
      ${Array.from({ length: Math.min(g.count, 3) }, () => `<div class="kv"><span>${blur(150)}</span><b>${blur(40)}</b></div>`).join("")}</div>`).join("")}</div>

    ${H("Menu", `${t.foodSections.length} sections`)}
    <div class="card"><div class="grid2">${t.foodSections.map(s => `<div><h4 style="font-size:13px;color:var(--bois-fonce);margin-bottom:6px">${esc(s.name)} · ${s.count}</h4>${blur(140)}</div>`).join("")}</div></div>

    ${H("Planning, checklist, activités, playlist", "le jour J minute par minute")}
    <div class="card">
      <div class="kv"><span>Déroulé</span><b>${t.scheduleSteps} étapes horodatées</b></div>
      <div class="kv"><span>Checklist</span><b>${t.checklistCount} choses à faire</b></div>
      <div class="kv"><span>Activités</span><b>${t.activitiesCount} idées</b></div>
      <div class="kv"><span>Playlist</span><b>${t.playlistMoments.map(esc).join(" · ")}</b></div></div>
    ${cta(p, "Tout ça est déjà généré pour ta fête. Une invitation imprimée coûte 200 à 500 FCFA par invitée : ici, le projet complet avec sa page de réponse.")}`;
}

/** Cérémonie : le thème et la première photo du moodboard sont visibles, puis la structure de
    ce qui est prêt (les temps, le pagne, les rôles) sans un montant ni un texte. */
function ceremonyLocked(p: Project, t: ProjectTeaser): string {
  const c = PALETTES[p.palette].c, mood = p.modules.mood?.tiles || [], theme = p.modules.theme;
  return `
    ${theme ? `${H(esc(theme.name), "le thème de ta cérémonie")}<div class="card"><p style="font-size:14.5px;margin:0">${esc(theme.concept)}</p></div>` : ""}
    ${H("Moodboard", `${mood.length} vignettes, ${t.photos} photos générées`)}
    <div class="card"><div class="mood">${mood.slice(0, 4).map((tile: any, i: number) =>
      i === 0 ? `<div class="tile big">${photo(p, "mood0", `Moodboard de ${p.title}`, { regen: false })}<b>${esc(tile.label)}</b></div>` : lockedTile(tile.label, c)).join("")}</div></div>

    ${H("Les temps", `${t.temps.length} temps, chacun avec son déroulé et son enveloppe`)}
    <div class="card">${t.temps.map(x => `<div class="kv"><span>${esc(x)}</span><b>${blur(70)}</b></div>`).join("")}</div>

    ${H("Pagne, cotisations, rôles", "ce qui fait tenir une cérémonie en famille")}
    <div class="card">
      <div class="kv"><span>Pagne commun : tissu, pièces à acheter, prix par personne</span><b>${t.pagne ? blur(90) : "indisponible"}</b></div>
      <div class="kv"><span>Suivi des cotisations : promis, donné, reste</span><b>${blur(90)}</b></div>
      <div class="kv"><span>Appel à cotisation et remerciement pour le groupe de la famille</span><b>${blur(120)}</b></div>
      <div class="kv"><span>Rôles de la famille, checklist répartie par personne</span><b>${t.rolesCount} rôles</b></div></div>

    ${H("Invitation, courses, menu", "comme pour toutes les fêtes")}
    <div class="card">
      <div class="kv"><span>Carte d'invitation et page de réponse</span><b>${blur(120)}</b></div>
      <div class="kv"><span>Liste de courses</span><b>${t.shoppingGroups.reduce((n, g) => n + g.count, 0)} articles</b></div>
      <div class="kv"><span>Menu</span><b>${t.foodSections.length} sections</b></div>
      <div class="kv"><span>Musique</span><b>${t.playlistMoments.map(esc).join(" · ")}</b></div></div>
    ${cta(p, "Tout est déjà préparé pour ta cérémonie. Une invitation avec page de réponse chez une freelance coûte 3 500 FCFA et plus, sans les temps, le pagne, les cotisations ni les rôles.")}`;
}

function brandLocked(p: Project, t: ProjectTeaser): string {
  const c = PALETTES[p.palette].c;
  return `
    ${H("Univers visuel", "photo d'ambiance, logo, packaging")}
    <div class="card"><div class="mood">${lockedTile("Ambiance de marque", c)}${lockedTile("Packaging", c)}${lockedTile("Photo produit", c)}${lockedTile("Visuel Instagram", c)}</div></div>

    ${H("Première collection", `${t.products.length} pièces avec prix conseillés`)}
    <div class="card">${t.products.map(n => `<div class="kv"><span>${esc(n)}</span><b>${blur(70)}</b></div>`).join("")}</div>

    ${H("Packaging", `${t.packagingItems} éléments et le déroulé de l'unboxing`)}
    <div class="card">${Array.from({ length: t.packagingItems }, () => `<div class="kv"><span>${blur(90)}</span><b>${blur(150)}</b></div>`).join("")}</div>

    ${H("Instagram", `bio, ${t.captionsCount} légendes, calendrier de ${t.socialDays.length} publications`)}
    <div class="card"><div class="kv"><span>Bio</span><b>${blur(180)}</b></div>
      ${t.socialDays.map(d => `<div class="kv"><b>${esc(d)}</b><span>${blur(160)}</span></div>`).join("")}</div>

    ${H("Plan de lancement", `${t.launchPhases.length} phases`)}
    <div class="card">${t.launchPhases.map(g => `<div class="kv"><span>${esc(g)}</span><b>${blur(60)}</b></div>`).join("")}</div>
    ${cta(p, "Un logo chez une graphiste coûte 15 000 à 50 000 FCFA. Ici : le logo, le packaging, les prix, le contenu Instagram et le plan de lancement, ensemble.")}`;
}

export function LockedPanel(p: Project): string {
  const t = p.teaser;
  if (!t) return "";
  return `<div class="locked-panel">${p.studio === "brand" ? brandLocked(p, t) : p.ceremony ? ceremonyLocked(p, t) : eventLocked(p, t)}</div>`;
}
