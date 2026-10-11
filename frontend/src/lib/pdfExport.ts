import type { Project } from "../types";
import { PALETTES, fcfa } from "./palettes";
import { esc } from "../state";

export function exportProjectPdf(p: Project): void {
  let printRoot = document.getElementById("print-root");
  if (!printRoot) {
    printRoot = document.createElement("div");
    printRoot.id = "print-root";
    document.body.appendChild(printRoot);
  }

  const palette = PALETTES[p.palette] || PALETTES["rose-argent"];
  const colors = palette.c;

  let bodyContent = "";

  if (p.studio === "money") {
    if (p.type === "business") {
      const m = p.modules.businessPlan;
      bodyContent = `
        <div style="display:flex;justify-content:space-between;border-bottom:2px solid ${colors[0]};padding-bottom:14px;margin-bottom:20px">
          <div>
            <h1 style="font-size:26px;margin:0;color:#2B1F22;font-family:Georgia,serif">Fiche de Rentabilité Micro-Business</h1>
            <p style="font-size:16px;color:#718096;margin:4px 0 0">${esc(m?.activite || p.title)} - ${esc(m?.produitOuPrestation || "")}</p>
          </div>
          <div style="text-align:right">
            <span style="font-size:12px;color:#718096">Wura - Maison de Création</span><br>
            <b style="color:#B9837A">${new Date().toLocaleDateString("fr-FR")}</b>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-bottom:24px">
          <div style="padding:16px;background:#F7FAFC;border:1px solid #E2E8F0;border-radius:10px">
            <small style="color:#718096;text-transform:uppercase;font-size:11px">Coût unitaire</small>
            <h2 style="font-size:22px;margin:4px 0">${m ? fcfa(m.coutRevientUnitaire) : "0"}</h2>
          </div>
          <div style="padding:16px;background:#F7FAFC;border:1px solid #E2E8F0;border-radius:10px">
            <small style="color:#718096;text-transform:uppercase;font-size:11px">Prix conseillé</small>
            <h2 style="font-size:22px;margin:4px 0;color:#2B1F22">${m ? fcfa(m.prixVenteConseille) : "0"}</h2>
          </div>
          <div style="padding:16px;background:#F0FDF4;border:1px solid #BBF7D0;border-radius:10px">
            <small style="color:#166534;text-transform:uppercase;font-size:11px">Marge nette (${m?.tauxMargePourcent || 0}%)</small>
            <h2 style="font-size:22px;margin:4px 0;color:#166534">+${m ? fcfa(m.margeUnitaireFcfa) : "0"}</h2>
          </div>
        </div>

        <div style="padding:18px;background:#FFF7ED;border:1px solid #FFEDD5;border-radius:12px;margin-bottom:24px">
          <h3 style="font-size:16px;margin:0 0 8px;color:#9A3412">Seuil de Rentabilité (Point Mort)</h3>
          <p style="font-size:14px;margin:0 0 6px">Objectif minimal pour couvrir les charges fixes : <b>${m?.pointMortUnitesParMois || 0} ventes / mois</b></p>
          <p style="font-size:13px;color:#718096;margin:0">Chiffre d'affaires mensuel seuil : <b>${m ? fcfa(m.chiffreAffairesSeuil) : "0"}</b> (Charges fixes : ${m ? fcfa(m.chargesFixesEstimees) : "0"})</p>
        </div>

        <h3 style="font-size:16px;border-bottom:1px solid #E2E8F0;padding-bottom:6px">Postes de Coûts Détaillés</h3>
        <table style="width:100%;border-collapse:collapse;margin-top:10px;font-size:13px">
          <thead>
            <tr style="background:#F7FAFC;text-align:left">
              <th style="padding:8px;border:1px solid #E2E8F0">Élément</th>
              <th style="padding:8px;border:1px solid #E2E8F0">Type</th>
              <th style="padding:8px;border:1px solid #E2E8F0;text-align:right">Montant</th>
            </tr>
          </thead>
          <tbody>
            ${(m?.postesDeCouts || []).map((c: any) => `
              <tr>
                <td style="padding:8px;border:1px solid #E2E8F0">${esc(c.element)}</td>
                <td style="padding:8px;border:1px solid #E2E8F0">${c.type === "fixe" ? "Charge fixe mensuelle" : "Coût variable unitaire"}</td>
                <td style="padding:8px;border:1px solid #E2E8F0;text-align:right"><b>${fcfa(c.montant)}</b></td>
              </tr>
            `).join("")}
          </tbody>
        </table>

        <div style="margin-top:24px">
          <h3 style="font-size:16px;border-bottom:1px solid #E2E8F0;padding-bottom:6px">Recommandations & Leviers</h3>
          <ul style="font-size:13px;line-height:1.6;margin-top:8px;padding-left:20px">
            ${(m?.leviersRentabilite || []).map((l: any) => `<li>${esc(l)}</li>`).join("")}
          </ul>
        </div>
      `;
    } else {
      const m = p.modules.budgetPlan;
      bodyContent = `
        <div style="display:flex;justify-content:space-between;border-bottom:2px solid ${colors[0]};padding-bottom:14px;margin-bottom:20px">
          <div>
            <h1 style="font-size:26px;margin:0;color:#2B1F22;font-family:Georgia,serif">Plan Budgétaire 50/30/20</h1>
            <p style="font-size:16px;color:#718096;margin:4px 0 0">${esc(p.title)} - Revenu mensuel : <b>${m ? fcfa(m.revenuEstime) : "0"}</b></p>
          </div>
          <div style="text-align:right">
            <span style="font-size:12px;color:#718096">Wura - Maison de Création</span><br>
            <b style="color:#B9837A">${new Date().toLocaleDateString("fr-FR")}</b>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-bottom:24px">
          <div style="padding:16px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px">
            <small style="color:#64748B;font-size:11px">Besoins Essentiels (50%)</small>
            <h2 style="font-size:20px;margin:4px 0">${m ? fcfa(Math.round(m.revenuEstime * m.partBesoins)) : "0"}</h2>
          </div>
          <div style="padding:16px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px">
            <small style="color:#64748B;font-size:11px">Plaisirs & Envies (30%)</small>
            <h2 style="font-size:20px;margin:4px 0">${m ? fcfa(Math.round(m.revenuEstime * m.partEnvies)) : "0"}</h2>
          </div>
          <div style="padding:16px;background:#F0FDF4;border:1px solid #BBF7D0;border-radius:10px">
            <small style="color:#166534;font-size:11px">Épargne & Avenir (20%)</small>
            <h2 style="font-size:20px;margin:4px 0;color:#166534">${m ? fcfa(Math.round(m.revenuEstime * m.partEpargne)) : "0"}</h2>
          </div>
        </div>

        <h3 style="font-size:16px;border-bottom:1px solid #E2E8F0;padding-bottom:6px">Enveloppes MoMo / Cash Réparties</h3>
        <table style="width:100%;border-collapse:collapse;margin-top:10px;font-size:13px">
          <thead>
            <tr style="background:#F8FAFC;text-align:left">
              <th style="padding:8px;border:1px solid #E2E8F0">Enveloppe</th>
              <th style="padding:8px;border:1px solid #E2E8F0">Canal</th>
              <th style="padding:8px;border:1px solid #E2E8F0">Fréquence</th>
              <th style="padding:8px;border:1px solid #E2E8F0;text-align:right">Plafond</th>
            </tr>
          </thead>
          <tbody>
            ${(m?.enveloppes || []).map((env: any) => `
              <tr>
                <td style="padding:8px;border:1px solid #E2E8F0"><b>${esc(env.nom)}</b></td>
                <td style="padding:8px;border:1px solid #E2E8F0">${esc(env.canal)}</td>
                <td style="padding:8px;border:1px solid #E2E8F0">${esc(env.frequence)}</td>
                <td style="padding:8px;border:1px solid #E2E8F0;text-align:right"><b>${fcfa(env.plafondMensuel)}</b></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;
    }
  } else if (p.studio === "brand") {
    const s = p.modules.strategy, prods = p.modules.products?.products || [];
    bodyContent = `
      <div style="display:flex;justify-content:space-between;border-bottom:2px solid ${colors[0]};padding-bottom:14px;margin-bottom:20px">
        <div>
          <h1 style="font-size:28px;margin:0;color:#2B1F22;font-family:Georgia,serif">Brand Kit Officiel : ${esc(p.title)}</h1>
          <p style="font-size:15px;color:#718096;margin:4px 0 0">Identité visuelle, positionnement et fiches produits</p>
        </div>
        <div style="text-align:right">
          <span style="font-size:12px;color:#718096">Wura - Maison de Création</span><br>
          <b style="color:#B9837A">${new Date().toLocaleDateString("fr-FR")}</b>
        </div>
      </div>

      <div style="padding:16px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;margin-bottom:24px">
        <h3 style="font-size:15px;margin:0 0 6px;color:#2B1F22">Positionnement de la marque</h3>
        <p style="font-size:14px;line-height:1.5;margin:0;color:#475569">« ${esc(s?.positionnement || "Marque structurée")} »</p>
      </div>

      <div style="margin-bottom:24px">
        <h3 style="font-size:15px;border-bottom:1px solid #E2E8F0;padding-bottom:6px">Palette de Couleurs Officielle</h3>
        <div style="display:flex;gap:16px;margin-top:12px">
          ${colors.map((c, i) => `
            <div style="text-align:center">
              <div style="width:50px;height:50px;border-radius:10px;background:${c};border:1px solid rgba(0,0,0,0.1);margin-bottom:6px"></div>
              <small style="font-family:monospace;font-size:11px">${c}</small>
            </div>
          `).join("")}
        </div>
      </div>

      <div>
        <h3 style="font-size:15px;border-bottom:1px solid #E2E8F0;padding-bottom:6px">Catalogue Produits & Tarification</h3>
        <table style="width:100%;border-collapse:collapse;margin-top:10px;font-size:13px">
          <thead>
            <tr style="background:#F8FAFC;text-align:left">
              <th style="padding:8px;border:1px solid #E2E8F0">Produit</th>
              <th style="padding:8px;border:1px solid #E2E8F0">Description</th>
              <th style="padding:8px;border:1px solid #E2E8F0;text-align:right">Prix conseillé</th>
            </tr>
          </thead>
          <tbody>
            ${prods.map((prod: any) => `
              <tr>
                <td style="padding:8px;border:1px solid #E2E8F0"><b>${esc(prod.name)}</b></td>
                <td style="padding:8px;border:1px solid #E2E8F0">${esc(prod.desc || "")}</td>
                <td style="padding:8px;border:1px solid #E2E8F0;text-align:right"><b>${fcfa(prod.price)}</b></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  } else {
    // Event / Cérémonies / Autre
    const sched = p.modules.timeline || p.modules.schedule?.steps || [];
    bodyContent = `
      <div style="display:flex;justify-content:space-between;border-bottom:2px solid ${colors[0]};padding-bottom:14px;margin-bottom:20px">
        <div>
          <h1 style="font-size:28px;margin:0;color:#2B1F22;font-family:Georgia,serif">Fiche Organisation : ${esc(p.title)}</h1>
          <p style="font-size:15px;color:#718096;margin:4px 0 0">Date : ${p.date ? new Date(p.date).toLocaleDateString("fr-FR") : "À confirmer"} · Lieu : ${esc(p.place || "À confirmer")}</p>
        </div>
        <div style="text-align:right">
          <span style="font-size:12px;color:#718096">Wura - Maison de Création</span><br>
          <b style="color:#B9837A">${new Date().toLocaleDateString("fr-FR")}</b>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-bottom:24px">
        <div style="padding:14px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px">
          <small style="color:#64748B;font-size:11px">Invitées</small>
          <h3 style="margin:4px 0">${p.guestList.filter(g => g.status === "Vient").length} / ${p.guests || "?"} confirmées</h3>
        </div>
        <div style="padding:14px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px">
          <small style="color:#64748B;font-size:11px">Budget global</small>
          <h3 style="margin:4px 0">${fcfa(p.budget)}</h3>
        </div>
        <div style="padding:14px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px">
          <small style="color:#64748B;font-size:11px">Ambiance</small>
          <h3 style="margin:4px 0;font-size:16px">${esc(p.vibe)}</h3>
        </div>
      </div>

      <h3 style="font-size:16px;border-bottom:1px solid #E2E8F0;padding-bottom:6px">Déroulé & Planning Horaire</h3>
      <table style="width:100%;border-collapse:collapse;margin-top:10px;font-size:13px">
        <thead>
          <tr style="background:#F8FAFC;text-align:left">
            <th style="padding:8px;border:1px solid #E2E8F0;width:90px">Heure</th>
            <th style="padding:8px;border:1px solid #E2E8F0">Étape</th>
            <th style="padding:8px;border:1px solid #E2E8F0">Détails</th>
          </tr>
        </thead>
        <tbody>
          ${sched.map((s: any) => `
            <tr>
              <td style="padding:8px;border:1px solid #E2E8F0"><b>${esc(s.time || "")}</b></td>
              <td style="padding:8px;border:1px solid #E2E8F0"><b>${esc(s.label || s.title || "")}</b></td>
              <td style="padding:8px;border:1px solid #E2E8F0">${esc(s.desc || s.notes || "")}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `;
  }

  printRoot.innerHTML = `
    <div class="doc-page" style="padding:28px;max-width:800px;margin:0 auto;background:#fff;font-family:'Inter',sans-serif">
      ${bodyContent}
      <div style="margin-top:40px;border-top:1px dotted #CBD5E1;padding-top:12px;text-align:center;font-size:11px;color:#94A3B8">
        Document officiel généré par Wura - Maison de Création
      </div>
    </div>
  `;

  document.body.classList.add("printing");
  window.print();

  window.addEventListener("afterprint", () => {
    document.body.classList.remove("printing");
    if (printRoot) printRoot.innerHTML = "";
  }, { once: true });
}
