import type { Project, MoneyBudgetView, MoneyBusinessView, MoneySavingsView } from "../types";
import { state, esc } from "../state";
import { fcfa } from "../lib/palettes";
import { cardHead } from "../fx";

function chk(p: Project, k: string, l: string): string {
  return `<label class="check ${p.checked[k] ? "done" : ""}"><input type="checkbox" data-check="${esc(k)}" ${p.checked[k] ? "checked" : ""}><span>${esc(l)}</span></label>`;
}

function H(t: string, s: string): string {
  return `<div class="zone-h"><h2>${t}</h2><span>${s}</span></div>`;
}

function budgetView(p: Project): string {
  const z = state.tab;
  const m = p.modules.budgetPlan as MoneyBudgetView | undefined;
  if (!m) return `<p class="note">Génération du budget en cours...</p>`;

  if (z === "enveloppes") {
    return `
      ${H("Enveloppes de dépenses", "Pour séparer l'argent liquide, le MoMo et l'épargne")}
      <div class="card" style="margin-bottom:14px">
        ${cardHead("Gestion par enveloppes", "Isoler ton argent selon son usage t'évite de piocher dans tes factures pour payer des imprévus.", ["money-envelopes"])}
      </div>
      <div class="grid2">
        ${m.enveloppes.map((env) => `
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <span class="pill" style="font-size:11px;background:${env.canal.includes("MoMo") ? "var(--champagne)" : env.canal.includes("Cash") ? "var(--or)" : "var(--sauge)"}">
                ${esc(env.canal)}
              </span>
              <span class="note" style="font-size:12px">${esc(env.frequence)}</span>
            </div>
            <h3 style="font-size:17px;margin:4px 0">${esc(env.nom)}</h3>
            <p style="font-size:20px;font-weight:700;color:var(--encre);margin:8px 0 0">
              ${fcfa(env.plafondMensuel)} <small style="font-size:12px;font-weight:400;color:var(--gris)">/ mois</small>
            </p>
          </div>
        `).join("")}
      </div>
    `;
  }

  if (z === "conseils") {
    return `
      ${H("Conseils & Actions d'optimisation", "Des habitudes saines pour garder le contrôle")}
      <div class="card" style="margin-bottom:14px">
        ${cardHead("Stratégie bienveillante", "L'objectif n'est pas de te priver mais de donner une direction à chaque franc.", ["money-advice"])}
      </div>
      <div class="grid2">
        ${m.conseilsOptimisation.map((c, i) => `
          <div class="card">
            <b style="color:var(--bois);font-size:14px">Règle #${i + 1}</b>
            <p style="font-size:15px;line-height:1.45;margin:8px 0 0">${esc(c)}</p>
          </div>
        `).join("")}
      </div>
    `;
  }

  // Par défaut : onglet "repartition"
  const totalBesoins = m.postes.filter(x => x.categorie === "besoins").reduce((s, x) => s + x.montant, 0);
  const totalEnvies = m.postes.filter(x => x.categorie === "envies").reduce((s, x) => s + x.montant, 0);
  const totalEpargne = m.postes.filter(x => x.categorie === "epargne").reduce((s, x) => s + x.montant, 0);

  return `
    ${H("Répartition 50 / 30 / 20", `Revenu net estimé : ${fcfa(m.revenuEstime)}`)}

    <div class="grid3" style="margin-bottom:16px">
      <div class="card" style="border-top:4px solid var(--bois)">
        <span class="pill" style="font-size:11px">50% Besoins essentiels</span>
        <h3 style="font-size:22px;margin:8px 0 4px">${fcfa(totalBesoins)}</h3>
        <p class="note" style="margin:0">Loyer, marché, transport, factures</p>
      </div>
      <div class="card" style="border-top:4px solid var(--or)">
        <span class="pill" style="font-size:11px">30% Envies & Plaisirs</span>
        <h3 style="font-size:22px;margin:8px 0 4px">${fcfa(totalEnvies)}</h3>
        <p class="note" style="margin:0">Sorties, shopping, bien-être</p>
      </div>
      <div class="card" style="border-top:4px solid var(--vert, #2e7d32)">
        <span class="pill" style="font-size:11px">20% Épargne & Avenir</span>
        <h3 style="font-size:22px;margin:8px 0 4px">${fcfa(totalEpargne)}</h3>
        <p class="note" style="margin:0">Fonds d'urgence & projets</p>
      </div>
    </div>

    ${H("Détail des postes de dépenses", "Ce que tu alloues à chaque domaine")}
    <div class="grid2">
      ${m.postes.map((pste, idx) => `
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <span class="pill" style="font-size:11px">${pste.categorie === "besoins" ? "Besoins" : pste.categorie === "envies" ? "Plaisirs" : "Épargne"}</span>
            <b style="font-size:16px">${fcfa(pste.montant)}</b>
          </div>
          <h4 style="font-size:16px;margin:10px 0 4px">${esc(pste.label)}</h4>
          <p class="note" style="margin:0">${esc(pste.conseil)}</p>
          <div style="margin-top:10px">
            ${chk(p, `m:budget:${idx}`, "Poste pris en compte ce mois")}
          </div>
        </div>
      `).join("")}
    </div>
  `;
}

