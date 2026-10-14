import { apiStream, authToken, userFriendlyMessage } from "../lib/api";
import type { Project, StreamEvent } from "../types";
import { STUDIOS, STUDIO_COPY, EVENT_TYPES, BRAND_TYPES, BEAUTY_TYPES, TECH_TYPES, TECH_COPY, MONEY_TYPES, MONEY_COPY, moneyModulesFor, STUDY_TIME_OPTIONS, GEN_MODULES, techModulesFor, eventModulesFor, DNA_STYLES, DNA_PALETTE, PALETTES, CEREMONY_TYPES, CEREMONY_TEMPS_OPTIONS, DEFAULT_CEREMONY_TEMPS, CEREMONY_COPY, isCeremonyType, priceFcfa } from "../lib/palettes";
import { paletteUiPhoto, uiPhoto } from "../lib/cards";
import { photoPick } from "../lib/photo";
import { state, esc, $, go, zonesOf, replaceProject, toast, renderFn, loadPricingConfig, resetDraft } from "../state";
import { Side } from "./side";
import { BeautyWizard } from "./createBeautyWizard";
import { playSparkle } from "../lib/sound";

function wizProgress(phase: 1 | 2 | 3): string {
  const labels = ["Studio", "Signature & Style", "Composition"];
  return `<div class="wiz-progress">${labels.map((l, i) => `<span class="wiz-step ${i + 1 < phase ? "done" : i + 1 === phase ? "on" : ""}">${String(i + 1).padStart(2, "0")} · ${l}</span>`).join("")}</div>`;
}

function dnaPreview(styleDNA: string | null): string {
  if (!styleDNA) return `<div class="dna-preview"><p class="note">Choisis un style ci-dessus pour voir un aperçu.</p></div>`;
  const pal = PALETTES[DNA_PALETTE[styleDNA]!];
  return `<div class="dna-preview on">
    <div class="dna-preview-visual">${uiPhoto(paletteUiPhoto(DNA_PALETTE[styleDNA]!), `Aperçu de la palette ${pal.name}`)}</div>
    <div class="dna-preview-meta"><b>${esc(styleDNA)}</b>
      <div class="pv-sw">${pal.c.map(x => `<i style="background:${x}"></i>`).join("")}</div>
      <span>${esc(pal.name)}</span></div></div>`;
}

/** Champs propres à Carrière Studio (clé « tech »), sous le texte libre. Entretien : ce qui
    fait le planning (date, temps par jour) et ce qui oriente les questions (poste, entreprise).
    Candidature : poste et entreprise, qui orientent le CV et la lettre. Étude de cas : la
    capture d'écran, que Gemini pose sur un écran pour la photo du projet. */
function techFields(): string {
  const d = state.draft;
  const posteField = `<div><label for="f-tech-poste">Poste visé</label><input class="inp" id="f-tech-poste" data-draft="techPoste" value="${esc(d.techPoste)}" placeholder="Assistante comptable, vendeuse, infirmière..."></div>`;
  const entrepriseField = `<div><label for="f-tech-entreprise">Entreprise <small style="color:var(--gris);font-weight:400">(facultatif)</small></label><input class="inp" id="f-tech-entreprise" data-draft="techEntreprise" value="${esc(d.techEntreprise)}" placeholder="Si tu la connais"></div>`;
  if (d.type === "candidature") return `
    <div class="row2">${posteField}${entrepriseField}</div>
    <p class="sub" style="margin-top:-4px;font-size:13px">Sans entreprise, la lettre reste valable pour toutes les structures du secteur.</p>`;
  if (d.type === "etude-de-cas") return `
    <div class="field"><label>Une capture d'écran de ton projet <small style="color:var(--gris);font-weight:400">(facultatif)</small></label>
      ${photoPick(d.techCapture, "draft", "techCapture")}
      <p class="sub" style="margin-top:8px;font-size:13px">Elle est posée telle quelle sur un écran d'ordinateur pour la photo de ton étude de cas. Sans elle, l'écran montre une interface neutre, jamais une fausse appli qui passerait pour la tienne.</p></div>`;
  return `
    <div class="row2">
      ${posteField}
      ${entrepriseField}
      <div><label for="f-date">Date de l'entretien <small style="color:var(--gris);font-weight:400">(facultatif)</small></label><input class="inp" id="f-date" data-draft="date" type="date" value="${esc(d.date)}"></div>
    </div>
    <div class="field"><label>Combien de temps peux-tu réviser par jour ?</label>
      <div class="chips">${STUDY_TIME_OPTIONS.map(o => `<button class="chip ${d.techTemps === o.id ? "on" : ""}" data-tech-temps="${o.id}">${o.label}</button>`).join("")}</div>
      <p class="sub" style="margin-top:8px;font-size:13px">Le planning est calculé jour par jour jusqu'à la veille de ton entretien, dans ce temps-là. Sans réponse, une heure par jour.</p></div>`;
}

