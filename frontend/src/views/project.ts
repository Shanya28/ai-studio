import type { Project as ProjectType } from "../types";
import { PALETTES, fcfa, priceFcfa, BRAND_TYPES, GEN_MODULES, CEREMONY_MODULES, CEREMONY_TYPES, BEAUTY_FOCUS_OPTIONS } from "../lib/palettes";
import { photo, photoUrl } from "../lib/photo";
import { state, esc, cur, studioOf, zonesOf, headsComing } from "../state";
import { Side } from "./side";
import { Panel } from "../panels/event";
import { PanelBrand } from "../panels/brand";
import { PanelBeauty } from "../panels/beauty";
import { PanelTech } from "../panels/tech";
import { PanelMoney } from "../panels/money";
import { Dashboard, COVER_KEYS } from "./dashboard";
import { Board } from "./board";
import { LockedPanel } from "./locked";
import { stepsOf, guideIndex, partsOf, type GuideStep } from "../lib/guide";

function panelOf(p: ProjectType): string {
  if (p.access && !p.access.unlocked) return LockedPanel(p);
  if (state.tab === "board") return Board(p);
  return p.studio === "brand" ? PanelBrand(p) : p.studio === "beauty" ? PanelBeauty(p) : p.studio === "tech" ? PanelTech(p) : p.studio === "money" ? PanelMoney(p) : Panel(p);
}

/** Résumé du brief : jamais un nouveau texte inventé pour l'occasion, seulement une
    description déjà générée et validée (theme.concept, strategy.positionnement...),
    juste mise en avant en haut de page plutôt qu'enfouie dans un onglet. */
function heroSummary(p: ProjectType): { desc: string; mood: string[] } {
  if (p.studio === "money") {
    if (p.type === "business") {
      const m = p.modules.businessPlan;
      return { desc: `Rentabilité : seuil de ${m?.pointMortUnitesParMois ?? 0} ventes/mois pour amortir les charges.`, mood: ["Prix conseillé", "Marges nettes", "Point mort"] };
    }
    if (p.type === "savings") {
      const m = p.modules.savingsPlan;
      return { desc: `Objectif : réunir ${fcfa(m?.montantCible)} avec un effort de ${fcfa(m?.effortMensuel)}/mois.`, mood: ["Épargne", "Fonds d'urgence", "Discipline"] };
    }
    const m = p.modules.budgetPlan;
    return { desc: `Budget 50/30/20 équilibré basé sur un revenu de ${fcfa(m?.revenuEstime)}.`, mood: ["Besoins 50%", "Plaisirs 30%", "Épargne 20%"] };
  }
  if (p.studio === "brand") {
    // Le slogan d'abord : une phrase courte, écrite pour être lue. Le positionnement (stratégie,
    // plusieurs lignes) reste dans l'onglet Identité.
    const s = p.modules.strategy;
    return { desc: p.modules.names?.taglines?.[0] || s?.positionnement || "", mood: s?.personnalite || [] };
  }
  if (p.studio === "tech") {
    if (p.type === "etude-de-cas") return { desc: p.modules.story?.accroche || "", mood: [] };
    if (p.type === "candidature") return { desc: p.modules.cv?.profil || "", mood: (p.modules.cv?.competences ?? []).slice(0, 3) };
    return { desc: "", mood: (p.modules.skills?.skills ?? []).slice(0, 3).map((s: any) => s.name) };
  }
  if (p.studio === "beauty") {
    const l = p.modules.looks?.looks?.[0];
    return { desc: l?.desc || "", mood: p.modules.profile?.objectifs?.slice(0, 3) || [] };
  }
  return { desc: p.modules.theme?.concept || "", mood: [] };
}

/** Haut d'un projet (2 décembre 2026, « logo par ci, palette par là, c'est mélangé ») : une seule
    grande photo, la première générée du projet (mêmes clés que la vignette de Mes projets), au
    lieu d'une mosaïque logo + packaging + palette + noms qui répétait les onglets juste dessous.
    Sans photo générée (Finances, Beauté sans ongles, photo refusée), rien : les onglets suffisent,
    et la case « Photo non générée » avec Régénérer reste dans l'onglet qui porte la photo. */
export function Cover(p: ProjectType): string {
  if (p.access && !p.access.unlocked) return "";
  const key = (COVER_KEYS[p.studio] || []).find(k => photoUrl(p, k));
  if (!key) return "";
  return `<div class="p-cover">${photo(p, key, `Photo de ${p.title}`, { regen: false })}</div>`;
}

/** Projet verrouillé (deuxième Event, ou Brand sans paiement ni offre Créatrice) : le serveur
    a déjà retiré les modules payants, ce bandeau explique ce qui manque et propose les deux
    façons de l'ouvrir. Le prix affiché vient de la réponse serveur (access.priceFcfa). */
