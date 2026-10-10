import type { Project } from "../types";
import { PALETTES, fcfa } from "../lib/palettes";
import { logoCard } from "../lib/cards";
import { photo, photoUrl } from "../lib/photo";
import { BrandLinkInBio } from "../views/brandLinkBio";
import { state, esc } from "../state";
import { cardHead } from "../fx";

function chk(p: Project, k: string, l: string): string {
  return `<label class="check ${p.checked[k] ? "done" : ""}"><input type="checkbox" data-check="${esc(k)}" ${p.checked[k] ? "checked" : ""}><span>${esc(l)}</span></label>`;
}
function H(t: string, s: string): string {
  return `<div class="zone-h"><h2>${t}</h2><span>${s}</span></div>`;
}

export function PanelBrand(p: Project): string {
  const z = state.tab, P = PALETTES[p.palette];
  const strat = p.modules.strategy, names = p.modules.names, visual = p.modules.visual,
    products = p.modules.products?.products, packaging = p.modules.packaging, social = p.modules.social, launch = p.modules.launch;

    if (z === "identite") return `
    ${H("Stratégie", "ce que la marque promet et à qui")}
    <div class="grid2">
      <div class="card">${cardHead("Positionnement", "Généré depuis ta description.", ["brand-premium", "brand-access"])}
        ${strat ? `<p style="font-size:14.5px">${esc(strat.positionnement)}</p>
        <div class="kv"><span>Cible</span><b style="max-width:60%;text-align:right">${esc(strat.cible)}</b></div>
        <div class="kv"><span>Promesse</span><b style="max-width:60%;text-align:right">${esc(strat.promesse)}</b></div>
        <div class="kv"><span>Différence</span><b style="max-width:60%;text-align:right">${esc(strat.differenciation)}</b></div>
        <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">
          <button class="btn ghost sm" data-act="export-brandkit">Exporter la fiche Brand Kit</button>
        </div>` : `<p class="note">Indisponible pour le moment.</p>`}</div>
      <div class="card"><h3>Personnalité</h3><p class="note">Le ton à garder partout.</p>
        ${strat ? `<div class="chips">${strat.personnalite.map((v: string) => `<span class="chip">${esc(v)}</span>`).join("")}</div>
        <p class="note" style="margin-top:18px">Valeurs</p>
        ${strat.valeurs.map((v: string) => `<div class="kv"><span>${esc(v)}</span></div>`).join("")}` : ""}</div></div>
    ${H("Noms proposés", "clique pour renommer le projet")}
    <div class="card" style="margin-bottom:14px">${cardHead("Trois pistes", "Chacune vient d'un raisonnement différent.", ["brand-names"])}
      ${names ? `<div class="kv"><span>En tête</span><b>${esc(names.names[0].name)}</b></div>` : ""}</div>
    ${names ? `<div class="grid2">${names.names.map((n: any) => `
      <div class="card"><h3 style="font-size:18px">${esc(n.name)}</h3><p class="note" style="margin:6px 0 12px">${esc(n.why)}</p>
        <button class="btn ghost sm" data-act="pick-name" data-name="${esc(n.name)}">${p.title === n.name ? "Nom actuel" : "Choisir ce nom"}</button></div>`).join("")}</div>
    ${H("Slogans", "trois registres différents")}
    <div class="card">${names.taglines.map((t: string) => `<div class="kv"><b>${esc(t)}</b></div>`).join("")}</div>` : ""}`;

  if (z === "visuel") return `
    ${H("Univers de marque", "la photo d'ambiance qui porte le logo")}
    <div class="tile" style="height:220px;margin-bottom:14px">${photo(p, "brand", `Ambiance de la marque ${p.title}`)}<b>Ambiance</b></div>
    ${H("Concepts de logo", "trois compositions du nom sur ta photo")}
    <div class="card" style="margin-bottom:14px">${cardHead("Direction du logo", visual ? `Concept retenu : ${visual.logo}` : "", ["brand-logo"])}
      ${photoUrl(p, "brand") ? "" : `<p class="note">Photo d'ambiance non générée : <button class="btn ghost sm" data-regen-image="brand">Régénérer</button></p>`}</div>
    <div class="grid3">${["wordmark", "monogramme", "embleme"].map(k => `
      <button class="card logo-card ${visual && visual.logo === k ? "on" : ""}" data-act="pick-logo" data-logo="${k}">
        ${logoCard(p.title, P.c, k, 200, photoUrl(p, "brand"))}<div style="padding-top:10px;font-size:13.5px">${k}</div></button>`).join("")}</div>
    <div style="display:flex;gap:8px;margin:14px 0 20px;flex-wrap:wrap">
      <button class="btn sm" data-act="download-logo">Télécharger le logo (SVG)</button>
      <button class="btn ghost sm" data-act="export-brandkit">Copier la charte Brand Kit</button>
    </div>
    ${H("Palette et typographie", "la base de tout le reste")}
    <div class="grid2">
      <div class="card"><h3>${esc(P.name)}</h3><p class="note">Change la palette, le logo et le packaging suivent.</p>
        <div class="swatches">${P.c.map(c => `<div class="sw"><i style="background:${c}"></i><small>${c}</small></div>`).join("")}</div>
        <div class="styles" style="margin-top:16px">${Object.entries(PALETTES).map(([k, v]) => `<button class="style-dot ${p.palette === k ? "on" : ""}" data-pal="${k}" title="${v.name}" style="background:linear-gradient(135deg,${v.c[1]},${v.c[3]})"></button>`).join("")}</div></div>
      <div class="card"><h3>Typographie</h3><p class="note">Deux polices suffisent.</p>
        ${visual ? visual.typo.map((t: string) => `<div class="kv"><span>${esc(t)}</span></div>`).join("") : ""}
        <p class="note" style="margin-top:16px">Direction artistique</p>
        <p style="font-size:14.5px;margin:0">${visual ? esc(visual.direction) : ""}</p></div></div>`;

  if (z === "produits") {
    const avg = products && products.length ? Math.round(products.reduce((s: number, x: any) => s + x.price, 0) / products.length) : 0;
    return `
    ${H("Première collection", "pièces personnalisables pour démarrer")}
    ${products?.[0] ? `<div class="tile" style="height:220px;margin-bottom:14px">${photo(p, "product", `Photo produit : ${products[0].name}`)}<b>${esc(products[0].name)}</b></div>` : ""}
    <div class="card">${cardHead("Première collection", products ? `Panier moyen ${fcfa(avg)}` : "", ["brand-premium", "brand-access"])}
      ${products ? `<table class="table"><thead><tr><th>Pièce</th><th style="text-align:right">Prix conseillé</th><th></th></tr></thead><tbody>
      ${products.map((x: any, ix: number) => `<tr>
        <td><input class="spend" type="text" data-prod-idx="${ix}" data-prod-field="name" value="${esc(x.name)}" style="text-align:left;max-width:200px" placeholder="Nom de la pièce"></td>
        <td style="text-align:right"><input class="spend" type="number" min="100" step="500" data-prod-idx="${ix}" data-prod-field="price" value="${x.price}" style="text-align:right;max-width:110px"></td>
        <td style="text-align:right"><button class="chip" data-prod-del="${ix}" title="Retirer">Retirer</button></td>
      </tr>`).join("")}
      </tbody></table>
      <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">
        <input class="inp" id="new-prod-name" placeholder="Ajouter une pièce (ex: Robe Wax)" style="flex:2;min-width:140px">
        <input class="inp" id="new-prod-price" type="number" min="100" step="500" placeholder="Prix (FCFA)" style="flex:1;min-width:100px">
        <button class="btn sm" data-act="add-product">Ajouter</button>
      </div>
      <p class="note" style="margin:14px 0 0">Panier moyen estimé : ${fcfa(avg)}. Modifie les prix et noms librement, tout se recalcule automatiquement.</p>` : `<p class="note">Indisponible pour le moment.</p>`}</div>
    ${H("Packaging", "ce que la cliente ouvre")}
    ${packaging ? `<div class="tile" style="height:260px;margin-bottom:14px">${photo(p, "packaging", `Packaging de ${p.title}`)}<b>Packaging</b></div>` : ""}
    <div class="grid2">
      <div class="card">${packaging ? packaging.items.map((it: any) => `<div class="kv"><span>${esc(it.name)}</span><b style="max-width:62%;text-align:right">${esc(it.detail)}</b></div>`).join("") : `<p class="note">Indisponible.</p>`}</div>
      <div class="card"><h3 style="font-size:17px">Unboxing</h3><p class="note">L'ordre dans lequel elle découvre.</p>
        ${packaging ? `<div class="timeline">${packaging.unboxing.map((u: string, ix: number) => `<div class="tl"><b>${ix + 1}</b><span>${esc(u)}</span></div>`).join("")}</div>` : ""}</div></div>`;
  }

  if (z === "vitrine") {
    const slug = (p.link || "").replace(/^i\//, "");
    const bioUrl = `${location.origin}${location.pathname}#/i/${slug}`;
    const waShareMsg = `Découvre ma boutique officielle ${p.title} en ligne : ${bioUrl}`;

    return `
      ${H("Mini-Site Link-in-Bio", "ta boutique officielle prête pour Instagram, TikTok & Statut WhatsApp")}
      
      <div class="card" style="margin-bottom:16px;background:var(--fond-carte)">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap">
          <div>
            <h3 style="font-size:17px;margin:0 0 4px">Lien public de ta boutique</h3>
            <p class="note" style="margin:0">Colle ce lien dans ta bio Instagram ou envoie-le sur ton statut WhatsApp.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn ghost sm" data-act="copy-link-in-bio" data-url="${esc(bioUrl)}">Copier le lien</button>
            <button class="btn sm" data-go="public">Voir ma vitrine</button>
          </div>
        </div>

        <div class="linkbox" style="margin:14px 0">
          <code>${esc(bioUrl)}</code>
        </div>

        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <a href="https://wa.me/?text=${encodeURIComponent(waShareMsg)}" target="_blank" rel="noopener" class="btn sm" style="background:#25D366;border-color:#25D366;color:#fff;text-decoration:none">
            Partager sur mon Statut WhatsApp
          </a>
          <button class="btn ghost sm" data-act="open-quote-modal">
            📄 Établir un Devis ou Reçu Pro
          </button>
        </div>
      </div>

      <div class="grid2">
        <div class="card">
          <h3>Numéro WhatsApp Commercial</h3>
          <p class="note">Où tes clientes atterrissent quand elles cliquent sur « Commander ».</p>
          <div style="display:flex;gap:8px;margin-top:14px">
            <input class="inp" id="brand-contact-phone" value="${esc(p.contactPhone || "")}" placeholder="+229 97 00 00 00" style="flex:1">
            <button class="btn sm" data-act="save-contact-phone">Enregistrer</button>
          </div>
          <small style="color:var(--gris);display:block;margin-top:8px;font-size:12px">
            Format international conseillé (ex: +229 pour le Bénin, +225 pour la Côte d'Ivoire).
          </small>
        </div>

        <div class="card">
          <h3>Devis & Facture Pro PDF</h3>
          <p class="note">Génère un devis proforma ou une facture d'acompte officielle avec ton logo.</p>
          <p style="font-size:13.5px;color:var(--encre);margin:10px 0">Idéal pour rassurer tes clientes exigeantes et conclure des ventes plus vite.</p>
          <button class="btn sm" data-act="open-quote-modal">Créer un Devis / Reçu Client</button>
        </div>
      </div>

      ${H("Aperçu de ta vitrine", "ce que voient tes visiteurs sur smartphone")}
      <div style="border-radius:24px;border:1px solid var(--trait);overflow:hidden;margin-top:14px;box-shadow:var(--card-shadow)">
        ${BrandLinkInBio({
          title: p.title,
          studio: p.studio,
          type: p.type,
          date: p.date,
          time: p.time,
          place: p.place,
          palette: p.palette,
          invitation: null,
          photo: photoUrl(p, "brand") || photoUrl(p, "product") || null,
          branding: !!p.access?.branding,
          theme: null,
          strategy: p.modules.strategy ?? null,
          visual: p.modules.visual ?? null,
          products: p.modules.products?.products ?? [],
          contactPhone: p.contactPhone ?? null,
          vibe: p.vibe,
          host: null,
          responded: 0,
        }, true)}
      </div>
    `;
  }

  return `
    ${H("Instagram & Réseaux", "bio et contenu de lancement prêts à poster")}
    <div class="grid2">
      <div class="card"><h3 style="font-size:17px">Bio Instagram</h3><div class="msg" id="bio">${social ? esc(social.bio) : ""}</div>
        <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
          <button class="btn ghost sm" data-copy="bio">Copier</button>
          <button class="btn sm" data-share-msg="bio" style="background:#25D366;border-color:#25D366;color:#fff">Partager sur WhatsApp</button>
        </div>
        ${social ? `<div class="tile" style="height:200px;margin-top:14px">${photo(p, "social", `Visuel de publication : ${social.calendar[0]?.idea || ""}`)}<b>Première publication</b></div>` : ""}</div>
      <div class="card">${cardHead("Calendrier", "Six publications pour commencer.", ["brand-captions"])}
        ${social ? social.calendar.map((c: any) => `<div class="kv"><b>${esc(c.day)}</b><span style="text-align:right;max-width:60%">${esc(c.idea)}</span></div>`).join("") : ""}</div></div>
    ${social ? `<div class="grid2" style="margin-top:14px">${social.captions.map((c: string, ix: number) => `
      <div class="card"><div class="msg" id="cap${ix}">${esc(c)}</div>
        <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
          <button class="btn ghost sm" data-copy="cap${ix}">Copier</button>
          <button class="btn sm" data-share-msg="cap${ix}" style="background:#25D366;border-color:#25D366;color:#fff">Partager sur WhatsApp</button>
        </div></div>`).join("")}</div>` : ""}
    ${H("Plan de lancement", launch ? `${launch.groups.length} phases` : "")}
    <div class="card">${cardHead("Étapes", `${Object.values(p.checked).filter(Boolean).length} tâches faites`, ["brand-launch"])}
      ${launch ? launch.groups.map((g: any) => `<div class="list-group"><h4>${esc(g.group)}</h4>
      ${g.items.map((it: string, ix: number) => chk(p, `l:${g.group}:${ix}`, it)).join("")}</div>`).join("") : `<p class="note">Indisponible.</p>`}</div>`;
}