/** Cérémonie : les temps qu'elle organise (chacun reçoit son déroulé et son enveloppe), et le
    prix, annoncé avant de générer plutôt que découvert après. */
function ceremonyFields(): string {
  const d = state.draft;
  const chosen = d.ceremonyTemps.length ? d.ceremonyTemps : DEFAULT_CEREMONY_TEMPS[d.type ?? ""] ?? [];
  return `
    <div class="field"><label>Les temps de la cérémonie</label>
      <div class="chips">${CEREMONY_TEMPS_OPTIONS.map(o => `<button class="chip ${chosen.includes(o.id) ? "on" : ""}" data-ctemps="${o.id}">${o.label}</button>`).join("")}</div>
      <p class="sub" style="margin-top:6px;font-size:13px">Chaque temps reçoit son déroulé et sa part du budget. Leurs dates se règlent ensuite, une par une, si elles ne tombent pas le même jour.</p></div>

    <div class="field" style="margin-top:14px"><label>Cadre du lieu de réception</label>
      <div class="chips">
        ${[
          ["cour_familiale", "Cour familiale"],
          ["salle_fetes", "Salle des fêtes"],
          ["plein_air", "Plein air / Jardin"],
          ["a_domicile", "À domicile"],
        ].map(([id, label]) => `<button class="chip ${d.eventFormatLieu === id ? "on" : ""}" data-format-lieu="${id}">${label}</button>`).join("")}
      </div>
      <p class="sub" style="margin-top:6px;font-size:13px">Aide à calibrer l'éclairage, la bâche, la sono et la logistique.</p></div>

    <div class="field" style="margin-top:14px">
      <label>Trésorière ou contact MoMo de la famille <small style="color:var(--gris);font-weight:400">(facultatif)</small></label>
      <div class="row2">
        <div><label for="f-tresorier-nom" style="font-size:12px;color:var(--gris)">Nom ou lien</label><input class="inp" id="f-tresorier-nom" data-draft="ceremonyTresorierNom" value="${esc(d.ceremonyTresorierNom || "")}" placeholder="Ex : Maman, Tantie Chantal"></div>
        <div><label for="f-tresorier-momo" style="font-size:12px;color:var(--gris)">Numéro MoMo</label><input class="inp" id="f-tresorier-momo" data-draft="ceremonyTresorierMomo" value="${esc(d.ceremonyTresorierMomo || "")}" placeholder="Ex : 97 XX XX XX"></div>
      </div>
      <p class="sub" style="margin-top:6px;font-size:13px">Ce numéro sera automatiquement mentionné dans les messages WhatsApp d'appel à cotisation et du pagne pour que les proches sachent où envoyer leur contribution.</p></div>`;
}

function ceremonyPriceNote(): string {
  loadPricingConfig();
  const price = state.pricingConfig?.ceremonyPrice;
  return `<p class="sub" style="margin-top:10px;font-size:13px">Une cérémonie se débloque à ${price ? priceFcfa(price) : "l'unité"} le projet, ou avec l'offre Créatrice. Tu vois le thème et le moodboard avant de payer.</p>`;
}