function lockPanel(p: ProjectType): string {
  const a = p.access;
  if (!a || a.unlocked) return "";
  const what = p.studio === "brand"
    ? "Le positionnement et les noms sont à toi. Tout le reste est déjà généré et t'attend ci-dessous."
    : "Le thème et une photo du moodboard sont à toi. Tout le reste est déjà généré et t'attend ci-dessous.";
  return `<div class="credit-gate">
    <p><b>Ce projet est à débloquer.</b> ${what}</p>
    <div class="credit-gate-actions">
      <button class="btn" data-act="unlock-project">Débloquer ce projet, ${priceFcfa(a.priceFcfa ?? 0)}</button>
      <button class="btn ghost" data-go="pricing">Passer à Créatrice</button>
    </div></div>`;
}

/** Ton univers visuel : que des champs réels (style choisi, ambiance, personnalité de marque
    déjà générée). Rien n'est inventé pour cette carte, en particulier pas de typographie :
    l'app n'en propose qu'une seule, partout.
    Pas de pastilles de palette ici : l'onglet qui porte la palette les montre déjà.
    N'existe pas en Beauty (voir l'appel conditionnel plus bas) : jugée sans utilité propre
    pour ce studio, Style/Ambiance/objectifs y sont déjà visibles ailleurs sur la page. */
function visualDNACard(p: ProjectType): string {
  const { mood } = heroSummary(p);
  return `<div class="card visual-dna"><h3>Ton univers visuel</h3>
    <div class="kv"><span>Style</span><b>${p.styleDNA ? esc(p.styleDNA) : "Création sur-mesure de l'Atelier"}</b></div>
    <div class="kv"><span>Ambiance</span><b>${esc(p.vibe)}</b></div>
    ${mood.length ? `<div class="chips" style="margin-top:12px">${mood.map((m: string) => `<span class="chip">${esc(m)}</span>`).join("")}</div>` : ""}</div>`;
}

/** Avancement en une ligne : « 4 sur 6 prêtes » et la prochaine partie à créer, calculés depuis
    les vrais modules du studio (GEN_MODULES) comparés à p.modules. Les photos sont exclues : elles
    suivent les modules texte. Rien du tout quand tout est prêt (retour du 2 décembre 2026 : trop chargé). */
function nextStepPanel(p: ProjectType): string {
  const relevant = ([k]: [string, string]) => (p.studio !== "beauty" && p.studio !== "tech" && p.studio !== "money") || p.modules[k] !== undefined || p.failed.includes(k);
  const modules = (p.ceremony ? CEREMONY_MODULES : GEN_MODULES[p.studio]).filter(([k]) => k !== "images").filter(relevant);
  const isDone = (k: string) => p.modules[k] != null && !p.failed.includes(k);
  const done = modules.filter(([k]) => isDone(k)).length;
  const next = modules.find(([k]) => !isDone(k));
  if (!next) return "";
  return `<div class="p-next"><span>${done} sur ${modules.length} prêtes</span>
    <button class="btn ghost sm" data-next-create="${next[0]}">Créer ${esc(next[1])}</button></div>`;
}

