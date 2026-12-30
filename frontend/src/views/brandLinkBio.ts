import { assetUrl } from "../lib/api";
import type { Project, PublicInvite } from "../types";
import { PALETTES, priceFcfa } from "../lib/palettes";
import { logoCard, initials } from "../lib/cards";
import { photoUrl } from "../lib/photo";
import { waTo, waNumber } from "../lib/whatsapp";
import { productPhotoOf } from "../lib/productPhotos";
import { cartOf, orderText, qtyOf } from "../lib/cart";
import { esc } from "../state";

/* ---------- VITRINE D'UNE MARQUE (/b/:slug) ----------
   La page que la créatrice met dans sa bio Instagram ou sur son statut WhatsApp. Tout part de
   sa palette (une palette, cinq teintes : c[0] la plus claire, c[4] l'encre), de sa photo
   d'ambiance et de ses textes écrits pour ses clientes (slogan, bio) ; jamais de la stratégie
   interne (positionnement, cible), qui n'est pas faite pour être lue par elles. Les photos sont
   celles générées pour la marque, ou sa propre couverture ; une photo absente n'est remplacée par rien d'autre que les
   aplats de la palette (voir CLAUDE.md). Trois allures au choix (pv.shop.look, réglées dans
   l'onglet Boutique) : même contenu, même ordre, seule la mise en page change. Styles dans
   styles.css, préfixe .bb-. */

