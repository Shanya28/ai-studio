import { studioIcon } from "./cards";
import { esc, state } from "../state";
import type { StudioId } from "../types";

export interface StudioDetail {
  id: StudioId;
  name: string;
  tagline: string;
  badge: string;
  accentColor: string;
  bgColor: string;
  description: string;
  features: string[];
  examples: string[];
  ctaLabel: string;
}

export const STUDIO_DETAILS: Record<StudioId, StudioDetail> = {
  event: {
    id: "event",
    name: "Event Studio",
    tagline: "Événements & Cérémonies",
    badge: "Réceptions & Fêtes",
    accentColor: "#B9837A",
    bgColor: "#FFF0ED",
    description: "Organise tes moments précieux de A à Z. Que ce soit un anniversaire intime, un grand gala, une fête de fiançailles ou une cérémonie traditionnelle (dot, mariage, baptême).",
    features: [
      "Moodboard visuel IA complet dans les tons de ta palette de couleurs",
      "Page d'invitation avec RSVP en ligne à partager sur WhatsApp",
      "Calcul automatique du budget par poste en FCFA et rétroplanning",
      "Module Cérémonies : organisation des temps forts, pagnes, enveloppes et cotisations",
    ],
    examples: [
      "Anniversaire chic 20 personnes",
      "Cérémonie de dot traditionnelle",
      "Dîner intime romantique",
      "Baptême familial festif",
    ],
    ctaLabel: "Créer un événement",
  },
  brand: {
    id: "brand",
    name: "Brand Studio",
    tagline: "Marque & Identité",
    badge: "Commerce & Vente",
    accentColor: "#8E4A8E",
    bgColor: "#F5EFF5",
    description: "Donne vie à ton entreprise ou marque de produits (mode, cosmétiques, bijoux, food, digital). L'Atelier pose ton positionnement, crée tes visuels et prépare ton lancement.",
    features: [
      "Nom de marque évocateur, positionnement stratégique et storytelling",
      "Concepts de logos et palette de couleurs élégante",
      "Visuels de packaging et photos produits générées par IA",
      "Page Link-in-Bio personnalisée avec lien WhatsApp et plan de lancement Instagram",
    ],
    examples: [
      "Marque de maroquinerie ou accessoires",
      "Gamme de soins capillaires ou cosmétiques",
      "Pâtisserie artisanale & traiteur",
      "Boutique de prêt-à-porter en ligne",
    ],
    ctaLabel: "Créer ma marque",
  },
  beauty: {
    id: "beauty",
    name: "Beauty Studio",
    tagline: "Beauté & Routines",
    badge: "Soins & Looks",
    accentColor: "#E57373",
    bgColor: "#FFF5F5",
    description: "Révèle ton éclat naturel avec des routines de soins adaptées à ton type de peau et tes cheveux, et des inspirations visuelles photoréalistes pour tes looks et manucures.",
    features: [
      "Routines soin visage matin et soir adaptées à ton climat et ton temps",
      "Soins capillaires personnalisés (cheveux crépus 4C, bouclés, locks ou défrisés)",
      "Inspirations Nail Art sur-mesure à partir de tes envies ou de ta propre main",
      "Shopping list de produits vérifiés avec prix indicatifs en FCFA",
    ],
    examples: [
      "Routine anti-taches et teint éclatant",
      "Look mariée raffiné et nail art doré",
      "Routine de pousse pour cheveux crépus",
      "Soin hydratant lèvres et corps",
    ],
    ctaLabel: "Créer ma routine beauté",
  },
  money: {
    id: "money",
    name: "Money Studio",
    tagline: "Finances & Budget",
    badge: "Gestion & Épargne",
    accentColor: "#2E7D32",
    bgColor: "#F1F8E9",
    description: "Pilote ton argent en toute sérénité sans culpabilisation. Équilibre ton budget mensuel, analyse la rentabilité de ton micro-business ou atteins tes objectifs d'épargne.",
    features: [
      "Mon Budget Mensuel : méthode 50/30/20 et répartition en enveloppes MoMo / Cash",
      "Rentabilité Business : calcul de marge unitaire, prix conseillé et seuil de rentabilité",
      "Challenge Épargne : étapes concrètes vers ton objectif et coussin de sécurité",
      "Conseils financiers pragmatiques adaptés au coût de la vie ouest-africaine",
    ],
    examples: [
      "Budget salaire 150 000 FCFA",
      "Rentabilité d'une activité de vente de robes",
      "Constitution d'un fonds d'urgence de 500 000 FCFA",
      "Gestion des enveloppes dépenses courantes",
    ],
    ctaLabel: "Gérer mes finances",
  },
  tech: {
    id: "tech",
    name: "Carrière Studio",
    tagline: "Carrière & Ambition",
    badge: "Emploi & Recrutement",
    accentColor: "#3F51B5",
    bgColor: "#E8EAF6",
    description: "Booste ton évolution professionnelle dans tous les secteurs (commerce, santé, finance, éducation, tech). Valorise ton parcours réel et prépare tes entretiens avec assurance.",
    features: [
      "CV professionnel moderne et complet exportable en Word / PDF",
      "Lettre de motivation percutante et sur-mesure",
      "Préparation d'entretien : questions probables, simulations et planning de révision",
      "Étude de cas & pitch de 2 minutes chronométré pour briller en entretien",
    ],
    examples: [
      "CV Responsable de magasin ou Commerciale",
      "Préparation entretien Cadre bancaire ou Médical",
      "Pitch de projet et présentation d'étude de cas",
      "Candidature spontanée pour un poste convoité",
    ],
    ctaLabel: "Propulser ma carrière",
  },
};

