import { apiStream } from "../lib/api";
import type { Project, StreamEvent } from "../types";
import { STUDIOS, STUDIO_COPY, EVENT_TYPES, BRAND_TYPES, BEAUTY_TYPES, GEN_MODULES, DNA_STYLES } from "../lib/palettes";
import { state, esc, $, go, zonesOf, replaceProject, toast, renderFn } from "../state";
import { Side } from "./side";

/* ---------- ONBOARDING ---------- */
export function Create(): string {
  const d = state.draft;
  if (!d.studio) return `<div class="shell">${Side("create")}<main class="main"><div class="wizard">
    <div class="steps"><i class="on"></i><i></i><i></i></div>
    <h1 class="hi">Dans quel studio ?</h1><p class="sub">Trois ateliers, la même méthode : une idée entre, un projet complet en sort.</p>
    <div class="studios-grid" style="margin-top:24px">${STUDIOS.map(x => `
      <button class="studio-card" data-studio="${x.id}"><span class="pill">Disponible</span>
        <h3>${x.name}</h3><p>${x.desc}</p><span class="tail">Commencer</span></button>`).join("")}</div>
  </div></main></div>`;
  const C = STUDIO_COPY[d.studio], types = d.studio === "event" ? EVENT_TYPES : d.studio === "brand" ? BRAND_TYPES : BEAUTY_TYPES;
  return `<div class="shell">${Side("create")}<main class="main"><div class="wizard">
    <div class="steps"><i class="on"></i><i class="on"></i><i class="${d.type ? "on" : ""}"></i></div>
    <button class="chip" data-act="back-studio" style="margin-bottom:16px">‹ Changer de studio</button>
    <h1 class="hi">${C.h}</h1><p class="sub">${C.p}</p>
    <div class="kit-panel">
      <p class="kit-title">✨ Ton ${esc(STUDIOS.find(s => s.id === d.studio)!.name)}</p>
      <ol class="kit-list">${GEN_MODULES[d.studio].map(([, l, ic], i) => `<li><b>${String(i + 1).padStart(2, "0")}</b><span>${ic} ${esc(l)}</span></li>`).join("")}</ol>
      <p class="kit-note">Généré ensemble, cohérent d'un bout à l'autre, modifiable après coup.</p>
    </div>
    <div class="types">${types.map(t => `<button class="type ${d.type === t.id ? "on" : ""}" data-type="${t.id}">
      <span>${t.emo}</span><b>${t.label}</b><small>${t.hint}</small></button>`).join("")}</div>
    <div class="field">
      <label>Ton style, si tu en as un en tête <small style="color:var(--gris);font-weight:400">(facultatif)</small></label>
      <div class="chips dna-chips">${DNA_STYLES.map(s => `<button class="chip ${d.styleDNA === s ? "on" : ""}" data-dna="${s}">${s}</button>`).join("")}</div>
    </div>
    <div class="field" id="brief-zone" ${d.type ? "" : "hidden"}>
      <label for="brief">${C.label}</label>
      <textarea id="brief" rows="4" placeholder="${C.ph}">${esc(d.text)}</textarea>
      <div class="chips">${C.chips.map(c => `<button class="chip" data-add="${esc(c)}">${esc(c)}</button>`).join("")}</div>
      <div class="row2" style="margin-top:20px">
        <div><label for="f-title">${d.studio === "brand" ? "Nom de la marque (facultatif)" : "Nom du projet"}</label>
          <input class="inp" id="f-title" value="${esc(d.title)}" placeholder="${d.studio === "brand" ? "Je peux en proposer trois" : d.studio === "beauty" ? "Ma routine" : "Mes 20 ans"}"></div>
        ${d.studio === "event" ? `<div><label for="f-place">Lieu</label><input class="inp" id="f-place" value="${esc(d.place)}" placeholder="Chez moi, Cotonou"></div>
        <div><label for="f-date">Date</label><input class="inp" id="f-date" type="date" value="${d.date}"></div>
        <div><label for="f-time">Heure</label><input class="inp" id="f-time" type="time" value="${d.time}"></div>` : ""}</div>
      <p class="sub" style="margin-top:16px;font-size:13px">Les chiffres, les couleurs et l'ambiance sont lus directement dans ton texte par le modèle.</p>
      <button class="btn" id="go-generate" style="margin-top:18px">Créer le projet</button></div>
  </div></main></div>`;
}

/* ---------- SÉQUENCE DE GÉNÉRATION ---------- */
/** Commune à submitCreate() (studio choisi dans l'assistant) et submitIdea() (idée seule,
    "Make it real" : le studio n'est pas imposé, c'est le modèle qui le lit dans le texte,
    via BriefSchema côté backend, exactement comme en mode maquette avec des mots-clés). */
async function runGeneration(text: string, overrides: Record<string, unknown>): Promise<void> {
  state.genStatus = {}; state.briefReceived = false;
  go("generating");
  const result: { project: Project | null } = { project: null };
  try {
    await apiStream<StreamEvent>("/projects/stream", { body: { text, overrides } }, (evt) => {
      if (evt.type === "error") throw new Error(evt.message);
      if (evt.type === "project") { state.briefReceived = true; state.draft.studio = evt.project.studio; state.draft.type = evt.project.type; }
      if (evt.type === "module") state.genStatus[evt.name] = evt.project.failed.includes(evt.name) ? "failed" : "done";
      if (evt.type === "done") result.project = evt.project;
      renderFn();
    });
    const project = result.project;
    if (!project) throw new Error("La génération a échoué, réessaie");
    replaceProject(project); state.current = project.id;
    go("project", zonesOf(project)[0]![0]);
    toast(project.studio === "brand" ? "Marque structurée, à toi de choisir le nom" : project.studio === "beauty" ? "Ton espace beauté est prêt" : "Projet créé, ton lien d'invitation est prêt");
  } catch (err: any) {
    go(overrides.studio ? "create" : "dashboard");
    toast(err.message || "La génération a échoué, réessaie");
  }
}

export async function submitCreate(): Promise<void> {
  const d = state.draft;
  d.text = ($("#brief") as HTMLTextAreaElement).value;
  d.title = ($("#f-title") as HTMLInputElement).value;
  if (d.studio === "event") {
    d.place = ($("#f-place") as HTMLInputElement | null)?.value || "";
    d.date = ($("#f-date") as HTMLInputElement | null)?.value || "";
    d.time = ($("#f-time") as HTMLInputElement | null)?.value || "18:00";
  }
  if (d.text.trim().length < 10) return toast("Écris une phrase un peu plus longue pour que je comprenne ton projet");
  const overrides: Record<string, unknown> = { studio: d.studio, type: d.type };
  if (d.title.trim()) overrides.title = d.title.trim();
  if (d.styleDNA) overrides.styleDNA = d.styleDNA;
  if (d.studio === "event") {
    if (d.place.trim()) overrides.place = d.place.trim();
    if (d.date) overrides.date = d.date;
    if (d.time) overrides.time = d.time;
  }
  return runGeneration(d.text, overrides);
}

/** "✨ Make it real" : une idée, aucun studio choisi à l'avance. Le dashboard porte le champ. */
export async function submitIdea(): Promise<void> {
  const ta = $("#mir-input") as HTMLTextAreaElement | null;
  const text = (ta?.value || "").trim();
  if (text.length < 10) return toast("Écris une phrase un peu plus longue pour que je comprenne ton idée");
  state.draft = { ...state.draft, studio: null, type: null, text };
  return runGeneration(text, {});
}
