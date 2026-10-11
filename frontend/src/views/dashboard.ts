import type { Project } from "../types";
import { PALETTES, BEAUTY_FOCUS_OPTIONS } from "../lib/palettes";
import { logoCard, invitationCard, studioIcon } from "../lib/cards";
import { photo, photoUrl } from "../lib/photo";
import { invitationView } from "../lib/invitation";
import { state, esc, studioOf, progress, skelRows, relativeTime, loadBillingState } from "../state";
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
export function Dashboard(): string {
  const h = new Date().getHours(), hello = h < 12 ? "Bonjour" : h < 18 ? "Bon après-midi" : "Bonsoir";
  const list = !state.projectsLoaded ? skelRows(3) :
    state.projects.length ? state.projects.slice(0, 5).map(p => {
      const n = Object.values(p.modules).filter(v => v != null).length;
      return `<button class="proj" data-open="${p.id}"><span class="thumb" style="background:${PALETTES[p.palette].c[0]}">${studioIcon(studioOf(p).id)}</span>
      <span><b>${esc(p.title)}</b><small>${n} créations · Modifié ${relativeTime(p.updatedAt)}</small>
      <span class="bar"><i style="width:${progress(p)}%"></i></span></span><span class="pct">${progress(p)}%</span></button>`;
    }).join("")
      : `<div class="empty"><h3>Rien ici pour l'instant</h3><p>Ton premier projet prend environ une minute à créer.</p>
      <button class="btn rose sm" data-go="create" style="margin-top:12px">Créer un projet</button></div>`;
  if (!state.billing && !state.billingLoading) loadBillingState();
  return `<div class="shell">${Side("dashboard")}<main class="main">
    <div class="topline"><h1 class="hi">${hello} ${esc(state.user?.name || state.draft.host)}</h1>
      <div style="display:flex;gap:10px;align-items:center">
        <button class="sound-btn" data-act="toggle-sound" title="Sons de l'application" style="background:none;border:none;cursor:pointer;padding:4px;display:flex;align-items:center;color:inherit" aria-label="Sons"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg></button>
        <button class="theme-btn" data-act="open-theme-picker" title="Changer de thème" style="background:none;border:none;cursor:pointer;padding:4px;display:flex;align-items:center;color:inherit" aria-label="Thème"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg></button>
        <button class="credit-pill" data-go="subscription">${state.billing ? (state.billing.plan === "creator" ? "Créatrice" : "Gratuit") : "…"}</button>
        <button class="btn ghost sm" data-go="create">Studios</button>
      </div></div>

    <div class="mir-card mir-hero">
      <h2 class="mir-heading">Nouvelle création</h2>
      <p class="mir-sub">Pose une envie ou une idée, l'Atelier compose l'ensemble de ton dossier.</p>
      <textarea id="mir-input" rows="2" placeholder="Ex : un dîner de fiançailles, ma gamme de cosmétiques, mon budget mensuel..."></textarea>
      <div class="mir-row" style="display:flex;gap:8px;align-items:center">
        <button class="btn" id="mir-submit" style="flex:1">Créer mon projet →</button>
        <button class="mic-btn" data-act="voice-input" data-target="mir-input" title="Dicter ton idée au micro" aria-label="Micro"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg></button>
      </div>
      <div class="mir-suggest">
        <button class="chip" data-mir-fill="Organiser mon anniversaire, je n'ai pas encore d'idée de thème précise">Anniversaire</button>
        <button class="chip" data-mir-fill="Lancer une petite marque, je n'ai pas encore de nom">Lancer une marque</button>
        <button class="chip" data-mir-fill="Un nouveau look pour une occasion à venir">Nouveau look</button>
        <button class="chip" data-mir-fill="Gérer mon budget mensuel ou calculer la rentabilité de mon business">Budget & Rentabilité</button>
      </div>
    </div>

    <div style="display:flex;gap:12px;margin:24px 0 20px;flex-wrap:wrap">
      <div class="card" style="flex:1;min-width:260px;padding:16px 20px;border-radius:14px;background:var(--fond-carte);display:flex;justify-content:space-between;align-items:center;cursor:pointer;border:1px solid var(--trait)" data-go="inspirations">
        <div>
          <span class="pill" style="font-size:10px;background:var(--rose);color:#fff">Vitrine</span>
          <b style="display:block;font-size:15px;margin-top:4px;color:var(--bois-fonce)">Inspirations de la communauté</b>
          <small style="color:var(--gris)">Voir les projets créés par d'autres filles →</small>
        </div>
      </div>
      <div class="card" style="flex:1;min-width:260px;padding:16px 20px;border-radius:14px;background:var(--fond-carte);display:flex;justify-content:space-between;align-items:center;cursor:pointer;border:1px solid var(--trait)" data-go="referral">
        <div>
          <span class="pill" style="font-size:10px;background:#2e7d32;color:#fff">Duo & Équipe</span>
          <b style="display:block;font-size:15px;margin-top:4px;color:var(--bois-fonce)">Parrainage & Collaboration</b>
          <small style="color:var(--gris)">Invite une amie et gagne 1 mois offert →</small>
        </div>
      </div>
    </div>

    <div class="sec-h"><h2>Mes projets</h2>${state.projects.length ? '<button data-go="projects">Voir tous mes projets →</button>' : ""}</div>
    <div class="proj-list">${list}</div>
  </main></div>`;
}
