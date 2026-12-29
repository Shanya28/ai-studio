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

  const s = p.modules.strategy, prods = p.modules.products?.products || [];
  const bodyContent = `
      <div style="display:flex;justify-content:space-between;border-bottom:2px solid ${colors[0]};padding-bottom:14px;margin-bottom:20px">
        <div>
          <h1 style="font-size:28px;margin:0;color:#2B1F22;font-family:Georgia,serif">Fiche de marque : ${esc(p.title)}</h1>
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
                <td style="padding:8px;border:1px solid #E2E8F0">${esc(prod.note || "")}</td>
                <td style="padding:8px;border:1px solid #E2E8F0;text-align:right"><b>${fcfa(prod.price)}</b></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  printRoot.innerHTML = `
    <div class="doc-page" style="padding:28px;max-width:800px;margin:0 auto;background:#fff;font-family:'Inter',sans-serif">
      ${bodyContent}
      <div style="margin-top:40px;border-top:1px dotted #CBD5E1;padding-top:12px;text-align:center;font-size:11px;color:#94A3B8">
        Document préparé avec Wura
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