/* ---------- ONBOARDING ---------- */
export function Create(): string {
  const d = state.draft;
  if (!d.studio) return `<div class="shell">${Side("create")}<main class="main">
    <button class="btn ghost sm back-nav-btn" data-act="go-back" data-back-to="dashboard" style="margin-bottom:14px;display:inline-flex;align-items:center;gap:6px;font-size:13px">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>
      Retour
    </button>
    <div class="wizard">
    ${wizProgress(1)}
    <h1 class="hi">Dans quel studio ?</h1><p class="sub">Cinq ateliers d'artisanat et de gestion : pose tes envies, ton dossier complet prend vie.</p>
    <div class="studios-grid" style="margin-top:24px">${STUDIOS.map(x => `
      <button class="studio-card" data-studio="${x.id}"><span class="pill">Disponible</span>
        <h3>${x.name}</h3><p>${x.desc}</p><span class="tail">Commencer</span></button>`).join("")}</div>
  </div></main></div>`;
  if (d.studio === "beauty") return BeautyWizard();
  const tech = d.studio === "tech", money = d.studio === "money", ceremony = d.studio === "event" && isCeremonyType(d.type);
  const C = tech && d.type ? { ...STUDIO_COPY.tech, ...TECH_COPY[d.type] } : money && d.type ? { ...STUDIO_COPY.money, ...MONEY_COPY[d.type] } : ceremony ? { ...STUDIO_COPY.event, ...CEREMONY_COPY } : STUDIO_COPY[d.studio];
  const types = d.studio === "event" ? EVENT_TYPES : d.studio === "brand" ? BRAND_TYPES : tech ? TECH_TYPES : money ? MONEY_TYPES : BEAUTY_TYPES;
  const kit = tech ? techModulesFor(d.type) : money ? moneyModulesFor(d.type) : d.studio === "event" ? eventModulesFor(d.type) : GEN_MODULES[d.studio];
  const typeButton = (t: { id: string; label: string; hint: string }) => `<button class="type ${d.type === t.id ? "on" : ""}" data-type="${t.id}">
      <b>${t.label}</b><small>${t.hint}</small></button>`;
  return `<div class="shell">${Side("create")}<main class="main">
    <button class="btn ghost sm back-nav-btn" data-act="go-back" data-back-to="dashboard" style="margin-bottom:14px;display:inline-flex;align-items:center;gap:6px;font-size:13px">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>
      Retour
    </button>
    <div class="wizard">
    ${wizProgress(2)}
    <button class="chip" data-act="back-studio" style="margin-bottom:16px">‹ Changer de studio</button>
    <h1 class="hi">${C.h}</h1><p class="sub">${C.p}</p>

    <p class="wiz-sec">01 · Direction <small style="color:var(--gris);font-weight:400">(facultatif, l'Atelier s'adapte à tes envies)</small></p>
    ${d.studio === "event" ? `
      <div style="display:grid;gap:12px;margin-bottom:8px">
        <div class="card" style="padding:14px;background:var(--fond-carte)">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
            <b style="font-size:15px">Fêtes & Événements privés</b>
            <span class="pill" style="font-size:11px">1er projet offert</span>
          </div>
          <p class="note" style="margin:0 0 10px;font-size:12.5px">Anniversaire, soirée entre copines, dîner : ambiance, menu, invitation RSVP et musique.</p>
          <div class="types">${EVENT_TYPES.map(typeButton).join("")}</div>
        </div>
        <div class="card" style="padding:14px;background:var(--fond-gradient-mir);border-color:var(--bois)">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
            <b style="font-size:15px">Cérémonies familiales & traditionnelles</b>
            <span class="pill" style="font-size:11px;background:var(--champagne)">3 000 FCFA</span>
          </div>
          <p class="note" style="margin:0 0 10px;font-size:12.5px">Mariage, dot, baptême : pagne en pièces de 6 yards, déroulé par temps, cotisations MoMo et rôles.</p>
          <div class="types">${CEREMONY_TYPES.map(typeButton).join("")}</div>
        </div>
      </div>` : `<div class="types">${types.map(typeButton).join("")}</div>`}

    <p class="wiz-sec">02 · Signature & Style</p>
    <div class="kit-panel">
      <p class="kit-title">Ton ${esc(STUDIOS.find(s => s.id === d.studio)!.name)}</p>
      <div class="kit-tiles">${kit.map(([, l]) => `<div class="kit-tile"><small>${esc(l)}</small></div>`).join("")}</div>
      <p class="kit-note">Conçu sur-mesure, harmonieux et entièrement personnalisable.</p>
    </div>
    <div class="field">
      <label>Ton style, si tu en as un en tête <small style="color:var(--gris);font-weight:400">(facultatif)</small></label>
      <div class="chips dna-chips">${DNA_STYLES.map(s => `<button class="chip ${d.styleDNA === s ? "on" : ""}" data-dna="${s}">${s}</button>`).join("")}</div>
      ${dnaPreview(d.styleDNA)}
    </div>
    <div class="field" id="brief-zone">
      <label for="brief">${C.label}</label>
      <textarea id="brief" rows="4" placeholder="${C.ph}">${esc(d.text)}</textarea>
      <div class="chips">${C.chips.map(c => `<button class="chip" data-add="${esc(c)}">${esc(c)}</button>`).join("")}</div>
      <p class="sub" style="margin-top:16px;font-size:13px">${tech
        ? "Rien n'est inventé sur toi : seuls les chiffres et les expériences que tu écris ici apparaîtront. Ce qui manque, je te dis quoi ajouter."
        : "Les chiffres, les matières et l'ambiance sont analysés pour composer chaque détail sur-mesure."}</p>

      <p class="wiz-sec">03 · Projet</p>
      <div class="row2">
        <div><label for="f-title">${d.studio === "brand" ? "Nom de la marque" : d.studio === "money" ? "Titre ou activité" : "Nom du projet"} <small style="color:var(--gris);font-weight:400">(facultatif)</small></label>
          <input class="inp" id="f-title" value="${esc(d.title)}" placeholder="${d.studio === "brand" ? "Je peux en proposer trois" : d.studio === "money" ? "Ex : Mon budget 2026, Vente de sacs" : "Je peux en choisir un"}"></div>
        ${d.studio === "money" ? `<div><label for="f-budget">Montant estimé (revenu mensuel, objectif ou capital en FCFA) <small style="color:var(--gris);font-weight:400">(facultatif)</small></label>
          <input class="inp" id="f-budget" type="number" value="${d.budget || ""}" placeholder="Ex : 150000" data-draft="budget"></div>` : ""}
        ${d.studio === "event" ? `<div><label for="f-place">Lieu</label><input class="inp" id="f-place" value="${esc(d.place)}" placeholder="Chez moi, Cotonou"></div>
        <div><label for="f-date">Date</label><input class="inp" id="f-date" type="date" value="${d.date}"></div>
        <div><label for="f-time">Heure</label><input class="inp" id="f-time" type="time" value="${d.time}"></div>` : ""}</div>
      ${tech ? techFields() : ""}
      ${ceremony ? ceremonyFields() + ceremonyPriceNote() : ""}
      <button class="btn" id="go-generate" style="margin-top:18px">Créer mon projet</button></div>
  </div></main></div>`;
}

