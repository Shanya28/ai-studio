import type { Project, ShopLook } from "../types";
import { productPhotoOf } from "../lib/productPhotos";
import { assetUrl } from "../lib/api";
import { PALETTES } from "../lib/palettes";
import { logoCard } from "../lib/cards";
import { photo, photoUrl } from "../lib/photo";
import { BrandLinkInBio, storefrontOf } from "../views/brandLinkBio";
import { state, esc, publicLink } from "../state";
import { cardHead } from "../fx";
import { fold } from "../lib/fold";

const LOGO_LABEL: Record<string, string> = { wordmark: "Le nom écrit", monogramme: "Les initiales", embleme: "Un symbole" };

/** Trois mises en page de la boutique (views/brandLinkBio.ts), chacune avec son petit plan. */
const LOOKS: [ShopLook, string, string][] = [
  ["classique", "Classique", `<rect width="54" height="34" rx="5" opacity=".5"/><rect y="39" width="25" height="19" rx="3"/><rect x="29" y="39" width="25" height="19" rx="3"/><rect y="61" width="25" height="19" rx="3"/><rect x="29" y="61" width="25" height="19" rx="3"/>`],
  ["photo", "Grande photo", `<rect width="54" height="56" rx="5" opacity=".5"/><rect y="61" width="38" height="19" rx="3"/><rect x="42" y="61" width="12" height="19" rx="3"/>`],
  ["catalogue", "Catalogue", `<circle cx="6" cy="6" r="6" opacity=".5"/><rect x="16" y="3" width="30" height="6" rx="3" opacity=".5"/><rect y="17" width="26" height="30"/><rect x="28" y="17" width="26" height="30"/><rect y="50" width="26" height="30"/><rect x="28" y="50" width="26" height="30"/>`],
];
const SHOP_FIELDS: ["notice" | "delivery" | "payment" | "instagram" | "tiktok", string, string, number][] = [
  ["notice", "Message du moment, tout en haut", "ex : Livraison offerte à Cotonou ce week-end", 90],
  ["delivery", "Livraison", "ex : Cotonou et Calavi, 1 000 FCFA, sous 48 h", 200],
  ["payment", "Paiement", "ex : Mobile Money ou espèces à la livraison", 200],
  ["instagram", "Ton Instagram", "ex : perles.awa", 120],
  ["tiktok", "Ton TikTok", "ex : perles.awa", 120],
];

function chk(p: Project, k: string, l: string): string {
  return `<label class="check ${p.checked[k] ? "done" : ""}"><input type="checkbox" data-check="${esc(k)}" ${p.checked[k] ? "checked" : ""}><span>${esc(l)}</span></label>`;
}

