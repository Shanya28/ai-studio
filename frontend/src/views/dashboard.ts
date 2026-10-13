import type { Project } from "../types";
import { PALETTES, BEAUTY_FOCUS_OPTIONS, STUDIOS } from "../lib/palettes";
import { logoCard, invitationCard, studioIcon } from "../lib/cards";
import { photo, photoUrl } from "../lib/photo";
import { invitationView } from "../lib/invitation";
import { state, esc, studioOf, progress, loadBillingState } from "../state";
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
  if (!state.billing && !state.billingLoading) loadBillingState();
  return `<div class="shell">${Side("dashboard")}<main class="main">
    <div class="mobile-app-header">
      <div class="logo" data-go="dashboard">
        <img class="logo-mark" src="/icons/logo-mark.png" alt="Wura" width="28" height="28">
        <div class="logo-text"><b>Wura</b><span>Maison de Création</span></div>
      </div>
      <button class="credit-pill" data-go="subscription">${state.billing ? (state.billing.plan === "creator" ? "Créatrice" : "Gratuit") : "…"}</button>
    </div>

    <div class="topline">
      <h1 class="hi">${hello} ${esc(state.user?.name || state.draft.host)}</h1>
      <div style="display:flex;gap:10px;align-items:center">
        <button class="credit-pill desktop-only" data-go="subscription">${state.billing ? (state.billing.plan === "creator" ? "Créatrice" : "Gratuit") : "…"}</button>
      </div>
    </div>

    <div class="mir-card mir-hero">
      <h2 class="mir-heading">Nouvelle création</h2>
      <p class="mir-sub">Pose une envie ou une idée, l'Atelier compose l'ensemble de ton dossier.</p>
      <textarea id="mir-input" rows="2" placeholder="Ex : un dîner de fiançailles, ma gamme de cosmétiques, mon budget mensuel..." style="width:100%;box-sizing:border-box"></textarea>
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

    <div style="margin-top:24px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
        <h2 style="font-size:18px;font-family:Fraunces,serif;color:var(--encre);margin:0">Les 5 Studios de Création</h2>
        <span style="font-size:12px;color:var(--gris)">Ateliers complets</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(250px, 1fr));gap:10px">
        ${STUDIOS.map(s => `
          <div class="card" data-studio="${s.id}" style="cursor:pointer;padding:14px 16px;border-radius:14px;display:flex;align-items:center;gap:14px;border:1px solid var(--trait);background:var(--fond-carte);box-sizing:border-box">
            <div style="width:38px;height:38px;border-radius:10px;display:grid;place-items:center;background:var(--fond-carte-subtil);color:var(--bois-fonce);flex-shrink:0">
              ${studioIcon(s.id)}
            </div>
            <div style="flex:1;min-width:0">
              <b style="font-size:14px;display:block;color:var(--encre)">${esc(s.name)}</b>
              <small style="font-size:12px;color:var(--gris);display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(s.desc)}</small>
            </div>
            <span style="color:var(--bois-fonce);font-size:15px;font-weight:600">→</span>
          </div>
        `).join("")}
      </div>
    </div>
  </main></div>`;
}
