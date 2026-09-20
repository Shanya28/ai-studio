import type { Project as ProjectType } from "../types";
import { PALETTES, fcfa, BRAND_TYPES, GEN_MODULES, BEAUTY_FOCUS_OPTIONS } from "../lib/palettes";
import { scene, photoOr, invSVG, logoSVG, nailSVG } from "../lib/svg";
import { invitationView } from "../lib/invitation";
import { state, esc, cur, studioOf, zonesOf, progress } from "../state";
import { Side } from "./side";
import { Panel } from "../panels/event";
import { PanelBrand } from "../panels/brand";
import { PanelBeauty } from "../panels/beauty";
import { Dashboard } from "./dashboard";
import { Board } from "./board";

function panelOf(p: ProjectType): string {
  if (state.tab === "board") return Board(p);
  return p.studio === "brand" ? PanelBrand(p) : p.studio === "beauty" ? PanelBeauty(p) : Panel(p);
}

/** Résumé du brief : jamais un nouveau texte inventé pour l'occasion, seulement une
    description déjà générée et validée (theme.concept, strategy.positionnement...),
    juste mise en avant en haut de page plutôt qu'enfouie dans un onglet. */
function heroSummary(p: ProjectType): { desc: string; mood: string[] } {
  if (p.studio === "brand") {
    const s = p.modules.strategy;
    return { desc: s?.positionnement || "", mood: s?.personnalite || [] };
  }
  if (p.studio === "beauty") {
    const l = p.modules.looks?.looks?.[0];
    return { desc: l?.desc || "", mood: p.modules.profile?.objectifs?.slice(0, 3) || [] };
  }
  return { desc: p.modules.theme?.concept || "", mood: [] };
}

/** Mosaïque éditoriale asymétrique : mêmes visuels réels qu'avant (aucun contenu fabriqué),
    juste composés comme une page de moodboard plutôt qu'une grille SaaS uniforme. */
export function Cover(p: ProjectType): string {
  const c = PALETTES[p.palette].c;
  if (p.studio === "brand") {
    const logo = p.modules.visual?.logo || "wordmark";
    const names = p.modules.names?.names || [];
    return `<div class="cover-ed">
    <button class="cv ced-mood" data-tab="visuel" style="background:#fff">${logoSVG(p.title, c, logo, 420)}</button>
    <button class="cv ced-inv" data-tab="produits">${photoOr(p.modules.packagingImage?.url, "jewels", c)}<b>${p.modules.packagingImage?.url ? "Packaging" : "Collection"}</b></button>
    <div class="cv ced-pal"><span>Palette</span><div class="pv-sw">${c.map(x => `<i style="background:${x}"></i>`).join("")}</div><em>${esc(PALETTES[p.palette].name)}</em></div>
    <button class="cv ced-detail txt" data-tab="identite">${names.length ? `<span>Noms proposés</span>${names.slice(0, 3).map((n: any) => `<div class="pv-tl"><u>·</u>${esc(n.name)}</div>`).join("")}` : `<span>Positionnement</span><p>${esc((p.modules.strategy?.positionnement || "").slice(0, 140))}</p>`}</button></div>`;
  }
  if (p.studio === "beauty") {
    // "Teintes"/nail art n'ont de sens que si "ongles" fait partie du focus (seul focus qui
    // génère le module looks et consomme réellement la palette, voir panels/beauty.ts) :
    // pour tout autre focus (dents, corps...), ces tuiles étaient toujours affichées alors
    // qu'elles ne représentent jamais ce que le projet contient vraiment.
    if (p.beautyFocus.includes("ongles") && p.modules.looks) {
      const nails = p.modules.looks.nails || [], look = p.modules.looks.looks?.[0];
      return `<div class="cover-ed">
      <button class="cv ced-mood" data-tab="looks">${nails[0] ? nailSVG(nails[0].style, c, 420) : ""}<b>${esc(nails[0]?.name || "")}</b></button>
      <button class="cv ced-inv" data-tab="profil">${scene("jewels", c)}<b>Teintes</b></button>
      <div class="cv ced-pal"><span>Palette</span><div class="pv-sw">${c.map(x => `<i style="background:${x}"></i>`).join("")}</div><em>${esc(PALETTES[p.palette].name)}</em></div>
      <button class="cv ced-detail txt" data-tab="looks"><span>${esc(look?.name || "Look")}</span><p>${esc((look?.desc || "").slice(0, 140))}</p></button></div>`;
    }
    const profile = p.modules.profile, getready = p.modules.getready;
    const focusLabel = p.beautyFocus.map((f) => BEAUTY_FOCUS_OPTIONS.find((o) => o.id === f)?.label ?? f).join(" · ");
    return `<div class="cover-ed">
    <button class="cv ced-mood" data-tab="profil">${scene("jewels", c)}<b>${esc(focusLabel)}</b></button>
    <button class="cv ced-inv" data-tab="profil">${scene("lights", c)}<b>${getready?.groups.length ? `${getready.groups.length} étapes` : "Plan"}</b></button>
    <div class="cv ced-pal"><span>Palette</span><div class="pv-sw">${c.map(x => `<i style="background:${x}"></i>`).join("")}</div><em>${esc(PALETTES[p.palette].name)}</em></div>
    <button class="cv ced-detail txt" data-tab="profil"><span>Objectifs</span><p>${esc((profile?.objectifs || []).join(", "))}</p></button></div>`;
  }
  const mood = p.modules.mood?.tiles || [], theme = p.modules.theme;
  return `<div class="cover-ed">
    <button class="cv ced-mood" data-tab="vision">${mood[0] ? photoOr(p.modules.moodboardImage?.url, mood[0].kind, c) : ""}<b>${esc(theme?.name || p.title)}</b></button>
    <button class="cv ced-inv" data-tab="invitees" style="background:linear-gradient(150deg,${c[0]},${c[2]})">${invSVG({ invitation: invitationView(p) }, 92)}<b>Invitation</b></button>
    <div class="cv ced-pal"><span>Palette</span><div class="pv-sw">${c.map(x => `<i style="background:${x}"></i>`).join("")}</div><em>${esc(PALETTES[p.palette].name)}</em></div>
    <button class="cv ced-detail" data-tab="vision">${mood[1] ? scene(mood[1].kind, c) : ""}<b>${esc(mood[1]?.label || "Ambiance")}</b></button></div>`;
}

