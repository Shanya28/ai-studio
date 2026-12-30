import type { Project as ProjectType } from "../types";
import { PALETTES, priceFcfa, typeLabel, MODULES } from "../lib/palettes";
import { ZONES } from "../lib/zones";
import { photo, photoUrl } from "../lib/photo";
import { state, esc, cur } from "../state";
import { Side } from "./side";
import { PanelBrand } from "../panels/brand";
import { Dashboard, COVER_KEYS } from "./dashboard";
import { History } from "./history";
import { LockedPanel } from "./locked";
import { STEPS, guideIndex, partsOf } from "../lib/guide";

function panelOf(p: ProjectType): string {
  if (p.access && !p.access.unlocked) return LockedPanel(p);
  return state.tab === "historique" ? History(p) : PanelBrand(p);
}

/** Haut d'une marque : sa première photo générée en plein écran, comme une vidéo TikTok (29 décembre
    2026). Sans photo, le fond prend sa couleur ; la case « Photo non générée » avec Régénérer
    reste dans l'onglet qui porte la photo. */
export function Cover(p: ProjectType): string {
  if (p.access && !p.access.unlocked) return "";
  const key = COVER_KEYS.find(k => photoUrl(p, k));
  if (!key) return "";
  return `<div class="tt-photo">${photo(p, key, `Photo de ${p.title}`, { regen: false })}</div>`;
}

/** Projet verrouillé (sans paiement ni offre Créatrice) : le serveur
    a déjà retiré les modules payants, ce bandeau explique ce qui manque et propose les deux
    façons de l'ouvrir. Le prix affiché vient de la réponse serveur (access.priceFcfa). */
function lockPanel(p: ProjectType): string {
  const a = p.access;
  if (!a || a.unlocked) return "";
  return `<div class="credit-gate">
    <p><b>Ce projet est à débloquer.</b> Les noms et les slogans sont à toi. Tout le reste est déjà généré et t'attend ci-dessous.</p>
    <div class="credit-gate-actions">
      <button class="btn" data-act="unlock-project">Débloquer ce projet, ${priceFcfa(a.priceFcfa ?? 0)}</button>
      <button class="btn ghost" data-go="pricing">Passer à Créatrice</button>
    </div></div>`;
}

/** Avancement en une ligne : « 4 sur 6 prêtes » et la prochaine partie à créer, calculés depuis
    les vrais modules (MODULES) comparés à p.modules. Exclus : les photos, qui
    suivent les textes, et le positionnement, qui ne s'affiche plus. Rien du tout quand tout est prêt (retour du 2 décembre 2026 : trop chargé). */
function nextStepPanel(p: ProjectType): string {
  const modules = MODULES.filter(([k]) => k !== "images" && k !== "strategy");
  const isDone = (k: string) => p.modules[k] != null && !p.failed.includes(k);
  const done = modules.filter(([k]) => isDone(k)).length;
  const next = modules.find(([k]) => !isDone(k));
  if (!next) return "";
  return `<div class="p-next"><span>${done} sur ${modules.length} prêtes</span>
    <button class="btn ghost sm" data-next-create="${next[0]}">Créer ${esc(next[1])}</button></div>`;
}

const ic = (body: string) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

/** Les boutons d'une marque : empilés à droite de la photo, ou en ligne dans la barre fine. Pendant
    les étapes, la barre ne garde que « Plus » : quatre icônes en plus de l'étape, c'était quatre
    raisons de se perdre (30 décembre 2026). Dans les onglets, Boutique a déjà le sien. */
function actions(guided: boolean, bar = false): string {
  const inMenu = guided && bar;
  return `<div class="tt-rail">
    ${inMenu ? "" : `
    <button class="tt-act" data-act="open-share-hub">${ic(`<path d="m14 5 7 7-7 7v-4C8 15 5 17 3 20c0-7 4-11 11-11V5Z"/>`)}<span>Partager</span></button>
    <button class="tt-act" data-act="toggle-ask">${ic(`<path d="M4 7h10"/><path d="M18 7h2"/><circle cx="16" cy="7" r="2"/><path d="M4 17h2"/><path d="M10 17h10"/><circle cx="8" cy="17" r="2"/>`)}<span>Ajuster</span></button>`}
    ${bar ? "" : `<button class="tt-act" data-go="public">${ic(`<path d="M5 8h14l1 12H4L5 8Z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/>`)}<span>Boutique</span></button>`}
    <details class="p-more">
      <summary class="tt-act">${ic(`<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>`)}<span>Plus</span></summary>
      <div class="p-more-menu">
        ${inMenu ? `<button data-act="open-share-hub">Partager</button><button data-act="toggle-ask">Ajuster</button><button data-go="public">Voir ma boutique</button>` : ""}
        ${guided ? `<button data-act="guide-all">Voir tous les onglets</button>` : `<button data-act="guide-resume">Suivre les étapes</button>`}
        <button data-act="export-pdf">Télécharger la fiche PDF</button>
        <button data-act="open-quote-modal">Faire un devis ou un reçu</button>
        <button data-act="export-story-916">Image pour mon statut</button>
        <button data-tab="historique">Revenir en arrière</button>
        <button data-act="delete-current-project" class="danger">Supprimer le projet</button>
      </div>
    </details>
  </div>`;
}

