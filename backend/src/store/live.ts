/** Depuis le 29 décembre 2026, Wura ne fait plus que des marques. La base peut encore contenir
    des projets des anciens studios (Événement, Beauté, Carrière, Finances) : aucune lecture ne
    les renvoie ni ne les compte, leurs liens publics répondent 404. Ils s'effacent pour de bon
    avec scripts/purge-old-studios.ts, lancé à la main par l'opératrice. */
export const LIVE_STUDIO = "brand";
