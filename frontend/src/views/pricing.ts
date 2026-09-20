import { state, esc } from "../state";
import { priceFcfa } from "../lib/palettes";
import type { PlanDef, CreditPackDef, BillingPeriod } from "../types";
import { Footer } from "./legal";

function planCard(plan: PlanDef, period: BillingPeriod): string {
  const price = plan.code === "free" ? 0 : period === "monthly" ? plan.priceMonthlyFcfa : plan.priceYearlyFcfa;
  const per = plan.code === "free" ? "" : period === "monthly" ? "/mois" : "/an";
  const saving = period === "yearly" && plan.yearlySavingsFcfa > 0
    ? `<p class="plan-save">Économise ${priceFcfa(plan.yearlySavingsFcfa)} par an (${plan.yearlySavingsPercent} %)</p>` : "";
  const cta = plan.code === "free"
    ? `<button class="btn ghost tail" data-go="create">Commencer gratuitement</button>`
    : `<button class="btn tail" data-act="choose-plan" data-plan="creator" data-period="${period}">Passer à Creator →</button>`;
  return `<div class="plan-card ${plan.code === "creator" ? "on" : ""}">
    <span class="pill ${plan.code === "free" ? "soon" : ""}">${plan.label}</span>
    <p class="plan-price"><b>${price === 0 ? "0 FCFA" : priceFcfa(price)}</b>${per ? `<small>${per}</small>` : ""}</p>
    ${saving}
    <ul class="plan-features">${plan.features.map(f => `<li>${esc(f)}</li>`).join("")}</ul>
    ${cta}</div>`;
}

function packCard(pack: CreditPackDef): string {
  return `<div class="credit-pack-card">
    <span class="pill">${pack.credits} crédits</span>
    <p class="plan-price"><b>${priceFcfa(pack.priceFcfa)}</b></p>
    <button class="btn ghost sm tail" data-act="choose-plan" data-pack="${pack.id}">Acheter ce pack</button></div>`;
}

export function Pricing(): string {
  const cfg = state.pricingConfig;
  const period = state.checkout.period || "monthly";
  return `
  <div class="nav"><a href="#" class="logo" data-go="landing"><b>AI Studio</b><span>for Girls</span></a>
    <nav class="nav-links"><a href="#" data-go="landing">Accueil</a></nav>
    <button class="btn sm" data-go="dashboard">Ouvrir mon studio</button></div>
  <section class="studios-sec">
    <div class="sec-h" style="display:block;text-align:center">
      <h2 style="font-size:clamp(30px,4vw,44px)">Crée plus. Explore l'IA.</h2>
      <p class="sub" style="max-width:46ch;margin:10px auto 0">Passe à la vitesse supérieure quand tu en as besoin, jamais avant.</p></div>
    ${cfg ? `
    <div class="plan-toggle">
      <button class="${period === "monthly" ? "on" : ""}" data-act="toggle-period" data-period="monthly">Mensuel</button>
      <button class="${period === "yearly" ? "on" : ""}" data-act="toggle-period" data-period="yearly">Annuel</button>
    </div>
    <div class="studios-grid plan-grid">${cfg.plans.map(p => planCard(p, period)).join("")}</div>
    <div class="sec-h"><h2>Packs de crédits</h2><span class="note">Pour un coup de pouce ponctuel, sans changer d'offre.</span></div>
    <div class="studios-grid credit-packs-grid">${cfg.creditPacks.map(packCard).join("")}</div>
    ` : `<p class="sub" style="text-align:center;margin-top:30px">${state.pricingLoading ? "Chargement des offres…" : "Les offres n'ont pas pu être chargées."}</p>`}
  </section>
  ${Footer()}`;
}
