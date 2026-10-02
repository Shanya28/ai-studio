import type { Project } from "../types";
import { PALETTES, fcfa } from "../lib/palettes";
import { invitationCard, INV_TEMPLATES } from "../lib/cards";
import { photo, photoUrl } from "../lib/photo";
import { invitationView } from "../lib/invitation";
import { state, esc, progress } from "../state";
import { cardHead } from "../fx";
import { CeremonyPanel } from "./ceremony";

function chk(p: Project, k: string, l: string): string {
  return `<label class="check ${p.checked[k] ? "done" : ""}"><input type="checkbox" data-check="${esc(k)}" ${p.checked[k] ? "checked" : ""}><span>${esc(l)}</span></label>`;
}
function H(t: string, s: string): string {
  return `<div class="zone-h"><h2>${t}</h2><span>${s}</span></div>`;
}
/** ISO (UTC) → valeur locale pour <input type="datetime-local"> (pas de fuseau dans ce format,
    donc les composantes locales du Date, pas isoString qui reste en UTC). */
function toDatetimeLocal(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function Panel(p: Project): string {
  const z = state.tab, P = PALETTES[p.palette];
  if (p.ceremony) { const own = CeremonyPanel(p); if (own != null) return own; }
  const yes = p.guestList.filter(g => g.status === "Vient").length, wait = p.guestList.filter(g => g.status === "Peut-être").length;

  if (z === "apercu") {
    const theme = p.modules.theme, budget = p.modules.budget;
    return `<div class="grid2">
      <div class="card">${cardHead(theme ? esc(theme.name) : esc(p.title), theme ? `${esc(p.vibe)} · ${p.guests ?? "?"} invitées · ${fcfa(p.budget)}` : "Génération en cours.", theme ? ["theme-shift"] : [])}
        ${theme ? `<p style="font-size:14.5px;margin:0 0 14px">${esc(theme.concept)}</p>` : ""}
        <div class="swatches">${P.c.map(c => `<div class="sw"><i style="background:${c}"></i><small>${c}</small></div>`).join("")}</div></div>
      <div class="card">${cardHead("Où tu en es", budget ? `Budget ${budget.tier} · ${fcfa(budget.perHead)} par personne` : "")}
        <div class="kv"><span>Réponses reçues</span><b>${yes} oui · ${wait} en attente</b></div>
        <div class="kv"><span>Dépensé</span><b>${fcfa(budget ? budget.spent : 0)} sur ${fcfa(p.budget)}</b></div>
        <div class="kv"><span>Date</span><b style="display:flex;gap:6px"><input type="date" class="kv-edit" data-field="date" value="${esc(p.date || "")}"><input type="time" class="kv-edit" data-field="time" value="${esc(p.time || "18:00")}" style="max-width:84px"></b></div>
        <div class="kv"><span>Lieu</span><b><input type="text" class="kv-edit" data-field="place" placeholder="à définir" value="${esc(p.place || "")}"></b></div>
        <div class="bar" style="max-width:none;margin-top:16px"><i style="width:${progress(p)}%"></i></div></div>
      <div class="card" style="grid-column:1/-1">${cardHead("Prochaines actions", "Les trois choses qui débloquent le reste.")}
        <div class="kv"><span>Envoyer le lien d'invitation</span><button class="btn rose sm" data-act="copy-link">Copier le lien</button></div>
        <div class="kv"><span>Voir la page que tes invitées reçoivent</span><button class="btn ghost sm" data-act="preview">Aperçu</button></div>
        ${p.ceremony ? `<div class="kv"><span>Poster l'appel à cotisation dans le groupe de la famille</span><button class="btn ghost sm" data-tab="cotisations">Voir le message</button></div>
        <div class="kv"><span>Écrire qui tient chaque rôle</span><button class="btn ghost sm" data-tab="roles">Répartir</button></div>`
        : `<div class="kv"><span>Faire les courses</span><button class="btn ghost sm" data-tab="logistique">Voir la liste</button></div>`}</div></div>`;
  }

  if (z === "vision") {
    const theme = p.modules.theme, mood = p.modules.mood;
    return `
    ${H("Moodboard", "la direction visuelle, régénérable à volonté")}
    <div class="card">${cardHead("Direction visuelle", P.name, ["mood-shuffle"])}
      ${mood ? `<div class="mood">${mood.tiles.slice(0, 4).map((t: any, i: number) => `<div class="tile ${i === 0 ? "big" : ""}">${photo(p, `mood${i}`, `Moodboard de ${p.title} : ${t.label || t.kind}`)}<b>${esc(t.label)}</b></div>`).join("")}</div>
      ${mood.tiles.length > 4 ? `<div class="chips" style="margin-top:12px">${mood.tiles.slice(4).map((t: any) => `<span class="chip" title="${esc(t.note || "")}">${esc(t.label)}</span>`).join("")}</div>` : ""}` : `<p class="note">Indisponible pour le moment.</p>`}</div>
    ${H("Concept", "thème, ambiance, dress code")}
    <div class="grid2">
      <div class="card">${cardHead(theme ? esc(theme.name) : "Thème", theme ? "Généré à partir de ta demande." : "Indisponible.", ["theme-shift"])}
        ${theme ? `<p style="font-size:14.5px">${esc(theme.concept)}</p>
        <div class="kv"><span>Ambiance</span><b>${esc(p.vibe)}</b></div>
        <div class="kv"><span>Dress code</span><b>${esc(theme.dress)}</b></div>
        <div class="kv"><span>Lumière</span><b>${esc(theme.lighting)}</b></div>
        <div class="kv"><span>Point focal</span><b>${esc(theme.focal)}</b></div>` : ""}</div>
      <div class="card">${cardHead(P.name, "Elle pilote l'invitation, le moodboard et la décoration.")}
        <div class="swatches">${P.c.map(c => `<div class="sw"><i style="background:${c}"></i><small>${c}</small></div>`).join("")}</div>
        <p class="note" style="margin-top:18px">Changer de palette</p>
        <div class="styles">${Object.entries(PALETTES).map(([k, v]) => `<button class="style-dot ${p.palette === k ? "on" : ""}" data-pal="${k}" title="${v.name}" style="background:linear-gradient(135deg,${v.c[1]},${v.c[3]})"></button>`).join("")}</div></div></div>`;
  }

  if (z === "invitees") {
    const iv = invitationView(p);
    const rows = p.guestList.map((g, ix) => `<tr><td>${esc(g.name)} ${g.via === "lien" ? '<span class="tag">via le lien</span>' : ""}
        <input class="guest-email" type="email" placeholder="+ email (pour le rappel)" data-guest-email="${ix}" value="${esc(g.email || "")}"></td>
      <td style="text-align:right"><button class="chip" data-rsvp="${ix}">${g.status}</button></td></tr>`).join("");
    const msgs = p.modules.messages;
    const withEmail = p.guestList.filter((g) => g.email).length;
    return `
      ${H("Invitation", "modifie à gauche, le résultat est à droite")}
      <div class="card">${cardHead("Ta carte", `Gabarit ${iv.template}`, ["inv-template", "inv-regen"])}
      <div class="inv-wrap">
        <div class="inv-stage" id="inv-stage">${invitationCard({ invitation: iv }, 340, undefined, photoUrl(p, "invitation"))}</div>
        <div class="editor">
          <label>Accroche</label><input type="text" data-inv="line1" value="${esc(iv.line1)}">
          <label>Titre</label><input type="text" data-inv="title" value="${esc(p.title)}">
          <div class="kv"><span>Date et heure</span><b>${esc(iv.line3)}</b></div>
          <div class="kv"><span>Lieu</span><b>${esc(iv.line4)}</b></div>
          <label>Bas de carte</label><input type="text" data-inv="line5" value="${esc(iv.line5)}">
          <label>Gabarit</label><div class="tpls">${INV_TEMPLATES.map(([k, l]) => `<button class="tpl ${iv.template === k ? "on" : ""}" data-invtpl="${k}" title="${l}">${invitationCard({ invitation: { ...iv, template: k } }, 54, undefined, photoUrl(p, "invitation"))}</button>`).join("")}</div>
          <p class="note" style="margin:6px 0 0">${photoUrl(p, "invitation") ? "Photo de fond" : "Photo de fond non générée"} : <button class="btn ghost sm" data-regen-image="invitation">${photoUrl(p, "invitation") ? "Autre photo" : "Régénérer"}</button></p>
          <label>Couleurs</label><div class="styles">${Object.entries(PALETTES).map(([k, v]) => `<button class="style-dot ${p.palette === k ? "on" : ""}" data-pal="${k}" title="${v.name}" style="background:linear-gradient(135deg,${v.c[0]},${v.c[3]})"></button>`).join("")}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:18px">
            <button class="btn sm" data-act="share-whatsapp" style="background:#25D366;color:#fff">Envoyer sur WhatsApp</button>
            <button class="btn rose sm" data-act="download-inv">Télécharger</button>
            <button class="btn ghost sm" data-act="copy-link">Copier le lien</button></div></div></div></div>
      ${H("Lien d'invitation", "une page web, pas un fichier à envoyer")}
      <div class="card">${cardHead("Ta page d'invitation", "Tes invitées répondent sans installer quoi que ce soit.")}
        <div class="linkbox"><code>${location.origin}${location.pathname}#/i/${(p.link || "").replace(/^i\//, "")}</code>
          <button class="btn sm" data-act="share-whatsapp" style="background:#25D366;color:#fff;margin-left:auto;flex:none">WhatsApp</button>
          <button class="btn ghost sm" data-act="copy-link" style="flex:none">Copier</button></div>
        <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
          <button class="btn ghost sm" data-act="preview">Voir la page</button>
          <button class="btn ghost sm" data-act="simulate">Simuler 3 réponses</button></div></div>
      ${H("Liste des invitées", `${yes} confirmées · ${wait} en attente · ${p.guests ?? "?"} places`)}
      <div class="card"><div style="display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap">
        <input class="inp" id="g-name" placeholder="Prénom" style="flex:1;min-width:120px">
        <input class="inp" id="g-email" type="email" placeholder="Email (optionnel)" style="flex:1;min-width:160px">
        <button class="btn sm" data-act="add-guest">Ajouter</button></div>
        <table class="table"><tbody>${rows || `<tr><td style="color:var(--gris)">Personne pour l'instant. Envoie le lien, la liste se remplit toute seule.</td></tr>`}</tbody></table></div>
      ${H("Messages", "prêts à coller ou partager directement")}
      <div class="card">${cardHead("Invitation WhatsApp", "Le message qui accompagne le lien.", ["msg-again"])}
        ${msgs ? `<div class="msg" id="m0">${esc(msgs.whatsapp)}</div>
        <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
          <button class="btn ghost sm" data-copy="m0">Copier</button>
          <button class="btn sm" data-share-msg="m0" style="background:#25D366;border-color:#25D366;color:#fff">Envoyer sur WhatsApp</button>
        </div>` : `<p class="note">Indisponible.</p>`}</div>
      ${msgs ? `<div class="grid2" style="margin-top:14px">${[["Rappel (J-2)", msgs.reminder, "m1"], ["Caption Instagram", msgs.caption, "m2"], ["Remerciement", msgs.thanks, "m3"]].map(([k, v, id]) => `
        <div class="card"><h3 style="font-size:17px">${k}</h3><div class="msg" style="margin-top:10px" id="${id}">${esc(v)}</div>
          <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
            <button class="btn ghost sm" data-copy="${id}">Copier</button>
            ${id !== "m2" ? `<button class="btn sm" data-share-msg="${id}" style="background:#25D366;border-color:#25D366;color:#fff">Envoyer sur WhatsApp</button>` : ""}
          </div></div>`).join("")}</div>` : ""}
      ${H("Rappel automatique par email", "pas WhatsApp ni Instagram : ces réseaux n'ont pas d'API ouverte pour envoyer à ta place")}
      <div class="card">${cardHead("Programmer l'envoi",
        `${withEmail} invitée${withEmail > 1 ? "s" : ""} avec un email sur ${p.guestList.length || 0}`)}
        <p class="note">Envoie automatiquement le message « Rappel (J-2) » ci-dessus par email, à la date choisie, à toutes les invitées qui ont laissé leur email (à la ligne, ou toi-même juste au-dessus).</p>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:12px">
          <input class="inp" type="datetime-local" id="reminder-at" style="max-width:220px" value="${p.reminderScheduledAt ? toDatetimeLocal(p.reminderScheduledAt) : ""}">
          <button class="btn sm" data-act="schedule-reminder">${p.reminderScheduledAt ? "Reprogrammer" : "Programmer"}</button>
          ${p.reminderScheduledAt ? `<button class="btn ghost sm" data-act="cancel-reminder">Annuler</button>` : ""}
        </div>
        <p class="note" style="margin-top:10px">${
          p.reminderSentAt ? `Envoyé le ${new Date(p.reminderSentAt).toLocaleString("fr-FR")}.`
          : p.reminderScheduledAt ? `Programmé pour le ${new Date(p.reminderScheduledAt).toLocaleString("fr-FR")}.`
          : "Pas encore programmé."
        }</p></div>`;
  }

  if (z === "logistique") {
    const budget = p.modules.budget, shoppingList = p.modules.shoppingList, food = p.modules.food, timeline = p.modules.timeline;
    return `
      ${H("Budget", `réparti pour ${p.guests ?? "?"} personnes`)}
      <div class="card">${cardHead(fcfa(p.budget), budget ? `Estimé ${fcfa(budget.estimated)} · dépensé ${fcfa(budget.spent)} · restant ${fcfa(budget.remaining)}` : "", [p.ceremony ? "temps-again" : "budget-optimize", "budget-cut"])}
        ${budget ? `<table class="table"><thead><tr><th>Catégorie</th><th>Prévu</th><th>Réel</th></tr></thead><tbody>
        ${budget.lines.map((l: any) => `<tr><td>${esc(l.cat)}</td><td class="money" style="text-align:right">${fcfa(l.est)}</td>
          <td style="text-align:right"><input class="spend" type="number" min="0" step="500" value="${l.real || ""}" data-spend="${esc(l.cat)}" placeholder="0"></td></tr>`).join("")}
        </tbody></table>` : `<p class="note">Budget indisponible pour le moment.</p>`}</div>
      ${H("Liste de courses", "quantités calculées sur le nombre d'invitées")}
      <div class="card">${cardHead("À acheter", shoppingList ? `${shoppingList.reduce((n: number, g: any) => n + g.items.length, 0)} articles` : "", ["shop-eco"])}
        ${shoppingList ? shoppingList.map((g: any) => `<div class="list-group"><h4>${esc(g.group)}</h4>
        ${g.items.map((it: any, ix: number) => chk(p, `s:${g.group}:${ix}`, `${it.label}${it.qty != null ? ` × ${it.qty}` : ""}`)).join("")}</div>`).join("") : `<p class="note">Indisponible.</p>`}</div>
      ${H("Menu", `pour ${p.guests ?? "?"} personnes`)}
      <div class="card">${cardHead("Ce qu'on mange", "Adapté au budget et au nombre.", ["food-eco"])}
        ${food ? `<div class="grid2">${food.sections.map((s: any) => `<div><h4 style="font-size:13px;color:var(--bois-fonce);margin-bottom:6px">${esc(s.name)}</h4>
          ${s.items.map((i: string) => `<div class="kv"><span>${esc(i)}</span></div>`).join("")}</div>`).join("")}</div>` : `<p class="note">Indisponible.</p>`}</div>
      ${p.ceremony ? "" : `${H("Planning", `arrivée à ${p.time || "18:00"}`)}
      <div class="card">${cardHead("Déroulé", "Les horaires suivent l'heure d'arrivée.", ["sched-tight"])}
        ${timeline ? `<div class="timeline">${timeline.map((s: any) => `<div class="tl"><b>${s.time}</b><span>${esc(s.label)}</span></div>`).join("")}</div>` : `<p class="note">Indisponible.</p>`}</div>`}`;
  }

  if (z === "jourj") {
    const checklist = p.modules.checklist, activities = p.modules.activities, playlist = p.modules.playlist;
    return `
    ${H("Checklist", "elle se remplit quand tu avances ailleurs")}
    <div class="card">${cardHead("À faire", `${Object.values(p.checked).filter(Boolean).length} éléments cochés`, ["check-again"])}
      ${checklist ? checklist.groups.map((g: any) => `<div class="list-group"><h4>${esc(g.group)}</h4>
        ${g.items.map((it: string, ix: number) => chk(p, `c:${g.group}:${ix}`, it)).join("")}</div>`).join("") : `<p class="note">Indisponible.</p>`}</div>
    ${H("Activités", "adaptées au nombre et à l'ambiance")}
    <div class="card">${cardHead("Programme", activities ? `${activities.items.length} idées` : "", ["acts-new"])}
      ${activities ? `<div class="grid2">${activities.items.map((a: string) => `<div class="kv"><span>${esc(a)}</span></div>`).join("")}</div>` : `<p class="note">Indisponible.</p>`}</div>
    ${H("Playlist", "une ambiance par moment")}
    <div class="card">${cardHead("Ambiance musicale", esc(p.vibe), ["play-again"])}
      ${playlist ? playlist.blocks.map((x: any) => `<div class="kv"><b>${esc(x.moment)}</b><span style="text-align:right;max-width:55%">${esc(x.mood)}</span></div>`).join("") : `<p class="note">Indisponible.</p>`}
      <button class="btn ghost sm" style="margin-top:14px" data-act="copy-playlist">Copier la playlist</button></div>`;
  }
  return "";
}
