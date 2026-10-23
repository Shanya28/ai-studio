import type { Project } from "../types";
import { esc } from "../state";
import { assetUrl } from "./api";

/** Photos générées d'un projet (backend/src/ai/images.ts, attachImages) : une clé par photo
    prévue (mood0..mood3, invitation, packaging, product, social, brand, nail0, nail1, look),
    null quand Gemini a refusé (quota, panne, filtre) ou qu'aucune clé n'est configurée. Les projets créés avant ce système portaient une seule photo sous
    moodboardImage / packagingImage : lue ici pour ne pas les vider. */
export function photoUrl(p: Project, key: string): string | null {
  const url = p.modules.images?.[key]?.url;
  if (url) return assetUrl(url);
  if (key === "mood0") return assetUrl(p.modules.moodboardImage?.url);
  if (key === "packaging") return assetUrl(p.modules.packagingImage?.url);
  return null;
}

/** Une photo en URI data, pour les fichiers téléchargés (invitation, logo en SVG) qui doivent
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
  if (paused) return `<div class="photo-missing ${cls}"><span>${paused === "user" ? "Ta limite du jour est atteinte, la photo se fera demain" : "Photos en pause pour aujourd'hui"}</span></div>`;
  return `<div class="photo-missing ${cls}"><span>Photo non générée</span>${regen ? `<button class="btn sm" data-regen-image="${esc(key)}">Régénérer</button>` : ""}</div>`;
}

/** Balise image de la photo `key`, ou la case « non générée ». alt décrit ce que la photo
    montre : une photo générée est un contenu à part entière, pas une décoration. */
export function photo(p: Project, key: string, alt: string, opts: { regen?: boolean; cls?: string } = {}): string {
  const url = photoUrl(p, key);
  if (!url) return photoMissing(key, opts.regen ?? true, opts.cls, opts.regen === false ? null : p.photosPaused ?? null);
  return `<img src="${esc(url)}" alt="${esc(alt)}" class="scene ${opts.cls ?? ""}" loading="lazy">`;
}

/** Vrai si la photo existe : pour choisir entre une carte photo et une carte texte. */
export const hasPhoto = (p: Project, key: string): boolean => photoUrl(p, key) != null;

/** Photos que l'utilisatrice envoie elle-même : le champ du projet (et du brouillon) qui la
    porte, et ce qu'elle montre, pour le texte alternatif. */
export type PhotoField = "onglesPhoto" | "techCapture";
const PHOTO_ALT: Record<PhotoField, string> = {
  onglesPhoto: "La photo de main que tu as choisie",
  techCapture: "La capture d'écran de ton projet",
};

/** Sélecteur de photo (sa main pour le nail art, la capture de son projet dans Carrière), partagé par
    les wizards (`scope` "draft" : la photo attend dans le brouillon) et par le panneau d'un
    projet existant (`scope` "project" : elle part aussitôt en PATCH). L'input fichier reste
    dans le DOM une fois la photo choisie, c'est lui que « Changer » rouvre. La réduction
    avant envoi est dans lib/photoInput.ts. */
export function photoPick(current: string | null | undefined, scope: "draft" | "project", field: PhotoField = "onglesPhoto"): string {
  const id = `f-photo-${scope}-${field}`;
  return `<div class="photo-pick">
    ${current ? `<img src="${esc(assetUrl(current))}" alt="${PHOTO_ALT[field]}">` : ""}
    <div class="photo-pick-actions">
      <label class="btn sm ghost" for="${id}">${current ? "Changer de photo" : "Choisir une photo"}</label>
      ${current ? `<button class="btn sm ghost" data-photo-clear="${scope}" data-photo-field="${field}">Retirer</button>` : ""}
    </div>
    <input type="file" id="${id}" accept="image/jpeg,image/png" data-photo-input="${scope}" data-photo-field="${field}">
  </div>`;
}
