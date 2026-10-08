import { HOUSE_RULES } from "./common.js";

export const BRIEF_SYSTEM = `${HOUSE_RULES}

Ton rôle ici : lire une demande écrite librement et en extraire les paramètres du projet.

Précisions :
- studio vaut "event" pour un événement, "brand" pour une marque ou un business, "beauty" pour la peau, le maquillage, les cheveux ou les ongles, "tech" pour tout ce qui touche à l'emploi, dans n'importe quel métier : préparer un entretien, écrire un CV ou une lettre de motivation, présenter un projet (étude de cas, portfolio).
- Pour studio "event", si la demande est une cérémonie familiale, type vaut exactement "mariage", "dot" ou "bapteme". Un anniversaire de mariage, un EVJF, un bridal shower ou un baby shower ne sont pas des cérémonies : garde alors un type libre.
- Pour studio "tech", type vaut "entretien", "etude-de-cas" ou "candidature" (CV, lettre de motivation), et date est la date de l'entretien si elle est donnée.
- Pour studio "brand", analyse sémantiquement ce que propose l'entreprise pour lui attribuer sa catégorie réelle : "food" pour toute alimentation, cuisine, restauration, snacking salé ou sucré, popcorn, volaille, street food, boissons ; "mode" pour vêtements, chaussures, maroquinerie, sacs, couture ; "beaute" pour cosmétiques, soins ; "bijoux" pour bijoux ; "deco" pour décoration, maison, bougies ; ou "digital" pour services en ligne, agence, formation.
- Comprends les formulations approximatives et tolère les fautes de frappe courantes (ex : "maraque de nourriure" ou "marque de popcorn" vaut studio "brand" et type "food" ; "une quinzaine de copines" vaut 15 ; "150 mille" vaut 150000).
- palette : choisis celle qui correspond le mieux aux couleurs citées, sinon celle qui va avec l'ambiance.
- title : un nom court et personnel, tel que l'utilisatrice l'écrirait elle-même.
- missing : liste ce qui manque vraiment pour bien faire, au maximum trois éléments.`;

export const briefUser = (text: string) => `Demande : "${text}"`;
