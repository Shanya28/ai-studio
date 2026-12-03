import { apiStream, authToken, userFriendlyMessage, ApiError } from "../lib/api";
import type { Project, StreamEvent } from "../types";
import { STUDIOS, STUDIO_COPY, EVENT_TYPES, BRAND_TYPES, BEAUTY_TYPES, TECH_TYPES, TECH_COPY, MONEY_TYPES, MONEY_COPY, moneyModulesFor, STUDY_TIME_OPTIONS, GEN_MODULES, techModulesFor, eventModulesFor, DNA_STYLES, DNA_PALETTE, PALETTES, CEREMONY_TYPES, CEREMONY_TEMPS_OPTIONS, DEFAULT_CEREMONY_TEMPS, CEREMONY_COPY, isCeremonyType, priceFcfa } from "../lib/palettes";
import { paletteUiPhoto, uiPhoto, UI_PHOTO, studioThumbnail } from "../lib/cards";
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

export const ATELIER_DETAILS: Record<string, {
  name: string;
  tagline: string;
  badge: string;
  highlights: string[];
  placeholder: string;
}> = {
  event: {
    name: "Événements & Cérémonies",
    tagline: "Anniversaire, dot, mariage, baptême : l'invitation, le budget, les courses et le déroulé.",
    badge: "Fêtes",
    highlights: ["Invitation et réponses", "Budget par poste", "Pagne et cotisations", "Déroulé de la journée"],
    placeholder: "Ex : J'organise la dot traditionnelle de ma sœur en décembre à Cotonou avec 120 invités. Une ambiance chaleureuse, des pagnes bordeaux et or, un déroulé soigné et les cotisations par MoMo...",
  },
  brand: {
    name: "Marque & Identité",
    tagline: "Décris ton idée : nom, logo, couleurs, prix de ta collection, packaging et une boutique à partager.",
    badge: "Le plus complet",
    highlights: ["Noms et slogans", "Logo et couleurs", "Prix de ta collection", "Boutique à partager"],
    placeholder: "Ex : Je lance une marque de maroquinerie haut de gamme en cuir et tissu noble africain. Des tons chocolat et or champagne, un monogramme chic et une première collection de sacs...",
  },
  beauty: {
    name: "Beauté & Soins",
    tagline: "Une routine pour ta peau et tes cheveux, des looks et du nail art, avec les produits et leurs prix.",
    badge: "Gratuit",
    highlights: ["Routine matin et soir", "Soins des cheveux", "Liste d'achats avec prix", "Nail art sur ta main"],
    placeholder: "Ex : J'ai une peau mixte à imperfections et des cheveux crépus 4C. Je souhaite une routine naturelle et rapide de 10 min par jour, avec des soins hydratants et du nail art sobre...",
  },
  money: {
    name: "Finances & Business",
    tagline: "Ton budget du mois, la rentabilité de ton commerce ou un défi d'épargne, calculés pour toi.",
    badge: "Gratuit",
    highlights: ["Budget 50/30/20", "Marge et seuil de rentabilité", "Enveloppes MoMo et cash", "Défi d'épargne"],
    placeholder: "Ex : J'ai un revenu mensuel de 250 000 FCFA et je veux structurer mon budget avec la règle 50/30/20, me constituer un fonds de sécurité et calculer la marge de mon commerce...",
  },
  tech: {
    name: "Carrière & Ambition",
    tagline: "Ton CV et ta lettre, ou la préparation d'un entretien, pour tous les métiers.",
    badge: "Gratuit",
    highlights: ["CV en PDF ou Word", "Lettre de motivation", "Questions d'entretien", "Planning de révision"],
    placeholder: "Ex : Je postule comme assistante de direction bilingue dans un cabinet international. J'ai 3 ans d'expérience en gestion administrative et je prépare un entretien d'embauche...",
  },
};

