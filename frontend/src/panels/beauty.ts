import type { Project } from "../types";
import { PALETTES, fcfa } from "../lib/palettes";
import { nailSVG } from "../lib/svg";
import { state, esc } from "../state";
import { cardHead } from "../fx";

function H(t: string, s: string): string {
  return `<div class="zone-h"><h2>${t}</h2><span>${s}</span></div>`;
}

export function PanelBeauty(p: Project): string {
  const z = state.tab, P = PALETTES[p.palette];
  const profile = p.modules.profile, routine = p.modules.routine, looks = p.modules.looks, shopping = p.modules.shopping, getready = p.modules.getready;

  if (z === "profil") return `
    ${H("Ton profil", "déduit de ce que tu as écrit")}
    <div class="grid2">
      <div class="card">${cardHead(profile ? `Peau ${esc(profile.peau.toLowerCase())}` : "Profil", "Conseil et organisation, pas de diagnostic médical.", ["beauty-style"])}
        ${profile ? `<div class="kv"><span>Objectifs</span><b>${profile.objectifs.map(esc).join(", ")}</b></div>
        <div class="kv"><span>Style</span><b>${esc(profile.style)}</b></div>` : ""}
        <div class="kv"><span>Budget produits</span><b>${fcfa(p.budget)}</b></div></div>
      <div class="card"><h3>Teintes qui te vont</h3><p class="note">Utilisées pour les looks et les ongles.</p>
        <div class="swatches">${P.c.map(c => `<div class="sw"><i style="background:${c}"></i><small>${c}</small></div>`).join("")}</div>
        <div class="styles" style="margin-top:16px">${Object.entries(PALETTES).map(([k, v]) => `<button class="style-dot ${p.palette === k ? "on" : ""}" data-pal="${k}" title="${v.name}" style="background:linear-gradient(135deg,${v.c[1]},${v.c[3]})"></button>`).join("")}</div></div></div>
    ${H("Plan de préparation", "si tu prépares un événement")}
    <div class="card">${cardHead("Avant le jour J", getready ? `${getready.groups.length} étapes` : "", ["beauty-getready"])}
      ${getready ? getready.groups.map((g: any) => `<div class="list-group"><h4>${esc(g.group)}</h4>
      ${g.items.map((it: string, ix: number) => `<label class="check ${p.checked[`g:${g.group}:${ix}`] ? "done" : ""}"><input type="checkbox" data-check="g:${esc(g.group)}:${ix}" ${p.checked[`g:${g.group}:${ix}`] ? "checked" : ""}><span>${esc(it)}</span></label>`).join("")}</div>`).join("") : `<p class="note">Indisponible.</p>`}</div>`;

  if (z === "routines") return `
    ${H("Matin", routine ? `${routine.matin.length} étapes` : "")}
    <div class="card">${cardHead("Routine du matin", "Le matin, l'écran solaire est l'étape non négociable.", ["beauty-short", "beauty-full"])}
      ${routine ? routine.matin.map((s: any, ix: number) => `<div class="kv"><b>${ix + 1}. ${esc(s.step)}</b><span style="text-align:right;max-width:58%">${esc(s.why)}</span></div>`).join("") : `<p class="note">Indisponible.</p>`}</div>
    ${H("Soir", routine ? `${routine.soir.length} étapes` : "")}
    <div class="card">${routine ? routine.soir.map((s: any, ix: number) => `<div class="kv"><b>${ix + 1}. ${esc(s.step)}</b><span style="text-align:right;max-width:58%">${esc(s.why)}</span></div>`).join("") : ""}</div>
    ${H("Cheveux", "idées adaptées à ton style")}
    <div class="grid2">${looks ? looks.hair.map((h: string) => `<div class="card"><h3 style="font-size:17px">${esc(h)}</h3></div>`).join("") : ""}</div>`;

  if (z === "looks") return `
    ${H("Maquillage", "trois niveaux d'intensité")}
    <div class="card" style="margin-bottom:14px">${cardHead("Intensité", profile ? esc(profile.style) : "", ["beauty-style"])}</div>
    ${looks ? `<div class="grid3">${looks.looks.map((l: any) => `
      <div class="card"><h3 style="font-size:18px">${esc(l.name)}</h3><p class="note" style="margin:6px 0 12px">${esc(l.desc)}</p>
        <div class="swatches" style="margin-bottom:12px">${P.c.slice(0, 4).map(x => `<div class="sw" style="width:38px"><i style="height:38px;background:${x}"></i></div>`).join("")}</div>
        ${l.steps.map((s: string, ix: number) => `<div class="kv"><span>${ix + 1}. ${esc(s)}</span></div>`).join("")}</div>`).join("")}</div>
    ${H("Ongles", "quatre concepts dans ta palette")}
    <div class="card" style="margin-bottom:14px">${cardHead("Nail art", "Dessinés avec tes couleurs.", ["beauty-nails"])}</div>
    <div class="grid2">${looks.nails.map((n: any) => `
      <div class="card" style="padding:0;overflow:hidden">${nailSVG(n.style, P.c)}
        <div style="padding:12px 16px;font-size:14.5px">${esc(n.name)}</div></div>`).join("")}</div>` : `<p class="note">Indisponible.</p>`}`;

  const total = shopping ? shopping.groups.reduce((s: number, g: any) => s + g.items.reduce((t: number, i: any) => t + i.price, 0), 0) : 0;
  return `
    ${H("Liste de produits", `budget indicatif ${fcfa(p.budget)}`)}
    <div class="card">${cardHead("Produits", `Total estimé ${fcfa(total)}`, ["beauty-eco"])}
      ${shopping ? shopping.groups.map((g: any) => `<div class="list-group"><h4>${esc(g.group)}</h4>
      ${g.items.map((it: any, ix: number) => `<label class="check ${p.checked[`b:${g.group}:${ix}`] ? "done" : ""}"><input type="checkbox" data-check="b:${g.group}:${ix}" ${p.checked[`b:${g.group}:${ix}`] ? "checked" : ""}><span>${esc(it.label)}</span><em style="margin-left:auto;font-style:normal;color:var(--gris);font-size:13px">${fcfa(it.price)}</em></label>`).join("")}</div>`).join("") : `<p class="note">Indisponible.</p>`}
      <p class="note" style="margin:10px 0 0">Total estimé : ${fcfa(total)}</p></div>`;
}
