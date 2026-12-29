import type { Project } from "../types";
import { PALETTES, priceFcfa } from "../lib/palettes";
import { esc } from "../state";

/* Projet verrouillé (sans paiement ni offre Créatrice) : à la place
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

export function LockedPanel(p: Project): string {
  const t = p.teaser;
  if (!t) return "";
  const c = PALETTES[p.palette].c;
  const names = p.modules.names;
  return `<div class="locked-panel">
    ${names ? `${H("Noms et slogans", "gratuits")}
    <div class="card">${[...names.names.map((n: any) => n.name), ...names.taglines].map((x: string) => `<div class="kv"><b>${esc(x)}</b></div>`).join("")}</div>` : ""}

    ${H("Univers visuel", "photo d'ambiance, logo, packaging")}
    <div class="card"><div class="mood">${lockedTile("Ambiance de marque", c)}${lockedTile("Packaging", c)}${lockedTile("Photo produit", c)}${lockedTile("Visuel Instagram", c)}</div></div>

    ${H("Première collection", `${t.products.length} pièces avec prix conseillés`)}
    <div class="card">${t.products.map(n => `<div class="kv"><span>${esc(n)}</span><b>${blur(70)}</b></div>`).join("")}</div>

    ${H("Packaging", `${t.packagingItems} éléments`)}
    <div class="card">${Array.from({ length: t.packagingItems }, () => `<div class="kv"><span>${blur(90)}</span><b>${blur(150)}</b></div>`).join("")}</div>

    ${H("Instagram", `bio et ${t.captionsCount} légendes`)}
    <div class="card"><div class="kv"><span>Bio</span><b>${blur(180)}</b></div>
      ${Array.from({ length: t.captionsCount }, () => `<div class="kv"><span>Légende</span><b>${blur(160)}</b></div>`).join("")}</div>

    ${H("Plan de lancement", `${t.launchPhases.length} phases`)}
    <div class="card">${t.launchPhases.map(g => `<div class="kv"><span>${esc(g)}</span><b>${blur(60)}</b></div>`).join("")}</div>
    ${cta(p, "Un logo chez une graphiste coûte 15 000 à 50 000 FCFA. Ici : le logo, le packaging, les prix, le contenu Instagram et le plan de lancement, ensemble.")}</div>`;
}