/* ---------- SÉQUENCE DE GÉNÉRATION ---------- */
/** Commune à submitCreate() (studio choisi dans l'assistant) et submitIdea() (idée seule,
    "Make it real" : le studio n'est pas imposé, c'est le modèle qui le lit dans le texte,
    via BriefSchema côté backend, exactement comme en mode maquette avec des mots-clés). */
export async function runGeneration(text: string, overrides: Record<string, unknown>): Promise<void> {
  state.genStatus = {}; state.briefReceived = false;
  go("generating");
  const result: { project: Project | null } = { project: null };
  try {
    await apiStream<StreamEvent>("/projects/stream", { body: { text, overrides } }, (evt) => {
      if (evt.type === "error") throw new Error(evt.message);
      if (evt.type === "project") { state.briefReceived = true; state.draft.studio = evt.project.studio; state.draft.type = evt.project.type; }
      if (evt.type === "module") state.genStatus[evt.name] = evt.project.failed.includes(evt.name) ? "failed" : "done";
      if (evt.type === "done") result.project = evt.project;
      renderFn();
    });
    const project = result.project;
    if (!project) throw new Error("La génération a échoué, réessaie");
    replaceProject(project); state.current = project.id;
    playSparkle();
    resetDraft();
    go("project", zonesOf(project)[0]![0]);
    toast(project.studio === "brand" ? "Marque structurée, à toi de choisir le nom"
      : project.studio === "beauty" ? "Ton espace beauté est prêt"
      : project.studio === "money" ? (project.type === "business" ? "Ton plan de rentabilité est prêt" : project.type === "savings" ? "Ton plan d'épargne est prêt" : "Ton budget est prêt")
      : project.ceremony ? (project.access?.unlocked ? "Ta cérémonie est prête" : "Ta cérémonie est prête, découvre-la avant de la débloquer")
      : project.studio === "tech" ? (project.type === "etude-de-cas" ? "Ton étude de cas est prête" : project.type === "candidature" ? "Ton CV et ta lettre sont prêts" : "Ta préparation est prête")
        : "Projet créé, ton lien d'invitation est prêt");
   } catch (err: any) {
    go(overrides.studio ? "create" : "dashboard");
    toast(userFriendlyMessage(err));
  }
}