export function Project(): string {
  const p = cur(); if (!p) return Dashboard();
  // Parcours guidé (lib/guide.ts) : l'étape en cours décide de l'onglet affiché.
  const gi = state.tab === "historique" ? null : guideIndex(p), step = gi === null ? null : STEPS[gi]!;
  if (step) state.tab = step.tab;
  // « historique » (Revenir en arrière) s'ouvre depuis le menu Plus, hors des onglets.
  if (state.tab !== "historique" && !ZONES.some(z => z[0] === state.tab)) state.tab = ZONES[0]![0];
  const pieces = p.modules.products?.products?.length || p.teaser?.products.length || 0;
  const meta = [typeLabel(p.type), `${pieces} pièce${pieces > 1 ? "s" : ""}`];
  const sugg = ["Rends la marque plus premium", "Passe la palette en lavande", "Renomme la marque"];
  // Le slogan : une phrase courte, écrite pour être lue. Le positionnement (stratégie, plusieurs
  // lignes) reste dans l'onglet Marque.
  const desc = p.modules.names?.taglines?.[0] || "";
  // La description et les vignettes ne s'affichent que sur le premier onglet : répétées sur
  // chaque onglet, elles prenaient la moitié de l'écran avant le contenu (retour de test).
  const firstTab = step ? gi === 0 : state.tab === ZONES[0]![0];
  const locked = !!p.access && !p.access.unlocked, hero = firstTab && !locked;
  const back = `<button class="tt-back" data-go="projects" aria-label="Mes projets">${ic(`<path d="m15 18-6-6 6-6"/>`)}</button>`;
  return `<div class="shell">${Side("projects")}<main class="main">
    ${hero ? `<section class="tt" style="--tt-a:${PALETTES[p.palette].c[2]}">
      ${Cover(p)}
      ${back}
      <div class="tt-say">
        <h1>${esc(p.title)}</h1>
        ${desc ? `<p>${esc(desc)}</p>` : ""}
        <p class="tt-meta">${meta.map(esc).join(" · ")}</p>
        <button class="btn tt-down" data-act="tt-down">${step ? "Commencer" : "Voir ma marque"}</button>
      </div>
      ${actions(!!step)}
    </section>` : `<div class="tt-bar">
      ${back}<h1>${esc(p.title)}</h1>
      ${locked ? `<button class="btn sm" data-act="unlock-project">Débloquer</button>` : actions(!!step, true)}
    </div>`}

    ${state.askOpen && !locked ? `<div class="tt-sheet"><div class="tt-sheet-top"><span>Qu'est-ce que je change ?</span><button data-act="toggle-ask" aria-label="Fermer">${ic(`<path d="M18 6 6 18"/><path d="m6 6 12 12"/>`)}</button></div>
      <div class="ask"><input id="ai-in" placeholder="Ex : des prix plus bas" aria-label="Ce que tu veux changer">
      <button class="mic-btn" data-act="voice-input" data-target="ai-in" title="Parler au micro" aria-label="Micro">${ic(`<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/>`)}</button>
      <button class="btn sm" data-act="ai-send">Appliquer</button></div>
      <div class="chips">${sugg.map(c => `<button class="chip" data-ai="${esc(c)}">${esc(c)}</button>`).join("")}</div></div>` : ""}

    ${lockPanel(p)}

    ${step ? guideView(p, gi!) : `
    ${p.access && !p.access.unlocked ? "" : `<div class="tabs project-tabs-bar" id="tt-suite">${ZONES.map(([k, l]) => `<button class="${state.tab === k ? "on" : ""}" data-tab="${k}">${l}</button>`).join("")}</div>`}

    ${p.access && !p.access.unlocked ? "" : nextStepPanel(p)}

    ${panelOf(p)}`}
  </main></div>`;
}

/** Une étape du parcours guidé : où elle en est, ce qu'on attend d'elle et pourquoi, le
    contenu de l'étape, puis Retour / Suivant. Seul indicateur d'avancement pendant le
    parcours (pas de « X sur Y prêtes » en plus). Il est découpé en parties (partsOf) : leurs
    noms remplacent « Étape 2 sur 7 », la partie en cours dit où on en est dans elle, et toucher une partie y mène. */
function guideView(p: ProjectType, i: number): string {
  const n = STEPS.length, step = STEPS[i]!;
  const body = step.part ? PanelBrand(p, step.part) : panelOf(p);
  const last = i === n - 1;
  const parts = partsOf(STEPS);
  const where = `<ol class="guide-parts">${parts.map((pt) => {
        const state = i >= pt.first + pt.count ? "done" : i >= pt.first ? "now" : "";
        const count = state === "now" && pt.count > 1 ? ` <small>${i - pt.first + 1}/${pt.count}</small>` : "";
        return `<li><button class="${state}" data-act="guide-go" data-i="${pt.first}"${state === "now" ? ' aria-current="step"' : ""}>${esc(pt.name)}${count}</button></li>`;
      }).join("")}</ol>`;
  return `<section class="guide" id="tt-suite">
      <div class="guide-top">
        ${where}
        <button class="guide-all" data-act="guide-all">Tout voir</button>
      </div>
      <div class="guide-bar" role="progressbar" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${i + 1}"><i style="width:${Math.round(((i + 1) / n) * 100)}%"></i></div>
      <h2 class="guide-title">${esc(step.title)}</h2>
      ${step.why ? `<p class="guide-why">${esc(step.why)}</p>` : ""}
    </section>
    <div class="guide-body">${body}</div>
    <div class="guide-nav">
      ${i > 0 ? `<button class="btn ghost" data-act="guide-prev">Retour</button>` : ""}
      <button class="btn guide-next" data-act="guide-next">${last ? "Terminer" : "Suivant"}</button>
    </div>`;
}
