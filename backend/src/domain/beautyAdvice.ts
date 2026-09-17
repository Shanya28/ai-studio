import { BEAUTY_ADVICE, type BeautyAdviceEntry, type BeautyAdviceTopic } from "./beautyAdviceData.js";
export type { BeautyAdviceEntry } from "./beautyAdviceData.js";

export interface AdviceFilterInput {
  peau: string;
  objectifs: string[];
}

const TACHE_OBJ = /tache|hyperpigment|uniform/i;
const ACNE_OBJ = /imperfection|acn[ée]|bouton/i;

/** Même politique de filtrage que filterBeautyCatalog : réduit la base à des candidats
    pertinents pour ce profil (type de peau, objectifs déduits du profil beauté) plutôt que
    d'envoyer toute la base au modèle, avec repli si le filtre laisse trop peu de candidats. */
export function filterBeautyAdvice(input: AdviceFilterInput, opts?: { max?: number; topics?: BeautyAdviceTopic[] }): BeautyAdviceEntry[] {
  const max = opts?.max ?? 16;
  const objText = input.objectifs.join(" ");

  // Filtre par sujet (ex. "cheveux") plutôt que par peau : utilisé pour le module Hair Care,
  // qui n'a pas de notion de type de peau, jamais mélangé avec le filtre peau/objectifs.
  if (opts?.topics) return BEAUTY_ADVICE.filter((a) => opts.topics!.includes(a.topic)).slice(0, max);

  const bySkin = (list: BeautyAdviceEntry[]) =>
    list.filter((a) => a.skinTypes.length === 0 || a.skinTypes.includes(input.peau));

  let result = bySkin(BEAUTY_ADVICE);
  if (TACHE_OBJ.test(objText)) result = result.concat(BEAUTY_ADVICE.filter((a) => a.topic === "tache" && !result.includes(a)));
  if (ACNE_OBJ.test(objText)) result = result.concat(BEAUTY_ADVICE.filter((a) => a.topic === "acne" && !result.includes(a)));
  if (result.length < 6) result = BEAUTY_ADVICE;

  return result.slice(0, max);
}

/** Résout des adviceIds choisis par le modèle en entrées complètes pour l'affichage
    (texte + source réelle). Id inconnu ignoré silencieusement, même politique que
    resolveBeautyShopping : un défaut de correspondance n'a pas le droit de casser le projet. */
export function resolveAdviceIds(ids: string[], advice: BeautyAdviceEntry[] = BEAUTY_ADVICE): BeautyAdviceEntry[] {
  const byId = new Map(advice.map((a) => [a.id, a]));
  return ids.map((id) => byId.get(id)).filter((a): a is BeautyAdviceEntry => Boolean(a));
}
