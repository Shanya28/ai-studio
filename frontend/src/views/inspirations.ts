import { PALETTES } from "../lib/palettes";
import { studioThumbnail } from "../lib/cards";
import { Side } from "./side";
import { state, esc } from "../state";

export interface InspirationItem {
  id: string;
  studio: "brand" | "event" | "beauty" | "money" | "tech";
  title: string;
  category: string;
  palette: keyof typeof PALETTES;
  desc: string;
  highlights: string[];
  templatePrompt: string;
  studioLabel: string;
}

export const INSPIRATIONS: InspirationItem[] = [
  {
    id: "cire-et-sable",
    studio: "brand",
    title: "Cire & Sable",
    category: "Déco & Bougies",
    palette: "rose-or",
    studioLabel: "Brand Studio",
    desc: "Une marque de bougies artisanales en cire végétale pour les femmes qui aiment les intérieurs raffinés sans payer le prix du luxe.",
    highlights: ["Marge unitaire : 64%", "3 déclinaisons de packaging", "Stratégie Instagram & TikTok"],
    templatePrompt: "Créer une marque de bougies artisanales en cire de soja naturelle, élégante et chaleureuse, pour femmes de 20 à 35 ans.",
  },
  {
    id: "anniversaire-rose-gold",
    studio: "event",
    title: "Cocktail Privé 25 Ans",
    category: "Soirée & Fête",
    palette: "rose-argent",
    studioLabel: "Event Studio",
    desc: "Un anniversaire intimiste pour 30 amies proches : cartons d'invitation avec RSVP en ligne, cocktails signatures et playlist lounge.",
    highlights: ["30 invitées confirmées", "Lien RSVP WhatsApp prêt", "Budget 180 000 FCFA optimisé"],
    templatePrompt: "Organiser une soirée d'anniversaire chic et intime pour 25 ans avec 30 amies, cocktail dinatoire et ambiance rose poudré et argent.",
  },
  {
    id: "dot-amina-yao",
    studio: "event",
    title: "Dot d'Amina & Yao",
    category: "Cérémonie Traditionnelle",
    palette: "bordeaux",
    studioLabel: "Cérémonie",
    desc: "Une dot traditionnelle complète avec 8 pièces de pagne officiel, enveloppes par temps de la journée, et répartition des rôles pour la famille.",
    highlights: ["8 pièces de pagne Vlisco", "Planning cadencé par temps", "Trésorerie MoMo des cotisations"],
    templatePrompt: "Organiser une cérémonie de dot traditionnelle complète avec pagne officiel pour les deux familles, gestion des cotisations et rôles.",
  },
  {
    id: "routine-eclat-anti-taches",
    studio: "beauty",
    title: "Routine Éclat & Anti-taches",
    category: "Soin de la Peau",
    palette: "sauge",
    studioLabel: "Beauty Studio",
    desc: "Un rituel matin et soir de 15 minutes pour estomper les taches d'hyperpigmentation et illuminer le teint sans agresser la peau.",
    highlights: ["Teint unifié en 6 semaines", "Produits accessibles sous 25 000 FCFA", "Gestes sans hydroquinone"],
    templatePrompt: "Créer une routine quotidienne soin visage pour peau noire mixte à grasse avec hyperpigmentation et taches, budget accessible.",
  },
  {
    id: "challenge-million-epargne",
    studio: "money",
    title: "Cap sur 1 000 000 FCFA",
    category: "Épargne & Sécurité",
    palette: "sauge",
    studioLabel: "Money Studio",
    desc: "Un challenge d'épargne progressif sur 10 mois avec coussin de sécurité pour démarrer sereinement l'année.",
    highlights: ["100 000 FCFA / mois mis de côté", "Paliers à cocher chaque semaine", "Coussin d'urgence de 3 mois"],
    templatePrompt: "Gérer mon argent pour épargner 1 000 000 FCFA sur 10 mois avec un salaire ou des rentrées régulières, challenge progressif.",
  },
  {
    id: "delices-dafrique-traiteur",
    studio: "money",
    title: "Rentabilité Délices & Saveurs",
    category: "Micro-Business Traiteur",
    palette: "rose-or",
    studioLabel: "Money Studio",
    desc: "Calcul précis du coût unitaire des barquettes traiteur, fixation du prix de vente rentable et identification du point mort.",
    highlights: ["Coût de revient : 1 650 FCFA", "Prix conseillé : 3 500 FCFA", "Point mort : 52 barquettes/mois"],
    templatePrompt: "Calculer la rentabilité et le seuil de rentabilité pour mon activité traiteur de plats à emporter le midi.",
  },
];

