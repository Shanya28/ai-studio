import { BEAUTY_CATALOG, type BeautyCatalogItem, type SkinType } from "./beautyCatalogData.js";
export type { BeautyCatalogItem } from "./beautyCatalogData.js";

export interface CatalogFilterInput {
  peau: string;
  budget: number | null;
}

/** Filtre déterministe qui sert à construire l'enum de candidats envoyé au modèle : jamais
    le catalogue entier (trop de candidats égarent le modèle), jamais un article hors de
    portée du type de peau ou d'un budget individuel raisonnable. Si le filtre strict ne
    laisse presque rien (peau très spécifique combinée à un petit budget), on élargit en
    retirant d'abord la contrainte de budget puis, en dernier recours, celle de peau : un
    module Beauty ne doit jamais échouer faute de candidats. */
export function filterBeautyCatalog(input: CatalogFilterInput, opts?: { max?: number }): BeautyCatalogItem[] {
  const max = opts?.max ?? 18;
  const perItemBudget = input.budget != null ? Math.max(input.budget * 0.35, 3000) : null;

  const bySkin = (list: BeautyCatalogItem[]) =>
    list.filter((i) => i.skinTypes.length === 0 || i.skinTypes.includes(input.peau as SkinType));
  const byBudget = (list: BeautyCatalogItem[]) =>
    perItemBudget == null ? list : list.filter((i) => i.priceMinFcfa <= perItemBudget);

  let result = byBudget(bySkin(BEAUTY_CATALOG));
  if (result.length < 6) result = bySkin(BEAUTY_CATALOG);
  if (result.length < 6) result = BEAUTY_CATALOG;

  // Les articles catégorie "cheveux" sont placés en fin de BEAUTY_CATALOG : sans ce correctif,
  // un slice(0, max) sur un résultat filtré déjà plein de nettoyants/hydratants/sérums les
  // tronque avant même d'atteindre la liste envoyée au modèle, alors que le module shopping
  // doit pouvoir recommander un vrai produit cheveux dès qu'un profil capillaire existe.
  const hair = result.filter((i) => i.category === "cheveux");
  const others = result.filter((i) => i.category !== "cheveux");
  const hairKeep = hair.slice(0, Math.min(hair.length, Math.max(4, Math.floor(max * 0.25))));
  return [...others.slice(0, max - hairKeep.length), ...hairKeep].slice(0, max);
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
