import { PALETTES, STUDIOS } from "../lib/palettes";
import { UI_PHOTO, uiPhoto, invitationCard, logoCard, studioIcon } from "../lib/cards";
import type { InvitationView, StudioId } from "../types";
import { state } from "../state";
import { Footer } from "./legal";

/* ---------- LANDING ---------- */
function heroPreview(studio: StudioId): string {
  const dp = PALETTES[studio === "beauty" || studio === "tech" ? "lavande" : studio === "brand" || studio === "money" ? "sauge" : "rose-or"].c;
  const demo: { invitation: InvitationView } = {
    invitation: {
      template: "arche", line1: "Tu es invitée", line2: "My 20th Birthday", line3: "samedi 18 octobre · 18:00",
      line4: "Rooftop, Cotonou", line5: "RSVP · dress code satin", rsvp: "Réponds sur le lien",
      bg: dp[0]!, ink: dp[4]!, accent: dp[2]!, palette: dp,
    },
  };
  const head = {
    event: ["Mes 20 ans", "Nuit de velours · 15 invitées · 150 000 FCFA", "72%", ["Vision", "Invitées", "Logistique", "Jour J"], "« Mon anniv, 15 filles, rose et argent, 150 000 FCFA »"],
    brand: ["Lunora", "Bijoux · petite série · Cotonou", "46%", ["Identité", "Visuel", "Produits", "Lancement"], "« Une petite marque de bijoux, élégante et accessible »"],
    beauty: ["Ma routine", "Soft glam · peau mixte", "58%", ["Profil", "Routines", "Looks", "Shopping"], "« Une routine soft glam pour ma peau mixte »"],
    tech: ["Entretien data", "Data analyst junior · dans 5 jours", "40%", ["Évaluation", "Questions", "Planning", "Jour J"], "« Mon premier entretien de data analyst, vendredi »"],
    money: ["Mon budget", "50/30/20 · 150 000 FCFA", "65%", ["Répartition", "Enveloppes", "Conseils", "Challenge"], "« Mon budget mensuel de 150 000 FCFA avec fonds d'urgence »"],
  }[studio] as [string, string, string, string[], string];
  // Volontairement 4 tuiles (1 large + 3), pas 6 : la version précédente montrait tout ce que
  // le studio produit d'un coup, mais noyait la carte vedette du hero. On garde les plus
  // parlantes (le rendu visuel + un chiffre concret + le livrable central), on retire les plus
  // redondantes (palette seule n'apporte rien que la carte n'ait déjà, planning/routine sont
  // moins parlants qu'un budget ou une liste de courses chiffrée).
  let tiles = "";
  if (studio === "event") tiles = `
    <div class="pv-tile wide" style="--d:2.8s">${uiPhoto(UI_PHOTO.event, "Table de fête, exemple de moodboard")}<b>Moodboard</b></div>
    <div class="pv-tile pad" style="--d:2.9s"><span>Budget</span>
      ${[["Décoration", 72], ["Nourriture", 90], ["Gâteau", 44]].map(([l, v]) => `<div class="pv-bar"><u>${l}</u><i style="width:${v}%"></i></div>`).join("")}
      <em>150 000 FCFA répartis</em></div>
    <div class="pv-tile inv" style="--d:3s">${invitationCard(demo, 64, undefined, UI_PHOTO.invitation)}<b>Invitation</b></div>`;
  else if (studio === "brand") tiles = `
    <div class="pv-tile wide logo" style="--d:2.8s">${logoCard("Lunora", dp, "wordmark", 320, UI_PHOTO.brand)}<b></b></div>
    <div class="pv-tile pad" style="--d:2.9s"><span>Collection</span>
      ${[["Collier Étoile", "18 000"], ["Boucles Pétale", "12 500"], ["Bague Fine", "9 500"]].map(([n, pr]) => `<div class="pv-tl"><span style="flex:1;text-transform:none;letter-spacing:0;font-size:10.5px;color:var(--gris)">${n}</span><u>${pr}</u></div>`).join("")}</div>
    <div class="pv-tile pad" style="--d:3s"><span>Bio Instagram</span><em style="margin-top:6px">Lunora · bijoux en petite série<br>Cotonou, livraison Bénin<br>Commande par WhatsApp</em></div>`;
  else if (studio === "tech") tiles = `
    <div class="pv-tile wide" style="--d:2.8s">${uiPhoto(UI_PHOTO.tech, "Bureau prêt pour un entretien en visio")}<b>Jour J</b></div>
    <div class="pv-tile pad" style="--d:2.9s"><span>Question probable</span><em style="margin-top:6px">« Raconte une analyse qui a changé une décision. »</em></div>
    <div class="pv-tile pad" style="--d:3s"><span>Planning</span>
      ${[["SQL", 90], ["Statistiques", 62], ["Dataviz", 44]].map(([l, v]) => `<div class="pv-bar"><u>${l}</u><i style="width:${v}%"></i></div>`).join("")}
      <em>1 h par jour</em></div>`;
  else if (studio === "money") tiles = `
    <div class="pv-tile pad" style="--d:2.8s"><span>Répartition 50/30/20</span>
      ${[["50% Besoins", 75], ["30% Plaisirs", 45], ["20% Épargne", 30]].map(([l, v]) => `<div class="pv-bar"><u>${l}</u><i style="width:${v}%"></i></div>`).join("")}
      <em>150 000 FCFA ventilés</em></div>
    <div class="pv-tile pad" style="--d:2.9s"><span>Enveloppes de dépenses</span>
      ${[["Marché & vivres", "Cash"], ["Factures & loyer", "MoMo"], ["Fonds de réserve", "Épargne"]].map(([n, pr]) => `<div class="pv-tl"><span style="flex:1;text-transform:none;letter-spacing:0;font-size:10.5px;color:var(--gris)">${n}</span><u>${pr}</u></div>`).join("")}</div>
    <div class="pv-tile pad" style="--d:3s"><span>Challenge d'épargne</span><em style="margin-top:6px">+50 000 FCFA / mois<br>Objectif : 200 000 FCFA<br>Fonds de sécurité</em></div>`;
  else tiles = `
    <div class="pv-tile wide" style="--d:2.8s">${uiPhoto(UI_PHOTO.beauty, "Nail art, exemple de look")}<b>Nail art</b></div>
    <div class="pv-tile pad" style="--d:2.9s"><span>Look</span><em style="margin-top:6px">Soft glam : peau lumineuse, ombres cuivrées, lèvres nude</em></div>
    <div class="pv-tile pad" style="--d:3s"><span>Shopping</span>
      ${[["Sérum", 1], ["Blush crème", 1], ["Masque cheveux", 0]].map(([l, d]) => `<div class="pv-ck ${d ? "ok" : ""}"><i></i>${l}</div>`).join("")}<em>38 000 FCFA</em></div>`;
  return `<button class="preview" data-go="dashboard" aria-label="Voir un projet exemple">
    <div class="pv-story">
      <p class="pv-idea">${head[4]}</p>
      <p class="pv-status s1"><i></i>Je comprends ton idée…</p>
      <p class="pv-status s2"><i></i>Je construis ton univers…</p>
    </div>
    <div class="pv-output">
      <div class="pv-top"><div><b>${head[0]}</b><small>${head[1]}</small></div><span class="pv-pct">${head[2]}</span></div>
      <div class="pv-tabs">${head[3].map((t, ix) => `<i class="${ix === 0 ? "on" : ""}">${t}</i>`).join("")}</div>
      <div class="pv-grid">${tiles}</div>
    </div></button>`;
}

