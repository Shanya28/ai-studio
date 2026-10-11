import type { Project } from "../types";
import { PALETTES, fcfa } from "./palettes";
import { esc } from "../state";

export interface QuoteItem {
  name: string;
  qty: number;
  price: number;
}

export interface QuoteConfig {
  kind: "quote" | "receipt";
  ref: string;
  date: string;
  clientName: string;
  clientPhone: string;
  clientCity: string;
  items: QuoteItem[];
  advancePct: number;
  momoNumber: string;
  momoName: string;
  notes: string;
}

export function defaultQuoteConfig(p: Project, kind: "quote" | "receipt" = "quote"): QuoteConfig {
  const prods = p.modules.products?.products || [];
  const items: QuoteItem[] = prods.length > 0
    ? prods.slice(0, 4).map((x: any) => ({ name: x.name || "Création sur-mesure", qty: 1, price: x.price || 15000 }))
    : [{ name: "Création / Prestation sur-mesure", qty: 1, price: 25000 }];

  const randCode = Math.floor(1000 + Math.random() * 9000);
  const nowStr = new Date().toISOString().split("T")[0]!;

  return {
    kind,
    ref: `${kind === "quote" ? "DEV" : "REC"}-${new Date().getFullYear()}-${randCode}`,
    date: nowStr,
    clientName: "Mme Client(e)",
    clientPhone: "+229 ",
    clientCity: p.place || "Cotonou",
    items,
    advancePct: kind === "receipt" ? 100 : 50,
    momoNumber: p.contactPhone || "+229 ",
    momoName: p.title || "Atelier",
    notes: kind === "quote"
      ? "Délai de confection / réalisation : 7 à 10 jours ouvrés. Essayages sur rendez-vous. Validité du devis : 15 jours."
      : "Règlement bien reçu par Mobile Money. Merci pour votre confiance et à très bientôt pour la livraison !",
  };
}

export function formatQuoteWhatsApp(p: Project, cfg: QuoteConfig): string {
  const total = cfg.items.reduce((s, it) => s + (it.qty * it.price), 0);
  const advance = Math.round(total * (cfg.advancePct / 100));
  const remaining = total - advance;

  let text = `*${cfg.kind === "quote" ? "DEVIS PROFORMA" : "REÇU DE RÈGLEMENT"} - ${p.title.toUpperCase()}*\n`;
  text += `Réf : ${cfg.ref} · Date : ${new Date(cfg.date).toLocaleDateString("fr-FR")}\n`;
  text += `Établi pour : *${cfg.clientName}* (${cfg.clientPhone})\n`;
  text += `--------------------------------\n\n`;

  text += `*DÉTAIL DES PRESTATIONS :*\n`;
  cfg.items.forEach((it, idx) => {
    text += `${idx + 1}. ${it.name} (x${it.qty}) : ${fcfa(it.qty * it.price)}\n`;
  });

  text += `\n*TOTAL : ${fcfa(total)}*\n`;
  if (cfg.kind === "quote") {
    text += `Acompte requis (${cfg.advancePct}%) : *${fcfa(advance)}*\n`;
    if (remaining > 0) text += `Reste dû à la livraison : ${fcfa(remaining)}\n`;
  } else {
    text += `Montant réglé : *${fcfa(advance)}*\n`;
    if (remaining > 0) text += `Solde restant : ${fcfa(remaining)}\n`;
    else text += `Statut : *Solde entièrement réglé*\n`;
  }

  if (cfg.momoNumber && cfg.momoNumber.length > 5) {
    text += `\n*RÈGLEMENT MOBILE MONEY :*\n`;
    text += `Numéro : *${cfg.momoNumber}* (${cfg.momoName})\n`;
  }

  if (cfg.notes) {
    text += `\n_${cfg.notes}_\n`;
  }

  text += `\nÉmis avec soin via Wura`;
  return text;
}

