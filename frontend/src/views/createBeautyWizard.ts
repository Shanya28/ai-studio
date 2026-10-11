import type { DraftState } from "../types";
import {
  BEAUTY_TYPES, beautyModulesFor,
  SKIN_TYPES, HAIR_TYPES, NAIL_SHAPE_OPTIONS, BEAUTY_OBJECTIFS, BEAUTY_FOCUS_OPTIONS, SKIN_TIME_OPTIONS, HAIR_TIME_OPTIONS, BEAUTY_BUDGET_CHIPS, fcfa,
} from "../lib/palettes";
import { state, esc, $ } from "../state";
import { Side } from "./side";
import { runGeneration } from "./create";
import { photoPick } from "../lib/photo";

/**
 * Onboarding Beauty en étapes, séparé de Create() (Event/Brand gardent l'écran actuel
 * inchangé). Chaque étape a toujours une réponse valide ("je ne sais pas" / "tu décides
 * pour moi") : jamais de validation bloquante. "je ne sais pas" laisse le champ structuré à
 * null sans marquer beautyDelegated (le modèle déduira du texte libre de l'étape récap) ;
 * "tu décides pour moi" laisse aussi le champ à null mais marque beautyDelegated (le modèle
 * choisit librement une direction cohérente). Voir backend/src/ai/prompts/beauty.ts, profile().
 *
 * Les étapes ne sont pas une suite fixe : "Peau" et "Cheveux" ne s'affichent que si la
 * catégorie correspondante a été choisie à l'étape "Focus" (une utilisatrice qui ne veut
 * travailler que ses lèvres n'a pas à répondre à une question sur son type de peau).
 */
const STEP_TITLES: Record<string, string> = {
  direction: "Direction", focus: "Focus", peau: "Peau", cheveux: "Cheveux", ongles: "Ongles",
  objectifs: "Objectifs", temps: "Temps", budget: "Budget", recap: "Récap",
};

export function stepsFor(focus: string[]): string[] {
  const s = ["direction", "focus"];
  if (focus.includes("peau")) s.push("peau");
  if (focus.includes("cheveux")) s.push("cheveux");
  // "Ongles" : la forme de ses ongles et, surtout, ce qu'elle imagine en texte libre. Sans
  // cette étape, le nail art n'est qu'une proposition dans ses couleurs (Pinterest) ; avec,
  // le premier concept EST son envie (voir backend/src/ai/prompts/beauty.ts, looks).
  if (focus.includes("ongles")) s.push("ongles");
  // BEAUTY_OBJECTIFS est une liste fermée de teint/peau (alignée sur les regex
  // TACHE_OBJ/ACNE_OBJ côté backend) : elle n'a rien à proposer à une utilisatrice qui n'a
  // pas coché "Peau" au Focus, donc l'étape ne s'affiche que dans ce cas. Les autres
  // catégories (dents, corps...) passent par la suggestion de texte libre du récap.
  if (focus.includes("peau")) s.push("objectifs");
  s.push("temps", "budget", "recap");
  return s;
}

function progressBar(steps: string[], index: number): string {
  return `<div class="wiz-progress">${steps.map((key, i) => `<span class="wiz-step ${i < index ? "done" : i === index ? "on" : ""}">${String(i + 1).padStart(2, "0")} · ${STEP_TITLES[key]}</span>`).join("")}</div>`;
}

function nav(canContinue: boolean, continueLabel = "Continuer"): string {
  return `<div class="row2" style="margin-top:26px">
    <button class="chip" data-act="beauty-wizard-back">‹ Retour</button>
    <button class="btn" data-act="beauty-wizard-next" ${canContinue ? "" : "disabled"}>${continueLabel} →</button>
  </div>`;
}

/** Grille de choix uniques pour un champ du draft (peau, cheveux, temps, budget), avec les
    deux options "je ne sais pas" et "tu décides pour moi" toujours présentes à la fin. */