export function Project(): string {
  const p = cur(); if (!p) return Dashboard();
  const S = studioOf(p), Z = zonesOf(p);
  // Parcours guidé (lib/guide.ts) : l'étape en cours décide de l'onglet affiché.
  const steps = stepsOf(p), gi = state.tab === "board" ? null : guideIndex(p), step = gi === null ? null : steps[gi]!;
  if (step) state.tab = step.tab;
  // « board » (Récapitulatif) s'ouvre depuis le menu Plus, hors des onglets.
  if (state.tab !== "board" && !Z.some(z => z[0] === state.tab)) state.tab = Z[0]![0]!;
  const meta = p.studio === "money"
    ? (p.type === "business"
      ? [p.modules.businessPlan?.activite || "Activité", `Marge ${p.modules.businessPlan?.tauxMargePourcent ?? 0}%`, `Point mort ${p.modules.businessPlan?.pointMortUnitesParMois ?? 0} ventes`]
      : p.type === "savings"
      ? [p.modules.savingsPlan?.objectif || "Épargne", `Cible ${fcfa(p.modules.savingsPlan?.montantCible)}`, `${p.modules.savingsPlan?.dureeMois ?? 0} mois`]
      : ["Budget 50/30/20", `Revenu ${fcfa(p.modules.budgetPlan?.revenuEstime)}`, `${p.modules.budgetPlan?.postes?.length ?? 0} postes`])
    : p.studio === "event"
      ? [p.ceremony ? CEREMONY_TYPES.find(t => t.id === p.ceremony!.kind)?.label ?? "Cérémonie" : p.modules.theme?.name || p.title, `${headsComing(p.guestList)}/${p.guests ?? "?"} confirmées`, fcfa(p.budget), p.date ? new Date(p.date).toLocaleDateString("fr-FR") : "date à confirmer"]
      : p.studio === "brand"
        ? [(BRAND_TYPES.find(t => t.id === p.type) || { label: "" }).label, `${p.modules.products?.products?.length || p.teaser?.products.length || 0} pièces`, PALETTES[p.palette].name]
        : p.studio === "tech"
          ? (p.type === "etude-de-cas"
            ? ["Étude de cas", "Pitch de deux minutes", "Post LinkedIn"]
            : p.type === "candidature"
            ? [p.techPoste || "Candidature", "CV et lettre", p.techEntreprise || "toutes structures"]
            : [p.techPoste || "Entretien", p.date ? `le ${new Date(p.date).toLocaleDateString("fr-FR")}` : "date à confirmer", p.techEntreprise || "entreprise non précisée"])
        : [p.modules.profile?.style || p.vibe,
          p.beautyFocus.includes("peau") ? `Peau ${(p.modules.profile?.peau || "").toLowerCase()}` : p.beautyFocus.map((f) => BEAUTY_FOCUS_OPTIONS.find((o) => o.id === f)?.label ?? f).join(", "),
          fcfa(p.budget)];
  const sugg = p.studio === "money" ? ["Ajuste l'épargne à 25%", "Calcule avec un loyer plus bas", "Propose d'autres leviers de rentabilité"]
    : p.studio === "brand" ? ["Rends la marque plus premium", "Passe la palette en lavande", "Renomme la marque"]
    : p.studio === "beauty" ? ["Routine plus courte", "Look plus naturel", "Budget 15 000 FCFA"]
      : p.studio === "tech" ? (p.type === "etude-de-cas" ? ["Réécris le post LinkedIn", "Refais la version orale"] : p.type === "candidature" ? ["Réécris la lettre", "Réécris le CV"] : ["Refais les questions", "Propose d'autres exercices"])
      : p.ceremony ? ["Donne plus à la réception", "Ajoute 20 invités", "Passe la palette en bordeaux"]
      : ["Je n'ai que 100 000 FCFA", "Ajoute 5 invitées", "Passe la palette en sauge"];
  const { desc } = heroSummary(p);
  // La description et les vignettes ne s'affichent que sur le premier onglet : répétées sur
  // chaque onglet, elles prenaient la moitié de l'écran avant le contenu (retour de test).
  const firstTab = step ? gi === 0 : state.tab === Z[0]![0];
  // L'Aperçu d'Événement montre déjà ce concept mot pour mot dans sa première carte.
  return `<div class="shell">${Side("projects")}<main class="main">
    <div class="p-head">
      <div>
        <a class="crumb" href="#/projects" data-go="projects"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>${S.name}</a>
        <h1 class="p-title">${esc(p.title)}</h1>
        ${desc && firstTab && !(p.studio === "event" && state.tab === "apercu") ? `<p class="p-desc">${esc(desc)}</p>` : ""}
        <div class="p-meta">${meta.filter(Boolean).slice(0, 2).map(m => `<span>${esc(m)}</span>`).join("")}</div>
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
      <input id="ai-in" placeholder="Ex : donne plus à la réception, passe la palette en bordeaux...">
      <button class="mic-btn" data-act="voice-input" data-target="ai-in" title="Parler au micro" aria-label="Micro"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg></button>
      <button class="btn sm" data-act="ai-send">Appliquer</button></div>
      <div class="chips" style="margin:-8px 0 18px">${sugg.map(c => `<button class="chip" data-ai="${esc(c)}">${esc(c)}</button>`).join("")}</div>` : ""}

    ${lockPanel(p)}

    ${step ? guideView(p, gi!, steps) : `
    ${p.access && !p.access.unlocked ? "" : `<div class="tabs project-tabs-bar">${Z.map(([k, l]) => `<button class="${state.tab === k ? "on" : ""}" data-tab="${k}">${l}</button>`).join("")}</div>`}

    ${p.access && !p.access.unlocked ? "" : nextStepPanel(p)}

    ${panelOf(p)}`}
  </main></div>`;
}

/** Une étape du parcours guidé : où elle en est, ce qu'on attend d'elle et pourquoi, le
    contenu de l'étape, puis Retour / Suivant. Seul indicateur d'avancement pendant le
    parcours (pas de « X sur Y prêtes » en plus). Un parcours long est découpé en parties
    (partsOf) : leurs noms remplacent « Étape 2 sur 7 », la partie en cours dit où on en est
    dans elle, et toucher une partie y mène. */
function guideView(p: ProjectType, i: number, steps: GuideStep[]): string {
  const n = steps.length, step = steps[i]!;
  const body = p.studio === "brand" && step.part ? PanelBrand(p, step.part) : panelOf(p);
  const last = i === n - 1;
  const parts = partsOf(steps);
  const where = parts.length
    ? `<ol class="guide-parts">${parts.map((pt) => {
        const state = i >= pt.first + pt.count ? "done" : i >= pt.first ? "now" : "";
        const count = state === "now" && pt.count > 1 ? ` <small>${i - pt.first + 1}/${pt.count}</small>` : "";
        return `<li><button class="${state}" data-act="guide-go" data-i="${pt.first}"${state === "now" ? ' aria-current="step"' : ""}>${esc(pt.name)}${count}</button></li>`;
      }).join("")}</ol>`
    : `<span>Étape ${i + 1} sur ${n}</span>`;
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
