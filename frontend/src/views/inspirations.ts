import { PALETTES, typeLabel } from "../lib/palettes";
import { Side } from "./side";
import { esc } from "../state";

/** Idées de départ écrites par nous, présentées comme telles : pas de « communauté » ni de
    résultats obtenus tant qu'aucune vraie utilisatrice n'a partagé son projet (retour de test
    du 30 octobre 2026 : trop de texte, et des chiffres qui ressemblaient à des témoignages). */
interface InspirationItem {
  type: string;
  title: string;
  palette: keyof typeof PALETTES;
  desc: string;
  prompt: string;
}

const INSPIRATIONS: InspirationItem[] = [
  { type: "deco", title: "Une marque de bougies", palette: "rose-or", desc: "Bougies en cire végétale, douces et à prix abordable.",
    prompt: "Je veux créer une marque de bougies faites main en cire de soja, élégante et chaleureuse, pour des femmes de 20 à 35 ans, à prix abordable." },
  { type: "bijoux", title: "Des bijoux en perles", palette: "lavande", desc: "Colliers et bracelets faits main, en petite série.",
    prompt: "Je lance une marque de bijoux en perles faits main, colliers et bracelets en petite série, féminins et modernes, vendus sur Instagram à Cotonou." },
  { type: "mode", title: "Des sacs en wax", palette: "bordeaux", desc: "Des sacs du quotidien, solides et colorés.",
    prompt: "Je veux créer une marque de sacs en wax et en cuir pour tous les jours, solides et élégants, pour des femmes qui travaillent." },
  { type: "food", title: "Une pâtisserie à la maison", palette: "rose-argent", desc: "Gâteaux et coffrets sur commande.",
    prompt: "Je fais des gâteaux et des coffrets gourmands à la maison, sur commande, pour les anniversaires et les cadeaux. Je veux une marque douce et gourmande." },
  { type: "beaute", title: "Des soins au karité", palette: "sauge", desc: "Beurres et savons naturels pour la peau.",
    prompt: "Je veux lancer une marque de soins au karité, beurres et savons naturels fabriqués au Bénin, simple et rassurante, à petit prix." },
  { type: "digital", title: "Community manager", palette: "sauge", desc: "Une offre claire pour vendre ton service.",
    prompt: "Je propose de gérer les pages Instagram et WhatsApp de petites boutiques à Cotonou. Je veux une marque sérieuse et accessible, avec des offres claires." },
];

export function Inspirations(): string {
  return `<div class="shell">${Side("dashboard")}<main class="main">
    <button class="btn ghost sm back-nav-btn" data-act="go-back" data-back-to="dashboard" style="margin-bottom:14px;display:inline-flex;align-items:center;gap:6px;font-size:13px">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>
      Retour
    </button>
    <h1 class="hi" style="margin-bottom:22px">Des idées pour commencer</h1>
    <div class="grid3" style="gap:20px">
      ${INSPIRATIONS.map((it) => {
        const pal = PALETTES[it.palette];
        return `
          <div class="card insp-card" style="display:flex;flex-direction:column;gap:12px;padding:18px;border-radius:18px;border:1px solid var(--trait);background:var(--fond-carte)">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
              <span class="pill" style="font-size:11.5px">${esc(typeLabel(it.type))}</span>
              <div class="pv-sw" style="display:flex;gap:3px" title="${esc(pal.name)}">
                ${pal.c.map((c) => `<i style="background:${c};width:12px;height:12px;border-radius:50%;display:inline-block"></i>`).join("")}
              </div>
            </div>
            <div style="flex:1">
              <h3 style="font-size:19px;margin:0 0 4px;font-family:Fraunces,serif;color:var(--bois-fonce)">${esc(it.title)}</h3>
              <p style="font-size:13.5px;color:var(--gris);line-height:1.45;margin:0">${esc(it.desc)}</p>
            </div>
            <button class="btn sm" data-use-template="${esc(it.prompt)}" style="width:100%;text-align:center">Partir de cette idée</button>
          </div>`;
      }).join("")}
    </div>
  </main></div>`;
}
