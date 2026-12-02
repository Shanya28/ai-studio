import { esc } from "../state";

/** Partie repliable d'un onglet de projet (2 décembre 2026, « surchargé, mélangé ») : l'essentiel
    reste visible, le détail se déplie d'un toucher. Chaque rendu reconstruit tout le HTML
    (renderFn), ce qui refermerait un <details> à chaque case cochée : l'état ouvert ou fermé est
    donc retenu ici, par identifiant, le temps de la session de l'onglet. */
const opened = new Set<string>();
const closed = new Set<string>();

export function fold(id: string, title: string, body: string, opts: { open?: boolean; sub?: string } = {}): string {
  const isOpen = opened.has(id) || (opts.open === true && !closed.has(id));
  return `<details class="fold" data-fold="${esc(id)}" ${isOpen ? "open" : ""}>
    <summary><span class="fold-t">${title}</span>${opts.sub ? `<small>${opts.sub}</small>` : ""}</summary>
    <div class="fold-body">${body}</div>
  </details>`;
}

if (typeof document !== "undefined") {
  // « toggle » ne remonte pas : écoute en capture.
  document.addEventListener("toggle", (e) => {
    const d = e.target as HTMLElement | null;
    const id = d?.dataset?.fold;
    if (!d || !id) return;
    if ((d as HTMLDetailsElement).open) { opened.add(id); closed.delete(id); }
    else { opened.delete(id); closed.add(id); }
  }, true);
}
