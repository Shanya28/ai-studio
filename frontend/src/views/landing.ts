import { PALETTES, STUDIOS } from "../lib/palettes";
import { UI_PHOTO, uiPhoto, invitationCard, logoCard, studioIcon } from "../lib/cards";
import type { InvitationView, StudioId } from "../types";
import { state } from "../state";
import { Footer } from "./legal";

/* ---------- LANDING ---------- */
function heroPreview(studio: StudioId): string {
  const dp = PALETTES[studio === "beauty" || studio === "tech" ? "lavande" : studio === "brand" ? "sauge" : "rose-or"].c;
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
  // Tech : que du texte, comme ce que le studio produit surtout (questions, planning).
  else if (studio === "tech") tiles = `
    <div class="pv-tile wide pad" style="--d:2.8s"><span>Question probable</span><em style="margin-top:6px">« Raconte une analyse qui a changé une décision. »<br>Piste : ton stage, les rapports que tu as automatisés.</em></div>
    <div class="pv-tile pad" style="--d:2.9s"><span>Planning</span>
      ${[["SQL", 90], ["Statistiques", 62], ["Dataviz", 44]].map(([l, v]) => `<div class="pv-bar"><u>${l}</u><i style="width:${v}%"></i></div>`).join("")}
      <em>1 h par jour</em></div>
    <div class="pv-tile pad" style="--d:3s"><span>Jour J</span>
      ${[["Tester la connexion", 1], ["Relire mon pitch", 1], ["Couper les notifications", 0]].map(([l, d]) => `<div class="pv-ck ${d ? "ok" : ""}"><i></i>${l}</div>`).join("")}</div>`;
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
  <div class="nav"><a href="#" class="logo" data-go="landing"><b>AI Studio</b><span>for Girls</span></a>
    <nav class="nav-links"><a href="#studios">Studios</a><a href="#how-it-works">Comment ça marche</a><a href="#" data-go="pricing">Tarifs</a></nav>
    <button class="btn sm" data-go="dashboard">Ouvrir mon studio</button></div>
  <header class="hero">
    <div class="hero-card"><span class="hero-eyebrow">✦ Studio créatif propulsé par l'IA</span>
      <div class="hero-tabs">${STUDIOS.map(x => `<button class="${(state.hero || "event") === x.id ? "on" : ""}" data-hero="${x.id}">${studioIcon(x.id)}${x.name.split(" ")[0]}</button>`).join("")}</div>
      ${heroPreview(state.hero || "event")}</div>
    <div><h1>Dream it. Create it.<br><em>Make it yours.</em></h1>
      <p class="hero-tag">du concret, pas une réponse</p>
      <p class="lede">Un atelier créatif où tes idées deviennent des projets concrets : événements, marques, routines beauté, entretiens tech et bien plus. Tout au même endroit, tout modifiable.</p>
      <div class="hero-actions"><button class="btn" data-go="create">Commencer à créer →</button>
        <button class="btn ghost" data-go="dashboard">Voir un exemple</button></div>
      <div class="proof-list">Event · Brand · Beauty · Tech</div>
      <div class="proof"><div><b>4</b>studios à explorer</div><div><b>14+</b>outils de création</div></div></div>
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
      <button class="studio-card" data-studio="tech"><span class="pill">Disponible</span><h3>Tech Studio</h3>
        <p>Un entretien à préparer ou un projet à présenter : questions, exercices, planning de révision, étude de cas et pitch. Rien d'inventé sur toi.</p><span class="tail">Préparer mon entretien</span></button>
    </div></section>
  ${Footer()}`;
}
