import type { Project, BeautyAdviceView, BeautyShoppingView, BeautyRoutineView, BeautyGetReadyView, BeautyHairCareView, BeautyRoutineStepView, BeautyLipsCareView, BeautyOralCareView, BeautyBodyCareView, BeautyBodyStepView, BeautyEveryDayView, BeautyDayPlan, BeautyPlanTask, BeautySelfCareView } from "../types";
import { fcfa } from "../lib/palettes";
import { productUiPhoto, uiPhoto } from "../lib/cards";
import { photo, photoPick } from "../lib/photo";
import { state, esc } from "../state";
import { cardHead } from "../fx";

function H(t: string, s: string): string {
  return `<div class="zone-h"><h2>${t}</h2><span>${s}</span></div>`;
}

/** Petite carte "pin" sous une étape/un groupe : texte paraphrasé + source réelle
    cliquable, jamais une affirmation du modèle sans origine vérifiable. Un second lien
    vers une vidéo n'apparaît que si `videoUrl` a été vérifiée à la source (voir
    backend/src/domain/beautyAdviceData.ts), jamais un lecteur intégré. */
function advicePins(advices: BeautyAdviceView[] | undefined): string {
  if (!advices || !advices.length) return "";
  return advices.map((a) => `<div class="advice-pin">${esc(a.text)}<br><a href="${esc(a.source.url)}" target="_blank" rel="noopener">${esc(a.source.name)}</a>${a.videoUrl ? ` · <a href="${esc(a.videoUrl)}" target="_blank" rel="noopener">Voir la vidéo</a>` : ""}</div>`).join("");
}

function planTask(t: BeautyPlanTask): string {
  return `<div class="kv"><span>${esc(t.label)}</span><b>${Math.round(t.minutes)} min</b></div>`;
}