export function exportQuotePdf(p: Project, cfg: QuoteConfig): void {
  let printRoot = document.getElementById("print-root");
  if (!printRoot) {
    printRoot = document.createElement("div");
    printRoot.id = "print-root";
    document.body.appendChild(printRoot);
  }

  const P = PALETTES[p.palette] || PALETTES["rose-or"];
  const accentColor = P.c[0] || "#9A655D";
  const darkColor = P.c[3] || "#2B1F22";

  const total = cfg.items.reduce((s, it) => s + (it.qty * it.price), 0);
  const advance = Math.round(total * (cfg.advancePct / 100));
  const remaining = total - advance;

  const isReceipt = cfg.kind === "receipt";

  printRoot.innerHTML = `
    <div style="padding:40px;max-width:800px;margin:0 auto;background:#fff;color:#1E293B;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;line-height:1.5">
      
      <!-- EN-TÊTE OFFICIEL -->
      <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid ${accentColor};padding-bottom:20px;margin-bottom:28px">
        <div>
          <h1 style="font-size:28px;margin:0;color:${darkColor};font-family:Georgia,serif;letter-spacing:-0.02em">${esc(p.title)}</h1>
          <p style="font-size:13.5px;color:#64748B;margin:4px 0 0">Atelier de création & Prestations officielles</p>
          ${p.contactPhone ? `<p style="font-size:13px;color:#475569;margin:2px 0 0">WhatsApp / Tél : <b>${esc(p.contactPhone)}</b></p>` : ""}
        </div>
        <div style="text-align:right">
          <span style="display:inline-block;padding:6px 14px;border-radius:6px;background:${accentColor};color:#fff;font-weight:700;font-size:14px;letter-spacing:0.04em;text-transform:uppercase">
            ${isReceipt ? "Reçu de Paiement" : "Devis Proforma"}
          </span>
          <div style="margin-top:8px;font-size:13px;color:#64748B">
            N° : <b style="color:#0F172A">${esc(cfg.ref)}</b><br>
            Date : <b>${new Date(cfg.date).toLocaleDateString("fr-FR")}</b>
          </div>
        </div>
      </div>

      <!-- BLOC CLIENT & DESTINATAIRE -->
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:18px 20px;margin-bottom:28px">
        <div>
          <small style="color:#64748B;text-transform:uppercase;font-size:11px;font-weight:700;letter-spacing:0.05em">Émetteur</small>
          <h3 style="font-size:16px;margin:4px 0 2px;color:#0F172A">${esc(p.title)}</h3>
          <p style="font-size:13px;color:#475569;margin:0">Studio : ${esc(p.studio.toUpperCase())} · Wura</p>
          <p style="font-size:13px;color:#475569;margin:0">${esc(p.place || "Cotonou, Bénin")}</p>
        </div>
        <div>
          <small style="color:#64748B;text-transform:uppercase;font-size:11px;font-weight:700;letter-spacing:0.05em">Destinataire / Client(e)</small>
          <h3 style="font-size:16px;margin:4px 0 2px;color:#0F172A">${esc(cfg.clientName)}</h3>
          <p style="font-size:13px;color:#475569;margin:0">Contact : <b>${esc(cfg.clientPhone)}</b></p>
          <p style="font-size:13px;color:#475569;margin:0">Lieu / Ville : ${esc(cfg.clientCity)}</p>
        </div>
      </div>

      <!-- TABLEAU DES PRESTATIONS -->
      <table style="width:100%;border-collapse:collapse;margin-bottom:24px;font-size:13.5px">
        <thead>
          <tr style="background:#0F172A;color:#fff;text-align:left">
            <th style="padding:10px 14px;border-radius:6px 0 0 0">Désignation</th>
            <th style="padding:10px 14px;text-align:center;width:70px">Qté</th>
            <th style="padding:10px 14px;text-align:right;width:130px">Prix unitaire</th>
            <th style="padding:10px 14px;text-align:right;width:140px;border-radius:0 6px 0 0">Total</th>
          </tr>
        </thead>
        <tbody>
          ${cfg.items.map((it, idx) => `
            <tr style="border-bottom:1px solid #E2E8F0;background:${idx % 2 === 0 ? "#fff" : "#F8FAFC"}">
              <td style="padding:12px 14px;font-weight:600;color:#1E293B">${esc(it.name)}</td>
              <td style="padding:12px 14px;text-align:center;color:#475569">${it.qty}</td>
              <td style="padding:12px 14px;text-align:right;color:#475569">${fcfa(it.price)}</td>
              <td style="padding:12px 14px;text-align:right;font-weight:700;color:#0F172A">${fcfa(it.qty * it.price)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>

      <!-- RÉCAPITULATIF FINANCIER -->
      <div style="display:flex;justify-content:flex-end;margin-bottom:32px">
        <div style="width:340px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:16px 20px">
          <div style="display:flex;justify-content:space-between;padding:4px 0;font-size:14px">
            <span style="color:#64748B">Montant Total :</span>
            <b style="font-size:16px;color:#0F172A">${fcfa(total)}</b>
          </div>
          <div style="display:flex;justify-content:space-between;padding:6px 0;border-top:1px dashed #CBD5E1;margin-top:6px;font-size:13.5px">
            <span style="color:${isReceipt ? "#166534" : "#B45309"}">${isReceipt ? "Règlement reçu" : `Acompte requis (${cfg.advancePct}%)`} :</span>
            <b style="color:${isReceipt ? "#166534" : "#B45309"}">${fcfa(advance)}</b>
          </div>
          ${remaining > 0 ? `
            <div style="display:flex;justify-content:space-between;padding:6px 0;border-top:1px dashed #CBD5E1;margin-top:4px;font-size:13.5px">
              <span style="color:#64748B">Solde restant :</span>
              <b style="color:#0F172A">${fcfa(remaining)}</b>
            </div>` : `
            <div style="display:flex;justify-content:space-between;padding:6px 0;border-top:1px dashed #CBD5E1;margin-top:4px;font-size:13.5px">
              <span style="color:#166534">Statut :</span>
              <b style="color:#166534">Intégralement réglé</b>
            </div>
          `}
        </div>
      </div>

      <!-- CONDITIONS & PAIEMENT MOBILE MONEY -->
      <div style="display:grid;grid-template-columns:1.2fr 1fr;gap:20px;padding:18px 20px;background:#FFFBEB;border:1px solid #FEF3C7;border-radius:10px;margin-bottom:30px">
        <div>
          <h4 style="font-size:13px;text-transform:uppercase;color:#92400E;margin:0 0 6px;letter-spacing:0.04em">Modalités & Engagement</h4>
          <p style="font-size:12.5px;color:#78350F;line-height:1.55;margin:0">${esc(cfg.notes)}</p>
        </div>
        <div style="border-left:1px dashed #FDE68A;padding-left:18px">
          <h4 style="font-size:13px;text-transform:uppercase;color:#92400E;margin:0 0 6px;letter-spacing:0.04em">Paiement Mobile Money</h4>
          <p style="font-size:12.5px;color:#78350F;margin:0">Numéro : <b style="font-size:13.5px">${esc(cfg.momoNumber)}</b></p>
          <p style="font-size:12px;color:#92400E;margin:2px 0 0">Bénéficiaire : <b>${esc(cfg.momoName)}</b></p>
          <small style="font-size:11px;color:#B45309;display:block;margin-top:4px">(MTN MoMo · Moov Money · Wave)</small>
        </div>
      </div>

      <!-- SIGNATURE & SCEAU -->
      <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:40px;padding-top:14px;border-top:1px solid #E2E8F0">
        <div style="font-size:11.5px;color:#94A3B8">
          Document officiel généré via <b>Wura</b> · ${p.title}
        </div>
        <div style="text-align:right">
          <p style="font-size:12.5px;color:#64748B;margin:0 0 30px">Pour valoir ce que de droit,<br><b>L'Atelier ${esc(p.title)}</b></p>
          <span style="font-style:italic;font-family:Georgia,serif;font-size:15px;color:${accentColor}">Signature certifiée</span>
        </div>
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

export function QuoteModal(p: Project, initialCfg?: QuoteConfig): string {
  const cfg = initialCfg || defaultQuoteConfig(p);
  const total = cfg.items.reduce((s, it) => s + (it.qty * it.price), 0);

  return `
    <div class="modal-overlay" id="quote-modal-overlay">
      <div class="modal-card" style="max-width:620px;text-align:left;max-height:92vh;overflow-y:auto">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--trait);padding-bottom:12px;margin-bottom:16px">
          <div style="display:flex;align-items:center;gap:10px">
            <div style="width:38px;height:38px;border-radius:10px;background:var(--blush);color:var(--bois-fonce);display:grid;place-items:center">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
            </div>
            <div>
              <h2 style="font-size:19px;margin:0;color:var(--bois-fonce);font-family:Fraunces,serif">Devis & Reçu Professionnel</h2>
              <p style="margin:2px 0 0;font-size:12px;color:var(--gris)">Génère un document PDF certifié et un message WhatsApp prêt à envoyer</p>
            </div>
          </div>
          <button class="btn-close" data-act="close-quote-modal" style="background:none;border:none;font-size:24px;cursor:pointer;color:var(--gris);padding:4px;line-height:1" aria-label="Fermer">×</button>
        </div>

        <div style="display:flex;gap:10px;margin-bottom:16px">
          <button class="btn sm ${cfg.kind === "quote" ? "" : "ghost"}" data-act="set-quote-kind" data-kind="quote" style="flex:1">
            Devis Proforma (Proposition)
          </button>
          <button class="btn sm ${cfg.kind === "receipt" ? "" : "ghost"}" data-act="set-quote-kind" data-kind="receipt" style="flex:1">
            Reçu de Paiement (MoMo)
          </button>
        </div>

        <!-- FORMULAIRE CLIENT -->
        <div style="display:grid;grid-template-columns:1.5fr 1fr;gap:10px;margin-bottom:14px">
          <div>
            <label style="font-size:12px;color:var(--gris);display:block;margin-bottom:4px">Nom de la Cliente</label>
            <input class="inp" id="quote-client-name" value="${esc(cfg.clientName)}" placeholder="Mme Aminata Traoré">
          </div>
          <div>
            <label style="font-size:12px;color:var(--gris);display:block;margin-bottom:4px">WhatsApp / Téléphone</label>
            <input class="inp" id="quote-client-phone" value="${esc(cfg.clientPhone)}" placeholder="+229 97 00 00 00">
          </div>
        </div>

        <!-- LISTE DES ARTICLES -->
        <div style="margin-bottom:16px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
            <label style="font-size:12px;color:var(--gris);font-weight:600">Articles ou Prestations incluses</label>
            <span style="font-size:12.5px;color:var(--bois-fonce);font-weight:600">Total : ${fcfa(total)}</span>
          </div>
          <div id="quote-items-list" style="display:grid;gap:8px">
            ${cfg.items.map((it, idx) => `
              <div style="display:flex;gap:8px;align-items:center;background:var(--fond-carte-subtil);padding:6px 10px;border-radius:10px;border:1px solid var(--trait)">
                <input class="inp quote-item-name" data-idx="${idx}" value="${esc(it.name)}" style="flex:2;font-size:13px;padding:6px 10px" placeholder="Désignation">
                <input class="inp quote-item-qty" type="number" min="1" data-idx="${idx}" value="${it.qty}" style="width:60px;font-size:13px;padding:6px;text-align:center" placeholder="Qté">
                <input class="inp quote-item-price" type="number" step="500" data-idx="${idx}" value="${it.price}" style="width:105px;font-size:13px;padding:6px 10px;text-align:right" placeholder="Prix FCFA">
              </div>
            `).join("")}
          </div>
        </div>

        <!-- MODALITÉS & MOMO -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px">
          <div>
            <label style="font-size:12px;color:var(--gris);display:block;margin-bottom:4px">Acompte demandé (%)</label>
            <select class="inp" id="quote-advance-pct">
              <option value="30" ${cfg.advancePct === 30 ? "selected" : ""}>30% à la commande</option>
              <option value="50" ${cfg.advancePct === 50 ? "selected" : ""}>50% à la commande (Standard)</option>
              <option value="70" ${cfg.advancePct === 70 ? "selected" : ""}>70% à la commande</option>
              <option value="100" ${cfg.advancePct === 100 ? "selected" : ""}>100% règlement total</option>
            </select>
          </div>
          <div>
            <label style="font-size:12px;color:var(--gris);display:block;margin-bottom:4px">Numéro de Réception MoMo</label>
            <input class="inp" id="quote-momo-phone" value="${esc(cfg.momoNumber)}" placeholder="+229 97 00 00 00">
          </div>
        </div>

        <div>
          <label style="font-size:12px;color:var(--gris);display:block;margin-bottom:4px">Mentions & Délais</label>
          <textarea class="inp" id="quote-notes" style="width:100%;height:54px;font-size:12.5px;resize:none">${esc(cfg.notes)}</textarea>
        </div>

        <!-- ACTIONS -->
        <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:20px;padding-top:14px;border-top:1px solid var(--trait);flex-wrap:wrap">
          <button class="btn ghost sm" data-act="share-quote-wa" style="border-color:#25D366;color:#25D366">
            Envoyer par WhatsApp
          </button>
          <button class="btn sm" data-act="print-quote-pdf">
            Télécharger le PDF A4 Officiel
          </button>
        </div>
      </div>
    </div>
  `;
}
