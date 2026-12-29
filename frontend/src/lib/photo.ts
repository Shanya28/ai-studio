import type { Project } from "../types";
import { esc } from "../state";
import { assetUrl } from "./api";

/** Photos générées d'un projet (backend/src/ai/images.ts, attachImages) : une clé par photo
    prévue (packaging, product, social, brand), null quand Gemini a refusé (quota, panne,
    filtre) ou qu'aucune clé n'est configurée. Les projets créés avant ce système portaient une
    seule photo sous packagingImage : lue ici pour ne pas les vider. */
export function photoUrl(p: Project, key: string): string | null {
  const url = p.modules.images?.[key]?.url;
  if (url) return assetUrl(url);
  if (key === "packaging") return assetUrl(p.modules.packagingImage?.url);
  return null;
}

/** Une photo en URI data, pour les fichiers téléchargés (logo en SVG) qui doivent
    rester complets hors de l'appli : une adresse distante n'y serait pas affichée. */
export async function inlinePhoto(url: string | null): Promise<string | null> {
  if (!url || url.startsWith("data:")) return url;
  try {
    const blob = await (await fetch(url)).blob();
    return await new Promise((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(typeof r.result === "string" ? r.result : null);
      r.onerror = () => resolve(null);
      r.readAsDataURL(blob);
    });
  } catch { return null; }
}

/** Une photo prévue mais absente : case explicite avec un bouton pour la relancer. Jamais un
    dessin ou une image de banque à la place, sinon rien ne pousse à la refaire et le projet
    reste avec un visuel générique (voir CLAUDE.md). `regen: false` pour les endroits sans
    interaction (vignettes de listes, pages publiques). */
export function photoMissing(key: string, regen = true, cls = "", paused: "user" | "all" | null = null): string {
  // En pause (limite du jour atteinte) : le dire, et pas de bouton qui échouerait en silence.
  if (paused) return `<div class="photo-missing ${cls}"><span>${paused === "user" ? "Tu as utilisé toutes les créations prévues pour toi" : "Photos en pause pour le moment"}</span></div>`;
  return `<div class="photo-missing ${cls}"><span>Photo non générée</span>${regen ? `<button class="btn sm" data-regen-image="${esc(key)}">Régénérer</button>` : ""}</div>`;
}

/** Balise image de la photo `key`, ou la case « non générée ». alt décrit ce que la photo
    montre : une photo générée est un contenu à part entière, pas une décoration. */
export function photo(p: Project, key: string, alt: string, opts: { regen?: boolean; cls?: string } = {}): string {
  const url = photoUrl(p, key);
  if (!url) return photoMissing(key, opts.regen ?? true, opts.cls, opts.regen === false ? null : p.photosPaused ?? null);
  return `<img src="${esc(url)}" alt="${esc(alt)}" class="scene ${opts.cls ?? ""}" loading="lazy">`;
}
