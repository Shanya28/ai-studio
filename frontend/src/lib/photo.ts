import type { Project } from "../types";
import { esc } from "../state";

/** Photos générées d'un projet (backend/src/ai/images.ts, attachImages) : une clé par photo
    prévue (mood0..mood3, invitation, packaging, product, social, brand, nail0, nail1, look),
    null quand Cloudflare a refusé (quota du jour épuisé, panne) ou qu'aucun identifiant n'est
    configuré. Les projets créés avant ce système portaient une seule photo sous
    moodboardImage / packagingImage : lue ici pour ne pas les vider. */
export function photoUrl(p: Project, key: string): string | null {
  const url = p.modules.images?.[key]?.url;
  if (url) return url;
  if (key === "mood0") return p.modules.moodboardImage?.url ?? null;
  if (key === "packaging") return p.modules.packagingImage?.url ?? null;
  return null;
}

/** Une photo prévue mais absente : case explicite avec un bouton pour la relancer. Jamais un
    dessin ou une image de banque à la place, sinon rien ne pousse à la refaire et le projet
    reste avec un visuel générique (voir CLAUDE.md). `regen: false` pour les endroits sans
    interaction (vignettes de listes, pages publiques). */
export function photoMissing(key: string, regen = true, cls = ""): string {
  return `<div class="photo-missing ${cls}"><span>Photo non générée</span>${regen ? `<button class="btn sm" data-regen-image="${esc(key)}">Régénérer</button>` : ""}</div>`;
}

/** Balise image de la photo `key`, ou la case « non générée ». alt décrit ce que la photo
    montre : une photo générée est un contenu à part entière, pas une décoration. */
export function photo(p: Project, key: string, alt: string, opts: { regen?: boolean; cls?: string } = {}): string {
  const url = photoUrl(p, key);
  if (!url) return photoMissing(key, opts.regen ?? true, opts.cls);
  return `<img src="${esc(url)}" alt="${esc(alt)}" class="scene ${opts.cls ?? ""}" loading="lazy">`;
}

/** Vrai si la photo existe : pour choisir entre une carte photo et une carte texte. */
export const hasPhoto = (p: Project, key: string): boolean => photoUrl(p, key) != null;
