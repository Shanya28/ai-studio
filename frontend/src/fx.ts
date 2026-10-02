import type { Project } from "./types";
import { api, ApiError } from "./lib/api";
import { TEMPLATES } from "./lib/cards";
import { state, esc, toast, renderFn, replaceProject } from "./state";

/* ---------- ACTIONS IA, DANS LES MODULES ---------- */
/* Chaque action interroge le serveur : soit une opération déterministe (/ops), soit une nouvelle
   génération du module concerné (/regenerate). Jamais de donnée fabriquée localement. */
export const cycle = <T,>(arr: T[], cur: T): T => arr[(arr.indexOf(cur) + 1) % arr.length]!;

interface FxResult { project: Project; text?: string; }
interface FxDef { l: string; run(p: Project): Promise<FxResult>; }

function regenFx(label: string, moduleName: string, text: string): FxDef {
  return {
    l: label, async run(p) {
      const project = await api<Project>(`/projects/${p.id}/regenerate`, { method: "POST", body: { module: moduleName } });
      return { project, text };
    },
  };
}
function opsFx(label: string, ops: unknown[] | ((p: Project) => unknown[]), text: string): FxDef {
  return {
    l: label, async run(p) {
      const project = await api<Project>(`/projects/${p.id}/ops`, { method: "POST", body: { ops: typeof ops === "function" ? ops(p) : ops } });
      return { project, text };
    },
  };
}

