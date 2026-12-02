import type { Project } from "../types";
import { PALETTES, BEAUTY_FOCUS_OPTIONS } from "../lib/palettes";
import { logoCard, invitationCard, studioThumbnail } from "../lib/cards";
import { photo, photoUrl } from "../lib/photo";
import { invitationView } from "../lib/invitation";
import { state, esc, studioOf } from "../state";
import { Side } from "./side";

export interface AssetTile { n: string; s: string; v: string; id: string; tab: string; }

/** Créations d'un projet : uniquement des photos réellement générées (ou leur case
    « non générée », sans bouton : ces vignettes ouvrent le projet, on régénère depuis lui)
    et la carte d'invitation. Un projet Beauty sans focus « ongles » n'a pas de photo, donc
    pas de vignette : la liste des projets le montre déjà. */
export function assetsOf(p: Project): AssetTile[] {
  const c = PALETTES[p.palette].c, m = p.modules;
  const tile = (n: string, s: string, key: string, tab: string, alt: string): AssetTile => ({ n, s, v: photo(p, key, alt, { regen: false }), id: p.id, tab });
  if (p.studio === "brand") {
    const logo = m.visual?.logo || "wordmark";
    return [
      { n: "Logo", s: p.title, v: logoCard(p.title, c, logo, 200, photoUrl(p, "brand")), id: p.id, tab: "visuel" },
      ...(m.packaging ? [tile("Packaging", p.title, "packaging", "produits", `Packaging de ${p.title}`)] : []),
      ...(m.products?.products?.[0] ? [tile(m.products.products[0].name, p.title, "product", "produits", `Photo produit : ${m.products.products[0].name}`)] : []),
      ...(m.social ? [tile("Instagram", p.title, "social", "social", `Visuel de publication pour ${p.title}`)] : []),
    ];
  }
  if (p.studio === "tech") {
    if (p.type === "etude-de-cas") return m.story ? [tile(m.story.titre, "Étude de cas", "mockup", "histoire", `Ton projet ${m.story.titre} sur un écran`)] : [];
    if (p.type === "candidature") return m.cv ? [tile(p.techPoste || "Candidature", "CV et lettre", "desk", "cv", "Espace de travail pour préparer ta candidature")] : [];
    return m.skills ? [tile(p.techPoste || "Entretien", "Préparation", "desk", "evaluation", "Espace de travail pour préparer l'entretien")] : [];
  }
  if (p.studio === "beauty") {
    if (!p.beautyFocus.includes("ongles") || !m.looks) return [];
    const nails = m.looks.nails || [], look = m.looks.looks?.[0];
    return [
      ...(look ? [tile(look.name, "Look", "look", "looks", `Look ${look.name}`)] : []),
      ...(nails[0] ? [tile(nails[0].name, "Nail art", "nail0", "looks", `Nail art ${nails[0].name}`)] : []),
      ...(nails[1] ? [tile(nails[1].name, "Nail art", "nail1", "looks", `Nail art ${nails[1].name}`)] : []),
    ];
  }
  if (p.studio === "money") {
    if (m.budgetPlan) {
      return [{
        n: "Budget Répartition",
        s: p.title,
        v: `<div style="display:grid;place-items:center;height:100%;background:linear-gradient(135deg,${c[0]},${c[1]});color:#fff;font-weight:600;font-size:13px;text-align:center;padding:12px"><span>${esc(m.budgetPlan.regle)}<br><small style="font-weight:400;opacity:.9">${esc(m.budgetPlan.revenuTotal)}</small></span></div>`,
        id: p.id,
        tab: "budget",
      }];
    }
    if (m.businessPlan) {
      return [{
        n: "Rentabilité Business",
        s: p.title,
        v: `<div style="display:grid;place-items:center;height:100%;background:linear-gradient(135deg,${c[0]},${c[1]});color:#fff;font-weight:600;font-size:13px;text-align:center;padding:12px"><span>Marge ${esc(m.businessPlan.margeUnitaire)}<br><small style="font-weight:400;opacity:.9">${m.businessPlan.pourcentageMarge}%</small></span></div>`,
        id: p.id,
        tab: "business",
      }];
    }
    if (m.savingsPlan) {
      return [{
        n: "Objectif Épargne",
        s: p.title,
        v: `<div style="display:grid;place-items:center;height:100%;background:linear-gradient(135deg,${c[0]},${c[1]});color:#fff;font-weight:600;font-size:13px;text-align:center;padding:12px"><span>${esc(m.savingsPlan.objectif)}<br><small style="font-weight:400;opacity:.9">${esc(m.savingsPlan.montantCible)}</small></span></div>`,
        id: p.id,
        tab: "savings",
      }];
    }
    return [];
  }
  const mood = m.mood?.tiles || [];
  return [
    { n: "Invitation", s: p.title, v: `<div style="display:grid;place-items:center;height:100%;background:linear-gradient(150deg,${c[0]},${c[2]})">${invitationCard({ invitation: invitationView(p) }, 78, undefined, photoUrl(p, "invitation"))}</div>`, id: p.id, tab: "invitees" },
    ...mood.slice(0, 4).map((t: any, i: number) => tile(t.label || "Moodboard", m.theme?.name || p.title, `mood${i}`, "vision", `Moodboard de ${p.title} : ${t.label || ""}`)),
  ];
}

