import { PALETTES } from "../lib/palettes";
import { studioThumbnail } from "../lib/cards";
import { Side } from "./side";
import { state, esc } from "../state";

/** Idées de départ écrites par nous, présentées comme telles : pas de « communauté » ni de
    résultats obtenus tant qu'aucune vraie utilisatrice n'a partagé son projet (retour de test
    du 30 octobre 2026 : trop de texte, et des chiffres qui ressemblaient à des témoignages). */
export interface InspirationItem {
  id: string;
  studio: "brand" | "event" | "beauty" | "money" | "tech";
  title: string;
  palette: keyof typeof PALETTES;
  desc: string;
  templatePrompt: string;
  studioLabel: string;
}

export const INSPIRATIONS: InspirationItem[] = [
  {
    id: "cire-et-sable",
    studio: "brand",
    title: "Une marque de bougies",
    palette: "rose-or",
    studioLabel: "Brand Studio",
    desc: "Bougies en cire végétale, douces et à prix abordable.",
    templatePrompt: "Créer une marque de bougies artisanales en cire de soja naturelle, élégante et chaleureuse, pour femmes de 20 à 35 ans.",
  },
  {
    id: "anniversaire-rose-gold",
    studio: "event",
    title: "Mes 25 ans",
    palette: "rose-argent",
    studioLabel: "Event Studio",
    desc: "Une soirée pour 30 amies, avec invitation et réponses en ligne.",
    templatePrompt: "Organiser une soirée d'anniversaire chic et intime pour 25 ans avec 30 amies, cocktail dinatoire et ambiance rose poudré et argent.",
  },
  {
    id: "dot-amina-yao",
    studio: "event",
    title: "Une dot",
    palette: "bordeaux",
    studioLabel: "Cérémonie",
    desc: "Le pagne de la famille, les cotisations et qui fait quoi.",
    templatePrompt: "Organiser une cérémonie de dot traditionnelle complète avec pagne officiel pour les deux familles, gestion des cotisations et rôles.",
  },
  {
    id: "routine-eclat-anti-taches",
    studio: "beauty",
    title: "Une routine éclat",
    palette: "sauge",
    studioLabel: "Beauty Studio",
    desc: "Matin et soir en 15 minutes, avec des produits à petit prix.",
    templatePrompt: "Créer une routine quotidienne soin visage pour peau noire mixte à grasse avec hyperpigmentation et taches, budget accessible.",
  },
  {
    id: "cv-assistante",
    studio: "tech",
    title: "Mon CV et ma lettre",
    palette: "rose-or",
    studioLabel: "Carrière Studio",
    desc: "Pour un poste d'assistante administrative, à partir de ton parcours.",
    templatePrompt: "Je postule comme assistante administrative dans une entreprise à Cotonou. Prépare mon CV et ma lettre de motivation à partir de mon parcours.",
  },
  {
    id: "entretien-vendeuse",
    studio: "tech",
    title: "Préparer un entretien",
    palette: "sauge",
    studioLabel: "Carrière Studio",
    desc: "Les questions probables et un planning de révision jusqu'au jour J.",
    templatePrompt: "J'ai un entretien pour un poste de conseillère de vente en boutique à Cotonou. Aide-moi à préparer les questions et à réviser.",
  },
  {
    id: "challenge-million-epargne",
    studio: "money",
    title: "Épargner 1 000 000 FCFA",
    palette: "sauge",
    studioLabel: "Money Studio",
    desc: "Un défi sur 10 mois, avec des paliers à cocher.",
    templatePrompt: "Gérer mon argent pour épargner 1 000 000 FCFA sur 10 mois avec un salaire ou des rentrées régulières, challenge progressif.",
  },
  {
    id: "delices-dafrique-traiteur",
    studio: "money",
    title: "Mon activité traiteur",
    palette: "rose-or",
    studioLabel: "Money Studio",
    desc: "Le coût d'une barquette et le bon prix de vente.",
    templatePrompt: "Calculer la rentabilité et le seuil de rentabilité pour mon activité traiteur de plats à emporter le midi.",
  },
];

export function Inspirations(filter = "all"): string {
  const items = filter === "all" ? INSPIRATIONS : INSPIRATIONS.filter(it => {
    if (filter === "event") return it.studio === "event";
    if (filter === "brand") return it.studio === "brand";
    if (filter === "beauty") return it.studio === "beauty";
    if (filter === "money") return it.studio === "money";
    if (filter === "tech") return it.studio === "tech";
    return true;
  });

  return `<div class="shell">${Side("inspirations")}<main class="main">
    <button class="btn ghost sm back-nav-btn" data-act="go-back" data-back-to="dashboard" style="margin-bottom:14px;display:inline-flex;align-items:center;gap:6px;font-size:13px">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>
      Retour
    </button>
    <div class="topline">
      <div>
        <h1 class="hi">Des idées pour commencer</h1>
      </div>
      <button class="btn sm" data-go="create">+ Créer mon projet</button>
    </div>

    <div class="filter-tabs" style="display:flex;gap:8px;margin:22px 0 26px;flex-wrap:wrap">
      <button class="chip ${filter === "all" ? "on" : ""}" data-insp-filter="all">Tout</button>
      <button class="chip ${filter === "brand" ? "on" : ""}" data-insp-filter="brand">Marques</button>
      <button class="chip ${filter === "event" ? "on" : ""}" data-insp-filter="event">Fêtes</button>
      <button class="chip ${filter === "beauty" ? "on" : ""}" data-insp-filter="beauty">Beauté</button>
      <button class="chip ${filter === "tech" ? "on" : ""}" data-insp-filter="tech">Carrière</button>
      <button class="chip ${filter === "money" ? "on" : ""}" data-insp-filter="money">Argent</button>
    </div>

    <div class="grid3" style="gap:20px">
      ${items.map(it => {
        const pal = PALETTES[it.palette];
        return `
          <div class="card insp-card" style="display:flex;flex-direction:column;gap:12px;padding:18px;border-radius:18px;border:1px solid var(--trait);background:var(--fond-carte)">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
              <span class="pill" style="font-size:11.5px;display:flex;align-items:center;gap:6px">
                ${studioThumbnail(it.studio, 18, "50%")} <span>${esc(it.studioLabel)}</span>
              </span>
              <div class="pv-sw" style="display:flex;gap:3px" title="${esc(pal.name)}">
                ${pal.c.map(c => `<i style="background:${c};width:12px;height:12px;border-radius:50%;display:inline-block"></i>`).join("")}
              </div>
            </div>
            <div>
              <h3 style="font-size:19px;margin:0 0 4px;font-family:Fraunces,serif;color:var(--bois-fonce)">${esc(it.title)}</h3>
              <p style="font-size:13.5px;color:var(--gris);line-height:1.45;margin:0">${esc(it.desc)}</p>
            </div>
            <button class="btn sm" data-use-template="${esc(it.templatePrompt)}" data-template-studio="${it.studio}" style="width:100%;text-align:center">Partir de cette idée</button>
          </div>
        `;
      }).join("")}
    </div>
  </main></div>`;
}
