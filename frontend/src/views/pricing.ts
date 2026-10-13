import { state, esc } from "../state";
import { priceFcfa } from "../lib/palettes";
import { studioIcon } from "../lib/cards";
import type { PlanDef, BillingPeriod, StudioId } from "../types";
import { Footer } from "./legal";

function launchBanner(): string {
  return `<div class="card" style="margin:20px auto 0;max-width:900px;background:linear-gradient(135deg,rgba(255,243,224,0.85),rgba(252,228,236,0.85));border:1.5px solid var(--prune);text-align:center;padding:22px 20px;border-radius:18px;box-sizing:border-box">
    <span class="pill" style="background:var(--prune);color:#fff;font-weight:600;padding:4px 12px">Offre de Lancement</span>
    <h3 style="font-size:22px;margin:10px 0 6px;color:var(--bois-fonce);font-family:Fraunces,serif">Accès 100% Offert & Illimité</h3>
    <p style="font-size:14px;color:var(--gris);margin:0 auto;max-width:56ch;line-height:1.5">
      Pour célébrer le lancement, tous les 5 studios (Beauty, Event & Cérémonies, Brand, Carrière, Money Studio) sont en accès illimité et totalement offerts. Profites-en dès maintenant pour tester et donner vie à tous tes projets sans frais !
    </p>
  </div>`;
}

interface StudioRow {
  id: StudioId | "ceremony";
  name: string;
  badge: string;
  free: string;
  unit: string;
  creator: string;
}

function studioTable(): string {
  const cfg = state.pricingConfig!;
  const event = cfg.projectPrices.event ?? 0;
  const brand = cfg.projectPrices.brand ?? 0;

  const rows: StudioRow[] = [
    {
      id: "beauty",
      name: "Beauty Studio",
      badge: "Soins & Looks",
      free: "Complet : routines, looks, nail art, produits",
      unit: "Gratuit",
      creator: "Inclus",
    },
    {
      id: "money",
      name: "Money Studio",
      badge: "Budget & Épargne",
      free: "Complet : budget 50/30/20, rentabilité & challenge",
      unit: "Gratuit",
      creator: "Inclus",
    },
    {
      id: "tech",
      name: "Carrière Studio",
      badge: "CV & Entretiens",
      free: "Complet : candidatures, préparation d'entretiens",
      unit: "Gratuit",
      creator: "Inclus",
    },
    {
      id: "event",
      name: "Event Studio",
      badge: "Événements festifs",
      free: `${cfg.freeFullProjects.event} projet complet offert (avec mention Wura)`,
      unit: `${priceFcfa(event)} le projet (sans mention)`,
      creator: "Illimité (sans mention)",
    },
    {
      id: "ceremony",
      name: "Cérémonies",
      badge: "Dot, Mariage, Baptême",
      free: "Aperçu offert : thème & moodboard",
      unit: `${priceFcfa(cfg.ceremonyPrice)} le projet complet`,
      creator: "Illimité (sans mention)",
    },
    {
      id: "brand",
      name: "Brand Studio",
      badge: "Marque & Vente",
      free: "Aperçu offert : positionnement & noms",
      unit: `${priceFcfa(brand)} le projet complet`,
      creator: "Illimité",
    },
  ];

  return `
  <!-- VUE BUREAU : TABLEAU DE COMPARAISON SPACIEUX -->
  <div class="pricing-table-desktop-wrap card" style="margin:26px auto 0;max-width:920px;overflow-x:auto;box-sizing:border-box">
    <table class="table pricing-table" style="min-width:680px">
      <thead>
        <tr>
          <th style="width:24%">Studio</th>
          <th style="width:30%">Gratuit</th>
          <th style="width:26%">À l'unité</th>
          <th style="width:20%;text-align:right">Créatrice</th>
        </tr>
      </thead>
      <tbody>
        ${rows.map(r => `
          <tr>
            <td>
              <b style="display:block;font-size:14px;color:var(--encre)">${esc(r.name)}</b>
              <small style="color:var(--gris);font-size:11.5px">${esc(r.badge)}</small>
            </td>
            <td><span style="font-size:13px">${esc(r.free)}</span></td>
            <td><span style="font-size:13px;font-weight:500;color:var(--bois-fonce)">${esc(r.unit)}</span></td>
            <td style="text-align:right"><span class="pill" style="font-size:11px;background:rgba(46,125,50,0.1);color:#2E7D32;font-weight:600">${esc(r.creator)}</span></td>
          </tr>
        `).join("")}
      </tbody>
    </table>
    <p class="note" style="margin:14px 0 0;font-size:12.5px">
      ${cfg.launchFree
        ? "<b>Période de lancement :</b> Tous les projets et cérémonies sont actuellement 100% offerts et débloqués d'office."
        : "Un projet débloqué reste à toi : ses textes et ses photos se retravaillent à volonté, sans compteur. Paiement facile par MTN MoMo."}
    </p>
  </div>

  <!-- VUE SMARTPHONE : CARTES COMPARATIVES ERGONOMIQUES SANS SQUISH -->
  <div class="pricing-cards-mobile" style="margin:20px auto 0;max-width:540px;box-sizing:border-box">
    ${rows.map(r => `
      <div class="card pricing-mobile-card" style="padding:16px;border-radius:16px;border:1px solid var(--trait);background:var(--fond-carte);box-sizing:border-box;margin-bottom:12px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
          <div style="display:flex;align-items:center;gap:10px">
            <div style="width:34px;height:34px;border-radius:10px;background:var(--fond-carte-subtil);color:var(--bois-fonce);display:grid;place-items:center;flex-shrink:0">
              ${studioIcon(r.id === "ceremony" ? "event" : r.id)}
            </div>
            <div>
              <b style="font-size:14.5px;color:var(--encre);display:block">${esc(r.name)}</b>
              <small style="font-size:11.5px;color:var(--gris)">${esc(r.badge)}</small>
            </div>
          </div>
          <span class="pill" style="font-size:11px;background:var(--fond-carte-subtil);color:var(--bois-fonce);font-weight:600">${esc(r.creator)}</span>
        </div>

        <div style="display:flex;flex-direction:column;gap:8px;font-size:13px">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:8px 10px;background:var(--fond-carte-subtil);border-radius:10px">
            <span style="color:var(--gris);font-size:12px;flex-shrink:0">Gratuit</span>
            <span style="color:var(--encre);font-weight:500;text-align:right;font-size:12.5px">${esc(r.free)}</span>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 10px;background:var(--fond-carte-subtil);border-radius:10px">
            <span style="color:var(--gris);font-size:12px;flex-shrink:0">À l'unité</span>
            <span style="color:var(--bois-fonce);font-weight:600;text-align:right;font-size:12.5px">${esc(r.unit)}</span>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 10px;background:rgba(46,125,50,0.06);border-radius:10px">
            <span style="color:#2E7D32;font-size:12px;font-weight:600;flex-shrink:0">Créatrice</span>
            <span style="color:#2E7D32;font-weight:600;text-align:right;font-size:12.5px">${esc(r.creator)}</span>
          </div>
        </div>
      </div>
    `).join("")}
    <p class="note" style="text-align:center;margin:12px 0 0;font-size:12px">
      ${cfg.launchFree
        ? "<b>Période de lancement :</b> Tous les projets et cérémonies sont 100% offerts."
        : "Paiement sécurisé par MTN MoMo ou carte."}
    </p>
  </div>`;
}