/** Ton univers visuel : que des champs réels (style choisi, ambiance, personnalité de marque
    ou objectifs beauté déjà générés). Rien n'est inventé pour cette carte, en particulier pas
    de typographie : l'app n'en propose qu'une seule, partout.
    Pas de pastilles de palette ici : Cover() (juste au-dessus sur la page projet) en affiche
    déjà une, dans les trois studios, sans rien apporter de plus à les répéter.
    Pas de chips non plus pour Beauty hors focus "ongles" : Cover() y affiche déjà les mêmes
    objectifs en toutes lettres (voir son détail "Objectifs"), donc les rechips ici ferait
    doublon ; pour les autres cas (marque, Beauty focus "ongles", ...) Cover() montre autre
    chose (noms/positionnement, nom du look...) et les chips restent la seule vue sur cette
    donnée, donc utiles. */
function visualDNACard(p: ProjectType): string {
  const { mood } = heroSummary(p);
  const dupObjectifs = p.studio === "beauty" && !p.beautyFocus.includes("ongles");
  return `<div class="card visual-dna"><h3>Ton univers visuel</h3>
    <div class="kv"><span>Style</span><b>${p.styleDNA ? esc(p.styleDNA) : "Laissé libre au modèle"}</b></div>
    <div class="kv"><span>Ambiance</span><b>${esc(p.vibe)}</b></div>
    ${mood.length && !dupObjectifs ? `<div class="chips" style="margin-top:12px">${mood.map((m: string) => `<span class="chip">${esc(m)}</span>`).join("")}</div>` : ""}</div>`;
}

/** Prochaine étape : calculée depuis les vrais modules du studio (GEN_MODULES) comparés à
    ce qui est réellement dans p.modules, jamais une suite d'étapes inventée. Les modules
    image sont exclus : ils ne se régénèrent pas via un simple clic (voir orchestrator.ts). */
function nextStepPanel(p: ProjectType): string {
  // Pour Beauty, un module hors du focus choisi n'apparaît jamais dans p.modules ni
  // p.failed (jamais tenté) : il ne doit pas compter comme "à faire", sinon la progression
  // resterait bloquée sous 100% pour un focus étroit qui a pourtant tout généré avec succès.
  const relevant = ([k]: [string, string, string]) => p.studio !== "beauty" || p.modules[k] !== undefined || p.failed.includes(k);
  const modules = GEN_MODULES[p.studio].filter(([k]) => !k.toLowerCase().endsWith("image")).filter(relevant);
  const isDone = (k: string) => p.modules[k] != null && !p.failed.includes(k);
  const done = modules.filter(([k]) => isDone(k));
  const next = modules.find(([k]) => !isDone(k));
  const pct = Math.round((done.length / modules.length) * 100);
  return `<div class="card next-panel"><h3>Ta progression créative</h3>
    <div class="next-progress"><b>${pct}%</b><span>de ton univers créatif est prêt</span></div>
    <div class="bar"><i style="width:${pct}%"></i></div>
    <ul class="next-checklist">${modules.map(([k, l]) => `<li class="${isDone(k) ? "done" : next?.[0] === k ? "next" : ""}"><i></i>${esc(l)}</li>`).join("")}</ul>
    ${next ? `<div class="next-step-cta"><p>Prochaine étape : <b>${esc(next[1])}</b></p>
      <button class="btn sm" data-next-create="${next[0]}">Créer ${esc(next[1])} →</button></div>`
      : `<p class="next-step-done">✨ Ton univers créatif est complet.</p>`}
    <button class="btn ghost sm" data-act="board-create" style="margin-top:10px">✨ Créer depuis cet univers</button></div>`;
}

