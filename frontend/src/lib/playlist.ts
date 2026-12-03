import { esc } from "../state";

/** Un moment de la playlist : l'ambiance, puis de vrais artistes, chacun en lien de recherche
    YouTube ouvert seulement au toucher (pas de lecteur intégré, aucun appel au chargement).
    Les projets d'avant le 3 décembre 2026 n'ont pas d'artistes : l'ambiance seule s'affiche. */
export function playlistBlock(x: { moment: string; mood: string; artists?: string[] }): string {
  const artists = Array.isArray(x.artists) ? x.artists : [];
  return `<div class="pl-block">
    <div class="pl-head"><b>${esc(x.moment)}</b><span>${esc(x.mood)}</span></div>
    ${artists.length ? `<div class="pl-artists">${artists.map((a) =>
      `<a class="chip pl-artist" href="https://www.youtube.com/results?search_query=${encodeURIComponent(a)}" target="_blank" rel="noopener noreferrer">${esc(a)}<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></a>`).join("")}</div>` : ""}
  </div>`;
}

export function playlistText(blocks: { moment: string; mood: string; artists?: string[] }[]): string {
  return blocks.map((x) => `${x.moment} : ${x.mood}${x.artists?.length ? `\n  ${x.artists.join(", ")}` : ""}`).join("\n");
}
