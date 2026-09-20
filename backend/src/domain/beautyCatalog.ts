import { BEAUTY_CATALOG, type BeautyCatalogItem, type SkinType, type BeautyCategory } from "./beautyCatalogData.js";
export type { BeautyCatalogItem } from "./beautyCatalogData.js";

export interface CatalogFilterInput {
  peau: string;
  budget: number | null;
}

const ALL_CATEGORIES: BeautyCategory[] = ["nettoyant", "hydratant", "serum", "spf", "traitement", "maquillage", "cheveux", "ongles", "levres", "dents", "corps"];

/** Filtre déterministe qui sert à construire l'enum de candidats envoyé au modèle : jamais
    le catalogue entier (trop de candidats égarent le modèle), jamais un article hors de
    portée du type de peau ou d'un budget individuel raisonnable. Si le filtre strict ne
    laisse presque rien (peau très spécifique combinée à un petit budget), on élargit en
    retirant d'abord la contrainte de budget puis, en dernier recours, celle de peau : un
    module Beauty ne doit jamais échouer faute de candidats.
    `categories`, quand fourni, restreint aux catégories pertinentes pour le module appelant
    (ex. le module corps demande ["corps","cheveux"] pour inclure aussi karité/coco) ; sans
    lui, toutes les catégories sont éligibles (comportement historique). */
export function filterBeautyCatalog(input: CatalogFilterInput, opts?: { max?: number; categories?: BeautyCategory[] }): BeautyCatalogItem[] {
  const max = opts?.max ?? 18;
  const categories = opts?.categories ?? ALL_CATEGORIES;

  const perItemBudget = input.budget != null ? Math.max(input.budget * 0.35, 3000) : null;
  const byCategory = (list: BeautyCatalogItem[]) => list.filter((i) => categories.includes(i.category));
  const bySkin = (list: BeautyCatalogItem[]) =>
    list.filter((i) => i.skinTypes.length === 0 || i.skinTypes.includes(input.peau as SkinType));
  const byBudget = (list: BeautyCatalogItem[]) =>
    perItemBudget == null ? list : list.filter((i) => i.priceMinFcfa <= perItemBudget);

  let result = byBudget(bySkin(byCategory(BEAUTY_CATALOG)));
  if (result.length < 6) result = bySkin(byCategory(BEAUTY_CATALOG));
  if (result.length < 6) result = byCategory(BEAUTY_CATALOG);
  // Le repli s'arrête ici : au-delà, la seule contrainte qui reste est la catégorie, et elle
  // ne doit JAMAIS sauter pour atteindre un seuil arbitraire de 6 (voir le docstring
  // ci-dessus, "on élargit en retirant d'abord la contrainte de budget puis... celle de
  // peau", la catégorie n'en a jamais fait partie). Un focus "dents" avec seulement 3
  // produits dentaires au catalogue doit renvoyer ces 3 produits, jamais tout le catalogue
  // peau/cheveux en plus. `=== 0` reste un vrai filet de sécurité : chaque catégorie connue
  // (FOCUS_CATEGORIES côté orchestrator) a toujours au moins un article réel, mais un id de
  // catégorie invalide ne doit pas faire planter le module faute de candidat.
  if (result.length === 0) result = BEAUTY_CATALOG;

  // Répartition équilibrée entre catégories représentées : sans ça, une catégorie avec
  // beaucoup d'entrées (ex. soin visage) écraserait les autres (ex. cheveux, corps) dans les
  // premiers `max` candidats envoyés au modèle. Réserve un minimum par catégorie présente,
  // puis complète avec ce qui reste. Remplace l'ancien correctif spécifique aux cheveux
  // (généralisé à toute catégorie, pas seulement cheveux).
  const present = [...new Set(result.map((i) => i.category))];
  if (present.length <= 1 || result.length <= max) return result.slice(0, max);
  const perCategoryFloor = Math.max(2, Math.floor(max / present.length));
  const reserved: BeautyCatalogItem[] = [];
  const rest: BeautyCatalogItem[] = [];
  for (const cat of present) {
    const items = result.filter((i) => i.category === cat);
    reserved.push(...items.slice(0, perCategoryFloor));
    rest.push(...items.slice(perCategoryFloor));
  }
  return [...reserved, ...rest].slice(0, max);
}

export interface ResolvedBeautyShoppingGroup {
  group: string;
  items: BeautyCatalogItem[];
}
export interface ResolvedBeautyShopping {
  groups: ResolvedBeautyShoppingGroup[];
  total: number;
}

/** Remplace le calcul inline qui vivait dans orchestrator.ts. Résout des itemIds choisis par
    le modèle (parmi les candidats qu'on lui a fournis) en objets catalogue complets, et
    additionne les VRAIS prix (milieu de fourchette) : c'est le serveur qui calcule le total,
    jamais le modèle. Un id inconnu (ne devrait pas arriver, le schéma l'interdit, mais un
    catalogue qui change entre deux déploiements reste possible) est ignoré silencieusement,
    même politique de repli que generateImage() : un défaut de correspondance n'a pas le
    droit de casser le projet. */
export function resolveBeautyShopping(
  groups: { group: string; itemIds: string[] }[],
  catalog: BeautyCatalogItem[] = BEAUTY_CATALOG,
): ResolvedBeautyShopping {
  const byId = new Map(catalog.map((i) => [i.id, i]));
  let total = 0;
  const resolved = groups.map((g) => {
    const items = g.itemIds.map((id) => byId.get(id)).filter((i): i is BeautyCatalogItem => Boolean(i));
    total += items.reduce((s, i) => s + Math.round((i.priceMinFcfa + i.priceMaxFcfa) / 2), 0);
    return { group: g.group, items };
  });
  return { groups: resolved, total };
}