/* ---------- ONBOARDING ---------- */
export function Create(): string {
  const d = state.draft;

  // 1. ÉCRAN D'ACCUEIL : LE LOOKBOOK DES 5 ATELIERS (ZÉRO SÉLECTEUR)
  if (!d.studio) {
    /* Studios (2 décembre 2026, « surchargé ») : une photo, un nom, une ligne. Plus d'étiquette
       « Offert au lancement », de liste de points ni de ligne « Commencer » : toute la carte s'ouvre. */
    const LIST: [id: keyof typeof UI_PHOTO, name: string, line: string][] = [
      ["brand", "Marque", "Nom, prix, boutique"],
      ["event", "Événement", "Thème, budget, invitation"],
      ["beauty", "Beauté", "Routine, nail art, produits"],
      ["money", "Finances", "Budget, rentabilité, épargne"],
      ["tech", "Carrière", "CV, lettre, entretien"],
    ];
    return `<div class="shell">${Side("create")}<main class="main st-page">
      <h1 class="st-title">Que veux-tu créer ?</h1>
      <div class="st-grid">
        ${LIST.map(([id, name, line]) => `<button class="studio-lookbook-card st-card" data-studio="${id}">
          <img src="${UI_PHOTO[id]}" alt="" loading="lazy">
          <span class="st-txt"><b>${name}</b><small>${line}</small></span>
        </button>`).join("")}
      </div>
      <p class="st-ideas"><a href="#/inspirations" data-go="inspirations">Des idées pour commencer</a></p>
    </main></div>`;
  }

  // Si l'utilisatrice demande spécifiquement le diagnostic Beauté pas-à-pas
  if (d.studio === "beauty" && (d as any).beautyWizardMode) {
    return BeautyWizard();
  }

  const info = ATELIER_DETAILS[d.studio] || {
    name: STUDIOS.find(s => s.id === d.studio)?.name || "Atelier",
    tagline: "Conception sur-mesure de ton projet.",
    badge: "Atelier",
    highlights: [],
    placeholder: "Décris ton projet avec tes mots...",
  };

  // 2. L'ÉCRAN D'UN STUDIO (2 décembre 2026, allégé) : un seul retour, la photo du studio avec son
  // nom, puis le champ. Plus d'étiquette « Atelier de création » ni de long texte d'explication.
  const SHORT: Record<string, [name: string, hint: string]> = {
    brand: ["Marque", "Ce que tu vends, à qui, ton style."],
    event: ["Événement", "L'ambiance, le nombre d'invités, le budget, la date."],
    beauty: ["Beauté", "Ta peau ou tes cheveux, ce que tu veux changer, ton budget."],
    money: ["Finances", "Ton revenu, tes dépenses, ton objectif."],
    tech: ["Carrière", "Le poste visé, ton parcours, ce qui t'inquiète."],
  };
  const [shortName, hint] = SHORT[d.studio] || [info.name, ""];
  return `<div class="shell">${Side("create")}<main class="main st-page st-one">
    <button class="st-back" data-act="back-studio"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>Studios</button>

    <div class="st-banner">
      <img src="${UI_PHOTO[d.studio as keyof typeof UI_PHOTO] || UI_PHOTO.event}" alt="">
      <h1>${esc(shortName)}</h1>
    </div>

      <div class="card st-form">
        <label for="brief" class="st-label">Raconte ton projet</label>
        ${hint ? `<p class="st-hint">${esc(hint)}</p>` : ""}

        <textarea id="brief" rows="6" class="inp" style="width:100%;padding:14px 16px;font-size:14.5px;line-height:1.6;border-radius:14px;resize:vertical;min-height:140px;box-sizing:border-box;border:1.5px solid var(--trait);background:var(--fond-carte)" placeholder="${esc(info.placeholder)}">${esc(d.text)}</textarea>

        <!-- Champs optionnels essentiels (Directs & discrets) -->
        <div style="margin-top:20px;display:flex;flex-direction:column;gap:14px">
          <div>
            <label for="f-title" style="font-size:12.5px;color:var(--gris);display:block;margin-bottom:4px">
              ${d.studio === "brand" ? "Nom de la marque" : d.studio === "money" ? "Titre ou activité" : "Nom du projet"} <small style="font-weight:400">(facultatif)</small>
            </label>
            <input class="inp" id="f-title" value="${esc(d.title)}" placeholder="${d.studio === "brand" ? "Si tu en as un (sinon Wura t'en propose trois)" : "Donne un titre ou laisse Wura en trouver un"}">
          </div>

          ${d.studio === "money" ? `
            <div>
              <label for="f-budget" style="font-size:12.5px;color:var(--gris);display:block;margin-bottom:4px">
                Montant estimé (revenu mensuel, objectif ou capital en FCFA) <small style="font-weight:400">(facultatif)</small>
              </label>
              <input class="inp" id="f-budget" type="number" value="${d.budget || ""}" placeholder="Ex : 200000" data-draft="budget">
            </div>
          ` : ""}

          ${d.studio === "event" ? `
            <div class="row2">
              <div>
                <label for="f-date" style="font-size:12.5px;color:var(--gris);display:block;margin-bottom:4px">Date prévue <small style="font-weight:400">(facultatif)</small></label>
                <input class="inp" id="f-date" type="date" value="${d.date}">
              </div>
              <div>
                <label for="f-place" style="font-size:12.5px;color:var(--gris);display:block;margin-bottom:4px">Ville ou lieu <small style="font-weight:400">(facultatif)</small></label>
                <input class="inp" id="f-place" value="${esc(d.place)}" placeholder="Ex : Cotonou, Chez moi...">
              </div>
            </div>
          ` : ""}

          ${d.studio === "tech" ? `
            <div class="row2">
              <div>
                <label for="f-tech-poste" style="font-size:12.5px;color:var(--gris);display:block;margin-bottom:4px">Poste visé <small style="font-weight:400">(facultatif)</small></label>
                <input class="inp" id="f-tech-poste" value="${esc(d.techPoste)}" placeholder="Ex : Assistante de direction...">
              </div>
              <div>
                <label for="f-tech-entreprise" style="font-size:12.5px;color:var(--gris);display:block;margin-bottom:4px">Entreprise <small style="font-weight:400">(facultatif)</small></label>
                <input class="inp" id="f-tech-entreprise" value="${esc(d.techEntreprise)}" placeholder="Si tu la connais">
              </div>
            </div>
          ` : ""}

          ${d.studio === "beauty" ? `
            <div style="padding:10px 14px;background:var(--fond-carte-subtil);border-radius:12px;border:1px dashed var(--trait);display:flex;align-items:center;justify-content:space-between;gap:10px">
              <span style="font-size:12.5px;color:var(--gris)">Tu préfères répondre à quelques questions, étape par étape ?</span>
              <button class="btn ghost sm" data-act="open-beauty-wizard" style="font-size:11.5px;flex-shrink:0;padding:4px 10px">Commencer</button>
            </div>
          ` : ""}
        </div>

        <button class="btn st-go" id="go-generate">Créer mon projet</button>
      </div>
  </main></div>`;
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
      // Message écrit pour elle (ex. génération en pause pour aujourd'hui) : tel quel.
      if (evt.type === "error") throw new Error(evt.pourUtilisatrice ? evt.message : userFriendlyMessage(evt.message));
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
    // Une ApiError porte déjà le bon texte (messageOf, lib/api.ts) : ne pas la retraduire.
    toast(err instanceof ApiError ? err.message : userFriendlyMessage(err));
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
  if (d.text.trim().length < 10) return toast("Écris une phrase un peu plus longue, par exemple « je lance ma marque de bijoux »");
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
  if (text.length < 10) return toast("Écris une phrase un peu plus longue, par exemple « je lance ma marque de bijoux »");
  state.draft = { ...state.draft, studio: null, type: null, text };
  if (!authToken()) {
    state.authNext = "create";
    toast("Crée ton compte en 30 secondes pour voir ton projet prendre vie");
    return go("auth");
  }
  return runGeneration(text, {});
}
