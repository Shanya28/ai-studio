import type { Project as ProjectType } from "../types";
import { PALETTES, priceFcfa, typeLabel, MODULES } from "../lib/palettes";
import { ZONES } from "../lib/zones";
import { photo, photoUrl } from "../lib/photo";
import { state, esc, cur } from "../state";
import { Side } from "./side";
import { PanelBrand } from "../panels/brand";
import { Dashboard, COVER_KEYS } from "./dashboard";
import { Board } from "./board";
import { LockedPanel } from "./locked";
import { STEPS, guideIndex, partsOf } from "../lib/guide";

function panelOf(p: ProjectType): string {
  if (p.access && !p.access.unlocked) return LockedPanel(p);
  return state.tab === "board" ? Board(p) : PanelBrand(p);
}

/** Haut d'un projet (2 décembre 2026, « logo par ci, palette par là, c'est mélangé ») : une seule
    grande photo, la première générée du projet (mêmes clés que la vignette de Mes projets), au
    lieu d'une mosaïque logo + packaging + palette + noms qui répétait les onglets juste dessous.
    Sans photo générée, rien : la case « Photo non générée » avec Régénérer reste dans l'onglet
    qui porte la photo. */
export function Cover(p: ProjectType): string {
  if (p.access && !p.access.unlocked) return "";
  const key = COVER_KEYS.find(k => photoUrl(p, k));
  if (!key) return "";
  return `<div class="p-cover">${photo(p, key, `Photo de ${p.title}`, { regen: false })}</div>`;
}

/** Projet verrouillé (sans paiement ni offre Créatrice) : le serveur
    a déjà retiré les modules payants, ce bandeau explique ce qui manque et propose les deux
    façons de l'ouvrir. Le prix affiché vient de la réponse serveur (access.priceFcfa). */
function lockPanel(p: ProjectType): string {
  const a = p.access;
  if (!a || a.unlocked) return "";
  return `<div class="credit-gate">
    <p><b>Ce projet est à débloquer.</b> Le positionnement et les noms sont à toi. Tout le reste est déjà généré et t'attend ci-dessous.</p>
    <div class="credit-gate-actions">
      <button class="btn" data-act="unlock-project">Débloquer ce projet, ${priceFcfa(a.priceFcfa ?? 0)}</button>
      <button class="btn ghost" data-go="pricing">Passer à Créatrice</button>
    </div></div>`;
}

/** Avancement en une ligne : « 4 sur 6 prêtes » et la prochaine partie à créer, calculés depuis
    les vrais modules (MODULES) comparés à p.modules. Les photos sont exclues : elles
    suivent les modules texte. Rien du tout quand tout est prêt (retour du 2 décembre 2026 : trop chargé). */
function nextStepPanel(p: ProjectType): string {
  const modules = MODULES.filter(([k]) => k !== "images");
  const isDone = (k: string) => p.modules[k] != null && !p.failed.includes(k);
  const done = modules.filter(([k]) => isDone(k)).length;
  const next = modules.find(([k]) => !isDone(k));
  if (!next) return "";
  return `<div class="p-next"><span>${done} sur ${modules.length} prêtes</span>
    <button class="btn ghost sm" data-next-create="${next[0]}">Créer ${esc(next[1])}</button></div>`;
}

export function Project(): string {
  const p = cur(); if (!p) return Dashboard();
  // Parcours guidé (lib/guide.ts) : l'étape en cours décide de l'onglet affiché.
  const gi = state.tab === "board" ? null : guideIndex(p), step = gi === null ? null : STEPS[gi]!;
  if (step) state.tab = step.tab;
  // « board » (Récapitulatif) s'ouvre depuis le menu Plus, hors des onglets.
  if (state.tab !== "board" && !ZONES.some(z => z[0] === state.tab)) state.tab = ZONES[0]![0];
  const pieces = p.modules.products?.products?.length || p.teaser?.products.length || 0;
  const meta = [typeLabel(p.type), `${pieces} pièce${pieces > 1 ? "s" : ""}`, PALETTES[p.palette].name];
  const sugg = ["Rends la marque plus premium", "Passe la palette en lavande", "Renomme la marque"];
  // Le slogan : une phrase courte, écrite pour être lue. Le positionnement (stratégie, plusieurs
  // lignes) reste dans l'onglet Marque.
  const desc = p.modules.names?.taglines?.[0] || p.modules.strategy?.positionnement || "";
  // La description et les vignettes ne s'affichent que sur le premier onglet : répétées sur
  // chaque onglet, elles prenaient la moitié de l'écran avant le contenu (retour de test).
  const firstTab = step ? gi === 0 : state.tab === ZONES[0]![0];
  return `<div class="shell">${Side("projects")}<main class="main">
    <div class="p-head">
      <div>
        <a class="crumb" href="#/projects" data-go="projects"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>Mes projets</a>
        <h1 class="p-title">${esc(p.title)}</h1>
        ${desc && firstTab ? `<p class="p-desc">${esc(desc)}</p>` : ""}
        <div class="p-meta">${meta.slice(0, 2).map(m => `<span>${esc(m)}</span>`).join("")}</div>
      </div>
      <div class="p-actions">
        ${p.access && !p.access.unlocked
          ? `<button class="btn sm p-main" data-act="unlock-project">Débloquer le projet</button>`
          : `<button class="btn sm p-main" data-act="open-share-hub">Partager</button>
             <button class="btn ghost sm ${state.askOpen ? "on" : ""}" data-act="toggle-ask" title="Demander un changement">Ajuster</button>
             <details class="p-more">
               <summary class="btn ghost sm">Plus</summary>
               <div class="p-more-menu">
                 ${step ? `<button data-act="guide-all">Voir tous les onglets</button>` : `<button data-act="guide-resume">Suivre les étapes</button>`}
                 <button data-tab="board">Récapitulatif</button>
                 <button data-act="export-pdf">Télécharger la fiche PDF</button>
                 <button data-act="open-quote-modal">Faire un devis ou un reçu</button>
                 <button data-act="export-story-916">Image pour mon statut</button>
                 <button data-act="board-create">Créer depuis cet univers</button>
                 <button data-act="duplicate-project">Dupliquer le projet</button>
                 <button data-act="delete-current-project" class="danger">Supprimer le projet</button>
               </div>
             </details>`}
      </div>
    </div>

    ${firstTab ? Cover(p) : ""}

    ${state.askOpen ? `<div class="ask"><span style="font-size:13px;font-weight:600;color:var(--bois-fonce)">Ajuster :</span>
      <input id="ai-in" placeholder="Ex : des prix plus bas, passe la palette en bordeaux...">
      <button class="mic-btn" data-act="voice-input" data-target="ai-in" title="Parler au micro" aria-label="Micro"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg></button>
      <button class="btn sm" data-act="ai-send">Appliquer</button></div>
      <div class="chips" style="margin:-8px 0 18px">${sugg.map(c => `<button class="chip" data-ai="${esc(c)}">${esc(c)}</button>`).join("")}</div>` : ""}

    ${lockPanel(p)}

    ${step ? guideView(p, gi!) : `
    ${p.access && !p.access.unlocked ? "" : `<div class="tabs project-tabs-bar">${ZONES.map(([k, l]) => `<button class="${state.tab === k ? "on" : ""}" data-tab="${k}">${l}</button>`).join("")}</div>`}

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
  return `<section class="guide">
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