export function Inspirations(filter = "all"): string {
  const items = filter === "all" ? INSPIRATIONS : INSPIRATIONS.filter(it => {
    if (filter === "event") return it.studio === "event";
    if (filter === "brand") return it.studio === "brand";
    if (filter === "beauty") return it.studio === "beauty";
    if (filter === "money") return it.studio === "money";
    return true;
  });

  return `<div class="shell">${Side("inspirations")}<main class="main">
    <button class="btn ghost sm back-nav-btn" data-act="go-back" data-back-to="dashboard" style="margin-bottom:14px;display:inline-flex;align-items:center;gap:6px;font-size:13px">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>
      Retour
    </button>
    <div class="topline">
      <div>
        <h1 class="hi">Inspirations de la communauté</h1>
        <p class="sub">Découvre ce que d'autres créatrices ont imaginé et utilise leurs projets comme tremplin pour le tien.</p>
      </div>
      <button class="btn sm" data-go="create">+ Créer mon projet</button>
    </div>

    <div class="filter-tabs" style="display:flex;gap:8px;margin:22px 0 26px;flex-wrap:wrap">
      <button class="chip ${filter === "all" ? "on" : ""}" data-insp-filter="all">Tous les projets</button>
      <button class="chip ${filter === "money" ? "on" : ""}" data-insp-filter="money">Argent & Business</button>
      <button class="chip ${filter === "brand" ? "on" : ""}" data-insp-filter="brand">Marques & Boutiques</button>
      <button class="chip ${filter === "event" ? "on" : ""}" data-insp-filter="event">Événements & Cérémonies</button>
      <button class="chip ${filter === "beauty" ? "on" : ""}" data-insp-filter="beauty">Beauté & Soins</button>
    </div>

    <div class="grid3" style="gap:20px">
      ${items.map(it => {
        const pal = PALETTES[it.palette];
        return `
          <div class="card insp-card" style="display:flex;flex-direction:column;justify-content:space-between;padding:22px;border-radius:18px;border:1px solid var(--trait);background:var(--fond-carte)">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
                <span class="pill" style="font-size:11.5px;display:flex;align-items:center;gap:6px">
                  ${studioThumbnail(it.studio, 18, "50%")} <span>${esc(it.studioLabel)}</span>
                </span>
                <span class="note" style="font-size:12px">${esc(it.category)}</span>
              </div>

              <h3 style="font-size:20px;margin:0 0 8px;font-family:Fraunces,serif;color:var(--bois-fonce)">${esc(it.title)}</h3>
              <p style="font-size:14px;color:var(--gris);line-height:1.5;margin:0 0 16px">${esc(it.desc)}</p>

              <div style="background:var(--fond-carte-subtil);border-radius:12px;padding:12px;margin-bottom:16px">
                <span class="note" style="display:block;margin-bottom:6px;font-weight:600">Points clés obtenus :</span>
                <ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.5;color:var(--encre)">
                  ${it.highlights.map(h => `<li>${esc(h)}</li>`).join("")}
                </ul>
              </div>
            </div>

            <div>
              <div style="display:flex;align-items:center;gap:6px;margin-bottom:14px">
                <div class="pv-sw" style="display:flex;gap:3px">
                  ${pal.c.map(c => `<i style="background:${c};width:14px;height:14px;border-radius:50%;display:inline-block"></i>`).join("")}
                </div>
                <small style="color:var(--gris);font-size:11px">${esc(pal.name)}</small>
              </div>

              <button class="btn sm" data-use-template="${esc(it.templatePrompt)}" style="width:100%;text-align:center">
                S'inspirer de cette création
              </button>
            </div>
          </div>
        `;
      }).join("")}
    </div>
  </main></div>`;
}