export function Project(): string {
  const p = cur(); if (!p) return Dashboard();
  const S = studioOf(p), Z = zonesOf(p);
  if (!Z.some(z => z[0] === state.tab)) state.tab = Z[0]![0]!;
  const meta = p.studio === "event"
    ? [p.modules.theme?.name || p.title, `${p.guestList.filter(g => g.status === "Vient").length}/${p.guests ?? "?"} confirmées`, fcfa(p.budget), p.date ? new Date(p.date).toLocaleDateString("fr-FR") : "date à confirmer"]
    : p.studio === "brand"
      ? [(BRAND_TYPES.find(t => t.id === p.type) || { label: "" }).label, `${p.modules.products?.products?.length || 0} pièces`, PALETTES[p.palette].name]
      // "Peau X" n'a rien à faire ici si "peau" n'est pas dans le focus choisi (voir
      // state.ts, subtitleOf, et panels/beauty.ts, l'onglet Profil : même règle) : le champ
      // peau existe toujours dans profile mais ne doit s'afficher que si l'utilisatrice l'a
      // réellement demandé. Sinon on affiche les catégories réellement choisies.
      : [p.modules.profile?.style || p.vibe,
        p.beautyFocus.includes("peau") ? `Peau ${(p.modules.profile?.peau || "").toLowerCase()}` : p.beautyFocus.map((f) => BEAUTY_FOCUS_OPTIONS.find((o) => o.id === f)?.label ?? f).join(", "),
        fcfa(p.budget)];
  const sugg = p.studio === "brand" ? ["Rends la marque plus premium", "Passe la palette en lavande", "Renomme la marque"]
    : p.studio === "beauty" ? ["Routine plus courte", "Look plus naturel", "Budget 15 000 FCFA"]
      : ["Je n'ai que 100 000 FCFA", "Ajoute 5 invitées", "Passe la palette en sauge"];
  const { desc } = heroSummary(p);
  return `<div class="shell">${Side("projects")}<main class="main">
    <div class="p-head"><div><p class="p-eyebrow">✦ Ton univers créatif</p><div class="crumb">${S.name} · Mes projets</div>
      <h1 class="p-title">${esc(p.title)}</h1>
      ${desc ? `<p class="p-desc">${esc(desc)}</p>` : ""}
      <div class="p-meta">${meta.map(m => `<span>${esc(m)}</span>`).join("")}</div></div>
      <div style="display:flex;gap:8px;align-items:center"><span class="pct">${progress(p)}%</span>
        ${p.studio === "event" ? `<button class="btn sm" data-act="copy-link">Partager le lien</button>` : `<button class="btn ghost sm" data-act="export">Exporter</button>`}
        <button class="btn ghost sm ${state.askOpen ? "on" : ""}" data-act="toggle-ask" title="Demander un changement en une phrase">✦</button></div></div>
    ${Cover(p)}
    ${state.askOpen ? `<div class="ask"><span>✦</span>
      <input id="ai-in" placeholder="Une phrase : ce que tu veux changer dans ce projet">
      <button class="btn sm" data-act="ai-send">Appliquer</button></div>
      <div class="chips" style="margin:-8px 0 18px">${sugg.map(c => `<button class="chip" data-ai="${esc(c)}">${esc(c)}</button>`).join("")}</div>` : ""}
    ${state.creditGate ? `<div class="credit-gate">
      <p>${esc(state.creditGate.message)}</p>
      <div class="credit-gate-actions">
        <button class="btn" data-go="pricing">Passer à Creator</button>
        <button class="btn ghost" data-act="buy-credits">Acheter des crédits</button>
      </div></div>` : ""}
    <div class="grid2 next-grid">${visualDNACard(p)}${nextStepPanel(p)}</div>
    <div class="tabs">${Z.map(([k, l]) => `<button class="${state.tab === k ? "on" : ""}" data-tab="${k}">${l}</button>`).join("")}</div>
    ${panelOf(p)}</main></div>`;
}
