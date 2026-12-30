/** Depuis le 29 décembre 2026, Wura ne fait plus que des marques. La base peut encore contenir
    des projets des anciens studios (Événement, Beauté, Carrière, Finances) : aucune lecture ne
    les renvoie ni ne les compte, leurs liens publics répondent 404. Ils s'effacent pour de bon
    avec scripts/purge-old-studios.ts, lancé à la main par l'opératrice. */
export const LIVE_STUDIO = "brand";

/** Fin d'un lien de boutique : le début de l'identifiant du projet. Une marque renommée change
    d'adresse, ce suffixe garde bons les liens déjà envoyés. */
export const linkTail = (link: string): string | null => /-([0-9a-f]{10})$/.exec(link)?.[1] ?? null;
