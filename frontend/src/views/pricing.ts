import { state, esc } from "../state";
import { priceFcfa } from "../lib/palettes";
import type { PlanDef, BillingPeriod } from "../types";
import { Footer } from "./legal";

/** « 1er janvier 2027 », depuis la date donnée par le serveur. */
function longDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getDate() === 1 ? "1er" : d.getDate()} ${d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}`;
}

function launchBanner(until: string | undefined): string {
  return `<div class="card" style="margin:20px auto 0;max-width:900px;background:linear-gradient(135deg,rgba(255,243,224,0.85),rgba(252,228,236,0.85));border:1.5px solid var(--prune);text-align:center;padding:22px 20px;border-radius:18px;box-sizing:border-box">
    <h3 style="font-size:22px;margin:0 0 6px;color:var(--bois-fonce);font-family:Fraunces,serif">Offert pendant le lancement</h3>
    <p style="font-size:14px;color:var(--gris);margin:0 auto;max-width:56ch;line-height:1.5">
      Toutes tes marques sont complètes, sans rien payer${until ? `, jusqu'au ${longDate(until)}` : ""}.
    </p>
  </div>`;
}

/** Ce qui est gratuit et ce qui se paie : une seule chose se vend, la marque complète. */
function projectCard(price: number): string {
  return `<div class="card" style="margin:26px auto 0;max-width:620px">
    <div class="kv"><span>Le positionnement, trois noms et trois slogans</span><b>Gratuit</b></div>
    <div class="kv"><span>La marque complète : logo, couleurs, prix, packaging, photos, Instagram, boutique et plan de lancement</span><b class="money" style="white-space:nowrap;flex:none">${priceFcfa(price)}</b></div>
    <p class="note" style="margin:14px 0 0">Tu paies une seule fois par marque. Elle reste à toi : textes et photos se refont quand tu veux.</p>
  </div>`;
}

function planCard(plan: PlanDef, period: BillingPeriod): string {
  const price = plan.code === "free" ? 0 : period === "monthly" ? plan.priceMonthlyFcfa : plan.priceYearlyFcfa;
  const per = plan.code === "free" ? "" : period === "monthly" ? "/mois" : "/an";
  const saving = period === "yearly" && plan.yearlySavingsFcfa > 0
    ? `<p class="plan-save">Économise ${priceFcfa(plan.yearlySavingsFcfa)} par an (${plan.yearlySavingsPercent} %)</p>` : "";
  const cta = plan.code === "free"
    ? `<button class="btn ghost tail" data-go="dashboard">Commencer gratuitement</button>`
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
      <div class="logo-text"><b>Wura</b></div>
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
      <h2 style="font-size:clamp(26px,4vw,40px)">Tu paies ta marque, pas l'appli.</h2>
      <p class="sub" style="max-width:48ch;margin:10px auto 0">Commence gratuitement, débloque ta marque quand elle te plaît.</p>
    </div>

    ${cfg ? `
      ${cfg.launchFree ? launchBanner(cfg.launchFreeUntil) : ""}
      ${projectCard(cfg.projectPriceFcfa)}
      <div class="sec-h" style="margin-top:34px;flex-wrap:wrap">
        <h2 style="white-space:nowrap">Les deux offres</h2>
        <span class="note">Tu lances plusieurs marques ? L'offre Créatrice les ouvre toutes.</span>
      </div>
      <div class="plan-toggle">
        <button class="${period === "monthly" ? "on" : ""}" data-act="toggle-period" data-period="monthly">Mensuel</button>
        <button class="${period === "yearly" ? "on" : ""}" data-act="toggle-period" data-period="yearly">Annuel</button>
      </div>
      <div class="studios-grid plan-grid">${cfg.plans.map(p => planCard(p, period)).join("")}</div>
    ` : `<p class="sub" style="text-align:center;margin-top:30px">${state.pricingLoading ? "Chargement des offres…" : "Les offres n'ont pas pu être chargées."}</p>`}
  </section>
  ${Footer()}`;
}