function businessView(p: Project): string {
  const z = state.tab;
  const m = p.modules.businessPlan as MoneyBusinessView | undefined;
  if (!m) return `<p class="note">Analyse de rentabilité en cours...</p>`;

  if (z === "seuil") {
    return `
      ${H("Point Mort & Seuil de Rentabilité", "Le niveau d'activité pour couvrir tes charges fixes")}
      <div class="card" style="margin-bottom:16px;background:linear-gradient(135deg, #fff, #FFFDF8);border-color:var(--champagne)">
        ${cardHead("Objectif mensuel de rentabilité", "À partir de ce chiffre, chaque nouvelle vente devient un bénéfice net dans ta poche.", ["money-breakeven"])}
        <div class="grid2" style="margin-top:14px">
          <div>
            <span class="note">Ventes mensuelles minimum</span>
            <h2 style="font-size:28px;color:var(--bois);margin:4px 0">${m.pointMortUnitesParMois} unités</h2>
            <p class="note" style="margin:0">Pour ${esc(m.produitOuPrestation)}</p>
          </div>
          <div>
            <span class="note">Chiffre d'affaires seuil</span>
            <h2 style="font-size:28px;color:var(--encre);margin:4px 0">${fcfa(m.chiffreAffairesSeuil)}</h2>
            <p class="note" style="margin:0">Charges fixes mensuelles : ${fcfa(m.chargesFixesEstimees)}</p>
          </div>
        </div>
      </div>
      <div class="card">
        <h3>Charges fixes mensuelles</h3>
        <p class="note" style="margin-bottom:12px">Ce que ton activité doit payer chaque mois (internet, transport pro, matériel).</p>
        <div class="grid2">
          ${m.postesDeCouts.filter(x => x.type === "fixe").map(c => `
            <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--trait)">
              <span>${esc(c.element)}</span>
              <b>${fcfa(c.montant)}</b>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }

  if (z === "leviers") {
    return `
      ${H("Leviers de rentabilité", "Comment booster tes bénéfices sans faire fuir tes clientes")}
      <div class="grid2">
        ${m.leviersRentabilite.map((levier, i) => `
          <div class="card">
            <span class="pill" style="font-size:11px">Levier #${i + 1}</span>
            <p style="font-size:15px;line-height:1.45;margin:10px 0 0">${esc(levier)}</p>
          </div>
        `).join("")}
      </div>
    `;
  }

  // Par défaut : onglet "rentabilite"
  return `
    ${H(m.activite, `${esc(m.produitOuPrestation)}`)}

    <div class="grid3" style="margin-bottom:16px">
      <div class="card">
        <span class="note">Coût de revient unitaire</span>
        <h3 style="font-size:22px;margin:6px 0">${fcfa(m.coutRevientUnitaire)}</h3>
        <p class="note" style="margin:0">Matières + packaging + livraison</p>
      </div>
      <div class="card" style="border-color:var(--bois)">
        <span class="pill" style="font-size:11px">Prix de vente conseillé</span>
        <h3 style="font-size:22px;color:var(--bois);margin:6px 0">${fcfa(m.prixVenteConseille)}</h3>
        <p class="note" style="margin:0">Prix juste perçu par le marché</p>
      </div>
      <div class="card" style="border-color:var(--vert, #2e7d32)">
        <span class="pill" style="font-size:11px;background:#e8f5e9;color:#2e7d32">Marge nette (+${m.tauxMargePourcent}%)</span>
        <h3 style="font-size:22px;color:#2e7d32;margin:6px 0">+${fcfa(m.margeUnitaireFcfa)}</h3>
        <p class="note" style="margin:0">Bénéfice net par pièce vendue</p>
      </div>
    </div>

    ${H("Décomposition du coût unitaire", "Chaque composant de ton coût de fabrication ou d'achat")}
    <div class="card">
      <div class="grid2">
        ${m.postesDeCouts.filter(x => x.type === "variable").map(c => `
          <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--trait)">
            <span>${esc(c.element)}</span>
            <b>${fcfa(c.montant)}</b>
          </div>
        `).join("")}
      </div>
    </div>

    ${H("Simulateur interactif en direct 🎛️", "Fais glisser le curseur pour voir tes bénéfices réels selon ton volume de ventes")}
    <div class="card" style="background:linear-gradient(135deg, #fff, #FBFBF9);border:1.5px solid var(--bois);padding:20px;border-radius:16px;margin-top:10px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px">
        <div>
          <b style="font-size:16px;color:var(--bois-fonce)">Volume de ventes mensuel simulé</b>
          <p class="note" style="margin:2px 0 0">Ajuste pour tester différents objectifs de vente</p>
        </div>
        <div style="font-size:22px;font-weight:700;color:var(--bois)" id="sim-qty-val">${Math.max(m.pointMortUnitesParMois * 2, 20)} ventes</div>
      </div>

      <input type="range" id="sim-qty-slider" min="1" max="${Math.max(m.pointMortUnitesParMois * 5, 200)}" value="${Math.max(m.pointMortUnitesParMois * 2, 20)}" style="width:100%;margin:12px 0;accent-color:var(--bois)" data-price="${m.prixVenteConseille}" data-unit-margin="${m.margeUnitaireFcfa}" data-fixed-costs="${m.chargesFixesEstimees}">

      <div class="grid3" style="margin-top:16px;background:#fff;padding:16px;border-radius:12px;border:1px solid var(--trait);gap:12px">
        <div>
          <small style="color:var(--gris);font-size:11px">Chiffre d'Affaires</small>
          <h3 style="font-size:18px;margin:4px 0" id="sim-ca-val">${fcfa(Math.max(m.pointMortUnitesParMois * 2, 20) * m.prixVenteConseille)}</h3>
        </div>
        <div>
          <small style="color:var(--gris);font-size:11px">Charges Fixes</small>
          <h3 style="font-size:18px;margin:4px 0">${fcfa(m.chargesFixesEstimees)}</h3>
        </div>
        <div>
          <small style="color:var(--vert, #2e7d32);font-size:11px;font-weight:600">Bénéfice Net dans ta poche</small>
          <h3 style="font-size:20px;margin:4px 0;color:var(--vert, #2e7d32)" id="sim-net-val">+${fcfa((Math.max(m.pointMortUnitesParMois * 2, 20) * m.margeUnitaireFcfa) - m.chargesFixesEstimees)}</h3>
        </div>
      </div>
    </div>
  `;
}