function planCard(plan: PlanDef, period: BillingPeriod, launchFree = false): string {
  const price = plan.code === "free" ? 0 : period === "monthly" ? plan.priceMonthlyFcfa : plan.priceYearlyFcfa;
  const per = plan.code === "free" ? "" : period === "monthly" ? "/mois" : "/an";
  const saving = period === "yearly" && plan.yearlySavingsFcfa > 0
    ? `<p class="plan-save">Économise ${priceFcfa(plan.yearlySavingsFcfa)} par an (${plan.yearlySavingsPercent} %)</p>` : "";
  const cta = plan.code === "free"
    ? `<button class="btn ghost tail" data-go="create">Commencer gratuitement</button>`
    : launchFree
    ? `<button class="btn tail" data-go="create">Profiter de l'accès offert →</button>`
    : `<button class="btn tail" data-act="choose-plan" data-plan="creator" data-period="${period}">Passer à Créatrice →</button>`;
  return `<div class="plan-card ${plan.code === "creator" ? "on" : ""}">
    <span class="pill ${plan.code === "free" ? "soon" : ""}">${esc(plan.label)}</span>
    <p class="plan-price"><b>${price === 0 ? "0 FCFA" : priceFcfa(price)}</b>${per ? `<small>${per}</small>` : ""}</p>
    ${saving}
    <ul class="plan-features">${plan.features.map(f => `<li>${esc(f)}</li>`).join("")}</ul>
    ${cta}</div>`;
}

export function Pricing(): string {
  const cfg = state.pricingConfig;
  const period = state.checkout.period || "monthly";
  return `
  <div class="nav">
    <a href="#" class="logo" data-go="landing">
      <img class="logo-mark" src="/icons/logo-mark.png" alt="Wura" width="34" height="34">
      <div class="logo-text"><b>Wura</b><span>Maison de Création</span></div>
    </a>
    <div style="display:flex;align-items:center;gap:10px">
      <button class="btn ghost sm back-nav-btn" data-act="go-back" data-back-to="dashboard" style="display:inline-flex;align-items:center;gap:6px;font-size:13px">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>
        Retour
      </button>
      <button class="btn sm" data-go="dashboard">Mon atelier</button>
    </div>
  </div>

  <section class="studios-sec" style="padding-top:10px">
    <div class="sec-h" style="display:block;text-align:center">
      <h2 style="font-size:clamp(26px,4vw,40px)">Tu paies le projet, pas l'appli.</h2>
      <p class="sub" style="max-width:48ch;margin:10px auto 0">Commence gratuitement. Débloque un projet quand il compte vraiment, ou passe Créatrice si tu en lances souvent.</p>
    </div>

    ${cfg ? `
      ${cfg.launchFree ? launchBanner() : ""}
      ${studioTable()}
      <div class="sec-h" style="margin-top:34px">
        <h2>Les deux offres</h2>
        <span class="note">Pour celles qui créent plus d'un projet par mois, l'offre Créatrice revient moins cher.</span>
      </div>
      <div class="plan-toggle">
        <button class="${period === "monthly" ? "on" : ""}" data-act="toggle-period" data-period="monthly">Mensuel</button>
        <button class="${period === "yearly" ? "on" : ""}" data-act="toggle-period" data-period="yearly">Annuel</button>
      </div>
      <div class="studios-grid plan-grid">${cfg.plans.map(p => planCard(p, period, !!cfg.launchFree)).join("")}</div>
    ` : `<p class="sub" style="text-align:center;margin-top:30px">${state.pricingLoading ? "Chargement des offres…" : "Les offres n'ont pas pu être chargées."}</p>`}
  </section>
  ${Footer()}`;
}