export const FX: Record<string, FxDef> = {
  /* ----- Event ----- */
  "theme-shift": regenFx("Autre direction", "theme", "Nouvelle direction proposée."),
  "mood-shuffle": regenFx("Recomposer", "mood", "Nouveau moodboard."),
  "inv-template": opsFx("Autre gabarit", p => [{ op: "setInvitationTemplate", value: cycle(TEMPLATES, (p.modules.invitation || {}).template || "arche") }], "Gabarit changé."),
  "inv-regen": regenFx("Autre texte", "invitation", "Nouveau texte d'invitation."),
  "budget-optimize": regenFx("Autre répartition", "budgetSplit", "Répartition recalculée."),
  "budget-cut": opsFx("Réduire de 20 %", p => [{ op: "setBudget", value: Math.max(0, Math.round((p.budget || 0) * .8 / 500) * 500) }], "Enveloppe réduite de 20 %."),
  "shop-eco": regenFx("Autre liste", "shopping", "Liste de courses renouvelée."),
  "food-eco": regenFx("Autre menu", "food", "Menu renouvelé."),
  "sched-tight": regenFx("Autre déroulé", "schedule", "Nouveau déroulé."),
  "play-again": regenFx("Autre playlist", "playlist", "Nouvelle playlist."),
  "acts-new": regenFx("Autres idées", "activities", "Nouvelles activités."),
  "msg-again": regenFx("Autres messages", "messages", "Messages renouvelés."),
  "check-again": regenFx("Autre checklist", "checklist", "Checklist renouvelée."),
  /* Cérémonie : les chiffres saisis par elle (cotisations, prix du pagne, attributions) restent. */
  "temps-again": regenFx("Autre répartition", "temps", "Temps, enveloppes et déroulés recalculés."),
  "pagne-again": regenFx("Autre pagne", "pagne", "Nouveau pagne proposé."),
  "cotis-again": regenFx("Autres messages", "cotisations", "Messages à la famille renouvelés."),
  "roles-again": regenFx("Autres rôles", "roles", "Rôles renouvelés, attributions gardées pour les mêmes noms."),

  /* ----- Brand ----- */
  "brand-premium": opsFx("Monter en gamme", [{ op: "scalePrices", factor: 1.3 }], "Prix remontés de 30 %."),
  "brand-access": opsFx("Rendre accessible", [{ op: "scalePrices", factor: .75 }], "Prix baissés de 25 %."),
  "brand-names": regenFx("Autres noms", "names", "Nouvelles propositions de noms."),
  "brand-logo": opsFx("Autre concept", p => [{ op: "setLogo", value: cycle(["wordmark", "monogramme", "embleme"], (p.modules.visual || {}).logo || "wordmark") }], "Logo changé."),
  "brand-captions": regenFx("Autres légendes", "social", "Contenu Instagram renouvelé."),
  "brand-launch": regenFx("Autre plan", "launch", "Plan de lancement renouvelé."),

  /* ----- Beauty ----- */
  "beauty-short": opsFx("Routine plus courte", [{ op: "trimRoutine", value: 3 }], "Routine ramenée à trois étapes."),
  "beauty-full": regenFx("Routine complète", "routine", "Routine régénérée."),
  "beauty-style": {
    l: "Autre style", async run(p) {
      await api(`/projects/${p.id}/regenerate`, { method: "POST", body: { module: "profile" } });
      const project = await api<Project>(`/projects/${p.id}/regenerate`, { method: "POST", body: { module: "looks" } });
      return { project, text: "Nouveau style proposé." };
    },
  },
  "beauty-nails": regenFx("Autres concepts", "looks", "Nouveaux looks et ongles."),
  "beauty-eco": regenFx("Version économique", "shopping", "Sélection produits renouvelée."),
  "beauty-getready": regenFx("Autre plan", "getready", "Plan de préparation renouvelé."),
  "beauty-hair": regenFx("Autre plan cheveux", "hairCare", "Plan cheveux renouvelé."),
  "beauty-lips": regenFx("Autre soin lèvres", "lipsCare", "Soin lèvres renouvelé."),
  "beauty-oral": regenFx("Autre routine dentaire", "oralCare", "Routine dentaire renouvelée."),
  "beauty-body": regenFx("Autre soin corps", "bodyCare", "Soin corps renouvelé."),
  "beauty-selfcare": regenFx("Autres rituels", "selfCare", "Rituels bien-être renouvelés."),

  /* ----- Carrière (clé « tech ») ----- */
  "tech-skills": regenFx("Revoir les compétences", "skills", "Compétences revues, planning recalculé."),
  "tech-questions": regenFx("Autres questions", "questions", "Nouvelles questions."),
  "tech-exercises": regenFx("Autres exercices", "exercises", "Nouveaux exercices."),
  "tech-askback": regenFx("Autres questions", "askBack", "Nouvelles questions à poser."),
  "tech-jourj": regenFx("Autre checklist", "jourj", "Checklist renouvelée."),
  "tech-story": regenFx("Réécrire", "story", "Étude de cas réécrite."),
  "tech-pitch": regenFx("Autre version", "pitch", "Nouvelle version orale."),
  "tech-linkedin": regenFx("Autre post", "linkedin", "Nouveau post."),
  "tech-cv": regenFx("Réécrire le CV", "cv", "CV réécrit."),
  "tech-lettre": regenFx("Réécrire la lettre", "lettre", "Lettre réécrite."),
};

export async function runFx(p: Project | undefined, id: string): Promise<void> {
  const fx = FX[id]; if (!fx || state.fxBusy || !p) return;
  state.fxBusy = id; renderFn();
  try {
    const { project, text } = await fx.run(p);
    replaceProject(project);
    state.flash = { id, text: text || "Mis à jour." };
  } catch (err: any) {
    toast(err instanceof ApiError && err.status === 402 ? "Débloque ce projet pour continuer" : err.message || "Une erreur est survenue");
  } finally {
    state.fxBusy = null; renderFn();
  }
}

/** En-tête de module : le titre, la note, et les actions IA du module. */
export function cardHead(title: string, note?: string, ids?: string[]): string {
  ids = ids || [];
  const acts = ids.filter(i => FX[i]).map(i => `<button class="fx" data-fx="${i}" ${state.fxBusy ? "disabled" : ""}>✦ ${state.fxBusy === i ? "…" : FX[i]!.l}</button>`).join("");
  const flash = state.flash && ids.includes(state.flash.id) ? `<div class="fx-note">${esc(state.flash.text)}</div>` : "";
  return `<div class="card-head"><div><h3>${title}</h3>${note ? `<p class="note">${note}</p>` : ""}</div>
    ${acts ? `<div class="fx-row">${acts}</div>` : ""}</div>${flash}`;
}
