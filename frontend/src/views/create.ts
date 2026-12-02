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
    loadPricingConfig();
    return `<div class="shell">${Side("create")}<main class="main">
      <button class="btn ghost sm back-nav-btn" data-act="go-back" data-back-to="dashboard" style="margin-bottom:14px;display:inline-flex;align-items:center;gap:6px;font-size:13px">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>
        Retour
      </button>

      <div style="max-width:880px;margin:0 auto">
        <div style="margin-bottom:24px">
          <h1 style="font-family:Fraunces,serif;font-size:clamp(24px,5.5vw,34px);color:var(--encre);margin:0 0 6px;line-height:1.2">
            Que veux-tu créer ?
          </h1>
          <p style="font-size:14.5px;color:var(--gris);margin:0;line-height:1.5">
            Choisis un studio, puis décris ton idée en une phrase. <a href="#/inspirations" data-go="inspirations" style="color:var(--bois-fonce);font-weight:600">Des idées pour commencer</a>
          </p>
        </div>

        <div class="studios-lookbook-grid" style="display:grid;grid-template-columns:repeat(auto-fit, minmax(270px, 1fr));gap:18px">
          ${STUDIOS.map(x => {
            const info = ATELIER_DETAILS[x.id] || { name: x.name, tagline: x.desc, badge: "Atelier", highlights: [] };
            // Pendant le lancement tout est offert (backend LAUNCH_FREE_UNTIL) : « Gratuit » sur
            // trois cartes seulement laissait croire que Brand et Event étaient payants.
            const badge = state.pricingConfig?.launchFree ? "Offert au lancement" : info.badge;
            return `
            <div class="card studio-lookbook-card" data-studio="${x.id}" role="button" tabindex="0" style="padding:0;border-radius:20px;overflow:hidden;cursor:pointer;border:1px solid var(--trait);background:var(--fond-carte);box-shadow:0 4px 16px rgba(58,42,45,0.06);transition:transform .2s ease,box-shadow .2s ease,border-color .2s ease;display:flex;flex-direction:column">
              <div style="height:140px;width:100%;position:relative;overflow:hidden;background:var(--fond-carte-subtil)">
                <img src="${UI_PHOTO[x.id as keyof typeof UI_PHOTO] || UI_PHOTO.event}" alt="${esc(info.name)}" style="width:100%;height:100%;object-fit:cover;display:block">
                <div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(0,0,0,0.02) 0%, rgba(43,31,34,0.48) 100%)"></div>
                <span class="pill" style="position:absolute;top:12px;left:12px;background:rgba(255,255,255,0.92);backdrop-filter:blur(6px);color:var(--bois-fonce);font-weight:600;font-size:11px;padding:3px 10px;border-radius:20px;box-shadow:0 2px 6px rgba(0,0,0,0.1)">
                  ${esc(badge)}
                </span>
              </div>

              <div style="padding:18px 20px 20px;flex:1;display:flex;flex-direction:column;gap:8px">
                <h3 style="font-family:Fraunces,serif;font-size:20px;color:var(--encre);margin:0">
                  ${esc(info.name)}
                </h3>
                <div style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 12px">
                  ${info.highlights.map(h => `<span style="font-size:11px;color:var(--bois-fonce);background:rgba(185,131,122,0.1);padding:3px 8px;border-radius:8px;font-weight:500">• ${esc(h)}</span>`).join("")}
                </div>

                <div style="margin-top:auto;display:flex;align-items:center;justify-content:space-between;padding-top:12px;border-top:1px solid var(--trait)">
                  <span style="font-size:13px;font-weight:600;color:var(--bois-fonce)">Commencer</span>
                  <span style="width:28px;height:28px;border-radius:50%;background:var(--blush);color:var(--bois-fonce);display:grid;place-items:center;font-size:14px;font-weight:700">→</span>
                </div>
              </div>
            </div>`;
          }).join("")}
        </div>
      </div>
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

  // 2. LE CARNET D'ATELIER (EXPRESSION LIBRE & CALME SANS SÉLECTEURS FORCÉS)
  return `<div class="shell">${Side("create")}<main class="main">
    <button class="btn ghost sm back-nav-btn" data-act="go-back" data-back-to="dashboard" style="margin-bottom:14px;display:inline-flex;align-items:center;gap:6px;font-size:13px">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>
      Retour
    </button>

    <div style="max-width:680px;margin:0 auto">
      <button class="btn ghost sm" data-act="back-studio" style="margin-bottom:18px;display:inline-flex;align-items:center;gap:6px;font-size:12.5px;border-radius:18px">
        ← Choisir un autre atelier
      </button>

      <!-- En-tête de l'Atelier -->
      <div class="card" style="padding:18px 20px;border-radius:18px;margin-bottom:18px;display:flex;align-items:center;gap:16px;background:var(--fond-carte-subtil);border:1px solid var(--trait)">
        ${studioThumbnail(d.studio, 54, "50%")}
        <div style="flex:1;min-width:0">
          <span class="pill" style="font-size:10.5px;padding:2px 8px;font-weight:600;margin-bottom:4px;display:inline-block">Atelier de création</span>
          <h2 style="font-family:Fraunces,serif;font-size:21px;color:var(--encre);margin:0 0 2px">
            ${esc(info.name)}
          </h2>
          <p style="font-size:12.5px;color:var(--gris);margin:0">
            ${esc(info.tagline)}
          </p>
        </div>
      </div>

      <!-- Le Carnet d'Expression Libre (Zéro questionnaire ni sélecteurs forcés) -->
      <div class="card" style="padding:22px 20px;border-radius:20px;border:1px solid var(--trait)">
        <div style="margin-bottom:16px">
          <label for="brief" style="font-family:Fraunces,serif;font-size:17.5px;color:var(--encre);display:block;margin-bottom:4px">
            Raconte ton projet
          </label>
          <p style="font-size:13px;color:var(--gris);margin:0;line-height:1.45">
            Écris ce que tu as en tête : l'ambiance, le nombre d'invités, le budget, la date. Plus tu donnes de détails, plus ton projet sera juste.
          </p>
        </div>

        <textarea id="brief" rows="6" class="inp" style="width:100%;padding:14px 16px;font-size:14.5px;line-height:1.6;border-radius:14px;resize:vertical;min-height:140px;box-sizing:border-box;border:1.5px solid var(--trait);background:var(--fond-carte)" placeholder="${esc(info.placeholder)}">${esc(d.text)}</textarea>

        <!-- Champs optionnels essentiels (Directs & discrets) -->
        <div style="margin-top:20px;display:flex;flex-direction:column;gap:14px">
          <div>
            <label for="f-title" style="font-size:12.5px;color:var(--gris);display:block;margin-bottom:4px">
              ${d.studio === "brand" ? "Nom de la marque" : d.studio === "money" ? "Titre ou activité" : "Nom du projet"} <small style="font-weight:400">(facultatif)</small>
            </label>
            <input class="inp" id="f-title" value="${esc(d.title)}" placeholder="${d.studio === "brand" ? "Si tu en as un en tête (sinon l'Atelier t'en proposera trois)" : "Donne un titre ou laisse l'Atelier en trouver un"}">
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

        <!-- Bouton de Création -->
        <div style="margin-top:24px">
          <button class="btn" id="go-generate" style="width:100%;padding:15px;font-size:15.5px;font-weight:600;border-radius:24px;justify-content:center;box-shadow:0 4px 16px rgba(185,131,122,0.3)">
            Créer mon projet →
          </button>
          <p style="text-align:center;font-size:12px;color:var(--gris);margin:10px 0 0">
            Chaque détail pourra être modifié, ajusté et personnalisé à tout moment.
          </p>
        </div>
      </div>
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
  if (text.length < 8) return toast("Décris ton idée en une phrase au moins");
  state.draft = { ...state.draft, studio: null, type: null, text };
  if (!authToken()) {
    state.authNext = "create";
    toast("Crée ton compte en 30 secondes pour voir ton projet prendre vie");
    return go("auth");
  }
  return runGeneration(text, {});
}