export function StudioInfoModal(studioId: StudioId | null): string {
  if (!studioId) return "";
  const info = STUDIO_DETAILS[studioId];
  if (!info) return "";

  return `
  <div class="modal-backdrop studio-info-backdrop" id="studio-info-overlay" style="position:fixed;inset:0;background:rgba(43,31,34,0.55);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);z-index:999;display:flex;align-items:flex-end;justify-content:center;animation:fadeIn .2s ease-out">
    <div class="modal-sheet studio-info-sheet" style="background:var(--fond);border-radius:24px 24px 0 0;max-width:540px;width:100%;max-height:88vh;overflow-y:auto;box-shadow:0 -10px 40px rgba(0,0,0,0.2);border-top:1px solid var(--trait);padding:24px 20px calc(24px + env(safe-area-inset-bottom, 0px));position:relative;animation:slideUp .25s ease-out">
      
      <!-- Barre d'accroche mobile (drag handle) -->
      <div style="width:38px;height:4px;border-radius:2px;background:var(--trait);margin:0 auto 16px"></div>

      <!-- Bouton Fermer -->
      <button class="studio-info-close-btn" data-act="close-studio-info" style="position:absolute;top:18px;right:18px;width:32px;height:32px;border-radius:50%;background:rgba(58,42,45,0.06);display:grid;place-items:center;color:var(--encre);cursor:pointer;border:none" aria-label="Fermer">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
      </button>

      <!-- En-tête Studio -->
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:16px">
        <div style="width:48px;height:48px;border-radius:14px;background:${info.bgColor};color:${info.accentColor};display:grid;place-items:center;flex-shrink:0">
          ${studioIcon(info.id)}
        </div>
        <div style="flex:1;min-width:0">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:2px">
            <h2 style="font-family:Fraunces,serif;font-size:20px;color:var(--encre);margin:0">${esc(info.name)}</h2>
            <span class="pill" style="font-size:10px;padding:2px 8px;background:${info.bgColor};color:${info.accentColor};font-weight:600">${esc(info.badge)}</span>
          </div>
          <p style="font-size:13px;color:var(--gris);margin:0">${esc(info.tagline)}</p>
        </div>
      </div>

      <!-- Description principale -->
      <p style="font-size:14.5px;line-height:1.55;color:var(--encre);margin:0 0 18px;background:var(--fond-carte);padding:14px 16px;border-radius:14px;border:1px solid var(--trait)">
        ${esc(info.description)}
      </p>

      <!-- Ce que tu reçois -->
      <div style="margin-bottom:18px">
        <b style="font-size:12.5px;letter-spacing:0.4px;color:var(--bois-fonce);text-transform:uppercase;display:block;margin-bottom:10px">Ce que tu reçois dans ce studio :</b>
        <div style="display:flex;flex-direction:column;gap:8px">
          ${info.features.map(f => `
            <div style="display:flex;align-items:flex-start;gap:10px;font-size:13.5px;color:var(--encre);line-height:1.4">
              <span style="color:${info.accentColor};font-weight:700;line-height:1.2">✓</span>
              <span>${esc(f)}</span>
            </div>
          `).join("")}
        </div>
      </div>

      <!-- Exemples de projets (cliquables pour lancer l'idée) -->
      <div style="margin-bottom:22px">
        <b style="font-size:12.5px;letter-spacing:0.4px;color:var(--bois-fonce);text-transform:uppercase;display:block;margin-bottom:10px">Exemples de projets créés :</b>
        <div style="display:flex;flex-wrap:wrap;gap:6px">
          ${info.examples.map(ex => `
            <button data-act="start-studio" data-studio="${info.id}" data-example="${esc(ex)}" style="font-size:12px;background:var(--fond-carte);border:1px solid var(--trait);padding:5px 11px;border-radius:20px;color:var(--gris);cursor:pointer;display:inline-flex;align-items:center;gap:4px;transition:border-color .15s,color .15s" title="Lancer cette idée">
              <span>${esc(ex)}</span>
              <span style="font-size:10px;color:var(--bois)">+</span>
            </button>
          `).join("")}
        </div>
      </div>

      <!-- Boutons d'action -->
      <div style="display:flex;flex-direction:column;gap:8px">
        <button class="btn" data-act="start-studio" data-studio="${info.id}" style="width:100%;padding:14px;font-size:15px;font-weight:600;border-radius:20px;box-shadow:0 4px 14px rgba(58,42,45,0.2);justify-content:center">
          ${esc(info.ctaLabel)} →
        </button>
        <button class="btn ghost sm" data-act="close-studio-info" style="width:100%;justify-content:center;border-radius:20px">
          Fermer
        </button>
      </div>

    </div>
  </div>`;
}
