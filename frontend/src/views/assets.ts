import { PALETTES } from "../lib/palettes";
import { scene } from "../lib/svg";
import { state, esc } from "../state";
import { Side } from "./side";
import { assetsOf } from "./dashboard";

export function Assets(): string {
  const items = !state.projectsLoaded ? [] : state.projects.flatMap(p => p.studio === "event"
    ? [...assetsOf(p), ...(p.modules.mood?.tiles || []).slice(0, 3).map((m: any) => ({ n: m.label, s: p.modules.theme?.name || p.title, v: scene(m.kind, PALETTES[p.palette].c), id: p.id, tab: "vision" }))]
    : assetsOf(p));
  return `<div class="shell">${Side("assets")}<main class="main"><h1 class="hi">Mes créations</h1>
    <p class="sub">Chaque élément généré reste ici, modifiable et exportable.</p>
    ${items.length ? `<div class="assets" style="margin-top:26px">${items.map(a => `
      <button class="asset" data-open="${a.id}" data-tab="${a.tab}"><div class="vis">${a.v}</div><div class="lab">${a.n}<small>${esc(a.s)}</small></div></button>`).join("")}</div>`
      : `<div class="empty" style="margin-top:26px"><h3>Pas encore de créations</h3><p>Elles apparaîtront ici dès ton premier projet.</p></div>`}</main></div>`;
}
