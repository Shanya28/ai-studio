import { state, esc } from "../state";
import { Side } from "./side";
import { assetsOf } from "./dashboard";

export function Assets(): string {
  const items = !state.projectsLoaded ? [] : state.projects.flatMap(assetsOf);
  return `<div class="shell">${Side("assets")}<main class="main"><h1 class="hi">Mes créations</h1>
    <p class="sub">L'ensemble de tes visuels, chartes et documents réunis dans ton classeur.</p>
    ${items.length ? `<div class="assets" style="margin-top:26px">${items.map(a => `
      <button class="asset" data-open="${a.id}" data-tab="${a.tab}"><div class="vis">${a.v}</div><div class="lab">${a.n}<small>${esc(a.s)}</small></div></button>`).join("")}</div>`
      : `<div class="empty" style="margin-top:26px"><h3>Pas encore de créations</h3><p>Elles apparaîtront ici dès ton premier projet.</p></div>`}</main></div>`;
}