function choiceField(field: keyof DraftState, options: { id: string; label: string }[], delegatedLabel = "Laisse-moi choisir"): string {
  const cur = (state.draft as any)[field] as string | null;
  const delegated = state.draft.beautyDelegated.includes(field as string);
  const btn = (value: string, label: string, on: boolean) =>
    `<button class="type ${on ? "on" : ""}" data-wiz="${field}" data-wiz-value="${esc(value)}">${esc(label)}</button>`;
  return `<div class="types">
    ${options.map(o => btn(o.id, o.label, cur === o.id)).join("")}
    ${btn("je-ne-sais-pas", "Je ne sais pas", cur === null && !delegated)}
    ${btn("tu-decides", delegatedLabel, cur === null && delegated)}
  </div>`;
}

export function BeautyWizard(): string {
  const d = state.draft;
  const steps = stepsFor(d.beautyFocus);
  const index = Math.min(Math.max(d.beautyStep, 0), steps.length - 1);
  const key = steps[index]!;

  if (key === "direction") {
    return shell(steps, index, `
      <h1 class="hi">Sur quoi veux-tu travailler ?</h1><p class="sub">Conseil et organisation beauté, pas de diagnostic médical.</p>
      <div class="types" style="margin-top:20px">${BEAUTY_TYPES.map(t => `<button class="type ${d.type === t.id ? "on" : ""}" data-type="${t.id}">
        <b>${t.label}</b><small>${t.hint}</small></button>`).join("")}</div>
      ${nav(Boolean(d.type))}`);
  }

  if (key === "focus") {
    return shell(steps, index, `
      <h1 class="hi">Plus précisément, sur quoi ?</h1><p class="sub">Choisis une ou plusieurs catégories : seules celles-ci seront construites.</p>
      <div class="chips" style="margin-top:20px">${BEAUTY_FOCUS_OPTIONS.map(o => `<button class="chip ${d.beautyFocus.includes(o.id) ? "on" : ""}" data-wiz-multi-field="beautyFocus" data-wiz-multi-value="${o.id}">${esc(o.label)}</button>`).join("")}</div>
      ${nav(d.beautyFocus.length > 0)}`);
  }

  if (key === "peau") return shell(steps, index, `
    <h1 class="hi">Parlons de ta peau</h1><p class="sub">Quel est ton type de peau ?</p>
    ${choiceField("peauChoisie", SKIN_TYPES.map(s => ({ id: s, label: s })))}
    <p class="sub" style="margin-top:14px;font-size:13px">Beauty Studio fournit des recommandations générales de soins et ne remplace pas l'avis d'un professionnel.</p>
    ${nav(true)}`);

  if (key === "cheveux") return shell(steps, index, `
    <h1 class="hi">Parlons de tes cheveux</h1><p class="sub">Quel est ton type de cheveux ?</p>
    ${choiceField("cheveuxType", HAIR_TYPES.map(s => ({ id: s, label: s })))}
    ${nav(true)}`);

  if (key === "ongles") return shell(steps, index, `
    <h1 class="hi">Parlons de tes ongles</h1><p class="sub">Le nail art est photographié sur des ongles comme les tiens.</p>
    <div class="field"><label>Leur forme aujourd'hui</label>${choiceField("onglesForme", NAIL_SHAPE_OPTIONS)}</div>
    <div class="field"><label for="f-ongles-envie">Ce que tu imagines <small style="color:var(--gris);font-weight:400">(facultatif)</small></label>
      <textarea id="f-ongles-envie" rows="3" maxlength="300" placeholder="Ex : un style soleil doré, quelque chose de discret avec une touche bordeaux, comme sur ma photo Pinterest...">${esc(d.onglesEnvie)}</textarea>
      <p class="sub" style="margin-top:8px;font-size:13px">Si tu décris une envie, le premier concept la réalise telle quelle. Sinon je propose, du plus discret au plus affirmé.</p></div>
    <div class="field"><label>Une photo de ta main <small style="color:var(--gris);font-weight:400">(facultatif)</small></label>
      ${photoPick(d.onglesPhoto, "draft")}
      <p class="sub" style="margin-top:8px;font-size:13px">Avec ta photo, le nail art est peint sur tes ongles à toi plutôt que sur des mains d'illustration. Elle reste dans ton projet, elle n'apparaît sur aucune page publique.</p></div>
    ${nav(true)}`);

  if (key === "objectifs") {
    const cur = d.objectifsChoisis ?? [];
    const delegated = d.beautyDelegated.includes("objectifsChoisis");
    return shell(steps, index, `
      <h1 class="hi">Qu'est-ce que tu veux améliorer ?</h1><p class="sub">Choisis un ou plusieurs objectifs, ou laisse-moi décider.</p>
      <div class="chips" style="margin-top:20px">
        ${BEAUTY_OBJECTIFS.map(o => `<button class="chip ${cur.includes(o) ? "on" : ""}" data-wiz-multi-field="objectifsChoisis" data-wiz-multi-value="${esc(o)}">${esc(o)}</button>`).join("")}
      </div>
      <div class="types" style="margin-top:14px">
        <button class="type ${!cur.length && !delegated ? "on" : ""}" data-wiz="objectifsChoisis" data-wiz-value="je-ne-sais-pas">Je ne sais pas</button>
        <button class="type ${!cur.length && delegated ? "on" : ""}" data-wiz="objectifsChoisis" data-wiz-value="tu-decides">Laisse-moi choisir</button>
      </div>
      ${nav(true)}`);
  }

  if (key === "temps") return shell(steps, index, `
    <h1 class="hi">Combien de temps as-tu réellement ?</h1><p class="sub">La routine s'adapte vraiment à ce temps, ce n'est pas juste indicatif.</p>
    <div class="field"><label>Le matin</label>${choiceField("tempsMatin", SKIN_TIME_OPTIONS)}</div>
    <div class="field"><label>Le soir</label>${choiceField("tempsSoir", SKIN_TIME_OPTIONS)}</div>
    ${d.beautyFocus.includes("cheveux") ? `<div class="field"><label>Pour tes cheveux, par semaine</label>${choiceField("tempsCheveux", HAIR_TIME_OPTIONS)}</div>` : ""}
    ${nav(true)}`);

  if (key === "budget") return shell(steps, index, `
    <h1 class="hi">Quel budget veux-tu y consacrer ?</h1><p class="sub">Le catalogue s'ajuste à ton budget, avec les vrais prix constatés sur le marché.</p>
    <div class="types" style="margin-top:20px">
      ${BEAUTY_BUDGET_CHIPS.map(v => `<button class="type ${d.budget === v ? "on" : ""}" data-wiz="budget" data-wiz-value="${v}">${fcfa(v)}</button>`).join("")}
    </div>
    <div class="field"><label for="f-budget-custom">Ou un montant précis</label>
      <input class="inp" id="f-budget-custom" type="number" min="0" step="500" value="${d.budget}"></div>
    ${nav(true)}`);

  // recap
  const suggestChips: string[] = [];
  // Peau/cheveux ont déjà leur étape dédiée quand ils sont dans le focus (voir stepsFor) ;
  // hors focus, profile.peau/cheveux restent nécessaires en interne (buildProfileSchema) mais
  // ne s'affichent jamais à l'utilisatrice (voir subtitleOf, panels/beauty.ts, project.ts) :
  // les lui suggérer ici recréerait le mélange catégories déjà corrigé ailleurs.
  // Lèvres/dents/corps/bien-être n'ont pas d'étape structurée dédiée (contrairement à
  // peau/cheveux) : si l'une d'elles est choisie au Focus, on invite explicitement à préciser
  // en texte libre, sinon le modèle n'a que le focus et invente des objectifs génériques
  // (souvent peau, par habitude) au lieu de rester sur la catégorie réellement choisie.
  // "Ongles & maquillage" a son étape pour les ongles, la suggestion reste utile pour le
  // maquillage.
  for (const o of BEAUTY_FOCUS_OPTIONS) {
    if (o.id === "peau" || o.id === "cheveux") continue;
    if (d.beautyFocus.includes(o.id)) suggestChips.push(`décris ce que tu veux pour ${o.label.toLowerCase()}`);
  }
  return shell(steps, index, `
    <h1 class="hi">Presque prêt</h1><p class="sub">Un mot de plus si tu veux préciser quelque chose, sinon on y va.</p>
    <div class="field"><label for="f-title">Nom du projet <small style="color:var(--gris);font-weight:400">(facultatif)</small></label>
      <input class="inp" id="f-title" value="${esc(d.title)}" placeholder="Je peux en choisir un"></div>
    <div class="field"><label for="brief">Un mot de plus <small style="color:var(--gris);font-weight:400">(facultatif)</small></label>
      <textarea id="brief" rows="3" placeholder="Ex : j'ai souvent des rougeurs, mes cheveux cassent facilement...">${esc(d.text)}</textarea>
      ${suggestChips.length ? `<div class="chips">${suggestChips.map(c => `<button class="chip" data-add="${esc(c)}">${esc(c)}</button>`).join("")}</div>` : ""}</div>
    <div class="row2" style="margin-top:26px">
      <button class="chip" data-act="beauty-wizard-back">‹ Retour</button>
      <button class="btn" id="go-generate">Créer ma routine</button>
    </div>`);
}

