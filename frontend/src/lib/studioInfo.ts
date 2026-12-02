import { esc } from "../state";
import type { StudioId } from "../types";

/** Panneau d'un studio, ouvert en touchant sa photo sur la page d'accueil (2 décembre 2026) :
    la visiteuse voit ce qu'elle obtient avant qu'on lui demande un compte. Trois points
    concrets et vrais (ce que le code produit vraiment, voir CLAUDE.md), un bouton Commencer
    qui mène à l'inscription puis au studio (start-studio, events.ts). Pas de badge, pas de
    slogan, pas de promesse. */
export interface StudioDetail {
  name: string;
  points: [string, string, string];
}

export const STUDIO_DETAILS: Record<StudioId, StudioDetail> = {
  brand: {
    name: "Marque",
    points: [
      "Un nom et un slogan pour ta marque",
      "Les prix de ta collection, calculés en FCFA",
      "Des photos de packaging et une boutique à partager sur WhatsApp",
    ],
  },
  event: {
    name: "Événement",
    points: [
      "Le thème et l'ambiance, en photos dans tes couleurs",
      "Le budget réparti poste par poste, en FCFA",
      "Une invitation à partager, avec les réponses de tes invités",
    ],
  },
  beauty: {
    name: "Beauté",
    points: [
      "Une routine pour ta peau ou tes cheveux, matin et soir",
      "Des idées de nail art en photo, selon tes envies",
      "La liste des produits, avec des prix indicatifs en FCFA",
    ],
  },
  money: {
    name: "Finances",
    points: [
      "Ton budget du mois réparti, poste par poste",
      "Ce que rapporte vraiment ta petite activité",
      "Un plan d'épargne mois par mois vers ton objectif",
    ],
  },
  tech: {
    name: "Carrière",
    points: [
      "Ton CV et ta lettre, à partir de ce que tu as vraiment fait",
      "Les questions probables d'un entretien et un planning de révision",
      "Un pitch de deux minutes pour présenter un projet",
    ],
  },
};

export function StudioInfoModal(studioId: StudioId | null): string {
  if (!studioId) return "";
  const info = STUDIO_DETAILS[studioId];
  if (!info) return "";

  return `
  <div class="studio-info-backdrop" id="studio-info-overlay">
    <div class="studio-info-sheet" role="dialog" aria-modal="true" aria-labelledby="studio-info-title">
      <button class="studio-info-close" data-act="close-studio-info" aria-label="Fermer">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
      </button>
      <h2 id="studio-info-title">${esc(info.name)}</h2>
      <p class="studio-info-lead">Tu obtiens :</p>
      <ul>${info.points.map((pt) => `<li>${esc(pt)}</li>`).join("")}</ul>
      <button class="btn studio-info-go" data-act="start-studio" data-studio="${studioId}">Commencer</button>
    </div>
  </div>`;
}