export async function submitCreate(): Promise<void> {
  const d = state.draft;
  d.text = ($("#brief") as HTMLTextAreaElement).value;
  d.title = ($("#f-title") as HTMLInputElement).value;
  if (d.studio === "money") {
    const bInp = $("#f-budget") as HTMLInputElement | null;
    if (bInp && bInp.value) {
      const parsed = Number(bInp.value);
      if (isNaN(parsed) || parsed < 0) return toast("Renseigne un montant ou budget valide en FCFA");
      d.budget = parsed;
    }
  }
  if (d.studio === "event") {
    d.place = ($("#f-place") as HTMLInputElement | null)?.value || "";
    d.date = ($("#f-date") as HTMLInputElement | null)?.value || "";
    d.time = ($("#f-time") as HTMLInputElement | null)?.value || "18:00";
  }
  if (d.text.trim().length < 8) return toast("Décris ton projet en quelques mots (au moins une phrase) pour que l'Atelier puisse le concevoir");
  const overrides: Record<string, unknown> = {};
  if (d.studio) overrides.studio = d.studio;
  if (d.studio === "money" && d.budget) overrides.budget = d.budget;
  // Ne transmet le type que si l'utilisatrice l'a explicitement sélectionné dans l'interface.
  // Sinon, c'est l'IA (readBrief) qui déduit librement et intelligemment la catégorie à partir du texte.
  if (d.type) overrides.type = d.type;
  if (d.title.trim()) overrides.title = d.title.trim();
  if (d.styleDNA) overrides.styleDNA = d.styleDNA;
  if (d.studio === "event") {
    if (d.place.trim()) overrides.place = d.place.trim();
    if (d.date) overrides.date = d.date;
    if (d.time) overrides.time = d.time;
    if (d.eventFormatLieu) overrides.eventFormatLieu = d.eventFormatLieu;
    if (isCeremonyType(d.type)) {
      if (d.ceremonyTemps.length) overrides.ceremonyTemps = d.ceremonyTemps;
      const tn = ($("#f-tresorier-nom") as HTMLInputElement | null)?.value.trim();
      const tm = ($("#f-tresorier-momo") as HTMLInputElement | null)?.value.trim();
      if (tn) overrides.ceremonyTresorierNom = tn;
      if (tm) overrides.ceremonyTresorierMomo = tm;
    }
  }
  if (d.studio === "tech") {
    if (d.type === "etude-de-cas") {
      if (d.techCapture) overrides.techCapture = d.techCapture;
    } else {
      if (d.techPoste.trim()) overrides.techPoste = d.techPoste.trim();
      if (d.techEntreprise.trim()) overrides.techEntreprise = d.techEntreprise.trim();
      if (d.type === "entretien") {
        if (d.date) overrides.date = d.date;
        if (d.techTemps) overrides.techTemps = d.techTemps;
      }
    }
  }
  return runGeneration(d.text, overrides);
}

/** "Make it real" : une idée, aucun studio choisi à l'avance. Le dashboard porte le champ. */
export async function submitIdea(): Promise<void> {
  const ta = $("#mir-input") as HTMLTextAreaElement | null;
  const text = (ta?.value || "").trim();
  if (text.length < 8) return toast("Décris ton idée en au moins une phrase pour que l'Atelier puisse lui donner vie");
  state.draft = { ...state.draft, studio: null, type: null, text };
  if (!authToken()) {
    state.authNext = "create";
    toast("Crée ton compte en 30 secondes pour voir ton projet prendre vie");
    return go("auth");
  }
  return runGeneration(text, {});
}