/* ---------- DASHBOARD ---------- */
/** Photo qui représente un projet sur l'accueil : la première photo générée qui existe, sinon la
    photo fixe de son studio. Jamais la case « non générée » ici : la vignette ne sert qu'à reconnaître. */
const COVER_KEYS: Record<string, string[]> = {
  brand: ["brand", "packaging", "product", "social"],
  event: ["mood0", "invitation", "mood1"],
  beauty: ["look", "nail0", "nail1"],
  tech: ["desk", "mockup"],
};
export function coverOf(p: Project): string {
  const url = (COVER_KEYS[p.studio] || []).map(k => photoUrl(p, k)).find(Boolean);
  return url
    ? `<img src="${esc(url)}" alt="" loading="lazy">`
    : studioThumbnail(studioOf(p).id, 56, "12px");
}

const RECENT_MAX = 4;

export function Dashboard(): string {
  const h = new Date().getHours(), hello = h < 12 ? "Bonjour" : h < 18 ? "Bon après-midi" : "Bonsoir";
  const userName = state.user?.name || "";
  const greeting = userName ? `${hello} ${esc(userName)}` : hello;

  const projects = state.projects || [];
  const recent = [...projects].sort((a, b) =>
    new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime(),
  ).slice(0, RECENT_MAX);

  return `<div class="shell">${Side("dashboard")}<main class="main">
    <div class="mobile-app-header">
      <div class="logo" data-go="dashboard">
        <img class="logo-mark" src="/icons/logo-mark.png" alt="Wura" width="28" height="28">
        <div class="logo-text"><b>Wura</b></div>
      </div>
    </div>

    <h1 class="hi dash-hi">${greeting}</h1>

    <div class="mir-card mir-hero">
      <label class="mir-heading" for="mir-input">Que veux-tu créer ?</label>
      <textarea id="mir-input" rows="2" placeholder="Ex : je lance ma marque de bijoux en perles"></textarea>
      <div class="mir-row">
        <button class="btn" id="mir-submit" style="flex:1">Créer</button>
        <button class="mic-btn" data-act="voice-input" data-target="mir-input" title="Dicter au micro" aria-label="Micro"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg></button>
      </div>
    </div>

    ${recent.length ? `
      <section class="dash-recent">
        <div class="dash-recent-head">
          <h2>Mes projets</h2>
          ${projects.length > RECENT_MAX ? `<a href="#/projects" data-go="projects">Tout voir</a>` : ""}
        </div>
        <div class="dash-list">
          ${recent.map(p => `<button class="dash-proj" data-open="${p.id}">
            <span class="dash-cover">${coverOf(p)}</span>
            <span class="dash-txt"><b>${esc(p.title)}</b><small>${esc(studioOf(p).name)}</small></span>
          </button>`).join("")}
        </div>
      </section>
    ` : `
      <p class="dash-empty"><a href="#/create" data-go="create">Voir les studios</a></p>
    `}
  </main></div>`;
}