const WA_ICON = `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2m.01 1.67c2.2 0 4.26.86 5.82 2.42a8.23 8.23 0 0 1 2.41 5.83c0 4.54-3.7 8.24-8.24 8.24-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.19 8.19 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24m4.52 11.66c-.25-.13-1.47-.72-1.7-.81-.23-.08-.39-.13-.56.13-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.13-1.06-.39-2.02-1.25-.75-.67-1.26-1.5-1.4-1.75-.15-.25-.02-.39.11-.51.11-.11.25-.29.38-.44.12-.14.17-.25.25-.42.08-.17.04-.31-.02-.44-.06-.13-.56-1.35-.77-1.85-.2-.49-.41-.42-.56-.43h-.48c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.1 0 1.24.9 2.44 1.03 2.61.12.17 1.77 2.7 4.29 3.79.6.26 1.07.41 1.43.53.6.19 1.15.16 1.58.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.15-1.18-.06-.1-.23-.17-.48-.29"/></svg>`;
const SHARE_ICON = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 15V3m0 0-4 4m4-4 4 4M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>`;

/** Dans le badge de 84 px, un logo en toutes lettres serait coupé dès que le nom est long : le
    monogramme (initiales) y tient toujours. Le logo complet reste celui de la charte. */
const badgeLogo = (logo: string | undefined) => (!logo || logo === "wordmark" ? "monogramme" : logo);

/** La vitrine d'un projet chargé, pour l'aperçu de la créatrice : mêmes champs que la page
    publique (backend public.routes.ts), lus dans le projet. */
export function storefrontOf(p: Project): PublicInvite {
  return {
    title: p.title, type: p.type, palette: p.palette,
    strategy: p.modules.strategy ?? null, visual: p.modules.visual ?? null,
    products: (p.modules.products?.products ?? []).map((prod: { name: string }) => ({ ...prod, photo: productPhotoOf(p, prod.name) })), contactPhone: p.contactPhone ?? null,
    tagline: p.modules.names?.taglines?.[0] ?? null, bio: p.modules.social?.bio ?? null,
    photos: { brand: photoUrl(p, "brand"), product: photoUrl(p, "product"), packaging: photoUrl(p, "packaging"), social: photoUrl(p, "social") },
    shop: p.shop ?? {},
  };
}

const row = (label: string, text: string | undefined) => (text ? `<div><dt>${label}</dt><dd>${esc(text)}</dd></div>` : "");

/** mode : "page" pour la page entière (publique, ou aperçu avec bandeau de retour),
    "embed" pour l'aperçu posé dans le panneau Boutique : à regarder, rien ne s'y touche. */
export function BrandLinkInBio(pv: PublicInvite, isOwner = false, mode: "page" | "embed" = "page"): string {
  const P = PALETTES[pv.palette] || PALETTES["rose-or"];
  const [c0, c1, c2, c3, c4] = P.c;
  const vars = `--bb-bg:${c0};--bb-soft:${c1};--bb-accent:${c2};--bb-alt:${c3};--bb-ink:${c4}`;
  const shop = pv.shop ?? {}, look = shop.look ?? "classique";
  const photos = pv.photos ?? { brand: null, product: null, packaging: null, social: null };
  const cover = assetUrl(shop.cover);
  // Le catalogue va droit aux pièces : seule une couverture choisie par elle s'y affiche.
  const hero = cover ?? (look === "catalogue" ? null : assetUrl(photos.brand ?? photos.product));
  const products = pv.products ?? [];
  const gallery = [photos.product, photos.packaging, photos.social]
    .map((u) => assetUrl(u)).filter((u): u is string => !!u && u !== hero);
  // Une présentation vidée par elle reste vide : la promesse ne remplace qu'une bio jamais écrite.
  const intro = pv.bio ?? pv.strategy?.promesse ?? "";
  // Sans numéro, wa.me ouvre WhatsApp sans destinataire : la cliente enverrait sa commande à
  // n'importe qui. Ni panier ni bouton tant que la créatrice n'a pas donné son numéro.
  const canOrder = !!waNumber(pv.contactPhone);
  const cart = cartOf(pv.title, products);
  const shareUrl = mode === "page" && !isOwner ? location.href : "";
  const social = (name: string, url: string) => `<a class="bb-social" href="${url}" target="_blank" rel="noopener">${name}</a>`;
  const infos = row("Livraison", shop.delivery) + row("Paiement", shop.payment);

  const buy = (name: string, soldOut?: boolean) => {
    if (!canOrder || soldOut) return "";
    const q = qtyOf(pv.title, name), n = esc(name);
    return `<div class="bb-buy ${q ? "on" : ""}">${q
      ? `<button data-bb-qty="-1" data-shop="${esc(pv.title)}" data-name="${n}" aria-label="Retirer un ${n}">−</button><b>${q}</b><button data-bb-qty="1" data-shop="${esc(pv.title)}" data-name="${n}" aria-label="Ajouter un ${n}">+</button>`
      : `<button data-bb-qty="1" data-shop="${esc(pv.title)}" data-name="${n}" aria-label="Ajouter ${n} à ma commande">Ajouter</button>`}</div>`;
  };

  return `<div class="bb bb-${look} ${mode === "embed" ? "bb-embed" : ""}" style="${vars}" ${mode === "embed" ? "inert" : ""}>
    ${isOwner && mode === "page" ? `<div class="bb-owner"><span>Aperçu de ta boutique</span>
      <button class="btn ghost sm" data-go="project">Revenir au projet</button></div>` : ""}
    ${shop.notice ? `<p class="bb-notice">${esc(shop.notice)}</p>` : ""}

    <header class="bb-hero ${hero ? "has-photo" : ""}">
      ${hero ? `<img class="bb-hero-img" src="${esc(hero)}" alt="L'univers de ${esc(pv.title)}">` : ""}
      <div class="bb-hero-text">
        ${hero || look === "catalogue"
          // Sur la photo : un monogramme fin plutôt que la carte du logo, qui faisait une tuile
          // blanche plantée au milieu de l'image.
          ? `<div class="bb-mono" aria-hidden="true">${esc(initials(pv.title))}</div>`
          : `<div class="bb-logo">${logoCard(pv.title, P.c, badgeLogo(pv.visual?.logo), 84)}</div>`}
        <div><h1>${esc(pv.title)}</h1>
        ${pv.tagline ? `<p class="bb-tagline">${esc(pv.tagline)}</p>` : ""}</div>
      </div>
    </header>

    <main class="bb-body">
      ${intro ? `<p class="bb-intro">${esc(intro)}</p>` : ""}

      <div class="bb-actions">
        ${canOrder ? `<a class="bb-btn bb-btn-main" href="${esc(waTo(pv.contactPhone, `Bonjour ${pv.title}, je viens de voir votre boutique.`))}" target="_blank" rel="noopener">${WA_ICON}<span>Écrire sur WhatsApp</span></a>`
          : isOwner ? `<p class="bb-warn">Ajoute ton numéro WhatsApp (onglet Boutique) : sans lui, tes clientes ne peuvent ni commander ni te joindre.</p>` : ""}
        ${shareUrl ? `<button class="bb-btn bb-btn-ghost" data-act="share-storefront" data-title="${esc(pv.title)}" data-url="${esc(shareUrl)}" aria-label="Partager la boutique" title="Partager la boutique">${SHARE_ICON}</button>` : ""}
      </div>

      ${products.length ? `<section class="bb-section">
        <div class="bb-section-head"><h2>La collection</h2><span>${products.length} pièce${products.length > 1 ? "s" : ""}</span></div>
        <div class="bb-list" id="bb-list">
          ${products.map((prod, i) => `<article class="bb-item ${prod.soldOut ? "bb-sold" : ""}">
            <div class="bb-pic">${prod.photo
              ? `<img src="${esc(assetUrl(prod.photo) ?? "")}" alt="${esc(prod.name)}" loading="lazy">`
              // Pas de photo envoyée : un aplat de sa palette et l'initiale, jamais une image prise ailleurs.
              : `<span class="bb-flat bb-flat-${i % 3}" aria-hidden="true">${esc(prod.name.trim().charAt(0).toUpperCase())}</span>`}${prod.soldOut ? `<em class="bb-sold-tag">Épuisé</em>` : ""}</div>
            <div class="bb-item-txt"><h3>${esc(prod.name)}</h3>
              ${prod.note ? `<p>${esc(prod.note)}</p>` : ""}
              <b>${priceFcfa(prod.price)}</b></div>
            ${buy(prod.name, prod.soldOut)}
          </article>`).join("")}
        </div>
      </section>` : ""}

      ${infos ? `<section class="bb-section"><div class="bb-section-head"><h2>Infos pratiques</h2></div><dl class="bb-infos">${infos}</dl></section>` : ""}

      ${gallery.length ? `<section class="bb-section">
        <div class="bb-section-head"><h2>L'univers</h2></div>
        <div class="bb-gallery" id="bb-gallery">${gallery.map((u) => `<img src="${esc(u)}" alt="L'univers de ${esc(pv.title)}" loading="lazy">`).join("")}</div>
      </section>` : ""}

      ${shop.instagram || shop.tiktok ? `<p class="bb-socials">${shop.instagram ? social("Instagram", `https://www.instagram.com/${encodeURIComponent(shop.instagram)}`) : ""}${shop.tiktok ? social("TikTok", `https://www.tiktok.com/@${encodeURIComponent(shop.tiktok)}`) : ""}</p>` : ""}
      ${pv.contactPhone ? `<p class="bb-contact">Une question ? Écris-nous au <b>${esc(pv.contactPhone)}</b>, sur WhatsApp.</p>` : ""}
    </main>

    <footer class="bb-foot">
      <span>© ${new Date().getFullYear()} ${esc(pv.title)}</span>
    </footer>

    ${canOrder && cart.count && mode === "page" ? `<div class="bb-cart" role="status"><span><b>${priceFcfa(cart.total)}</b>${cart.count} pièce${cart.count > 1 ? "s" : ""}</span>
      <a class="bb-btn bb-btn-main" href="${esc(waTo(pv.contactPhone, orderText(pv.title, cart, priceFcfa)))}" target="_blank" rel="noopener">${WA_ICON}<span>Commander</span></a></div>` : ""}
  </div>`;
}