function shell(steps: string[], index: number, body: string): string {
  const modules = beautyModulesFor(state.draft.beautyFocus);
  const kit = `<div class="kit-panel">
      <p class="kit-title">Ton Beauty Studio</p>
      <div class="kit-tiles">${modules.map(([, l]) => `<div class="kit-tile"><small>${esc(l)}</small></div>`).join("")}</div>
      <p class="kit-note">Conçu sur-mesure, harmonieux et entièrement personnalisable.</p>
    </div>`;
  return `<div class="shell">${Side("create")}<main class="main">
    <button class="btn ghost sm back-nav-btn" data-act="go-back" data-back-to="dashboard" style="margin-bottom:14px;display:inline-flex;align-items:center;gap:6px;font-size:13px">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>
      Retour à l'accueil
    </button>
    <div class="wizard">
    ${progressBar(steps, index)}
    ${body}
    ${kit}
  </div></main></div>`;
}

export async function submitCreateBeauty(): Promise<void> {
  const d = state.draft;
  d.text = ($("#brief") as HTMLTextAreaElement | null)?.value ?? d.text;
  d.title = ($("#f-title") as HTMLInputElement | null)?.value ?? d.title;
  if (d.text.trim().length < 10) d.text = "Construis-moi un plan beauté réaliste à partir de mon profil.";
  const beautyDelegated = [...d.beautyDelegated];
  // Si l'étape Peau/Cheveux n'a jamais été affichée (catégorie hors focus), le schéma a
  // quand même besoin d'une valeur en interne : autant que ce soit explicitement "le modèle
  // choisit" plutôt qu'un cas non couvert.
  if (!d.beautyFocus.includes("peau") && !beautyDelegated.includes("peauChoisie")) beautyDelegated.push("peauChoisie");
  if (!d.beautyFocus.includes("cheveux") && !beautyDelegated.includes("cheveuxType")) beautyDelegated.push("cheveuxType");

  const overrides: Record<string, unknown> = { studio: "beauty", type: d.type, budget: d.budget, beautyFocus: d.beautyFocus };
  if (d.title.trim()) overrides.title = d.title.trim();
  if (d.styleDNA) overrides.styleDNA = d.styleDNA;
  if (d.peauChoisie) overrides.peauChoisie = d.peauChoisie;
  if (d.cheveuxType) overrides.cheveuxType = d.cheveuxType;
  if (d.objectifsChoisis?.length) overrides.objectifsChoisis = d.objectifsChoisis;
  if (d.tempsMatin) overrides.tempsMatin = d.tempsMatin;
  if (d.tempsSoir) overrides.tempsSoir = d.tempsSoir;
  if (d.tempsCheveux) overrides.tempsCheveux = d.tempsCheveux;
  if (d.beautyFocus.includes("ongles")) {
    if (d.onglesForme) overrides.onglesForme = d.onglesForme;
    if (d.onglesEnvie.trim()) overrides.onglesEnvie = d.onglesEnvie.trim();
    if (d.onglesPhoto) overrides.onglesPhoto = d.onglesPhoto;
  }
  if (beautyDelegated.length) overrides.beautyDelegated = beautyDelegated;
  return runGeneration(d.text, overrides);
}