function savingsView(p: Project): string {
  const z = state.tab;
  const m = p.modules.savingsPlan as MoneySavingsView | undefined;
  if (!m) return `<p class="note">Plan d'épargne en cours de calcul...</p>`;

  if (z === "regles") {
    return `
      ${H("Règles d'or anti-dépenses impulsives", "Des astuces psychologiques simples et infaillibles")}
      <div class="grid2">
        ${m.reglesAntiDepenses.map((regle, i) => `
          <div class="card">
            <span class="pill" style="font-size:11px">Règle #${i + 1}</span>
            <p style="font-size:15px;line-height:1.45;margin:10px 0 0">${esc(regle)}</p>
          </div>
        `).join("")}
      </div>
    `;
  }

  if (z === "challenge") {
    return `
      ${H("Challenge d'Épargne Paliers", `Progresse étape par étape vers les ${fcfa(m.montantCible)}`)}
      <div class="card" style="margin-bottom:14px">
        ${cardHead("Suivi de tes versements", "Coche chaque étape au fur et à mesure que tu déposes l'argent sur ton compte épargne ou MoMo dédié.", ["money-challenge"])}
      </div>
      <div class="grid2">
        ${m.challenge.map((step, idx) => `
          <div class="card ${p.checked[`s:challenge:${idx}`] ? "tech-today" : ""}">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
              <span class="pill" style="font-size:11px">${esc(step.etape)}</span>
              <b style="font-size:16px;color:var(--bois)">+${fcfa(step.montantPeriode)}</b>
            </div>
            <p style="font-size:13px;color:var(--gris);margin:0 0 8px">Cumul atteint : <b>${fcfa(step.totalCumule)}</b></p>
            <p class="note" style="margin:0 0 10px">${esc(step.victoire)}</p>
            ${chk(p, `s:challenge:${idx}`, "Versement effectué")}
          </div>
        `).join("")}
      </div>
    `;
  }

  // Par défaut : onglet "objectif"
  return `
    ${H(m.objectif, `Objectif cible : ${fcfa(m.montantCible)}`)}

    <div class="grid3" style="margin-bottom:16px">
      <div class="card">
        <span class="note">Montant cible</span>
        <h3 style="font-size:22px;margin:6px 0">${fcfa(m.montantCible)}</h3>
        <p class="note" style="margin:0">Total à réunir</p>
      </div>
      <div class="card" style="border-color:var(--bois)">
        <span class="pill" style="font-size:11px">Effort mensuel</span>
        <h3 style="font-size:22px;color:var(--bois);margin:6px 0">${fcfa(m.effortMensuel)} <small style="font-size:12px;color:var(--gris)">/ mois</small></h3>
        <p class="note" style="margin:0">Sur une durée de ${m.dureeMois} mois</p>
      </div>
      <div class="card">
        <span class="note">Coussin de sécurité idéal</span>
        <h3 style="font-size:22px;margin:6px 0">${fcfa(m.coussinSecuriteConseille)}</h3>
        <p class="note" style="margin:0">Équivalent à 3 mois de charges</p>
      </div>
    </div>

    <div class="card" style="background:linear-gradient(135deg, #fff, #F8FAF7);border-color:var(--sauge)">
      <h3>Prête à relever le challenge ?</h3>
      <p style="margin:6px 0 14px;font-size:14.5px">Passe sur l'onglet <b>Challenge d'Épargne</b> pour cocher tes étapes semaine par semaine et voir ton solde grimper.</p>
    </div>
  `;
}

export function PanelMoney(p: Project): string {
  if (p.type === "business") return businessView(p);
  if (p.type === "savings") return savingsView(p);
  return budgetView(p);
}