export function Landing(): string {
  return `
  <div class="nav"><a href="#" class="logo" data-go="landing"><img class="logo-mark" src="/icons/logo-mark.png" alt="AI Studio" width="34" height="34"><div class="logo-text"><b>AI Studio</b><span>for Girls</span></div></a>
    <nav class="nav-links"><a href="#studios">Studios</a><a href="#how-it-works">Comment ça marche</a><a href="#" data-go="pricing">Tarifs</a></nav>
    <button class="btn sm" data-go="dashboard">Ouvrir mon studio</button></div>
  <header class="hero">
    <div class="hero-card"><span class="hero-eyebrow">✦ Studio créatif propulsé par l'IA</span>
      <div class="hero-tabs">${STUDIOS.map(x => `<button class="${(state.hero || "event") === x.id ? "on" : ""}" data-hero="${x.id}">${studioIcon(x.id)}${x.name.split(" ")[0]}</button>`).join("")}</div>
      ${heroPreview(state.hero || "event")}</div>
    <div><h1>Dream it. Create it.<br><em>Make it yours.</em></h1>
      <p class="hero-tag">du concret, pas une réponse</p>
      <p class="lede">Un atelier créatif où tes idées deviennent des projets concrets : événements, marques, routines beauté, finances et carrières. Tout au même endroit, tout modifiable.</p>
      <div class="hero-actions"><button class="btn" data-go="create">Commencer à créer →</button>
        <button class="btn ghost" data-go="dashboard">Voir un exemple</button></div>
      <div class="proof-list">Event · Brand · Beauty · Carrière · Money</div>
      <div class="proof"><div><b>5</b>studios à explorer</div><div><b>16+</b>outils de création</div></div></div>
  </header>
  <section class="band" id="how-it-works"><h2>L'IA ne te répond pas. Elle construit avec toi.</h2>
    <div class="flow">
      <div><i>ce que tu dis</i><b>« Mon anniv, 15 filles, rose et argent, 150 000 FCFA »</b><span>En français, comme tu parles.</span></div>
      <div><i>ce qu'elle comprend</i><b>Type, date, invitées, budget, palette, ambiance</b><span>Extrait de ta phrase, pas redemandé.</span></div>
      <div><i>ce qu'elle produit</i><b>Des objets, pas des paragraphes</b><span>Une invitation en ligne, un budget chiffré, une liste cochable.</span></div>
      <div><i>ce que tu fais</i><b>Tu envoies le lien</b><span>Chaque réponse remplit ta liste d'invitées.</span></div>
    </div></section>
  <section class="studios-sec" id="studios"><div class="sec-h"><h2>Les studios</h2></div>
    <div class="studios-grid">
      <button class="studio-card" data-studio="event"><span class="pill">Disponible</span><h3>Event Studio</h3>
        <p>Anniversaire, baby shower, soirée entre filles, brunch. Du concept à la checklist du jour J.</p><span class="tail">Planifier mon événement</span></button>
      <button class="studio-card" data-studio="brand"><span class="pill">Disponible</span><h3>Brand Studio</h3>
        <p>De « j'ai une idée de marque » à un nom, un logo, des prix, un packaging et un plan de lancement.</p><span class="tail">Créer ma marque</span></button>
      <button class="studio-card" data-studio="beauty"><span class="pill">Disponible</span><h3>Beauty Studio</h3>
        <p>Profil, routines matin et soir, looks, ongles, liste de produits et plan de préparation.</p><span class="tail">Créer mon look</span></button>
      <button class="studio-card" data-studio="tech"><span class="pill">Disponible</span><h3>Carrière Studio</h3>
        <p>Pour tous les métiers : ton CV et ta lettre de motivation, ton entretien à préparer, ton projet à présenter. Rien d'inventé sur toi.</p><span class="tail">Préparer ma candidature</span></button>
      <button class="studio-card" data-studio="money"><span class="pill" style="background:var(--sauge);color:#2e442d">Nouveau</span><h3>Money Studio</h3>
        <p>Prends le contrôle de tes finances : budget 50/30/20, rentabilité de ton micro-business et challenge d'épargne motivant.</p><span class="tail">Gérer mes finances</span></button>
    </div></section>
  ${Footer()}`;
}
