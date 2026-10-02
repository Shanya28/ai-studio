import { state, esc } from "../state";
import { priceFcfa } from "../lib/palettes";
import type { PlanDef, BillingPeriod } from "../types";
import { Footer } from "./legal";

/** Tarifs par projet : ce qu'on paie, c'est un projet Event ou Brand débloqué, jamais des
    « crédits » abstraits. Beauty est gratuit, le premier Event aussi. Les montants viennent
    de GET /billing/config (backend/src/domain/pricing.ts), jamais écrits ici en dur. */
function studioTable(): string {
  const cfg = state.pricingConfig!;
  const event = cfg.projectPrices.event ?? 0, brand = cfg.projectPrices.brand ?? 0;
  const rows: [string, string, string, string][] = [
    ["Beauty Studio", "Complet : routines, looks, nail art, liste de produits", "", "Inclus"],
    ["Event Studio", `${cfg.freeFullProjects.event} projet complet, page d'invitation avec la mention « Créé avec AI Studio for Girls »`, `${priceFcfa(event)} le projet, sans mention`, "Illimité, sans mention"],
    ["Cérémonies", "Aperçu : thème et moodboard", `${priceFcfa(cfg.ceremonyPrice)} le projet : mariage, dot ou baptême, avec temps, pagne, cotisations et rôles`, "Illimité, sans mention"],
    ["Brand Studio", "Aperçu : positionnement et noms", `${priceFcfa(brand)} le projet complet`, "Illimité"],
  ];
  return `<div class="card" style="margin:26px auto 0;max-width:900px;overflow:auto">
    <table class="table pricing-table"><thead><tr><th></th><th>Gratuit</th><th>À l'unité</th><th>Créatrice</th></tr></thead>
    <tbody>${rows.map(([studio, free, unit, creator]) => `<tr><td><b>${studio}</b></td><td>${free}</td><td>${unit || "<span style='color:var(--gris)'>Gratuit</span>"}</td><td>${creator}</td></tr>`).join("")}</tbody></table>
    <p class="note" style="margin:12px 0 0">Un projet débloqué reste à toi : ses textes et ses photos se retravaillent à volonté, sans compteur. Paiement par MTN MoMo.</p></div>`;
}

function planCard(plan: PlanDef, period: BillingPeriod): string {
  const price = plan.code === "free" ? 0 : period === "monthly" ? plan.priceMonthlyFcfa : plan.priceYearlyFcfa;
  const per = plan.code === "free" ? "" : period === "monthly" ? "/mois" : "/an";
  const saving = period === "yearly" && plan.yearlySavingsFcfa > 0
    ? `<p class="plan-save">Économise ${priceFcfa(plan.yearlySavingsFcfa)} par an (${plan.yearlySavingsPercent} %)</p>` : "";
  const cta = plan.code === "free"
    ? `<button class="btn ghost tail" data-go="create">Commencer gratuitement</button>`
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
  <div class="nav"><a href="#" class="logo" data-go="landing"><img class="logo-mark" src="/icons/logo-mark.png" alt="AI Studio" width="34" height="34"><div class="logo-text"><b>AI Studio</b><span>for Girls</span></div></a>
    <nav class="nav-links"><a href="#" data-go="landing">Accueil</a></nav>
    <button class="btn sm" data-go="dashboard">Ouvrir mon studio</button></div>
  <section class="studios-sec">
    <div class="sec-h" style="display:block;text-align:center">
      <h2 style="font-size:clamp(30px,4vw,44px)">Tu paies le projet, pas l'appli.</h2>
      <p class="sub" style="max-width:48ch;margin:10px auto 0">Commence gratuitement. Débloque un projet quand il compte vraiment, ou passe Créatrice si tu en lances souvent.</p></div>
    ${cfg ? `
    ${studioTable()}
    <div class="sec-h" style="margin-top:34px"><h2>Les deux offres</h2><span class="note">Pour celles qui créent plus d'un projet par mois, l'offre Créatrice revient moins cher.</span></div>
    <div class="plan-toggle">
      <button class="${period === "monthly" ? "on" : ""}" data-act="toggle-period" data-period="monthly">Mensuel</button>
      <button class="${period === "yearly" ? "on" : ""}" data-act="toggle-period" data-period="yearly">Annuel</button>
    </div>
    <div class="studios-grid plan-grid">${cfg.plans.map(p => planCard(p, period)).join("")}</div>
    ` : `<p class="sub" style="text-align:center;margin-top:30px">${state.pricingLoading ? "Chargement des offres…" : "Les offres n'ont pas pu être chargées."}</p>`}
  </section>
  ${Footer()}`;
}
