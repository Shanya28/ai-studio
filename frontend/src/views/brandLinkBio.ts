import { assetUrl } from "../lib/api";
import type { PublicInvite } from "../types";
import { PALETTES, fcfa } from "../lib/palettes";
import { logoCard } from "../lib/cards";
import { esc } from "../state";

export function BrandLinkInBio(pv: PublicInvite, isOwner = false): string {
  const P = PALETTES[pv.palette] || PALETTES["rose-or"];
  const bgMain = P.c[2] || "#FAF5F2";
  const darkInk = P.c[3] || "#2B1F22";
  const primary = P.c[0] || "#9A655D";

  const rawPhone = (pv.contactPhone || "").replace(/[^0-9]/g, "");
  const waUrl = rawPhone
    ? `https://wa.me/${rawPhone}?text=${encodeURIComponent(`Bonjour ${pv.title} ! Je vous contacte depuis votre boutique Link-in-Bio.`)}`
    : `https://wa.me/?text=${encodeURIComponent(`Découvre la boutique officielle de ${pv.title} : ${location.href}`)}`;

  const products = pv.products || [];
  const strat = pv.strategy;
  const visual = pv.visual;

  return `
    <div class="brand-bio-page" style="
      min-height:100vh;
      background:linear-gradient(180deg, ${bgMain} 0%, #FFFFFF 100%);
      padding:24px 16px 80px;
      display:flex;
      flex-direction:column;
      align-items:center;
      color:${darkInk};
      font-family:'Instrument Sans',-apple-system,sans-serif;
    ">
      <div style="width:min(480px, 100%);text-align:center">
        
        ${isOwner ? `
          <div style="background:rgba(0,0,0,0.06);border-radius:12px;padding:8px 14px;margin-bottom:18px;display:flex;justify-content:space-between;align-items:center;font-size:12.5px">
            <span>Aperçu de ton Mini-Site Link-in-Bio</span>
            <button class="btn ghost sm" data-go="project" style="padding:4px 10px;font-size:12px">Revenir au projet</button>
          </div>
        ` : ""}

        <!-- HEADER MARQUE -->
        <div style="margin-bottom:20px;position:relative">
          ${pv.photo ? `
            <div style="width:96px;height:96px;border-radius:24px;margin:0 auto 14px;overflow:hidden;box-shadow:0 12px 28px -10px rgba(0,0,0,0.2);border:2px solid #fff">
              <img src="${esc(assetUrl(pv.photo))}" alt="${esc(pv.title)}" style="width:100%;height:100%;object-fit:cover">
            </div>
          ` : `
            <div style="width:96px;height:96px;border-radius:24px;margin:0 auto 14px;overflow:hidden;box-shadow:0 12px 28px -10px rgba(0,0,0,0.2);background:#fff;border:1px solid rgba(0,0,0,0.08);display:grid;place-items:center;padding:10px">
              ${logoCard(pv.title, P.c, visual?.logo || "wordmark", 120)}
            </div>
          `}

          <h1 style="font-family:'Fraunces',Georgia,serif;font-size:26px;margin:0;letter-spacing:-0.02em;color:${darkInk}">
            ${esc(pv.title)}
          </h1>

          <div style="display:inline-flex;align-items:center;gap:6px;margin-top:6px;padding:3px 10px;border-radius:999px;background:rgba(0,0,0,0.05);font-size:11.5px;font-weight:600;color:${primary}">
            <span>✓ Maison Créatrice Officielle</span>
          </div>

          ${strat?.positionnement ? `
            <p style="margin:12px 0 0;font-size:14px;line-height:1.5;color:#475569;font-style:italic">
              « ${esc(strat.positionnement)} »
            </p>
          ` : ""}
        </div>

        <!-- BOUTONS D'ACTION LINK-IN-BIO -->
        <div style="display:grid;gap:10px;margin-bottom:28px">
          <a href="${waUrl}" target="_blank" rel="noopener" class="btn" style="
            display:flex;align-items:center;justify-content:center;gap:10px;
            padding:14px 20px;border-radius:16px;background:#25D366;color:#fff;
            text-decoration:none;font-weight:600;font-size:15px;box-shadow:0 8px 20px -8px rgba(37,211,102,0.5);
            transition:transform .15s ease;
          ">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2z"/></svg>
            <span>Commander sur WhatsApp</span>
          </a>

          ${pv.contactPhone ? `
            <div style="font-size:12px;color:#64748B">
              Ligne directe atelier : <b>${esc(pv.contactPhone)}</b> · Réponse rapide
            </div>
          ` : ""}
        </div>

        <!-- CATALOGUE PRODUITS -->
        ${products.length > 0 ? `
          <div style="margin-bottom:30px;text-align:left">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;padding:0 4px">
              <h2 style="font-size:18px;font-family:'Fraunces',serif;margin:0;color:${darkInk}">Collection de Lancement</h2>
              <span style="font-size:12px;color:#64748B">${products.length} pièce${products.length > 1 ? "s" : ""}</span>
            </div>

            <div style="display:grid;gap:12px">
              ${products.map(prod => {
                const prodMsg = encodeURIComponent(`Bonjour ${pv.title} ! Je souhaite commander la pièce « ${prod.name} » (${fcfa(prod.price)}) vue sur votre vitrine Link-in-Bio.`);
                const prodWa = rawPhone ? `https://wa.me/${rawPhone}?text=${prodMsg}` : `https://wa.me/?text=${prodMsg}`;
                return `
                  <div style="
                    background:#FFFFFF;border-radius:18px;padding:16px 18px;
                    border:1px solid rgba(0,0,0,0.07);box-shadow:0 6px 18px -8px rgba(0,0,0,0.06);
                    display:flex;justify-content:space-between;align-items:center;gap:12px;
                  ">
                    <div style="min-width:0;flex:1">
                      <b style="font-size:15px;display:block;color:#0F172A;font-weight:600">${esc(prod.name)}</b>
                      ${prod.note ? `<small style="color:#64748B;font-size:12px;display:block;margin-top:2px">${esc(prod.note)}</small>` : ""}
                      <div style="margin-top:6px;display:inline-block;padding:3px 10px;border-radius:8px;background:${bgMain};color:${primary};font-weight:700;font-size:13.5px">
                        ${fcfa(prod.price)}
                      </div>
                    </div>
                    <a href="${prodWa}" target="_blank" rel="noopener" class="btn sm" style="
                      background:${primary};color:#fff;border-radius:12px;padding:8px 14px;
                      text-decoration:none;font-size:12.5px;white-space:nowrap;flex-shrink:0
                    ">
                      Commander
                    </a>
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        ` : ""}

        <!-- VALEURS & CHARTE DE LA MAISON -->
        ${strat?.valeurs?.length ? `
          <div style="background:#FFFFFF;border-radius:18px;padding:18px;border:1px solid rgba(0,0,0,0.07);margin-bottom:24px;text-align:left">
            <h3 style="font-size:14px;text-transform:uppercase;letter-spacing:0.06em;color:#64748B;margin:0 0 10px;font-weight:600">
              Engagements & Esprit
            </h3>
            <div style="display:flex;flex-wrap:wrap;gap:6px">
              ${strat.valeurs.map((val: string) => `
                <span style="font-size:12px;padding:4px 10px;border-radius:999px;background:${bgMain};color:${darkInk};border:1px solid rgba(0,0,0,0.05)">
                  ${esc(val)}
                </span>
              `).join("")}
            </div>
          </div>
        ` : ""}

        <!-- FOOTER & BRANDING -->
        <div style="margin-top:30px;font-size:12.5px;color:#94A3B8">
          ${pv.branding ? `
            <a href="${location.origin}${location.pathname}#/landing" style="text-decoration:none;color:inherit;display:inline-block">
              Boutique propulsée par <b>L'Atelier de Création</b> · Lance ta marque
            </a>
          ` : `
            <span>© ${new Date().getFullYear()} ${esc(pv.title)} · Tous droits réservés</span>
          `}
        </div>

      </div>
    </div>
  `;
}