export function PanelBeauty(p: Project): string {
  const z = state.tab;
  const profile = p.modules.profile, looks = p.modules.looks;
  const routine = p.modules.routine as BeautyRoutineView | undefined;
  const shopping = p.modules.shopping as BeautyShoppingView | undefined;
  const getready = p.modules.getready as BeautyGetReadyView | undefined;

  if (z === "profil") {
    // Peau/cheveux existent toujours dans profile (buildProfileSchema côté serveur, servent
    // de base à la palette/au style même hors focus), mais ne s'affichent que si
    // l'utilisatrice les a réellement choisis au Focus : sinon "Peau mixte" sur un projet
    // "juste les dents" laisse croire qu'on lui parle de sa peau, alors que non.
    const hasPeau = p.beautyFocus.includes("peau");
    const hasCheveux = p.beautyFocus.includes("cheveux");
    return `
    ${H("Ton profil", "déduit de ce que tu as écrit")}
    <div class="card">${cardHead(profile && hasPeau ? `Peau ${esc(profile.peau.toLowerCase())}` : "Profil", "Conseil et organisation, pas de diagnostic médical.", ["beauty-style"])}
      ${profile ? `${hasCheveux ? `<div class="kv"><span>Cheveux</span><b>${esc(profile.cheveux)}</b></div>` : ""}
      <div class="kv"><span>Objectifs</span><b>${profile.objectifs.map(esc).join(", ")}</b></div>
      <div class="kv"><span>Style</span><b>${esc(profile.style)}</b></div>` : ""}
      <div class="kv"><span>Budget produits</span><b>${fcfa(p.budget)}</b></div></div>
    ${H("Plan de préparation", "si tu prépares un événement")}
    <div class="card">${cardHead("Avant le jour J", getready ? `${getready.groups.length} étapes` : "", ["beauty-getready"])}
      ${getready ? getready.groups.map((g) => `<div class="list-group"><h4>${esc(g.group)}</h4>
      ${g.items.map((it, ix) => `<label class="check ${p.checked[`g:${g.group}:${ix}`] ? "done" : ""}"><input type="checkbox" data-check="g:${esc(g.group)}:${ix}" ${p.checked[`g:${g.group}:${ix}`] ? "checked" : ""}><span>${esc(it)}</span></label>`).join("")}
      ${advicePins(g.advices)}</div>`).join("") : `<p class="note">Indisponible.</p>`}</div>`;
  }

  if (z === "planning") {
    const everyDay = p.modules.everyDay as BeautyEveryDayView | undefined;
    const thisWeek = p.modules.thisWeek as BeautyDayPlan[] | undefined;
    const selfCare = p.modules.selfCare as BeautySelfCareView | undefined;
    const daysWithTasks = (thisWeek ?? []).filter((d) => d.tasks.length > 0);
    return `
      ${H("Mon planning de soins", "les gestes réunis pour ne rien oublier")}
      <div style="display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap">
        <button class="btn sm" data-act="share-beauty-planning" style="background:#25D366;border-color:#25D366;color:#fff">Partager mon planning sur WhatsApp</button>
        <button class="btn ghost sm" data-act="copy-beauty-planning">Copier le planning</button>
      </div>
      <div class="grid2">
        <div class="card"><h3>Matin</h3>
          ${everyDay?.matin.length ? everyDay.matin.map(planTask).join("") : `<p class="note">Rien de prévu le matin.</p>`}</div>
        <div class="card"><h3>Soir</h3>
          ${everyDay?.soir.length ? everyDay.soir.map(planTask).join("") : `<p class="note">Rien de prévu le soir.</p>`}</div>
      </div>
      ${H("Cette semaine", "les gestes hebdomadaires, répartis sur la semaine")}
      <div class="card">
        ${daysWithTasks.length ? daysWithTasks.map((d) => `<div class="list-group"><h4>${esc(d.day)}</h4>${d.tasks.map(planTask).join("")}</div>`).join("") : `<p class="note">Rien de prévu cette semaine.</p>`}</div>
      ${selfCare ? `${H("Rituels bien-être", "un moment pour toi, chaque semaine")}
      <div class="card">${cardHead("Rituels", "", ["beauty-selfcare"])}
        ${selfCare.rituals.map((s, ix) => `<div class="kv"><b>${ix + 1}. ${esc(s.step)}</b><span style="text-align:right;max-width:58%">${esc(s.why)}</span></div>${advicePins(s.advices)}`).join("")}</div>` : ""}`;
  }

  if (z === "routines") return `
    ${H("Matin", routine ? `${routine.matin.length} étapes` : "")}
    <div class="card">${cardHead("Routine du matin", "Le matin, l'écran solaire est l'étape non négociable.", ["beauty-short", "beauty-full"])}
      ${routine ? routine.matin.map((s, ix) => `<div class="kv"><b>${ix + 1}. ${esc(s.step)}</b><span style="text-align:right;max-width:58%">${esc(s.why)}</span></div>${advicePins(s.advices)}`).join("") : `<p class="note">Indisponible.</p>`}</div>
    ${H("Soir", routine ? `${routine.soir.length} étapes` : "")}
    <div class="card">${routine ? routine.soir.map((s, ix) => `<div class="kv"><b>${ix + 1}. ${esc(s.step)}</b><span style="text-align:right;max-width:58%">${esc(s.why)}</span></div>${advicePins(s.advices)}`).join("") : ""}</div>
    ${H("Cheveux", "idées adaptées à ton style")}
    <div class="grid2">${looks ? looks.hair.map((h: string) => `<div class="card"><h3 style="font-size:17px">${esc(h)}</h3></div>`).join("") : ""}</div>`;

  if (z === "cheveux") {
    const hairCare = p.modules.hairCare as BeautyHairCareView | undefined;
    const section = (steps: BeautyRoutineStepView[] | undefined) => steps ? steps.map((s, ix) =>
      `<div class="kv"><b>${ix + 1}. ${esc(s.step)}</b><span style="text-align:right;max-width:58%">${esc(s.why)}</span></div>${advicePins(s.advices)}`
    ).join("") : `<p class="note">Indisponible.</p>`;
    return `
      ${H("Soin cheveux", hairCare ? `${hairCare.daily.length + hairCare.weekly.length + hairCare.washDay.length} gestes` : "")}
      <div class="card">${cardHead("Chaque jour", "Gestes très courts, tous les jours.", ["beauty-hair"])}${section(hairCare?.daily)}</div>
      <div class="card" style="margin-top:14px"><h3 style="font-size:19px">Chaque semaine</h3><p class="note">Un moment un peu plus long.</p>${section(hairCare?.weekly)}</div>
      <div class="card" style="margin-top:14px"><h3 style="font-size:19px">Jour de lavage</h3><p class="note">L'enchaînement complet.</p>${section(hairCare?.washDay)}</div>`;
  }

  if (z === "levres") {
    const lipsCare = p.modules.lipsCare as BeautyLipsCareView | undefined;
    const section = (steps: BeautyRoutineStepView[] | undefined) => steps ? steps.map((s, ix) =>
      `<div class="kv"><b>${ix + 1}. ${esc(s.step)}</b><span style="text-align:right;max-width:58%">${esc(s.why)}</span></div>${advicePins(s.advices)}`
    ).join("") : `<p class="note">Indisponible.</p>`;
    return `
      ${H("Soin des lèvres", lipsCare ? `${lipsCare.daily.length + lipsCare.weekly.length} gestes` : "")}
      <div class="card">${cardHead("Chaque jour", "Un baume adapté, répété plusieurs fois par jour.", ["beauty-lips"])}${section(lipsCare?.daily)}</div>
      <div class="card" style="margin-top:14px"><h3 style="font-size:19px">Chaque semaine</h3><p class="note">Un geste un peu plus riche.</p>${section(lipsCare?.weekly)}</div>`;
  }

  if (z === "dents") {
    const oralCare = p.modules.oralCare as BeautyOralCareView | undefined;
    const section = (steps: BeautyRoutineStepView[] | undefined) => steps ? steps.map((s, ix) =>
      `<div class="kv"><b>${ix + 1}. ${esc(s.step)}</b><span style="text-align:right;max-width:58%">${esc(s.why)}</span></div>${advicePins(s.advices)}`
    ).join("") : `<p class="note">Indisponible.</p>`;
    return `
      ${H("Matin", oralCare ? `${oralCare.matin.length} étapes` : "")}
      <div class="card">${cardHead("Routine du matin", "Le brossage biquotidien reste la base.", ["beauty-oral"])}${section(oralCare?.matin)}</div>
      ${H("Soir", oralCare ? `${oralCare.soir.length} étapes` : "")}
      <div class="card">${section(oralCare?.soir)}</div>`;
  }

  if (z === "corps") {
    const bodyCare = p.modules.bodyCare as BeautyBodyCareView | undefined;
    const section = (steps: BeautyBodyStepView[] | undefined) => steps ? steps.map((s, ix) => `
      <div class="kv"><b>${ix + 1}. ${esc(s.step)}</b><span style="text-align:right;max-width:58%">${esc(s.why)}</span></div>
      ${s.product ? `<div class="kv" style="border:none;padding:2px 0 0"><span>${esc(s.product.brand)} · ${esc(s.product.product)}</span>${s.product.url ? `<a href="${esc(s.product.url)}" target="_blank" rel="noopener" class="product-link">Voir la fiche produit →</a>` : ""}</div>` : ""}
      ${advicePins(s.advices)}`
    ).join("") : `<p class="note">Indisponible.</p>`;
    return `
      ${H("Soin du corps", bodyCare ? `${bodyCare.daily.length + bodyCare.weekly.length} gestes` : "")}
      <div class="card">${cardHead("Chaque jour", "Douche et hydratation, juste après.", ["beauty-body"])}${section(bodyCare?.daily)}</div>
      <div class="card" style="margin-top:14px"><h3 style="font-size:19px">Chaque semaine</h3><p class="note">Un moment dédié, une fois par semaine.</p>${section(bodyCare?.weekly)}</div>`;
  }

  if (z === "looks") return `
    ${H("Maquillage", "trois niveaux d'intensité")}
    <div class="card" style="margin-bottom:14px">${cardHead("Intensité", profile ? esc(profile.style) : "", ["beauty-style"])}</div>
    ${looks ? `<div class="grid3">${looks.looks.map((l: any) => `
      <div class="card"><h3 style="font-size:18px">${esc(l.name)}</h3><p class="note" style="margin:6px 0 12px">${esc(l.desc)}</p>
        ${l.steps.map((s: string, ix: number) => `<div class="kv"><span>${ix + 1}. ${esc(s)}</span></div>`).join("")}</div>`).join("")}</div>
    ${looks.looks[0] ? `<div class="tile" style="height:260px;margin:14px 0">${photo(p, "look", `Look ${looks.looks[0].name}`)}<b>${esc(looks.looks[0].name)}</b></div>` : ""}
    ${H("Ongles", `${looks.nails.length} concepts`)}
    <div class="card" style="margin-bottom:14px">${cardHead("Nail art", p.onglesEnvie ? `Le premier réalise ton envie : « ${esc(p.onglesEnvie)} ». Chaque description se donne telle quelle à ta nail tech.` : "Décrits pour ta nail tech, photographiés dans tes couleurs.", ["beauty-nails"])}
      <div class="field" style="margin-top:14px"><label>Ta main en photo</label>${photoPick(p.onglesPhoto, "project")}
        <p class="note" style="margin-top:8px">${p.onglesPhoto ? "Les nail arts sont peints sur ta main. Après un changement de photo, régénère chaque case pour la voir." : "Ajoute une photo de ta main pour voir chaque nail art sur tes ongles à toi."} Elle reste dans ton projet, jamais sur une page publique.</p></div></div>
    <div class="grid2">${looks.nails.slice(0, 2).map((n: any, i: number) => `
      <div class="card" style="padding:0;overflow:hidden"><div class="tile" style="height:220px;border-radius:0">${photo(p, `nail${i}`, `Nail art ${n.name}`)}</div>
        <div style="padding:12px 16px">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <b style="font-size:14.5px">${esc(n.name)}</b>
            <button class="btn ghost sm" data-regen-image="nail${i}" title="Générer une autre variante" style="padding:4px 8px;font-size:12px">Autre photo</button>
          </div>
          ${n.desc ? `<p class="note" style="margin-top:4px">${esc(n.desc)}</p>` : ""}
        </div></div>`).join("")}</div>
    ${looks.nails.length > 2 ? `<div style="margin-top:12px">${looks.nails.slice(2).map((n: any) => `<div class="kv"><span>${esc(n.name)}</span>${n.desc ? `<b style="font-weight:400;text-align:right;max-width:70%">${esc(n.desc)}</b>` : ""}</div>`).join("")}</div>` : ""}` : `<p class="note">Indisponible.</p>`}`;

  // Zone "shopping" (défaut) : le board façon Pinterest, une carte réelle par produit.
  return `
    ${H("Liste de produits", `budget indicatif ${fcfa(p.budget)}`)}
    <div style="display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap">
      <button class="btn sm" data-act="share-beauty-shopping" style="background:#25D366;border-color:#25D366;color:#fff">Envoyer la liste sur WhatsApp</button>
      <button class="btn ghost sm" data-act="copy-beauty-shopping">Copier la liste</button>
    </div>
    <div class="card-head" style="margin-bottom:10px">${cardHead("Produits", shopping ? `Total estimé ${fcfa(shopping.total)}, des marques réelles trouvables à Cotonou ou en ligne.` : "", ["beauty-eco"])}</div>
    ${shopping ? `<div class="masonry">${shopping.groups.flatMap((g) => g.items.map((item, ix) => `
      <div class="card pin">
        <div class="pin-media">${uiPhoto(productUiPhoto(item.category), `Produit de la catégorie ${item.category}`)}
          <span class="tag ${item.origin === "cotonou" ? "local" : "intl"} pin-origin">${item.origin === "cotonou" ? "Trouvable à Cotonou" : "Marque internationale"}</span></div>
        <div class="pin-body">
          <label class="check ${p.checked[`b:${g.group}:${ix}`] ? "done" : ""}" style="border:none;padding:0 0 6px">
            <input type="checkbox" data-check="b:${esc(g.group)}:${ix}" ${p.checked[`b:${g.group}:${ix}`] ? "checked" : ""}>
            <span><h4 style="display:inline">${esc(item.brand)}</h4></span></label>
          <p class="note" style="margin-bottom:4px">${esc(item.product)}</p>
          <div class="kv" style="border:none;padding:0"><span>${esc(item.whereToFind)}</span><b>${fcfa(Math.round((item.priceMinFcfa + item.priceMaxFcfa) / 2))}</b></div>
          ${item.url ? `<a href="${esc(item.url)}" target="_blank" rel="noopener" class="product-link">Voir la fiche produit →</a>` : ""}
        </div>
      </div>`)).join("")}</div>
      <p class="note" style="margin:14px 0 0">Total estimé : ${fcfa(shopping.total)}</p>` : `<p class="note">Indisponible.</p>`}`;
}
