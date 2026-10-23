import { PALETTES } from "../lib/palettes";
import { studioThumbnail } from "../lib/cards";
import { state, esc, studioOf, progress, skelRows, relativeTime, subtitleOf } from "../state";
import { Side } from "./side";

export function Projects(): string {
  const count = state.projects.length;

  return `<div class="shell">${Side("projects")}<main class="main">
    <button class="btn ghost sm back-nav-btn" data-act="go-back" data-back-to="dashboard" style="margin-bottom:14px;display:inline-flex;align-items:center;gap:6px;font-size:13px">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>
      Retour
    </button>

    <div style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:14px;margin-bottom:24px">
      <div>
        <div style="display:inline-flex;align-items:center;gap:6px;background:rgba(185,131,122,0.12);padding:4px 10px;border-radius:16px;margin-bottom:8px">
          <span style="width:6px;height:6px;border-radius:50%;background:var(--rose)"></span>
          <span style="font-size:11px;font-weight:600;color:var(--rose);letter-spacing:0.3px">Carnet de Projets</span>
        </div>
        <h1 class="hi" style="margin:0 0 4px">Mes créations</h1>
        <p class="sub" style="margin:0;font-size:13.5px;color:var(--gris)">
          ${!state.projectsLoaded ? "Chargement de ton atelier…" : count ? `${count} création${count > 1 ? "s" : ""} dans ton Atelier personnel` : "Tous tes univers créatifs sauvegardés au même endroit"}
        </p>
      </div>
      <button class="btn rose" data-go="create" style="padding:10px 18px;font-size:13.5px;border-radius:22px;display:inline-flex;align-items:center;gap:6px">
        <span style="font-size:16px;line-height:1">+</span>
        <span>Nouvelle création</span>
      </button>
    </div>

    ${count > 0 ? `
      <div class="proj-search-wrap" style="position:relative;margin-bottom:18px">
        <div style="position:relative;display:flex;align-items:center">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="position:absolute;left:14px;color:var(--gris);pointer-events:none">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
          </svg>
          <input
            type="text"
            id="proj-search-input"
            placeholder="Rechercher une création (nom, univers, ambiance, détails…)"
            autocomplete="off"
            style="width:100%;padding:11px 38px 11px 40px;border-radius:20px;border:1px solid var(--trait);background:var(--fond-carte);font-size:13px;color:var(--encre);outline:none;transition:all .15s;box-sizing:border-box"
          />
          <button
            id="proj-search-clear"
            data-act="clear-proj-search"
            title="Effacer la recherche"
            aria-label="Effacer la recherche"
            style="display:none;position:absolute;right:12px;background:none;border:none;color:var(--gris);cursor:pointer;padding:4px;font-size:15px;line-height:1"
          >
            ✕
          </button>
        </div>
        <div id="proj-search-feedback" style="display:none;margin-top:6px;font-size:12px;color:var(--gris);padding-left:12px"></div>
      </div>
    ` : ""}

    <div class="editorial-proj-grid" style="margin-top:16px">
      ${!state.projectsLoaded ? skelRows(4) : count ? state.projects.map(p => {
        const pal = (p.palette && PALETTES[p.palette]) ? PALETTES[p.palette] : PALETTES["rose-or"];
        const c = pal?.c || PALETTES["rose-or"].c;
        const pct = progress(p);
        const sub = subtitleOf(p);
        const searchContent = `${p.title} ${studioOf(p).name} ${p.vibe || ""} ${sub} ${pal.name}`.toLowerCase();

        return `
        <article class="editorial-proj-card" data-search-content="${esc(searchContent)}" style="background:var(--fond-carte);border:1px solid var(--trait);border-radius:20px;padding:20px;display:flex;flex-direction:column;gap:14px;position:relative;box-shadow:0 4px 20px rgba(58,42,45,0.04);box-sizing:border-box;overflow:hidden">
          <!-- Liseré supérieur aux teintes de la palette du projet -->
          <div style="height:3px;border-radius:3px;background:linear-gradient(90deg, ${c[1]}, ${c[2]}, ${c[3]});margin:-20px -20px 4px -20px"></div>

          <!-- Zone de contenu principale cliquable -->
          <div class="editorial-proj-body" data-open="${p.id}" style="cursor:pointer;display:flex;flex-direction:column;gap:12px;flex:1">
            <div style="display:flex;gap:13px;align-items:flex-start">
              ${studioThumbnail(studioOf(p).id, 50, "13px")}
              <div style="flex:1;min-width:0">
                <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px;flex-wrap:wrap">
                  <span style="font-size:11px;font-weight:600;color:var(--rose);letter-spacing:0.3px;text-transform:uppercase">${esc(studioOf(p).name)}</span>
                  <span style="font-size:10px;color:var(--gris)">·</span>
                  <span style="font-size:11px;color:var(--gris)">${relativeTime(p.updatedAt || p.createdAt)}</span>
                </div>
                <h3 style="font-family:Fraunces,Georgia,serif;font-size:17.5px;font-weight:600;color:var(--encre);margin:0;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="${esc(p.title)}">
                  ${esc(p.title)}
                </h3>
              </div>
            </div>

            <!-- Aperçu éditorial tangible du contenu généré -->
            <div style="background:var(--fond-carte-subtil);padding:10px 12px;border-radius:12px;border:1px solid rgba(58,42,45,0.04);font-size:12.5px;color:var(--encre);line-height:1.45;min-height:36px;display:flex;align-items:center">
              <span style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(sub)}</span>
            </div>

            <!-- Palette chromatique & Ambiance -->
            <div style="display:flex;align-items:center;justify-content:space-between;margin-top:auto;padding-top:2px">
              <div style="display:flex;align-items:center;gap:4px" title="Palette : ${esc(pal.name)}">
                ${c.map(hex => `<span style="width:9px;height:9px;border-radius:50%;background:${hex};box-shadow:0 1px 2px rgba(0,0,0,0.15);display:inline-block"></span>`).join("")}
                <span style="font-size:11px;color:var(--gris);margin-left:5px">${esc(pal.name)}</span>
              </div>
              <span style="font-size:11.5px;font-style:italic;color:var(--bois-fonce);opacity:0.9">${esc(p.vibe || "Élégant")}</span>
            </div>
          </div>

          <!-- Pied de carte : Statut poétique & Actions -->
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding-top:12px;border-top:1px solid var(--trait);margin-top:2px">
            <div>
              ${pct >= 95 ? `
                <span style="display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:600;color:var(--bois-fonce);background:rgba(46,125,50,0.08);padding:4px 10px;border-radius:12px">
                  <span style="width:6px;height:6px;border-radius:50%;background:var(--bois)"></span>
                  Prêt à partager
                </span>
              ` : pct >= 50 ? `
                <span style="display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:500;color:var(--bois-fonce);background:rgba(185,131,122,0.1);padding:4px 10px;border-radius:12px">
                  <span style="width:6px;height:6px;border-radius:50%;background:var(--rose)"></span>
                  Complet (${pct}%)
                </span>
              ` : `
                <span style="display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:500;color:var(--gris);background:rgba(126,111,113,0.08);padding:4px 10px;border-radius:12px">
                  <span style="width:6px;height:6px;border-radius:50%;background:var(--gris)"></span>
                  Ébauche
                </span>
              `}
            </div>

            <div style="display:flex;align-items:center;gap:6px">
              <button class="btn-icon-subtle" data-act="open-share-hub" data-proj-id="${p.id}" title="Partager ce projet" aria-label="Partager" style="background:var(--fond-carte-subtil);border:1px solid var(--trait);color:var(--gris);width:34px;height:34px;cursor:pointer;border-radius:10px;display:flex;align-items:center;justify-content:center;transition:all .15s">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
                  <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
                </svg>
              </button>
              <button class="btn-icon-subtle is-danger" data-act="delete-project" data-proj-id="${p.id}" data-proj-title="${esc(p.title)}" title="Supprimer ce projet" aria-label="Supprimer ce projet" style="background:var(--fond-carte-subtil);border:1px solid var(--trait);color:var(--gris);width:34px;height:34px;cursor:pointer;border-radius:10px;display:flex;align-items:center;justify-content:center;transition:all .15s">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
              </button>
              <button class="btn sm" data-open="${p.id}" style="padding:6px 14px;font-size:12px;border-radius:16px;font-weight:600">
                Ouvrir →
              </button>
            </div>
          </div>
        </article>`;
      }).join("") + `
        <div id="proj-search-empty" style="display:none;grid-column:1/-1;text-align:center;padding:36px 16px;background:var(--fond-carte-subtil);border:1px solid var(--trait);border-radius:20px;box-sizing:border-box">
          <p style="font-size:14px;color:var(--gris);margin:0 0 12px">Aucune création ne correspond à cette recherche.</p>
          <button class="btn ghost sm" data-act="clear-proj-search" style="font-size:12px;border-radius:16px;padding:6px 16px">Effacer la recherche</button>
        </div>
      ` : `
        <div class="card" style="grid-column:1/-1;border-radius:24px;padding:40px 20px;text-align:center;background:var(--fond-carte-subtil);border:1px solid var(--trait);max-width:520px;margin:20px auto 0;box-sizing:border-box">
          <div style="width:60px;height:60px;border-radius:20px;background:rgba(185,131,122,0.12);display:inline-flex;align-items:center;justify-content:center;margin-bottom:16px;color:var(--rose)">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="m12 3 2.5 5.5L20 11l-4.5 4 1.5 6-5-3.5-5 3.5 1.5-6L4 11l5.5-2.5L12 3Z"/>
            </svg>
          </div>
          <h3 style="font-family:Fraunces,Georgia,serif;font-size:21px;color:var(--encre);margin:0 0 8px;font-weight:500">
            Ton carnet est encore vierge
          </h3>
          <p style="font-size:14px;color:var(--gris);line-height:1.55;margin:0 auto 22px;max-width:380px">
            Crée ton premier projet : une marque, une fête, ta routine beauté, ton budget ou ton CV.
          </p>
          <button class="btn rose" data-go="create" style="padding:12px 24px;border-radius:24px;font-size:14px;font-weight:600">
            Façonner mon premier projet →
          </button>
        </div>
      `}
    </div>
  </main></div>`;
}
