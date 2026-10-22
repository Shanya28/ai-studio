import type { Project } from "../types";
import { fcfa, priceFcfa } from "../lib/palettes";
import { photo, photoUrl } from "../lib/photo";
import { esc, state } from "../state";
import { cardHead } from "../fx";
import { waTo } from "../lib/whatsapp";

/* Cérémonie (mariage, dot, baptême) : les onglets propres, appelés par panels/event.ts. Tous
   les montants, dates, horaires et totaux affichés ici viennent du serveur
   (backend/src/domain/ceremony.ts, via derive) : rien n'est additionné ni daté dans ce fichier. */

function H(t: string, s: string): string {
  return `<div class="zone-h"><h2>${t}</h2><span>${s}</span></div>`;
}
const day = (iso: string | null): string => iso ? new Date(`${iso}T00:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) : "date à fixer";
const shortDay = (iso: string | null): string => iso ? new Date(`${iso}T00:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : "";
const unavailable = `<p class="note">Indisponible pour le moment.</p>`;

function chk(p: Project, k: string, l: string, extra = ""): string {
  return `<label class="check ${p.checked[k] ? "done" : ""}"><input type="checkbox" data-check="${esc(k)}" ${p.checked[k] ? "checked" : ""}><span>${esc(l)}${extra}</span></label>`;
}

function tempsZone(p: Project): string {
  const plan: any[] = p.modules.tempsPlan ?? [], playlist = p.modules.playlist;
  const own = new Map((p.ceremony?.temps ?? []).map(t => [t.kind, t]));
  return `
    ${H("Les temps", `${plan.length} temps, ${fcfa(p.budget)} répartis`)}
    ${plan.length ? plan.map(t => {
      const mine = own.get(t.kind);
      return `<div class="card" style="margin-bottom:14px">${cardHead(esc(t.label), `${fcfa(t.envelope)} · ${esc(t.why)}`, [])}
        <div class="kv"><span>Date et heure</span><b style="display:flex;gap:6px">
          <input type="date" class="kv-edit" data-temps-date="${t.kind}" value="${esc(mine?.date || "")}" title="${mine?.date ? "" : "Même jour que la date du projet"}">
          <input type="time" class="kv-edit" data-temps-time="${t.kind}" value="${esc(t.time)}" style="max-width:84px"></b></div>
        ${mine?.date ? "" : `<p class="note" style="margin:4px 0 0">${t.date ? `Même jour que la date du projet : ${esc(day(t.date))}.` : "Date à fixer."}</p>`}
        <div class="grid2" style="margin-top:14px">
          <div><h4 style="font-size:13px;color:var(--bois-fonce);margin-bottom:6px">Déroulé</h4>
            <div class="timeline">${t.timeline.map((s: any) => `<div class="tl"><b>${s.time}</b><span>${esc(s.label)}</span></div>`).join("")}</div></div>
          <div><h4 style="font-size:13px;color:var(--bois-fonce);margin-bottom:6px">Enveloppe</h4>
            ${t.lines.map((l: any) => `<div class="kv"><span title="${esc(l.why)}">${esc(l.cat)}</span><b class="money">${fcfa(l.est)}</b></div>`).join("")}</div></div></div>`;
    }).join("") : `<div class="card">${cardHead("Les temps", "", ["temps-again"])}${unavailable}</div>`}
    ${plan.length ? `<div class="card">${cardHead("Répartition", "Les dépenses réelles se notent dans Logistique, poste par poste.", ["temps-again"])}
      ${plan.map(t => `<div class="kv"><span>${esc(t.label)}</span><b class="money">${fcfa(t.envelope)}</b></div>`).join("")}</div>` : ""}
    ${H("Musique", "une ambiance par moment")}
    <div class="card">${cardHead("Ambiance musicale", esc(p.vibe), ["play-again"])}
      ${playlist ? playlist.blocks.map((x: any) => `<div class="kv"><b>${esc(x.moment)}</b><span style="text-align:right;max-width:55%">${esc(x.mood)}</span></div>`).join("") : unavailable}
      <button class="btn ghost sm" style="margin-top:14px" data-act="copy-playlist">Copier la playlist</button></div>`;
}

function pagneZone(p: Project): string {
  const g = p.modules.pagne, c = p.modules.pagnePlan;
  if (!g || !c) return `${H("Pagne commun", "")}<div class="card">${cardHead("Pagne", "", ["pagne-again"])}${unavailable}</div>`;
  const est = (on: boolean) => on ? ` <small style="color:var(--gris)">(estimation)</small>` : "";
  const pagneMsg = `Annonce Pagne Cérémonie - ${p.title}\n\nTissu choisi : ${g.tissu}\nDescription : ${g.description}\n\nModèles conseillés :\n${g.modeles.map((m: string) => `- ${m}`).join("\n")}\n\nPrix par personne : ${priceFcfa(c.perPerson)} (${c.yardsPerPerson} yards)\nDate limite de commande : ${c.orderBy ? day(c.orderBy) : "au plus tôt"}${p.ceremony?.tresorierNom ? `\n\nContact pour le paiement : ${p.ceremony.tresorierNom}${p.ceremony.tresorierMomo ? ` (MoMo : ${p.ceremony.tresorierMomo})` : ""}` : ""}`;

  return `
    ${H("Pagne commun", "le tissu de la famille, compté en pièces de 6 yards")}
    <div class="grid2">
      <div class="card">${cardHead(esc(g.tissu), esc(g.porteurs), ["pagne-again"])}
        <div class="pagne-photo">${photo(p, "pagne", `Pagne commun : ${g.tissu}`)}</div>
        ${photoUrl(p, "pagne") ? `<button class="btn ghost sm" data-regen-image="pagne" style="margin-bottom:12px">Autre photo</button>` : ""}
        <p style="font-size:14.5px;margin:0">${esc(g.description)}</p></div>
      <div class="card">${cardHead("Les comptes du pagne", c.orderBy ? `À commander avant le ${esc(day(c.orderBy))}` : "Commande à passer tôt : la couture prend du temps")}
        <div class="kv"><span>Personnes qui le portent${est(c.estimated.wearers)}</span><b><input type="number" class="kv-edit" min="1" step="1" data-pagne="wearers" value="${c.wearers}" style="max-width:90px"></b></div>
        <div class="kv"><span>Prix d'une pièce de 6 yards${est(c.estimated.piecePrice)}</span><b><input type="number" class="kv-edit" min="500" step="500" data-pagne="piecePrice" value="${c.piecePrice}" style="max-width:110px"></b></div>
        <div class="kv"><span>Métrage par personne</span><b>${c.yardsPerPerson} yards</b></div>
        <div class="kv"><span>Pièces à acheter</span><b>${c.pieces}</b></div>
        <div class="kv"><span>La famille avance</span><b class="money">${priceFcfa(c.cost)}</b></div>
        <div class="kv"><span>Prix à annoncer par personne</span><b class="money">${priceFcfa(c.perPerson)}</b></div>
        ${c.surplus > 0 ? `<p class="note" style="margin-top:8px">Arrondi au 500 supérieur : ${priceFcfa(c.surplus)} de marge si tout le monde paie, pour les retouches ou un pagne en plus.</p>` : ""}
        <p class="note" style="margin-top:8px">Change le nombre ou le prix négocié chez la vendeuse : tout se recalcule.</p></div></div>
    <div class="card" style="margin-top:14px">
      ${cardHead("Message d'annonce du pagne à la famille", "Prêt à envoyer sur le groupe WhatsApp")}
      <div class="msg" id="pagne-ann">${esc(pagneMsg)}</div>
      <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
        <button class="btn ghost sm" data-copy="pagne-ann">Copier</button>
        <button class="btn sm" data-share-msg="pagne-ann" style="background:#25D366;border-color:#25D366;color:#fff">Envoyer sur WhatsApp</button>
      </div>
    </div>
    <div class="grid2" style="margin-top:14px">
      <div class="card"><h3 style="font-size:17px">Modèles à demander à la couturière</h3>${g.modeles.map((m: string) => `<div class="kv"><span>${esc(m)}</span></div>`).join("")}</div>
      <div class="card"><h3 style="font-size:17px">Conseils d'achat</h3>${g.conseils.map((m: string) => `<div class="kv"><span>${esc(m)}</span></div>`).join("")}</div></div>`;
}

/** Relance personnelle, à la personne seule (jamais au groupe) : sa propre promesse, ce qui
    reste, et où verser. L'appel collectif, lui, ne porte jamais de montant (voir CLAUDE.md). */
function relanceMsg(p: Project, r: { name: string; promised: number; rest: number }): string {
  const cer = p.ceremony;
  const verser = cer?.tresorierNom
    ? `\n\nPour verser : ${cer.tresorierNom}${cer.tresorierMomo ? `, MoMo ${cer.tresorierMomo}` : ""}.` : "";
  return `Bonjour ${r.name}, j'espère que tu vas bien.\n\nUn petit rappel tout en douceur pour ${p.title} : sur ta promesse de ${priceFcfa(r.promised)}, il reste ${priceFcfa(r.rest)}.${verser}\n\nMerci infiniment pour ton soutien, il compte beaucoup pour nous.`;
}

function cotisationsZone(p: Project): string {
  const g = p.modules.cotisations, t = p.modules.cotisationTotals;
  const rows = (t?.rows ?? []) as any[];
  const cer = p.ceremony;
  const pointMsg = t ? `Point cotisations - ${p.title}\n\nPromesses totales : ${priceFcfa(t.promised)}\nTotal déjà reçu : ${priceFcfa(t.given)}\nEncore attendu : ${priceFcfa(t.outstanding)}${cer?.tresorierNom ? `\nTrésorier(e) : ${cer.tresorierNom}${cer?.tresorierMomo ? ` (MoMo : ${cer.tresorierMomo})` : ""}` : ""}\n\nMerci à toute la famille pour votre solidarité.` : "";

  return `
    ${H("Cotisations", "qui a promis, qui a donné, ce qui reste")}
    <div class="card" style="margin-bottom:14px">
      <div class="card-head"><div><h3 style="font-size:16px">Trésorier(e) MoMo de la famille</h3><small style="color:var(--gris)">Coordonnées pour centraliser les paiements</small></div></div>
      <p class="note" style="margin:4px 0 10px">Ces informations s'insèrent dans tes messages WhatsApp à la famille pour faciliter les virements.</p>
      <div class="grid2">
        <div class="kv"><span>Nom du / de la responsable</span><b><input class="kv-edit" type="text" data-ceremony-field="tresorierNom" value="${esc(cer?.tresorierNom || "")}" placeholder="Ex: Tante Solange" style="max-width:180px"></b></div>
        <div class="kv"><span>Numéro MoMo / Wave</span><b><input class="kv-edit" type="tel" data-ceremony-field="tresorierMomo" value="${esc(cer?.tresorierMomo || "")}" placeholder="Ex: +229 97 00 00 00" style="max-width:180px"></b></div>
      </div>
    </div>
    <div class="card">${cardHead(t ? `${priceFcfa(t.given)} reçus` : "Cotisations", t ? `${priceFcfa(t.promised)} promis · ${priceFcfa(t.outstanding)} encore attendus${t.coveredPct != null ? ` · ${t.coveredPct} % du budget reçu` : ""}` : "")}
      ${t && t.gapToBudget != null ? `<div class="bar" style="max-width:none;margin:4px 0 12px"><i style="width:${t.coveredPct ?? 0}%"></i></div>
        <p class="note" style="margin:0 0 12px">${t.gapToBudget > 0 ? `Il manque ${priceFcfa(t.gapToBudget)} pour couvrir le budget de ${fcfa(p.budget)}.` : "Le budget est couvert."}</p>` : ""}
      <table class="table"><thead><tr><th>Personne</th><th style="text-align:right">Promis</th><th style="text-align:right">Donné</th><th style="text-align:right">Reste</th><th></th></tr></thead><tbody>
        ${rows.map(r => `<tr><td>${esc(r.name)}
          <input class="kv-edit" type="tel" data-cotis="${esc(r.id)}" data-cotis-field="phone" value="${esc(r.phone || "")}" placeholder="WhatsApp (facultatif)" style="display:block;max-width:150px;margin-top:4px;font-size:12px"></td>
          <td style="text-align:right"><input class="spend" type="number" min="0" step="500" data-cotis="${esc(r.id)}" data-cotis-field="promised" value="${r.promised || ""}" placeholder="0"></td>
          <td style="text-align:right"><input class="spend" type="number" min="0" step="500" data-cotis="${esc(r.id)}" data-cotis-field="given" value="${r.given || ""}" placeholder="0"></td>
          <td class="money" style="text-align:right">${priceFcfa(r.rest)}</td>
          <td style="text-align:right;white-space:nowrap">${r.rest > 0 && r.promised > 0
            ? `<a class="chip" href="${esc(waTo(r.phone, relanceMsg(p, r)))}" target="_blank" rel="noopener" title="Ouvre WhatsApp avec un message prêt">Relancer</a> ` : ""}<button class="chip" data-cotis-del="${esc(r.id)}" title="Retirer">Retirer</button></td></tr>`).join("")
          || `<tr><td colspan="5" style="color:var(--gris)">Personne pour l'instant. Ajoute chaque promesse dès qu'elle arrive.</td></tr>`}
      </tbody></table>
      <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">
        <input class="inp" id="cotis-name" placeholder="Nom (Tonton Rémi)" style="flex:2;min-width:140px">
        <input class="inp" id="cotis-promised" type="number" min="0" step="500" placeholder="Promis" style="flex:1;min-width:100px">
        <input class="inp" id="cotis-given" type="number" min="0" step="500" placeholder="Déjà donné" style="flex:1;min-width:100px">
        <input class="inp" id="cotis-phone" type="tel" placeholder="WhatsApp (facultatif)" style="flex:1;min-width:120px">
        <button class="btn sm" data-act="cotis-add">Ajouter</button></div>
      <p class="note" style="margin-top:10px">Cette liste reste privée : elle n'apparaît jamais sur la page d'invitation. « Relancer » ouvre WhatsApp avec un message poli déjà écrit, rien ne part sans toi.</p></div>
    ${g ? `
    ${H("Messages à la famille", "prêts à coller dans le groupe WhatsApp")}
    <div class="grid2">
      <div class="card">${cardHead("Appel à cotisation", "Sans montant : chacun promet selon ses moyens.", ["cotis-again"])}
        <div class="msg" id="cm0">${esc(g.appel)}${cer?.tresorierNom ? `\n\nTrésorier(e) : ${esc(cer.tresorierNom)}${cer?.tresorierMomo ? ` (MoMo : ${esc(cer.tresorierMomo)})` : ""}` : ""}</div>
        <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
          <button class="btn ghost sm" data-copy="cm0">Copier</button>
          <button class="btn sm" data-share-msg="cm0" style="background:#25D366;border-color:#25D366;color:#fff">Envoyer sur WhatsApp</button>
        </div>
      </div>
      <div class="card"><h3 style="font-size:17px">Remerciement</h3>
        <div class="msg" style="margin-top:10px" id="cm1">${esc(g.merci)}</div>
        <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
          <button class="btn ghost sm" data-copy="cm1">Copier</button>
          <button class="btn sm" data-share-msg="cm1" style="background:#25D366;border-color:#25D366;color:#fff">Envoyer sur WhatsApp</button>
        </div>
      </div>
    </div>
    ${pointMsg ? `
    <div class="card" style="margin-top:14px">
      <h3 style="font-size:17px">Point d'avancement pour le groupe WhatsApp</h3>
      <div class="msg" style="margin-top:10px" id="cm-point">${esc(pointMsg)}</div>
      <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
        <button class="btn ghost sm" data-copy="cm-point">Copier</button>
        <button class="btn sm" data-share-msg="cm-point" style="background:#25D366;border-color:#25D366;color:#fff">Envoyer sur WhatsApp</button>
      </div>
    </div>` : ""}
    <div class="grid2" style="margin-top:14px">
      <div class="card"><h3 style="font-size:17px">Qui solliciter</h3>${g.cercles.map((c: any) => `<div class="kv"><b>${esc(c.name)}</b><span style="text-align:right;max-width:60%">${esc(c.why)}</span></div>`).join("")}</div>
      <div class="card"><h3 style="font-size:17px">Pour une collecte sans malaise</h3>${g.conseils.map((c: string) => `<div class="kv"><span>${esc(c)}</span></div>`).join("")}</div></div>` : ""}`;
}

function rolesZone(p: Project): string {
  const plan = p.modules.rolesPlan;
  if (!plan) return `${H("Rôles de la famille", "")}<div class="card">${cardHead("Rôles", "", ["roles-again"])}${unavailable}</div>`;
  const due = (d: string | null) => d ? ` <small style="color:var(--gris)">· ${esc(shortDay(d))}</small>` : "";
  return `
    ${H("Rôles de la famille", "écris qui tient chaque rôle, la checklist se répartit toute seule")}
    <div class="card">${cardHead("Qui fait quoi", `${plan.roles.length} rôles`, ["roles-again"])}
      ${plan.roles.map((r: any) => `<div class="kv"><span><b>${esc(r.role)}</b><br><small style="color:var(--gris)">${esc(r.profil)}</small></span>
        <b><input type="text" class="kv-edit" data-assign="${esc(r.role)}" placeholder="Qui ?" value="${esc(r.who || "")}" style="max-width:170px"></b></div>`).join("")}</div>
    ${H("Checklist par personne", `${Object.values(p.checked).filter(Boolean).length} éléments cochés`)}
    <div class="grid2">${plan.byPerson.map((g: any, idx: number) => {
      const roleText = `${g.who} - Rôle pour ${p.title}\n\nTes missions :\n${g.tasks.map((t: any) => `- [${p.checked[t.key] ? "Fait" : "À faire"}] ${t.label}${t.due ? ` (avant le ${shortDay(t.due)})` : ""}`).join("\n")}`;
      const msgId = `role-msg-${idx}`;
      return `<div class="card"><h3 style="font-size:17px">${esc(g.who)}</h3>
      ${g.tasks.map((t: any) => chk(p, t.key, t.label, `${due(t.due)} <small style="color:var(--gris)">· ${esc(t.role)}</small>`)).join("")}
      <div style="display:none" id="${msgId}">${esc(roleText)}</div>
      <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
        <button class="btn ghost sm" data-copy="${msgId}" data-copy-toast="Missions de ${esc(g.who)} copiées">Copier ses missions</button>
        <button class="btn sm" data-share-msg="${msgId}" style="background:#25D366;border-color:#25D366;color:#fff">Envoyer par WhatsApp</button>
      </div></div>`;
    }).join("")}</div>`;
}

/** L'onglet d'une cérémonie, ou null si l'onglet est commun à tous les projets Event. */
export function CeremonyPanel(p: Project): string | null {
  switch (state.tab) {
    case "temps": return tempsZone(p);
    case "pagne": return pagneZone(p);
    case "cotisations": return cotisationsZone(p);
    case "roles": return rolesZone(p);
    default: return null;
  }
}
