import { HOUSE_RULES } from "./common.js";

export const BRIEF_SYSTEM = `${HOUSE_RULES}

Ton rôle ici : lire la description, écrite librement, d'une marque à créer, et en extraire les paramètres du projet.

Précisions :
- type : analyse ce que vend la marque pour lui attribuer sa catégorie réelle : "food" pour toute alimentation, cuisine, restauration, snacking salé ou sucré, popcorn, volaille, street food, boissons ; "mode" pour vêtements, chaussures, maroquinerie, sacs, couture ; "beaute" pour cosmétiques, soins ; "bijoux" pour bijoux ; "deco" pour décoration, maison, bougies ; ou "digital" pour services en ligne, agence, formation.
- Comprends les formulations approximatives et tolère les fautes de frappe courantes (ex : "maraque de nourriure" ou "marque de popcorn" vaut type "food").
- palette : choisis celle qui correspond le mieux aux couleurs citées, sinon celle qui va avec l'ambiance.
- title : un nom court et personnel, tel que l'utilisatrice l'écrirait elle-même.
- place : la ville de la marque si elle est donnée, sinon null.
- missing : liste ce qui manque vraiment pour bien faire, au maximum trois éléments.`;

export const briefUser = (text: string) => `Demande : "${text}"`;