export function PanelBrand(p: Project, part?: string): string {
  const z = state.tab, P = PALETTES[p.palette];
  const names = p.modules.names, visual = p.modules.visual,
    products = p.modules.products?.products, packaging = p.modules.packaging, social = p.modules.social, launch = p.modules.launch;

  /* Onglet Marque : ce qu'elle montre au monde, nom, slogan, logo, couleurs, et rien d'autre.
     Positionnement, cible, personnalité, valeurs, polices, codes couleur, ordre du déballage et
     calendrier Instagram ne s'affichent plus (29 décembre 2026, « des infos inutiles pour créer sa
     marque ») : aucune action derrière. Ils restent dans p.modules, rien n'est effacé. Chaque
     morceau sert aussi seul d'étape du parcours guidé (part, lib/guide.ts). */
  const titled = !part;
  const pieces: Record<string, () => string> = {
    nom: () => `
    <div class="card">${cardHead(titled ? "Ton nom" : "", "", ["brand-names"])}
      ${names && !names.names.some((n: any) => n.name === p.title) ? `<div class="kv name-row"><span><b>${esc(p.title)}</b></span><em class="pill" style="white-space:nowrap;font-style:normal">Nom actuel</em></div>` : ""}
      ${names ? names.names.map((n: any) => `<div class="kv name-row"><span><b>${esc(n.name)}</b><small class="note" style="display:block;margin:2px 0 0">${esc(n.why)}</small></span>
        ${p.title === n.name ? `<em class="pill" style="white-space:nowrap;font-style:normal">Nom actuel</em>` : `<button class="btn ghost sm" data-act="pick-name" data-name="${esc(n.name)}">Choisir</button>`}</div>`).join("") : `<p class="note">Indisponible pour le moment.</p>`}</div>`,
    slogan: () => `
    ${names?.taglines?.length ? `<div class="card" style="margin-top:12px">${titled ? "<h3>Slogan</h3>" : ""}
      ${names.taglines.map((t: string, ix: number) => `<div class="kv name-row"><span><b>${esc(t)}</b></span>
        ${ix === 0 ? `<em class="pill" style="white-space:nowrap;font-style:normal">Slogan actuel</em>` : `<button class="btn ghost sm" data-act="pick-tagline" data-tagline="${esc(t)}">Choisir</button>`}</div>`).join("")}</div>` : ""}`,
    logo: () => `
${titled ? `<h2 class="p-sec">Logo</h2>` : ""}
    <div class="logo-grid">${["wordmark", "monogramme", "embleme"].map(k => `
      <button class="card logo-card ${visual && visual.logo === k ? "on" : ""}" data-act="pick-logo" data-logo="${k}">
        ${logoCard(p.title, P.c, k, 200, photoUrl(p, "brand"))}<div style="padding-top:10px;font-size:13.5px">${LOGO_LABEL[k]}</div></button>`).join("")}</div>
    <div style="display:flex;gap:8px;margin:12px 0 0;flex-wrap:wrap;align-items:center">
      <button class="btn sm" data-act="download-logo">Télécharger le logo</button>
      ${photoUrl(p, "brand") ? "" : `<button class="btn ghost sm" data-regen-image="brand">Créer la photo de fond</button>`}
    </div>`,
    couleurs: () => `
${titled ? `<h2 class="p-sec">Couleurs</h2>` : ""}
    <div class="card"><p class="note" style="margin:0 0 10px">${esc(P.name)} · change-les, le logo et le packaging suivent.</p>
      <div class="swatches">${P.c.map(c => `<div class="sw"><i style="background:${c}"></i></div>`).join("")}</div>
      <div class="styles" style="margin-top:14px">${Object.entries(PALETTES).map(([k, v]) => `<button class="style-dot ${p.palette === k ? "on" : ""}" data-pal="${k}" title="${v.name}" style="background:linear-gradient(135deg,${v.c[1]},${v.c[3]})"></button>`).join("")}</div></div>`,
  };
  if (part && pieces[part]) return pieces[part]!();
  if (z === "identite") return ["nom", "slogan", "logo", "couleurs"].map((k) => pieces[k]!()).join("");

  if (z === "produits") {
    return `
    ${products?.[0] ? `<div class="tile" style="height:220px;margin-bottom:14px">${photo(p, "product", `Photo produit : ${products[0].name}`)}<b>${esc(products[0].name)}</b></div>` : ""}
    <div class="card">${cardHead("Ta collection", products ? `${products.length} pièce${products.length > 1 ? "s" : ""}` : "", ["brand-premium", "brand-access"])}
      ${products ? `<div class="prod-list">
      ${products.map((x: any, ix: number) => { const ph = productPhotoOf(p, x.name); return `<div class="prod-row">
        <div class="prod-photo-cell">${ph
          ? `<img src="${esc(assetUrl(ph) ?? "")}" alt="${esc(x.name)}"><button class="prod-photo-x" data-prod-photo-del="${esc(x.name)}" aria-label="Retirer la photo de ${esc(x.name)}">×</button>`
          : `<label class="prod-photo-add" for="prod-photo-${ix}">Ajouter ta photo</label>`}
          <input type="file" id="prod-photo-${ix}" accept="image/jpeg,image/png" data-prod-photo="${esc(x.name)}" hidden></div>
        <div class="prod-fields">
          <input class="spend prod-name" type="text" data-prod-idx="${ix}" data-prod-field="name" value="${esc(x.name)}" placeholder="Nom de la pièce" aria-label="Nom de la pièce">
          <div class="prod-line">
            <label class="prod-price"><input class="spend" type="number" min="100" step="500" data-prod-idx="${ix}" data-prod-field="price" value="${x.price}" aria-label="Prix conseillé de ${esc(x.name)}"><span>FCFA</span></label>
            <button class="chip" data-prod-del="${ix}" title="Retirer">Retirer</button>
          </div>
        </div>
      </div>`; }).join("")}
      </div>
      <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">
        <input class="inp" id="new-prod-name" placeholder="Nouvelle pièce (ex : Robe wax)" style="flex:1 1 100%;min-width:0">
        <input class="inp" id="new-prod-price" type="number" min="100" step="500" placeholder="Prix en FCFA" style="flex:1;min-width:0">
        <button class="btn sm" data-act="add-product">Ajouter</button>
      </div>
      <p class="note" style="margin:14px 0 0">Ajoute la vraie photo de chaque pièce : elle s'affiche dans ta boutique.</p>` : `<p class="note">Indisponible pour le moment.</p>`}</div>
    <h2 class="p-sec">Packaging</h2>
    ${packaging ? `<div class="tile" style="height:260px;margin-bottom:4px">${photo(p, "packaging", `Packaging de ${p.title}`)}<b>Packaging</b></div>
    ${fold("brand-pack", "Ce qu'il contient", packaging.items.map((it: any) => `<div class="kv"><span>${esc(it.name)}</span><b style="max-width:62%;text-align:right">${esc(it.detail)}</b></div>`).join(""))}` : `<p class="note">Indisponible.</p>`}`;
  }

  if (z === "vitrine") {
    const bioUrl = publicLink(p), shop = p.shop ?? {};
    const waShareMsg = `Découvre ma boutique officielle ${p.title} en ligne : ${bioUrl}`;

    return `
      <div class="card">
        <h3>Ta boutique en ligne</h3>
        <p class="note" style="margin:4px 0 12px">Mets ce lien dans ta bio Instagram ou sur ton statut WhatsApp.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn sm" data-act="copy-link-in-bio" data-url="${esc(bioUrl)}">Copier le lien</button>
          <a href="https://wa.me/?text=${encodeURIComponent(waShareMsg)}" target="_blank" rel="noopener" class="btn ghost sm" style="text-decoration:none">Partager sur WhatsApp</a>
          <button class="btn ghost sm" data-go="public">Ouvrir</button>
        </div>
      </div>

      ${fold("brand-phone", "Ton numéro WhatsApp", `<p class="note" style="margin:0 0 10px">Les commandes de ta boutique arrivent sur ce numéro.</p>
        <div style="display:flex;gap:8px">
          <input class="inp" id="brand-contact-phone" value="${esc(p.contactPhone || "")}" placeholder="+229 97 00 00 00" style="flex:1;min-width:0">
          <button class="btn sm" data-act="save-contact-phone">Enregistrer</button>
        </div>`, { open: !p.contactPhone, sub: p.contactPhone ? esc(p.contactPhone) : "à ajouter" })}

      <h2 class="p-sec">L'allure de ta boutique</h2>
      <div class="look-grid">${LOOKS.map(([k, label, icon]) => `<button class="look ${(shop.look ?? "classique") === k ? "on" : ""}" data-shop-look="${k}" aria-pressed="${(shop.look ?? "classique") === k}"><svg viewBox="0 0 54 80" fill="currentColor" aria-hidden="true">${icon}</svg>${label}</button>`).join("")}</div>

      <div class="card cover-row" style="margin-top:12px">
        ${shop.cover ? `<img src="${esc(assetUrl(shop.cover) ?? "")}" alt="Ta photo de couverture">` : ""}
        <div><b>Ta photo de couverture</b>
          <p class="note" style="margin:2px 0 10px">${shop.cover ? "Elle ouvre ta boutique." : "Toi, ton atelier ou tes pièces, tout en haut de ta boutique."}</p>
          <label class="btn sm" for="shop-cover">${shop.cover ? "Changer" : "Mettre ma photo"}</label>
          ${shop.cover ? `<button class="btn ghost sm" data-act="shop-cover-del">Retirer</button>` : ""}
          <input type="file" id="shop-cover" accept="image/*" hidden></div>
      </div>

      ${fold("brand-shop-infos", "Message et infos pratiques", `<div class="shop-fields">
        <p class="note" style="margin:0">Tout est facultatif et s'enregistre tout seul. Ce que tu laisses vide n'apparaît pas.</p>
        ${SHOP_FIELDS.map(([k, label, ph, max]) => `<label for="shop-${k}">${label}</label><input class="inp" id="shop-${k}" data-shop-field="${k}" maxlength="${max}" placeholder="${esc(ph)}" value="${esc(shop[k] ?? "")}">`).join("")}</div>`)}

      <h2 class="p-sec">Aperçu</h2>
      <div style="border-radius:24px;border:1px solid var(--trait);overflow:hidden;box-shadow:var(--card-shadow)">
        ${BrandLinkInBio(storefrontOf(p), true, "embed")}
      </div>
    `;
  }

  /* Onglet Lancement : les étapes à cocher d'abord, puis Instagram (bio visible, première
     publication et légendes repliées). */
  return `
    <div class="card">${cardHead("Plan de lancement", launch ? (n => `${n} tâche${n > 1 ? "s" : ""} faite${n > 1 ? "s" : ""}`)(Object.values(p.checked).filter(Boolean).length) : "", ["brand-launch"])}
      ${launch ? launch.groups.map((g: any) => `<div class="list-group"><h4>${esc(g.group)}</h4>
      ${g.items.map((it: string, ix: number) => chk(p, `l:${g.group}:${ix}`, it)).join("")}</div>`).join("") : `<p class="note">Indisponible.</p>`}</div>

    ${social ? `<h2 class="p-sec">Instagram</h2>
    <div class="card"><h3 style="font-size:17px">Ta bio</h3><div class="msg" id="bio">${esc(social.bio)}</div>
      <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
        <button class="btn ghost sm" data-copy="bio">Copier</button>
      </div></div>
    ${fold("brand-post1", "Première publication", `<div class="tile" style="height:220px">${photo(p, "social", `Visuel de publication : ${social.calendar[0]?.idea || ""}`)}<b>${esc(social.calendar[0]?.idea || "")}</b></div>`)}
    ${fold("brand-caps", "Légendes prêtes à copier", cardHead("", "", ["brand-captions"]) + social.captions.map((c: string, ix: number) => `<div class="msg" id="cap${ix}" style="margin-top:${ix ? 12 : 0}px">${esc(c)}</div>
      <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><button class="btn ghost sm" data-copy="cap${ix}">Copier</button><button class="btn ghost sm" data-share-msg="cap${ix}">WhatsApp</button></div>`).join(""), { sub: `${social.captions.length}` })}` : ""}`;
}
