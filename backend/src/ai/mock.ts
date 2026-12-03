import { z } from "zod";
import { BEAUTY_CATALOG } from "../domain/beautyCatalogData.js";

/**
 * Fournisseur factice. Il fabrique une valeur conforme au schéma, donc l'application
 * entière tourne sans clé API : développement hors ligne, tests déterministes, démos.
 * Il ne prétend pas être intelligent, seulement valide.
 */

const PHRASE =
  "Une réception soignée, portée par une palette douce, une table centrale et beaucoup de bougies chaudes. ";

function pad(min: number, seed: string) {
  let s = seed;
  while (s.length < min) s += PHRASE;
  return s.trim();
}

/** Dernier nombre trouvé dans une clé du type "products3.price" : sert à faire varier
    les valeurs fabriquées entre éléments d'un même tableau (voir fabricate ci-dessous). */
function trailingIndex(key: string): number {
  const m = key.match(/(\d+)(?!.*\d)/);
  return m ? parseInt(m[1]!, 10) : 0;
}

function fabricate(schema: z.ZodTypeAny, key = "", depth = 0): any {
  const def: any = (schema as any)._def;
  switch (def.typeName) {
    case "ZodObject": {
      const out: any = {};
      // La clé indexée par le tableau parent (ex. "products3") est propagée dans les
      // sous-champs ("products3.price"), sinon tous les éléments d'un tableau se
      // retrouvent avec le même texte et le même nombre, indistinguables les uns des autres.
      for (const [k, v] of Object.entries<any>(def.shape())) out[k] = fabricate(v, key ? `${key}.${k}` : k, depth + 1);
      return out;
    }
    case "ZodArray": {
      const min = def.minLength?.value ?? def.exactLength?.value ?? 3;
      const max = def.maxLength?.value ?? def.exactLength?.value ?? Infinity;
      // Plafonné par maxLength : un champ déclaré seulement .max(n) avec n < 3 (ex. adviceIds
      // limité à 2 conseils) ne doit jamais recevoir plus d'éléments que sa borne haute,
      // sinon schema.parse(fabricate(schema)) lève une exception au lieu de renvoyer une
      // maquette valide.
      const n = Math.min(Math.max(min, def.exactLength?.value ?? min), max);
      return Array.from({ length: n }, (_, i) => fabricate(def.type, `${key}${i + 1}`, depth + 1));
    }
    case "ZodString": {
      let min = 0, max = 200;
      for (const c of def.checks ?? []) {
        if (c.kind === "min") min = c.value;
        if (c.kind === "max") max = c.value;
        if (c.kind === "regex") {
          const src = String(c.regex);
          if (src.includes("\\d{4}")) return "2026-10-18";
          if (src.includes("\\d{2}:")) return "18:00";
        }
      }
      const base = key ? `${key} (maquette)` : "Texte de maquette";
      return pad(min, base).slice(0, Math.max(max, min));
    }
    case "ZodNumber": {
      const isInt = def.checks?.some((c: any) => c.kind === "int");
      let min = 0, max = 100;
      for (const c of def.checks ?? []) {
        if (c.kind === "min") min = c.value;
        if (c.kind === "max") max = c.value;
      }
      const frac = 0.15 + ((trailingIndex(key) * 7) % 10) / 15;
      const v = min + (max - min) * frac;
      return isInt ? Math.round(v) : Number(v.toFixed(2));
    }
    case "ZodBoolean": return false;
    case "ZodEnum": return def.values[0];
    case "ZodLiteral": return def.value;
    case "ZodNullable": return null;
    case "ZodOptional": return fabricate(def.innerType, key, depth);
    case "ZodDefault": return def.defaultValue();
    case "ZodDiscriminatedUnion":
    case "ZodUnion": return fabricate(def.options[0], key, depth);
    case "ZodEffects": return fabricate(def.schema, key, depth);
    default: return null;
  }
}

/** Relit dans le contexte construit par briefContext() (ai/prompts/common.ts) ce qui a déjà
    été décidé pour ce projet, pour que les modules suivants restent cohérents avec lui
    plutôt que de répéter le même contenu quel que soit ce que l'utilisatrice a écrit. */
function parseCtx(user: string) {
  const raw = user.match(/Demande initiale de l'utilisatrice\s*:\s*"([^"]*)"/)?.[1] ?? user;
  const type = user.match(/^Type\s*:\s*(.+)$/m)?.[1]?.trim() ?? "";
  const vibe = user.match(/^Ambiance\s*:\s*(.+)$/m)?.[1]?.trim() ?? "";
  const guests = Number(user.match(/^Invit[ée]es\s*:\s*(\d+)/m)?.[1] ?? "15");
  const styleDNA = user.match(/Direction créative \(Style personnel choisi par l'utilisatrice\)\s*:\s*([^.\n]+)/)?.[1]?.trim()
    ?? user.match(/Style personnel choisi par l'utilisatrice\s*:\s*([^.\n]+)/)?.[1]?.trim() ?? "";
  return { raw, type, vibe, guests, styleDNA, text: `${type} ${vibe} ${raw}`.toLowerCase() };
}

/** Un nombre stable à partir d'un texte : choisit toujours la même variante pour la même
    demande, mais des variantes différentes pour des demandes différentes. */
function pick<T>(pool: T[], seed: string): T {
  const h = Array.from(seed).reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 0);
  return pool[h % pool.length]!;
}

const EVENT_TYPE_KEYWORDS: [string, RegExp][] = [
  ["baby", /baby|future maman|grossesse/i],
  ["bridal", /bridal|evjf|avant.le.mariage|enterrement de vie/i],
  ["brunch", /brunch|matin[ée]e/i],
  ["grad", /graduation|dipl[ôo]me|fin d'[ée]tudes/i],
  ["dinner", /d[îi]ner|repas assis/i],
  ["girls", /entre filles|pyjama|soir[ée]e filles/i],
  ["bapteme", /bapt[êe]me/i],
  ["dot", /\bdot\b/i],
  ["mariage", /(?<!anniversaire de )(?<!avant le )mariage/i],
  ["birthday", /anniversaire|ans\b/i],
];
const detectEventType = (raw: string) => EVENT_TYPE_KEYWORDS.find(([, re]) => re.test(raw))?.[0] ?? "other";

const BRAND_CATEGORY_KEYWORDS: [string, RegExp][] = [
  ["food", /nourri|aliment|p[âa]tisserie|g[âa]teau|traiteur|cuisine|cookie|food|repas|snack|restau|boisson|jus|plat|manger|chocolat|boulangerie|glace|d[ée]jeuner|d[îi]ner|brunch|saveur|gourmand|popcorn|poulet|viande|grignot|street.?food/i],
  ["mode", /mode|v[êe]tement|chaussure|sandale|sneaker|talon|botte|robe|foulard|tote bag|sac|couture|textile|accessoire|pr[êe]t-[àa]-porter/i],
  ["beaute", /beaut[ée]|soin|maquillage|cosm[ée]tique|l[èe]vre|teint|parfum|savon|capillaire|cheveu|ongle|peau/i],
  ["bijoux", /bijou|collier|bague|boucle|bracelet|joaill|pendentif|or\b|argent\b|perle/i],
  ["deco", /bougie|d[ée]co|photophore|diffuseur|maison|meuble|int[ée]rieur|linge de maison/i],
  ["digital", /contenu|agence|formation|digital|community|freelance|marketing|app\b|site web|podcast/i],
];
const detectBrandCategory = (raw: string) => {
  const match = BRAND_CATEGORY_KEYWORDS.find(([, re]) => re.test(raw));
  if (match) return match[0];
  if (/nourr|manger|faim|d[ée]lic|go[ûu]t|popcorn|poulet|viande|snack|burger|sandwich/i.test(raw)) return "food";
  return "mode";
};

const THEME_NAMES: Record<string, string[]> = {
  birthday: ["Nuit de velours", "Golden Hour", "Minuit Rosé"],
  girls: ["Soft Night In", "Pyjama Club", "Cinéma Rose"],
  baby: ["Petit Nuage", "Douceur Sucrée", "Berceau d'Étoiles"],
  bridal: ["Avant le Oui", "Fleur Blanche", "Dernier Soir entre Filles"],
  brunch: ["Matinée Pastel", "Table au Soleil", "Dimanche Lent"],
  grad: ["Chapitre Suivant", "Bravo à Moi", "Encre et Confettis"],
  dinner: ["Table de Velours", "Dîner Ambré", "Service Doux"],
  mariage: ["Un Oui en Famille", "Deux Familles, Une Fête", "Le Grand Jour"],
  dot: ["La Parole Donnée", "Au Nom des Familles", "Promesse Tenue"],
  bapteme: ["Un Nom, Une Lumière", "Bienvenue Petit Cœur", "Premier Jour de Fête"],
  other: ["Studio Rose", "Soirée Signature", "Carte Blanche"],
};
const DRESS_BY_VIBE: [RegExp, string][] = [
  [/festi|danse|fun/i, "Paillettes, talons, une touche de brillance qui bouge bien sur la piste"],
  [/cosy|intime|calme/i, "Confortable et doux : pyjama en soie ou maille fine, chaussettes assorties"],
  [/boh[èe]me|nature|jardin/i, "Lin et coton léger, motifs floraux, sandales plates"],
];
const dressFor = (vibe: string) => DRESS_BY_VIBE.find(([re]) => re.test(vibe))?.[1] ?? "Satin ou soie, longueur midi, teintes nude ou métal doux";

/** Une part de budget par catégorie, par type d'événement : mêmes proportions que
    l'ancien prototype front-end, reformulées en {cat,share,why} pour ce schéma. */
const BUDGET_SPLITS: Record<string, [string, number, string][]> = {
  birthday: [["Décoration", .22, "Le poste le plus visible sur les photos"], ["Nourriture", .28, "Le repas structure la soirée"], ["Boissons", .12, "Prévoir large, les invitées restent"], ["Gâteau", .11, "Le moment fort de la soirée"], ["Photo et souvenirs", .08, "Ce qu'il reste après"], ["Musique", .07, "Enceinte et playlist"], ["Imprévu", .12, "Toujours prévu, toujours utilisé"]],
  girls: [["Snacks et repas", .3, "Le cœur de la soirée entre filles"], ["Boissons", .15, "Prévoir large sur une soirée longue"], ["Décoration", .16, "Une ambiance cosy avant tout"], ["Activités et jeux", .14, "Ce qui fait qu'on se souvient de la soirée"], ["Beauté", .13, "Masques, vernis, petits soins entre copines"], ["Imprévu", .12, "Toujours prévu, toujours utilisé"]],
  baby: [["Décoration", .26, "Douceur et couleurs pastel avant tout"], ["Buffet", .26, "Un moment convivial autour de la table"], ["Boissons", .1, "Sans alcool, prévoir des options variées"], ["Gâteau", .12, "Le centre de la table"], ["Jeux", .1, "Pronostics et animations autour du bébé"], ["Cadeaux invitées", .08, "Un petit souvenir à offrir"], ["Imprévu", .08, "Toujours prévu, toujours utilisé"]],
  bridal: [["Décoration", .24, "Une ambiance soignée pour la future mariée"], ["Repas", .26, "Le moment convivial de la soirée"], ["Boissons", .13, "Prévoir large, la soirée dure"], ["Gâteau et douceurs", .11, "Un dessert qui marque le coup"], ["Activités", .1, "Jeux et souvenirs autour du couple"], ["Souvenirs", .08, "Photos et petits cadeaux"], ["Imprévu", .08, "Toujours prévu, toujours utilisé"]],
  brunch: [["Buffet", .38, "Le cœur d'un brunch réussi"], ["Boissons", .16, "Jus, café, quelque chose de pétillant"], ["Décoration et table", .24, "Une table soignée, lumière naturelle"], ["Fleurs", .12, "Une touche fraîche sur la table"], ["Imprévu", .1, "Toujours prévu, toujours utilisé"]],
  grad: [["Décoration", .2, "Marquer le passage à une nouvelle étape"], ["Repas", .3, "Le moment convivial du jour"], ["Boissons", .14, "Prévoir large pour l'ensemble des invités"], ["Gâteau", .1, "Un dessert qui célèbre le diplôme"], ["Photo", .14, "Garder une trace de ce jour"], ["Imprévu", .12, "Toujours prévu, toujours utilisé"]],
  dinner: [["Repas", .4, "Le cœur d'un dîner assis"], ["Boissons", .16, "Accords avec le repas"], ["Table et décoration", .24, "Une mise en place soignée"], ["Fleurs", .1, "Une touche fraîche sur la table"], ["Imprévu", .1, "Toujours prévu, toujours utilisé"]],
  other: [["Décoration", .25, "L'ambiance générale de l'événement"], ["Nourriture", .3, "Le repas ou le buffet"], ["Boissons", .13, "Prévoir large"], ["Animation", .12, "Ce qui occupe les invités"], ["Divers", .1, "Les petits achats qu'on oublie"], ["Imprévu", .1, "Toujours prévu, toujours utilisé"]],
};

const BRAND_LABEL: Record<string, string> = { bijoux: "bijoux", mode: "mode", beaute: "beauté", food: "nourriture et gourmandises", deco: "déco", digital: "digital" };
const BRAND_NAMES: Record<string, [string, string][]> = {
  bijoux: [["Lunora", "Lune et aura, pour un bijou qui capte la lumière"], ["Fleur d'Éclat", "Direct, évoque les fleurs et la brillance"], ["Selva", "Court, mémorisable, sonne bien à l'oral"]],
  mode: [["Maison Noor", "Noor veut dire lumière, registre couture"], ["Ivoire & Co", "Matière et couleur, facile à retenir"], ["Lisière", "Un mot rare, élégant, disponible partout"]],
  beaute: [["Peau de Lune", "Poétique, mémorable, très visuel"], ["Rosée", "Un seul mot, évoque la fraîcheur du soin"], ["Baume & Or", "Le produit et la valeur dans le même nom"]],
  food: [["Sucre Doux", "Chaleureux, se retient tout de suite"], ["Maison Mielle", "Sonne artisanal et premium"], ["La Part Belle", "Expression connue, ton généreux"]],
  deco: [["Cire & Sable", "Les matières, très sensoriel"], ["Foyer", "Un mot, chaleureux, large"], ["Ambre Maison", "Évoque l'odeur et l'intérieur"]],
  digital: [["Studio Halo", "Moderne, sonne agence"], ["Claire & Co", "Humain, accessible"], ["Onde", "Court, disponible, moderne"]],
};
const BRAND_PRODUCTS: Record<string, [string, number][]> = {
  bijoux: [["Collier Étoile", 18000], ["Boucles Pétale", 12500], ["Bague Fine", 9500], ["Bracelet Jonc", 15000]],
  mode: [["Sandales en cuir", 18500], ["Mules à talon", 24000], ["Robe midi", 35000], ["Tote bag brodé", 12000]],
  beaute: [["Huile visage", 14000], ["Baume lèvres", 4500], ["Gommage sucre", 9500], ["Brume parfumée", 11000]],
  food: [["Layer cake 12 parts", 25000], ["Boîte de 9 douceurs", 12000], ["Box déjeuner gourmand", 15000], ["Plateau dégustation", 30000]],
  deco: [["Bougie 180 g", 12000], ["Photophore", 8000], ["Diffuseur", 18000], ["Coffret trois bougies", 30000]],
  digital: [["Pack contenu mensuel", 75000], ["Audit de compte", 25000], ["Séance photo produit", 60000], ["Formation express", 15000]],
};

/** Lit la ligne "Catégories choisies par l'utilisatrice..." ajoutée par ai/orchestrator.ts
    (beautyCtx()) et renvoie juste la liste brute des catégories, sur sa propre ligne pour ne
    jamais capturer la consigne qui la suit (celle-ci mentionne "peau" dans "jamais sur la
    peau par défaut", ce qui fausserait un test naïf sur toute la ligne). */
function focusListOf(user: string): string {
  return user.match(/Catégories choisies par l'utilisatrice[^:]*:\s*([^.\n]+)\./)?.[1] ?? "";
}

/** Une regex par catégorie de focus (hors peau), utilisée pour retrouver quelles catégories
    la ligne "Catégories choisies..." du contexte contient réellement. Source unique pour
    FOCUS_OBJECTIFS et FOCUS_GETREADY ci-dessous, pour ne jamais les faire diverger. */
const FOCUS_ID_REGEX: Record<string, RegExp> = {
  dents: /dents/i, levres: /l[èe]vres/i, corps: /\bcorps\b/i, ongles: /ongles/i,
  "bien-etre": /bien-[êe]tre/i, cheveux: /cheveux/i,
};

/** Catégories du focus (hors peau) présentes dans la ligne "Catégories choisies..." du
    contexte (voir ai/orchestrator.ts, beautyCtx()). */
function focusIdsOf(focusList: string): string[] {
  return Object.entries(FOCUS_ID_REGEX).filter(([, re]) => re.test(focusList)).map(([id]) => id);
}

/** Objectifs de maquette par catégorie de focus (hors peau, qui garde sa propre logique
    basée sur le texte libre). Utilisé par OVERRIDES.profile quand "peau" n'est pas dans le
    focus choisi, pour que les objectifs par défaut parlent de la bonne catégorie. */
const FOCUS_OBJECTIFS: Record<string, string[]> = {
  dents: ["Dents plus blanches", "Meilleure hygiène bucco-dentaire"],
  levres: ["Lèvres hydratées", "Contour plus net"],
  corps: ["Peau du corps plus douce", "Routine corps simple"],
  ongles: ["Ongles mieux entretenus", "Manucure régulière"],
  "bien-etre": ["Plus de moments pour moi", "Réduire le stress au quotidien"],
  cheveux: ["Cheveux plus forts", "Moins de casse"],
};

/** Plan de préparation de maquette par catégorie de focus, groupé par jour. Contrairement
    aux autres modules, "getready" ne s'arrête jamais à une seule catégorie (voir
    orchestrator.ts, defaultBeautyModules : shopping/getready restent transverses), mais son
    contenu doit rester dans les catégories réellement choisies : une utilisatrice focus
    "dents" ne doit jamais voir "Manucure" ou "Épilation" apparaître par défaut. Chaque
    catégorie couvre à elle seule au moins 3 jours différents avec 2 items chacun, pour
    respecter buildGetReadySchema (3 à 5 groupes, 2 à 8 items par groupe) même si elle est
    choisie seule. */
const FOCUS_GETREADY: Record<string, [string, string[]][]> = {
  peau: [["J-7", ["Masque hydratant", "Repérer un soin adapté"]], ["La veille", ["Masque apaisant", "Préparer la trousse de soin"]], ["Jour J", ["Routine soin complète", "Écran solaire avant de sortir"]]],
  cheveux: [["J-7", ["Soin profond cheveux", "Démêlage en douceur"]], ["J-2", ["Brushing ou coiffure d'essai", "Repérer la coiffure du jour"]], ["Jour J", ["Coiffure", "Retouches de dernière minute"]]],
  levres: [["J-2", ["Gommage lèvres", "Repérer la teinte du jour"]], ["La veille", ["Baume nourrissant", "Préparer le nécessaire lèvres"]], ["Jour J", ["Baume avant le maquillage", "Contour des lèvres soigné"]]],
  dents: [["J-7", ["Contrôle ou détartrage si besoin", "Renouveler le stock de fil dentaire"]], ["La veille", ["Brossage et fil dentaire soigné", "Éviter les aliments qui tachent"]], ["Jour J", ["Brossage juste avant de sortir", "Chewing-gum sans sucre ou bain de bouche"]]],
  corps: [["J-7", ["Épilation ou rasage", "Gommage corps"]], ["J-2", ["Hydratation renforcée", "Repérer la tenue adaptée"]], ["Jour J", ["Hydratation corps", "Parfum ou brume corporelle"]]],
  ongles: [["J-7", ["Repérer un modèle de manucure", "Limer et préparer les ongles"]], ["J-2", ["Manucure", "Séchage et finitions"]], ["Jour J", ["Retouches si besoin", "Vérifier le vernis"]]],
  "bien-etre": [["J-7", ["Bloquer un moment pour soi dans l'agenda", "Prévoir une activité relaxante"]], ["La veille", ["Coucher tôt", "Moment sans écran"]], ["Jour J", ["Moment calme avant de sortir", "Respiration ou étirements"]]],
};
const GETREADY_DAY_ORDER = ["J-7", "J-2", "La veille", "Jour J"];

/** Ordonne les trois looks pour que celui qui correspond au style détecté arrive en premier. */
const BEAUTY_LOOKS = [
  { name: "Everyday", desc: "Teint unifié, sourcils peignés, gloss transparent. Dix minutes montre en main.", steps: ["Base hydratante", "Correcteur sous les yeux uniquement", "Blush crème sur les pommettes", "Mascara une couche", "Gloss"] },
  { name: "Soft glam", desc: "Regard travaillé, peau lumineuse, lèvres nude chaudes.", steps: ["Base floutante", "Fond de teint léger", "Ombres cuivrées dégradées", "Liner fin", "Highlighter", "Lèvres nude"] },
  { name: "Soirée marquée", desc: "Ce qui tient sur les photos et jusqu'à minuit.", steps: ["Primer tenue longue", "Fond de teint moyen fixé à la poudre", "Paupière métallique", "Faux cils", "Lèvres mates", "Spray fixateur"] },
];

/** Retrouve les valeurs d'un enum Zod dynamique (construit par requête, voir
    ai/schemas.ts) à un chemin donné, ex. ["groups","itemIds"] pour lire l'enum d'id de
    produits dans buildBeautyShoppingSchema. Jamais de valeur codée en dur ici : le mock
    doit toujours choisir parmi les id RÉELLEMENT valides pour ce schéma précis. */
function enumValuesAt(schema: z.ZodTypeAny, path: string[]): string[] {
  let cur: any = schema;
  for (const key of path) {
    while (cur?._def?.typeName === "ZodArray") cur = cur._def.type;
    if (cur?._def?.typeName === "ZodObject") cur = cur._def.shape()[key];
  }
  while (cur?._def?.typeName === "ZodArray") cur = cur._def.type;
  return cur?._def?.typeName === "ZodEnum" ? cur._def.values : [];
}

/** Contenu lisible pour les modules qu'on montre en démonstration.
    Le studio Event et le studio Beauty ont chacun un module "shopping", avec des schémas
    différents : l'entrée reçoit donc aussi le schéma, pour renvoyer la forme qui convient. */
/** Relit le contexte construit par techContext() (ai/prompts/tech.ts). */
function parseTechCtx(user: string) {
  const raw = user.match(/seule source de faits sur elle\s*:\s*"([^"]*)"/)?.[1] ?? "";
  const field = (label: string) => {
    const v = user.match(new RegExp(`^${label}\\s*:\\s*(.+)$`, "m"))?.[1]?.trim();
    return v && !/^non précisée?$/.test(v) ? v : null;
  };
  return { raw, poste: field("Poste visé"), entreprise: field("Entreprise"), title: field("Titre du projet") ?? "Mon projet" };
}

/** Extrait de son texte coupé sur un mot, sans jamais couper un nombre en deux (« 150 000 »
    tronqué en « 150 » deviendrait un chiffre qu'elle n'a pas écrit, refusé par le schéma). */
function clip(text: string, n: number): string {
  if (text.length <= n) return text;
  return text.slice(0, n).replace(/\s+\S*$/, "").replace(/[\d\s.,]+$/, "").trim() + "…";
}

/** Compétences par famille de poste : de quoi faire un plan de révision qui ressemble au poste. */
const TECH_SKILLS: [RegExp, [string, number, string][]][] = [
  [/data|donn[ée]es|analyst|bi\b/i, [["SQL et requêtes", 0.35, "Le cœur du poste : extraire et croiser des données"], ["Statistiques de base", 0.25, "Lire une tendance sans se tromper de conclusion"], ["Visualisation", 0.2, "Rendre une analyse lisible pour une équipe"], ["Raconter une analyse", 0.2, "Expliquer ce que les chiffres veulent dire"]]],
  [/design|ux|ui\b|figma/i, [["Démarche UX", 0.35, "Partir du besoin avant de dessiner"], ["Maquettes et prototypes", 0.3, "Montrer une idée avant de la construire"], ["Présenter ses choix", 0.2, "Défendre un choix de design face à une équipe"], ["Accessibilité", 0.15, "Un produit que tout le monde peut utiliser"]]],
  [/back|api|serveur|node|java|python/i, [["Conception d'API", 0.3, "Le poste consiste à exposer des données proprement"], ["Bases de données", 0.25, "Modéliser et interroger sans perdre en performance"], ["Algorithmes et structures", 0.25, "Les exercices techniques classiques"], ["Tests et qualité", 0.2, "Livrer du code sur lequel l'équipe peut compter"]]],
  [/d[ée]v|front|web|logiciel|informatique|javascript|react/i, [["JavaScript et le web", 0.3, "La base de la plupart des postes de développement"], ["Un framework front", 0.25, "Construire une interface réelle"], ["Algorithmes simples", 0.25, "Les exercices techniques classiques"], ["Git et travail en équipe", 0.2, "Collaborer sur un même code"]]],
  [/vente|vendeu|commerc|caisse|boutique|client/i, [["Relation client", 0.35, "Accueillir, écouter et conseiller sans forcer"], ["Techniques de vente", 0.25, "Présenter un produit et conclure"], ["Gestion de la caisse et des stocks", 0.2, "Des comptes justes à la fin de la journée"], ["Gérer une réclamation", 0.2, "Garder un client mécontent"]]],
  [/sant[ée]|infirmi|sage.femme|aide.soignan|pharmac|m[ée]dical/i, [["Gestes et protocoles de soin", 0.35, "Le cœur du métier, évalué en premier"], ["Hygiène et sécurité", 0.25, "Aucune erreur permise sur ce point"], ["Relation avec le patient", 0.2, "Rassurer et expliquer avec des mots simples"], ["Travail en équipe soignante", 0.2, "Transmettre les bonnes informations"]]],
  [/secr[ée]tari|assistan|administ|comptab|gestion|rh\b|ressources humaines/i, [["Outils bureautiques", 0.3, "Word, Excel et la messagerie au quotidien"], ["Organisation et priorités", 0.25, "Tenir plusieurs dossiers sans rien oublier"], ["Rédaction professionnelle", 0.25, "Un courrier ou un compte rendu clair"], ["Discrétion et accueil", 0.2, "Représenter la structure au téléphone et à l'accueil"]]],
];
/** Poste non reconnu : des compétences valables dans presque tous les métiers. */
const TECH_SKILLS_DEFAULT: [string, number, string][] = [["Connaître le métier et la structure", 0.3, "Montrer que tu sais où tu mets les pieds"], ["Raconter ton parcours", 0.25, "Relier ce que tu as fait à ce poste"], ["Organisation et fiabilité", 0.25, "Ce que tout employeur cherche d'abord"], ["Travail en équipe", 0.2, "S'intégrer vite dans une équipe existante"]];
const isTechJob = (poste: string | null) => /d[ée]v|front|back|web|logiciel|informatique|data|donn[ée]es|code|python|javascript|react/i.test(poste ?? "");

/* ---------- Cérémonies : contenu par temps, relu dans la ligne « Temps de la cérémonie »
   écrite par ceremonyCtx() (ai/orchestrator.ts). ---------- */
const TEMPS_MOCK: Record<string, { share: number; why: string; lines: [string, number, string][]; steps: [number, string][] }> = {
  veillee: { share: 0.1, why: "Une soirée en famille, surtout des boissons et un repas simple", lines: [["Repas", 0.5, "Un plat unique pour la famille proche"], ["Boissons", 0.3, "Sucreries et eau pour la soirée"], ["Musique", 0.2, "Une sono ou un groupe de chants"]], steps: [[0, "Arrivée de la famille"], [45, "Chants et prières"], [120, "Repas partagé"], [180, "Fin de la veillée"]] },
  dot: { share: 0.3, why: "Les présents pour la belle-famille pèsent le plus lourd", lines: [["Présents de la dot", 0.45, "Pagnes, bijoux, boissons demandés par la famille"], ["Boissons", 0.25, "Sodabi, sucreries, eau pour les deux familles"], ["Repas", 0.2, "Un repas pour les délégations"], ["Imprévu", 0.1, "Une demande de dernière minute arrive toujours"]], steps: [[0, "Arrivée de la délégation du marié"], [20, "Présentation des familles par les porte-parole"], [60, "Remise et vérification de la dot"], [110, "Bénédiction des parents"], [140, "Repas des deux familles"]] },
  mairie: { share: 0.08, why: "Une cérémonie courte, quelques frais et un rafraîchissement", lines: [["Frais d'état civil", 0.4, "Dossier et célébration"], ["Transport", 0.35, "Voitures du cortège"], ["Rafraîchissement", 0.25, "Boissons à la sortie"]], steps: [[0, "Arrivée des mariés et des témoins"], [30, "Célébration du mariage civil"], [60, "Signature des registres"], [75, "Photos sur les marches"]] },
  eglise: { share: 0.15, why: "Décoration de l'église, chorale et quête", lines: [["Décoration", 0.4, "Fleurs et rubans sur les bancs"], ["Chorale", 0.3, "Les chants de la célébration"], ["Offrande et quête", 0.15, "Pour la paroisse"], ["Photos", 0.15, "Photographe pendant la messe"]], steps: [[0, "Accueil des invités"], [15, "Entrée des mariés"], [30, "Célébration"], [90, "Échange des consentements et des alliances"], [120, "Sortie sous les applaudissements"]] },
  mosquee: { share: 0.12, why: "Une cérémonie sobre, surtout des dons et des boissons", lines: [["Dons", 0.4, "Pour la mosquée et les imams"], ["Boissons et collation", 0.35, "Pour l'assistance"], ["Transport", 0.25, "Déplacement des familles"]], steps: [[0, "Arrivée des familles"], [20, "Prières et bénédictions"], [60, "Annonce publique"], [80, "Collation"]] },
  reception: { share: 0.45, why: "Le repas et la salle font l'essentiel du budget", lines: [["Traiteur", 0.4, "Le repas de tous les invités"], ["Salle et chaises", 0.2, "Location et bâches"], ["Boissons", 0.15, "Prévoir large"], ["Décoration", 0.1, "Table d'honneur et centres de table"], ["DJ et sono", 0.08, "La musique de la soirée"], ["Imprévu", 0.07, "Toujours prévu, toujours utilisé"]], steps: [[0, "Accueil des invités"], [45, "Entrée des mariés"], [75, "Discours des familles"], [105, "Repas"], [180, "Ouverture du bal"], [300, "Fin de la réception"]] },
};
const tempsOf = (user: string) => (user.match(/^Temps de la c[ée]r[ée]monie\s*:\s*(.+)$/m)?.[1] ?? "").split(",").map((x) => x.trim()).filter(Boolean);

const OVERRIDES: Record<string, (user: string, schema: z.ZodTypeAny) => any> = {
  temps: (user) => ({
    temps: tempsOf(user).map((kind) => {
      const t = TEMPS_MOCK[kind] ?? TEMPS_MOCK.reception!;
      return { kind, share: t.share, why: t.why, lines: t.lines.map(([cat, share, why]) => ({ cat, share, why })), steps: t.steps.map(([offsetMin, label]) => ({ offsetMin, label })) };
    }),
  }),
  pagne: (user) => {
    const { vibe } = parseCtx(user);
    return {
      tissu: /l[ée]gant|chic/i.test(vibe) ? "Bazin riche" : "Wax",
      description: "Un fond ivoire traversé de grandes fleurs stylisées dans les couleurs de la palette, avec un fin liseré doré qui se voit sur les photos de groupe.",
      porteurs: "La famille proche des deux côtés et les amies de la mariée",
      shareOfGuests: 0.4, yardsPerPerson: 6, piecePrice: 18000, orderDaysBefore: 45,
      modeles: ["Kaba ajusté avec manches ballon", "Ensemble jupe droite et haut péplum", "Chemise homme col officier", "Foulard assorti pour les aînées"],
      conseils: ["Achète tout le métrage le même jour chez la même vendeuse : deux lots n'ont jamais tout à fait la même teinte", "Demande un échantillon pour la couturière avant de payer le reste"],
    };
  },
  cotisations: () => ({
    appel: "Chère famille, comme vous le savez, la cérémonie approche et nous voulons la préparer ensemble, dans la joie. Chacun peut participer selon ses moyens : envoyez-moi en privé le montant que vous pouvez promettre, je tiens une liste claire que je partagerai avec les responsables de la famille. Merci d'avance pour votre soutien.",
    merci: "Merci à chacun pour sa participation. Grâce à vous, la cérémonie a été belle et digne de notre famille. Que Dieu vous le rende.",
    cercles: [
      { name: "Famille paternelle", why: "Les oncles et tantes qui portent traditionnellement la cérémonie" },
      { name: "Famille maternelle", why: "Ils veulent aussi marquer leur présence" },
      { name: "Frères, sœurs et cousins", why: "Souvent prêts à aider, même avec de petits montants" },
      { name: "Amies proches", why: "Elles participent volontiers, surtout pour le pagne" },
    ],
    conseils: ["Note chaque promesse le jour même, avec la date", "Partage le point des cotisations aux responsables de la famille chaque semaine", "Remercie en privé chaque personne dès que son don arrive"],
  }),
  roles: () => ({
    roles: [
      { role: "Porte-parole de la famille", profil: "Un oncle respecté, à l'aise pour parler en public", tasks: [{ label: "Rencontrer le porte-parole de l'autre famille", daysBefore: 60 }, { label: "Préparer la liste de la dot avec les aînés", daysBefore: 45 }, { label: "Présenter la famille le jour de la cérémonie", daysBefore: 0 }] },
      { role: "Trésorière des cotisations", profil: "Une tante organisée et de confiance", tasks: [{ label: "Poster l'appel à cotisation dans le groupe familial", daysBefore: 60 }, { label: "Faire le point des cotisations reçues", daysBefore: 14 }, { label: "Payer le solde du traiteur", daysBefore: 3 }] },
      { role: "Responsable du pagne", profil: "Une cousine qui connaît les vendeuses de Dantokpa", tasks: [{ label: "Acheter tout le métrage du pagne", daysBefore: 45 }, { label: "Distribuer le pagne et encaisser les paiements", daysBefore: 30 }] },
      { role: "Accueil des invités", profil: "Deux amies souriantes de la mariée", tasks: [{ label: "Préparer le plan de table", daysBefore: 7 }, { label: "Accueillir et placer les invités", daysBefore: 0 }] },
      { role: "Cuisine et boissons", profil: "Une tante qui a déjà géré de grandes réceptions", tasks: [{ label: "Choisir et réserver le traiteur", daysBefore: 45 }, { label: "Acheter les boissons", daysBefore: 5 }, { label: "Surveiller le service", daysBefore: 0 }] },
    ],
  }),

  /* ----- Tech : chaque texte ne reprend que des chiffres de son propre texte, comme exigé
     par le schéma (honest, ai/schemas.ts) : c'est ce qui rend la maquette valide. ----- */
  skills: (user) => {
    const { poste } = parseTechCtx(user);
    const list = TECH_SKILLS.find(([re]) => re.test(poste ?? ""))?.[1] ?? TECH_SKILLS_DEFAULT;
    return { skills: list.map(([name, weight, why]) => ({ name, weight, why })) };
  },
  questions: (user) => {
    const { raw, poste, entreprise } = parseTechCtx(user);
    const job = poste ?? "ce poste";
    const mine = raw ? `Appuie-toi sur ce que tu as écrit : « ${clip(raw, 120)} ».` : "Choisis un projet ou une expérience de ton parcours.";
    return {
      questions: [
        { kind: "parcours", question: "Parle-moi de toi.", piste: `En une minute : ce que tu fais aujourd'hui, ce qui t'a menée vers ce métier, et pourquoi ${job} est la suite logique. ${mine}` },
        { kind: "parcours", question: `Pourquoi ce poste${entreprise ? ` chez ${entreprise}` : ""} ?`, piste: "Relie une chose précise de l'offre à une chose précise de ton parcours, puis dis ce que tu veux apprendre ici." },
        { kind: "technique", question: `Quelle est la compétence la plus importante pour ${job}, et comment l'as-tu pratiquée ?`, piste: `Nomme la compétence, puis raconte une fois où tu l'as utilisée pour de vrai. ${mine}` },
        { kind: "technique", question: "Raconte une tâche de ce métier que tu as réalisée, du début à la fin.", piste: "La situation, ce que tu as fait toi-même, un choix et sa raison, ce qui a marché." },
        { kind: "comportementale", question: "Raconte une difficulté que tu as surmontée.", piste: "La situation, ce que tu as essayé, ce qui a fini par marcher, ce que tu en as retenu. Choisis un vrai blocage, même petit." },
        { kind: "comportementale", question: "Comment travailles-tu avec une équipe quand vous n'êtes pas d'accord ?", piste: "Un exemple réel : écouter, proposer un test ou un critère commun, accepter la décision. Si tu n'as pas d'exemple en entreprise, un projet d'école ou d'association compte." },
      ],
    };
  },
  exercises: (user) => {
    const { poste } = parseTechCtx(user);
    if (!isTechJob(poste)) return {
      items: [
        { title: "Jeu de rôle", statement: `Demande à une amie de jouer ${poste ? `ton futur interlocuteur comme ${poste.toLowerCase()}` : "un client ou un responsable"} qui n'est pas content, et réponds-lui pendant cinq minutes sans perdre ton calme.`, hint: "Écoute jusqu'au bout, reformule le problème, propose une solution concrète." },
        { title: "Présenter une réalisation", statement: "Choisis une chose que tu as faite dans ton parcours et explique-la en deux minutes : le contexte, ce que tu as fait, ce que ça a donné.", hint: "Chronomètre-toi et recommence jusqu'à tenir dans le temps." },
      ],
    };
    return {
      items: [
        { title: "Lire et corriger du code", statement: `Prends un petit programme que tu as écrit pour ${poste ?? "un projet"} et explique à voix haute ce que fait chaque partie, puis trouve une amélioration.`, hint: "Commence par les noms de variables et les fonctions trop longues." },
        { title: "Résoudre un problème simple", statement: "Écris une fonction qui reçoit une liste de mots et renvoie le mot le plus fréquent, puis explique ton raisonnement.", hint: "Un dictionnaire pour compter, puis un seul parcours pour trouver le maximum." },
      ],
    };
  },
  askBack: () => ({
    questions: [
      "À quoi ressemble une semaine type dans l'équipe ?",
      "Qu'est-ce qui distingue quelqu'un qui réussit vraiment dans ce poste ?",
      "Comment l'équipe accompagne-t-elle une nouvelle personne à son arrivée ?",
      "Quelles sont les prochaines étapes du recrutement ?",
    ],
  }),
  jourj: () => ({
    groups: [
      { group: "La veille", items: ["Relire tes questions à poser", "Préparer ta tenue", "Recharger ton téléphone et ton ordinateur", "Vérifier l'adresse ou le lien de l'entretien"] },
      { group: "Le matin", items: ["Tester micro, caméra et connexion", "Prévoir un partage de connexion si internet coupe", "Relire ta réponse à « Parle-moi de toi »"] },
      { group: "Juste avant", items: ["Un verre d'eau à portée de main", "Un carnet et un stylo", "Couper les notifications"] },
    ],
  }),
  story: (user) => {
    const { raw, title } = parseTechCtx(user);
    const told = raw ? `« ${clip(raw, 300)} »` : "le projet que j'ai décrit";
    return {
      titre: title.slice(0, 60),
      accroche: "Un projet que j'ai mené de l'idée jusqu'à une version qui fonctionne.",
      probleme: `Le point de départ, tel que je l'ai décrit : ${told}`.slice(0, 500),
      role: "J'ai conçu et construit ce projet moi-même, du choix des outils jusqu'à la version en ligne.",
      choix: [
        { decision: "Commencer par une version simple", pourquoi: "Pour avoir vite quelque chose de réel à montrer et à tester." },
        { decision: "Des outils que je maîtrise", pourquoi: "Pour avancer sans me bloquer, et apprendre le reste en chemin." },
      ],
      difficultes: [{ obstacle: "Un blocage technique au milieu du projet", solution: "Je l'ai découpé en petits problèmes, un à la fois, avec de la documentation et de l'aide." }],
      resultats: [],
      apprentissages: ["Découper un gros problème en petites étapes", "Montrer tôt pour recevoir des retours"],
      aCompleter: ["Un chiffre réel : combien de personnes l'ont utilisé ou testé", "Une capture d'écran du projet", "Un retour d'utilisatrice, même court"],
    };
  },
  pitch: (user) => {
    const { raw } = parseTechCtx(user);
    return {
      parts: [
        { label: "Le contexte", script: `Je vais vous parler d'un projet dont je suis fière. ${raw ? `En deux mots : ${clip(raw, 160)}` : "Il est parti d'un besoin concret."}`.slice(0, 600), share: 0.25 },
        { label: "Ce que j'ai fait", script: "Je l'ai construit moi-même, en commençant par une version simple, puis en l'améliorant à partir des retours.", share: 0.35 },
        { label: "La difficulté", script: "Le moment le plus difficile a été un blocage technique, que j'ai résolu en le découpant en petites étapes.", share: 0.2 },
        { label: "Ce que j'en retiens", script: "J'en retiens qu'il faut montrer tôt et avancer par petites étapes, et c'est ce que je veux continuer à faire chez vous.", share: 0.2 },
      ],
    };
  },
  linkedin: (user) => {
    const { raw, title } = parseTechCtx(user);
    return {
      post: `Je suis fière de partager ${title}.\n\n${raw ? clip(raw, 400) : "Un projet que j'ai construit de l'idée jusqu'à une version qui fonctionne."}\n\nCe que j'en retiens : découper un gros problème en petites étapes, et montrer tôt pour recevoir des retours.\n\nEt vous, quel est le projet qui vous a le plus appris ?`,
      hashtags: ["#Portfolio", "#Carrière", "#Bénin"],
    };
  },
  cv: (user) => {
    const { raw, poste } = parseTechCtx(user);
    return {
      titre: (poste ?? "Mon profil").slice(0, 80),
      profil: `Motivée et fiable, je cherche ${poste ? `un poste de ${poste.toLowerCase()}` : "mon prochain poste"} pour mettre à profit ce que j'ai appris et continuer à progresser.`,
      experiences: raw ? [{ poste: poste ?? "Expérience", structure: "", periode: "", missions: [clip(raw, 170)] }] : [],
      formations: [],
      competences: ["Organisation", "Travail en équipe"],
      langues: [{ langue: "Français", niveau: "Courant" }],
      extras: [],
      aCompleter: ["Les dates de chaque expérience et de chaque formation", "Le nom des structures où tu as travaillé", "Les langues que tu parles, avec ton niveau"],
    };
  },
  lettre: (user) => {
    const { raw, poste, entreprise } = parseTechCtx(user);
    const job = poste ? `de ${poste.toLowerCase()}` : "que vous proposez";
    return {
      objet: `Candidature au poste ${job}`.slice(0, 140),
      salutation: "Madame, Monsieur,",
      paragraphes: [
        `Je vous adresse ma candidature pour le poste ${job}${entreprise ? ` au sein de ${entreprise}` : ""}. Ce poste correspond à ce que je sais faire et à ce que je veux apprendre.`,
        raw ? `Mon parcours m'y a préparée : ${clip(raw, 300)} J'en retiens le sens des responsabilités et le goût du travail bien fait.` : "Mon parcours m'a appris le sens des responsabilités et le goût du travail bien fait, que je souhaite mettre au service de votre équipe.",
        "Je souhaite rejoindre une équipe où je pourrai être utile dès les premières semaines, tout en continuant à progresser à vos côtés.",
        "Je serais heureuse de vous présenter ma motivation lors d'un entretien, à la date qui vous conviendra.",
      ],
      formule: "Je vous prie d'agréer, Madame, Monsieur, l'expression de mes salutations distinguées.",
      aCompleter: ["Ce qui t'attire précisément dans cette structure", "Une réalisation concrète de ton parcours, avec un résultat réel si tu en as un"],
    };
  },

  brief: (user) => {
    const isEvent = /anniversaire|f[êe]te|mariage|bapt[êe]me|\bdot\b|soir[ée]e|invit|personne|baby shower|bridal|brunch|d[îi]ner/i.test(user);
    const isMoney = !isEvent && /finance|salaire|marge|rentabilit[ée]|prix de vente|co[ûu]t de revient|fonds d'urgence|[ée]pargn|budget (mensuel|perso|foyer)|g[ée]rer mon argent/i.test(user);
    const isTech = /entretien|[ée]tude de cas|case study|portfolio|recrut|d[ée]velopp|stage en (dev|data|tech)|\bcv\b|lettre de motivation|candidature|emploi/i.test(user);
    const isBrand = /marq|logo|boutique|maraque|collection|gamme/i.test(user);
    const isBeauty = /peau|routine|maquillage|ongles|cheveux/i.test(user);
    const studio = isMoney ? "money" : isTech ? "tech" : isBrand ? "brand" : isBeauty ? "beauty" : "event";
    const type = studio === "money" ? (/business|rentab|marge|vente|commerce/i.test(user) ? "business" : /epargne|urgence|econom|challenge|fonds/i.test(user) ? "savings" : "budget")
      : studio === "tech" ? (/\bcv\b|lettre de motivation|candidature/i.test(user) ? "candidature" : /[ée]tude de cas|case study|portfolio|mon projet/i.test(user) ? "etude-de-cas" : "entretien")
      : studio === "brand" ? detectBrandCategory(user) : studio === "event" ? detectEventType(user) : "routine";
    return {
      studio, type,
      title: studio === "money" ? (type === "business" ? "Rentabilité de mon activité" : type === "savings" ? "Mon objectif d'épargne" : "Mon budget mensuel") : studio === "brand" ? "Ma marque" : "Mon projet",
      guests: Number(user.match(/(\d{1,3})\s*(personnes|invit|filles|amies)/i)?.[1] ?? 15),
      budget: Number((user.match(/(\d[\d\s.]{2,})\s*(f\s?cfa|fcfa|xof)/i)?.[1] ?? "150000").replace(/[\s.]/g, "")),
      currency: "XOF",
      palette: /argent/i.test(user) ? "rose-argent" : /sauge|vert/i.test(user) ? "sauge" : /lavande|violet/i.test(user) ? "lavande" : /bordeaux|rouge|vin/i.test(user) ? "bordeaux" : "rose-or",
      vibe: /festi|danse|fun/i.test(user) ? "Festif" : /cosy|intime|calme/i.test(user) ? "Cosy et intime" : /boh[èe]me|nature/i.test(user) ? "Bohème" : "Élégant",
      date: null, time: null, place: null,
      missing: ["date", "lieu"],
    };
  },
  theme: (user) => {
    const { raw, type, vibe } = parseCtx(user);
    const t = detectEventType(`${type} ${raw}`);
    const name = pick(THEME_NAMES[t] ?? THEME_NAMES.other!, raw);
    const vibeFeminine: Record<string, string> = { "Élégant": "élégante", "Festif": "festive", "Bohème": "bohème", "Cosy et intime": "cosy et intime" };
    const vibeAdj = vibeFeminine[vibe] ?? "soignée";
    return {
      name,
      concept: `Une réception ${vibeAdj}, pensée pour ce que tu as décrit : "${raw.slice(0, 140)}". Une table centrale comme point focal, une lumière basse et chaude, et une déco qui reste cohérente du début à la fin.`,
      dress: dressFor(vibe),
      lighting: "Guirlandes chaudes et une vingtaine de bougies chauffe-plat",
      focal: t === "baby" ? "Un mur de ballons pastel derrière la table à langer symbolique" : t === "brunch" ? "Une table longue dressée près de la lumière naturelle" : "Un mur photo derrière la table du gâteau",
    };
  },
  budgetSplit: (user) => {
    const { raw, type } = parseCtx(user);
    const t = detectEventType(`${type} ${raw}`);
    const lines = BUDGET_SPLITS[t] ?? BUDGET_SPLITS.other!;
    return { lines: lines.map(([cat, share, why]) => ({ cat, share, why })) };
  },
  playlist: () => ({
    blocks: [
      { moment: "Accueil", mood: "Doux et chaleureux, on se salue et on discute", artists: ["Angélique Kidjo", "Zeynab", "Asa"] },
      { moment: "Repas", mood: "En fond, pour parler sans crier", artists: ["Kassav'", "Fally Ipupa", "Sessimè"] },
      { moment: "Gâteau et discours", mood: "Un moment qui monte doucement", artists: ["Sinach", "Dena Mwana"] },
      { moment: "Danse", mood: "Énergie haute, tout le monde sur la piste", artists: ["Burna Boy", "DJ Arafat", "Fanicko", "Wizkid"] },
    ],
  }),
  schedule: () => ({
    steps: [
      { offsetMin: 0, label: "Arrivée des invitées, cocktail" },
      { offsetMin: 40, label: "Photos de groupe" },
      { offsetMin: 75, label: "Repas" },
      { offsetMin: 135, label: "Jeux et activités" },
      { offsetMin: 180, label: "Gâteau et discours" },
      { offsetMin: 210, label: "Musique et danse" },
      { offsetMin: 300, label: "Fin, remise des sacs cadeaux" },
    ],
  }),
  checklist: () => ({
    groups: [
      { group: "3 semaines avant", items: ["Fixer la liste des invitées", "Envoyer le lien d'invitation", "Réserver le lieu"] },
      { group: "1 semaine avant", items: ["Commander le gâteau", "Relancer les sans-réponse", "Acheter la décoration"] },
      { group: "La veille", items: ["Courses boissons", "Préparer les sacs cadeaux", "Charger l'appareil photo"] },
      { group: "Le jour J", items: ["Installer la décoration", "Dresser la table", "Se préparer deux heures avant"] },
    ],
  }),
  messages: (user) => {
    const { vibe } = parseCtx(user);
    const warm = /cosy|intime/i.test(vibe);
    return {
      whatsapp: warm
        ? "Coucou toi.\n\nJ'aimerais beaucoup t'avoir à mes côtés pour ce moment, juste entre nous. Tout est sur le lien, réponds-moi directement dessus."
        : "Coucou.\n\nJe t'invite à mon événement ! Tout est sur le lien, réponds-moi directement dessus.",
      reminder: "Petit rappel, c'est après-demain. Pense au dress code, à très vite !",
      caption: "Une table, plein d'invitées, beaucoup trop de bougies. Merci d'être venues.",
      thanks: "Merci d'être venue. Les photos arrivent très vite.",
    };
  },
  shopping: (user, schema) => {
    const eventShape = {
      groups: [
        { group: "Décoration", items: [
          { label: "ballons", perGuest: 1.5, fixed: null },
          { label: "bougies chauffe-plat", perGuest: 1.5, fixed: null },
          { label: "nappe", perGuest: null, fixed: 2 },
          { label: "bouquet de fleurs", perGuest: null, fixed: 3 },
        ] },
        { group: "Table", items: [
          { label: "assiettes", perGuest: 1, fixed: null },
          { label: "verres", perGuest: 1.2, fixed: null },
          { label: "couverts", perGuest: 1, fixed: null },
        ] },
        { group: "Boissons", items: [
          { label: "bouteilles d'eau", perGuest: 0.6, fixed: null },
          { label: "jus de bissap", perGuest: 0.4, fixed: null },
          { label: "sac de glaçons", perGuest: null, fixed: 2 },
        ] },
      ],
    };
    if (schema.safeParse(eventShape).success) return eventShape;
    // Sinon, forme du studio Beauty : des itemIds choisis dans l'enum réel du schéma reçu
    // (jamais des id codés en dur, qui deviendraient invalides dès que le catalogue change).
    // Sensible au budget comme le vrai modèle doit l'être (prompt shopping : "en restant dans
    // le budget annoncé") : les articles les moins chers d'abord, et on s'arrête dès que le
    // budget est dépassé, sans descendre sous le minimum du schéma (2 par groupe). Avant, un
    // choix fixe de 2-3 id par groupe faisait dépasser le garde-fou "total ≤ 3x budget"
    // (evals/guardrails.ts) sur un focus aux produits chers (maquillage) et petit budget.
    // Les id reçus sont déjà filtrés côté serveur sur les seules catégories choisies au
    // Focus (voir orchestrator.ts, beautyCandidates()) : pour un focus "dents" seul, ce sont
    // uniquement des produits dentaires. Des noms de groupe comme "Soin"/"Maquillage" ne
    // seraient donc pas juste décoratifs mais activement trompeurs (une brosse à dents
    // rangée sous "Maquillage"), d'où des intitulés neutres ici plutôt que liés à une
    // catégorie beauté précise.
    const budget = Number(user.match(/^Budget total\s*:\s*(\d+)\s*FCFA/m)?.[1] ?? "0") || Infinity;
    const price = (id: string) => { const c = BEAUTY_CATALOG.find((x) => x.id === id); return c ? (c.priceMinFcfa + c.priceMaxFcfa) / 2 : 0; };
    const byPrice = enumValuesAt(schema, ["groups", "itemIds"]).sort((a, b) => price(a) - price(b));
    if (byPrice.length < 2) return null; // laisse fabricate() générique prendre le relais
    let spent = 0;
    const ids = byPrice.filter((id, i) => { const keep = i < 4 || spent + price(id) <= budget; if (keep) spent += price(id); return keep; });
    // En dessous de 4 candidats, buildBeautyShoppingSchema n'accepte plus qu'un seul groupe
    // (voir son commentaire) : deux groupes obligeraient à répéter un article, ce qui donnait
    // visuellement deux fois "Essentiels" et "Compléments" identiques sur un focus étroit.
    if (ids.length < 4) return { groups: [{ group: "Essentiels", itemIds: ids.slice(0, Math.min(6, ids.length)) }] };
    const groupA = ids.slice(0, Math.min(3, Math.max(2, Math.floor(ids.length / 2))));
    const rest = ids.slice(groupA.length);
    const groupB = rest.length >= 2 ? rest.slice(0, 3) : groupA;
    return {
      groups: [
        { group: "Essentiels", itemIds: groupA },
        { group: "Compléments", itemIds: groupB },
      ],
    };
  },
  strategy: (user) => {
    const { raw, type, styleDNA } = parseCtx(user);
    const catId = detectBrandCategory(`${type} ${raw}`);
    const cat = BRAND_LABEL[catId] ?? "produits";
    const isFood = catId === "food";
    const cible = isFood
      ? "Amateurs de street-food, gourmands, étudiants et jeunes actifs à la recherche de snacks savoureux et rapides à Cotonou."
      : `Clients attentifs à la qualité et au design${styleDNA ? `, appréciant le style ${styleDNA}` : ""}, recherchant des produits soignés.`;
    const positionnement = isFood
      ? `Une marque gourmande de ${cat} alliant saveur, générosité et fraîcheur locale, à partir de : "${clip(raw, 120)}"`
      : `Une marque de ${cat} soignée et singulière, pensée pour se démarquer, à partir de : "${clip(raw, 120)}"`;
    return {
      positionnement,
      cible,
      promesse: isFood ? "Des ingrédients soigneusement préparés, des recettes savoureuses et un service rapide." : "Des pièces soignées, produites en petite série, à un prix qui reste atteignable.",
      differenciation: isFood ? "L'originalité des recettes et la qualité d'exécution face aux snacks standardisés." : "Le niveau de finition et la cohérence visuelle, là où les concurrents locaux vendent sans identité.",
      valeurs: styleDNA ? [styleDNA, "Qualité", "Authenticité"] : ["Soin du détail", "Petite série", "Prix honnête"],
      personnalite: styleDNA ? [styleDNA, "Audacieuse", "Chaleureuse"] : ["Douce", "Sûre d'elle", "Créative"],
    };
  },
  names: (user) => {
    const { raw, type } = parseCtx(user);
    const cat = detectBrandCategory(`${type} ${raw}`);
    const pool = BRAND_NAMES[cat] ?? BRAND_NAMES.bijoux!;
    return {
      names: pool.map(([name, why]) => ({ name, why })),
      taglines: cat === "food"
        ? ["Le goût qui fait l'unanimité.", "Croustillant, savoureux, généreux.", "La pause gourmande par excellence."]
        : ["Le beau, à ta portée.", "Pensé pour celles qui remarquent les détails.", "Petite série, grande attention."],
    };
  },
  visual: (user) => {
    const { raw, type, styleDNA } = parseCtx(user);
    const cat = detectBrandCategory(`${type} ${raw}`);
    const palette = /argent/i.test(raw) ? "rose-argent" : /sauge|vert/i.test(raw) ? "sauge" : /lavande|violet/i.test(raw) ? "lavande" : /bordeaux|vin/i.test(raw) ? "bordeaux" : styleDNA === "Minimal" ? "sauge" : styleDNA === "Coloré" ? "bordeaux" : "rose-or";
    const logo = cat === "mode" || cat === "digital" ? "wordmark" : cat === "bijoux" || cat === "beaute" ? "monogramme" : "embleme";
    const direction = styleDNA
      ? `Ambiance ${styleDNA} affirmée, composition soignée, lumière naturelle et mise en valeur des textures.`
      : "Fonds crème, lumière naturelle rasante, gros plans sur la matière, jamais de fond blanc pur.";
    return {
      palette, logo,
      typo: ["Fraunces pour les titres, un serif doux et contemporain", "Instrument Sans pour les textes, neutre et lisible"],
      direction,
    };
  },
  products: (user) => {
    const { raw, type } = parseCtx(user);
    const cat = detectBrandCategory(`${type} ${raw}`);
    const pool = BRAND_PRODUCTS[cat] ?? BRAND_PRODUCTS.bijoux!;
    return { products: pool.map(([name, price]) => ({ name, price, note: cat === "food" ? "Formule phare de la carte" : "Pièce phare de la première collection" })) };
  },
  packaging: (user) => {
    const { raw, type } = parseCtx(user);
    const isFood = detectBrandCategory(`${type} ${raw}`) === "food";
    if (isFood) {
      return {
        items: [
          { name: "Sachet kraft hermétique", detail: "Sachet alimentaire refermable, intérieur résistant aux matières grasses" },
          { name: "Étiquette scellée", detail: "Autocollant rond avec logo, parfum et date de préparation" },
          { name: "Serviette brandée", detail: "Serviette en papier kraft avec mot de remerciement et contact WhatsApp" },
        ],
        unboxing: ["Étiquette de sécurité à rompre", "Odeur gourmande à l'ouverture", "Portion prête à déguster directement"],
      };
    }
    return {
      items: [
        { name: "Boîte", detail: "Carton kraft teinté, fermeture aimantée, intérieur imprimé" },
        { name: "Pochette", detail: "Coton lavé écru, nom brodé au fil doré" },
        { name: "Carte", detail: "Format carte postale, message manuscrit imprimé" },
        { name: "Sceau", detail: "Autocollant rond avec le monogramme" },
      ],
      unboxing: ["Sceau à décoller", "Papier de soie plié", "Carte de remerciement", "Pochette avec la pièce", "Petit échantillon surprise"],
    };
  },
  social: (user) => {
    const { raw, type } = parseCtx(user);
    const cat = BRAND_LABEL[detectBrandCategory(`${type} ${raw}`)] ?? "produits";
    return {
      bio: `${cat.charAt(0).toUpperCase() + cat.slice(1)} en petite série\nCotonou, livraison Bénin et international\nCommande par WhatsApp`,
      captions: [
        "La première pièce de la collection. Trois semaines de travail pour arriver à cette finition.",
        "Pourquoi la petite série ? Parce que je préfère quinze pièces bien faites à cent pièces moyennes.",
        "Nouvelle arrivée en boutique. Dites-moi en commentaire laquelle vous choisiriez.",
      ],
      calendar: [
        { day: "Lundi", idea: "Photo produit sur fond crème" }, { day: "Mercredi", idea: "Coulisses de fabrication" },
        { day: "Vendredi", idea: "Portée par une cliente" }, { day: "Samedi", idea: "Question en story" },
        { day: "Dimanche", idea: "Citation ou ambiance" },
      ],
    };
  },
  launch: () => ({
    groups: [
      { group: "Semaine 1 : poser les bases", items: ["Choisir le nom définitif", "Réserver le compte Instagram", "Écrire la bio", "Définir les prix"] },
      { group: "Semaine 2 : produire", items: ["Finaliser les premières pièces", "Commander le packaging", "Préparer les cartes de remerciement"] },
      { group: "Semaine 3 : contenu", items: ["Séance photo produit", "Écrire les légendes", "Programmer les publications"] },
      { group: "Semaine 4 : lancer", items: ["Publier le compte à rebours", "Ouvrir les commandes", "Relancer les personnes intéressées"] },
    ],
  }),
  profile: (user, schema) => {
    const { raw } = parseCtx(user);
    // Si peau/cheveux sont connus (choix explicite du wizard), le schéma reçu porte un
    // ZodLiteral plutôt qu'un enum ouvert : la maquette doit renvoyer exactement cette
    // valeur, jamais sa propre déduction, même pattern que enumValuesAt pour shopping.
    const shape = (schema as any)?._def?.typeName === "ZodObject" ? (schema as any)._def.shape() : {};
    const literalOf = (field: any) => (field?._def?.typeName === "ZodLiteral" ? field._def.value : null);
    const peau = literalOf(shape.peau) ?? (/grasse|brillan/i.test(raw) ? "Mixte à grasse" : /s[èe]che|tiraill/i.test(raw) ? "Sèche" : /sensible|rougeur/i.test(raw) ? "Sensible" : "Mixte");
    const cheveux = literalOf(shape.cheveux) ?? (/cr[ée]pus|afro/i.test(raw) ? "Crépus" : /boucl/i.test(raw) ? "Bouclés" : /ondul/i.test(raw) ? "Ondulés" : /raide|lisse/i.test(raw) ? "Raides" : "Bouclés");
    const style = /naturel|discret|nude/i.test(raw) ? "Naturel" : /glam|glow|marqu/i.test(raw) ? "Soft glam" : "Naturel lumineux";
    // La ligne "Catégories choisies..." (voir orchestrator.ts, beautyCtx()) porte le focus
    // réel choisi au wizard. Si "peau" n'en fait pas partie, les objectifs par défaut ne
    // doivent pas parler de teint : ce serait exactement le bug qu'on corrige (un focus
    // "dents" ne doit jamais produire des objectifs de peau par défaut).
    const focusList = focusListOf(user);
    const hasPeauFocus = !focusList || /\bpeau\b/i.test(focusList);
    let objectifs: string[];
    if (hasPeauFocus) {
      objectifs = /tache|hyperpigment/i.test(raw) ? ["Uniformiser le teint", "Hydrater"] : /bouton|acn[ée]/i.test(raw) ? ["Calmer les imperfections", "Hydrater sans graisser"] : ["Peau nette et hydratée", "Teint lumineux"];
    } else {
      const picked = focusIdsOf(focusList).flatMap((id) => FOCUS_OBJECTIFS[id]!);
      objectifs = picked.length ? picked.slice(0, 4) : ["Routine simple", "Prendre soin de moi"];
    }
    return { peau, cheveux, objectifs, style };
  },
  routine: () => ({
    matin: [
      { step: "Nettoyant doux", why: "Sans savon, pour ne pas décaper la peau au réveil", adviceIds: [] },
      { step: "Sérum vitamine C", why: "Éclat et uniformité du teint, à appliquer sur peau sèche", adviceIds: [] },
      { step: "Hydratant léger", why: "Gel-crème pour une peau mixte, crème riche si tiraillements", adviceIds: [] },
      { step: "Écran solaire SPF 50", why: "L'étape la plus importante, y compris à l'intérieur", adviceIds: [] },
    ],
    soir: [
      { step: "Démaquillage à l'huile", why: "Fait fondre maquillage et écran solaire", adviceIds: [] },
      { step: "Nettoyant doux", why: "Deuxième nettoyage, court", adviceIds: [] },
      { step: "Traitement ciblé", why: "Un actif à la fois, deux à trois soirs par semaine au début", adviceIds: [] },
      { step: "Hydratant", why: "Plus riche que le matin", adviceIds: [] },
    ],
  }),
  looks: (user) => {
    const { raw } = parseCtx(user);
    const style = /glam|glow|marqu/i.test(raw) ? "Soft glam" : /soir[ée]e|anniversaire|marqu/i.test(raw) ? "Soirée marquée" : "Everyday";
    const looks = [...BEAUTY_LOOKS].sort((a, b) => (a.name === style ? -1 : b.name === style ? 1 : 0));
    // Ligne posée par beautyCtx() (orchestrator.ts) quand l'utilisatrice a décrit son envie :
    // le premier concept la reprend mot pour mot, comme le vrai modèle doit le faire.
    const wish = user.match(/^Nail art voulu par l'utilisatrice, dans ses mots : « (.+) »\.$/m)?.[1]?.trim() ?? null;
    const shape = user.match(/^Ongles de l'utilisatrice : (.+)\.$/m)?.[1]?.trim() ?? "ongles courts et naturels";
    const nails = [
      { name: "Nude nacré", desc: `Base nude rosée sur ${shape}, un fin liseré doré au bord libre, finition nacrée.` },
      { name: "Sauge minimal", desc: `Base crème sur ${shape}, une seule touche vert sauge sur l'annulaire, finition brillante.` },
      { name: "Bord de lune", desc: `Base transparente sur ${shape}, un croissant blanc à la base de chaque ongle, finition mate.` },
    ];
    if (wish) {
      // name.max(30) dans LooksSchema : on coupe sur un mot entier, jamais au milieu d'un
      // ("un style soleil, doré et lumin"), et on retire les mots-outils de tête pour que
      // le nom soit un vrai titre. Le modèle réel écrit ce nom lui-même, c'est la maquette
      // qui doit se débrouiller avec la phrase brute.
      const words = wish.replace(/^(un|une|des|du|le|la|les)\s+/i, "").replace(/^style\s+/i, "").split(" ");
      let name = "";
      for (const w of words) { const next = name ? `${name} ${w}` : w; if (next.length > 30) break; name = next; }
      name = (name || words[0]!.slice(0, 30)).replace(/[,;:.]$/, "");
      nails.unshift({ name: name.charAt(0).toUpperCase() + name.slice(1), desc: `${wish.charAt(0).toUpperCase() + wish.slice(1)} : réalisé tel quel sur ${shape}, base chaude, détail peint à la main, finition brillante.`.slice(0, 220) });
    }
    return {
      looks,
      hair: ["Brushing lisse avec une raie au milieu", "Tresses collées terminées en boucles", "Chignon bas avec deux mèches libres", "Wash and go défini au gel léger"],
      nails,
    };
  },
  getready: (user) => {
    const focusList = focusListOf(user);
    const ids = focusIdsOf(focusList);
    if (!focusList || /\bpeau\b/i.test(focusList)) ids.push("peau");
    const byDay: Record<string, string[]> = {};
    for (const id of ids.length ? ids : ["peau"]) {
      for (const [day, items] of FOCUS_GETREADY[id]!) (byDay[day] ??= []).push(...items);
    }
    // items.max(8) dans buildGetReadySchema : un focus qui combine beaucoup de catégories
    // peut dépasser 8 sur un même jour, d'où le plafond explicite.
    const groups = GETREADY_DAY_ORDER.filter((d) => byDay[d]?.length).map((group) => ({ group, items: byDay[group]!.slice(0, 8), adviceIds: [] as string[] }));
    return { groups };
  },
  hairCare: () => ({
    daily: [{ step: "Hydrater les longueurs", why: "Un geste rapide qui évite la sécheresse entre deux lavages", adviceIds: [] }],
    weekly: [
      { step: "Masque hydratant", why: "Un soin plus riche une fois par semaine", adviceIds: [] },
      { step: "Bain d'huile", why: "Nourrit le cuir chevelu et les longueurs", adviceIds: [] },
    ],
    washDay: [
      { step: "Démêler avant shampoing", why: "Limite la casse pendant le lavage", adviceIds: [] },
      { step: "Shampoing doux", why: "Nettoie sans agresser le cuir chevelu", adviceIds: [] },
      { step: "Après-shampoing", why: "Referme la fibre et facilite le démêlage", adviceIds: [] },
    ],
  }),
  // lipsCare.daily et oralCare.matin/soir sont bornés par routineStepBounds(tempsMatin/Soir)
  // (voir orchestrator.ts), dont le plancher par défaut ("je ne sais pas", le choix le plus
  // fréquent) est de 3 étapes : en dessous, schema.safeParse() rejette cette maquette figée et
  // mockGenerate() retombe sur fabricate() (texte "(maquette)" générique) plutôt que sur ce
  // contenu écrit à la main. 3 étapes couvre ce cas par défaut ainsi que "10 min"/"15 min" ;
  // seul un choix explicite "5 min" (max 3, borne encore plus stricte) ou "30 min et plus"
  // (min 4) peut encore retomber sur fabricate(), ce qu'aucun compte fixe ne peut éviter pour
  // toutes les durées à la fois (voir routineStepBounds : les bornes se recoupent).
  lipsCare: () => ({
    daily: [
      { step: "Baume hydratant le matin", why: "Répété plusieurs fois par jour, surtout par temps sec", adviceIds: [] },
      { step: "Baume avant le coucher", why: "Un geste plus riche pour la nuit", adviceIds: [] },
      { step: "Hydratation dès que ça tiraille", why: "Ne pas attendre que les lèvres soient déjà sèches", adviceIds: [] },
    ],
    weekly: [{ step: "Gommage doux aux lèvres", why: "Élimine les peaux mortes sans agresser", adviceIds: [] }],
  }),
  oralCare: () => ({
    matin: [
      { step: "Brossage deux minutes", why: "La base d'une bonne hygiène bucco-dentaire", adviceIds: [] },
      { step: "Fil dentaire", why: "Retire ce que la brosse ne touche pas", adviceIds: [] },
      { step: "Bain de bouche", why: "Complète le brossage sur les zones difficiles d'accès", adviceIds: [] },
    ],
    soir: [
      { step: "Brossage deux minutes", why: "Indispensable avant le coucher", adviceIds: [] },
      { step: "Fil dentaire", why: "Complète le brossage du soir", adviceIds: [] },
      { step: "Nettoyage de la langue", why: "Réduit les bactéries responsables de la mauvaise haleine", adviceIds: [] },
    ],
  }),
  bodyCare: (_user, schema) => {
    const ids = enumValuesAt(schema, ["daily", "itemIds"]);
    return {
      daily: [
        { step: "Douche", why: "Eau tiède plutôt que chaude, moins agressive pour la peau", adviceIds: [], itemIds: [] },
        { step: "Lait ou crème corps", why: "Appliqué juste après la douche, sur peau encore humide", adviceIds: [], itemIds: ids.slice(0, 1) },
      ],
      weekly: [
        { step: "Soin mains et pieds", why: "Un moment dédié une fois par semaine", adviceIds: [], itemIds: [] },
      ],
    };
  },
  selfCare: () => ({
    rituals: [
      { step: "Bain ou douche prolongée avec un soin", why: "Un moment de pause dédié rien qu'à toi", adviceIds: [] },
      { step: "Moment sans écran", why: "Vingt minutes de lecture ou de musique, sans notifications", adviceIds: [] },
    ],
  }),
  assistant: (user) => {
    // La demande réelle est la dernière chaîne entre guillemets, après le contexte du projet.
    const demand = user.match(/Demande de l'utilisatrice\s*:\s*"([^"]*)"/)?.[1] ?? user;
    const money = demand.match(/(\d[\d\s.]{3,})/);
    if (money) return { reply: "Budget mis à jour, catégories recalculées.", focus: "logistique", ops: [{ op: "setBudget", value: Number(money[1]!.replace(/[\s.]/g, "")) }] };
    if (/sauge|lavande|bordeaux|argent/i.test(demand)) {
      const pal = /sauge/i.test(demand) ? "sauge" : /lavande/i.test(demand) ? "lavande" : /bordeaux/i.test(demand) ? "bordeaux" : "rose-argent";
      return { reply: `Palette passée en ${pal}.`, focus: "vision", ops: [{ op: "setPalette", value: pal }] };
    }
    return { reply: "Je peux changer le budget, la palette, le nombre d'invitées ou l'invitation.", focus: null, ops: [] };
  },
  budgetPlan: () => ({
    revenuEstime: 150000,
    partBesoins: 0.5,
    partEnvies: 0.3,
    partEpargne: 0.2,
    postes: [
      { categorie: "besoins", label: "Loyer & charges de maison", montant: 45000, part: 0.30, conseil: "Priorité absolue en tout début de mois." },
      { categorie: "besoins", label: "Courses & nourriture du marché", montant: 20000, part: 0.13, conseil: "Planifier ses achats au marché une fois par semaine." },
      { categorie: "besoins", label: "Transport & déplacements (Zem/Taxi)", montant: 10000, part: 0.07, conseil: "Garder une réserve dédiée sur MoMo." },
      { categorie: "envies", label: "Sorties & pauses plaisir", montant: 25000, part: 0.17, conseil: "Se faire plaisir sans dépasser l'enveloppe allouée." },
      { categorie: "envies", label: "Shopping personnel & beauté", montant: 20000, part: 0.13, conseil: "Espacer les achats coup de cœur." },
      { categorie: "epargne", label: "Fonds de sécurité & urgences", montant: 20000, part: 0.13, conseil: "À mettre de côté dès réception des revenus." },
      { categorie: "epargne", label: "Projet futur & investissement", montant: 10000, part: 0.07, conseil: "Faire fructifier régulièrement." },
    ],
    enveloppes: [
      { nom: "Charges fixes & factures", canal: "MoMo / Mobile Money", plafondMensuel: 55000, frequence: "Début de mois" },
      { nom: "Courses du marché & quotidien", canal: "Cash / Espèces", plafondMensuel: 30000, frequence: "Hebdomadaire" },
      { nom: "Plaisirs & imprévus légers", canal: "MoMo / Mobile Money", plafondMensuel: 35000, frequence: "Au fil de l'eau" },
      { nom: "Épargne intouchable", canal: "Compte bancaire / Épargne", plafondMensuel: 30000, frequence: "Virement immédiat" },
    ],
    conseilsOptimisation: [
      "Paye-toi en premier : isole les 20% d'épargne dès que l'argent arrive sur ton compte.",
      "Sépare le MoMo de dépenses courantes de ton numéro ou compte de réserve.",
      "Fais la liste de courses avant d'aller au grand marché pour éviter les achats d'impulsion.",
    ],
  }),
  businessPlan: () => ({
    activite: "Commerce & Vente",
    produitOuPrestation: "Pack Produit Vedette",
    coutRevientUnitaire: 3500,
    prixVenteConseille: 7500,
    margeUnitaireFcfa: 4000,
    tauxMargePourcent: 53.3,
    chargesFixesEstimees: 40000,
    pointMortUnitesParMois: 10,
    chiffreAffairesSeuil: 75000,
    postesDeCouts: [
      { element: "Achat matières / produit brut", montant: 2500, type: "variable" },
      { element: "Emballage & sac kraft soigné", montant: 500, type: "variable" },
      { element: "Frais de livraison moyenne", montant: 500, type: "variable" },
      { element: "Forfait internet & visibilité WhatsApp/Insta", montant: 15000, type: "fixe" },
      { element: "Transport professionnel", montant: 25000, type: "fixe" },
    ],
    leviersRentabilite: [
      "Propose un pack de 2 ou 3 articles avec une remise légère pour doubler le panier moyen.",
      "Négocie le coût unitaire des emballages en achetant en lot de 50 ou 100.",
      "Fais payer les frais de livraison aux clientes plutôt que de les déduire de ta marge.",
    ],
  }),
  savingsPlan: () => ({
    objectif: "Constitution d'un coussin de sécurité",
    montantCible: 200000,
    dureeMois: 4,
    effortMensuel: 50000,
    coussinSecuriteConseille: 250000,
    challenge: [
      { etape: "Mois 1 - Lancement", montantPeriode: 50000, totalCumule: 50000, victoire: "Bravo ! Le premier quart de ton objectif est sécurisé !" },
      { etape: "Mois 2 - Constance", montantPeriode: 50000, totalCumule: 100000, victoire: "La barre des 100 000 FCFA est franchie !" },
      { etape: "Mois 3 - Accélération", montantPeriode: 50000, totalCumule: 150000, victoire: "Plus que 50 000 FCFA, tu as fait le plus dur !" },
      { etape: "Mois 4 - Victoire", montantPeriode: 50000, totalCumule: 200000, victoire: "Objectif atteint ! Tu as ton fonds de sécurité prêt !" },
    ],
    reglesAntiDepenses: [
      "Applique la règle des 48 heures : si tu veux un article non prévu, attends 2 jours complets.",
      "Active le masquage de solde sur ton application pour ne pas être tentée de dépenser.",
      "Célèbre chaque fin de mois réussie avec un petit plaisir gratuit ou à petit budget.",
    ],
  }),
};

export async function mockGenerate<T extends z.ZodTypeAny>(module: string, schema: T, user: string): Promise<z.infer<T>> {
  await new Promise((r) => setTimeout(r, 15));
  const override = OVERRIDES[module];
  if (override) {
    const parsed = schema.safeParse(override(user, schema));
    if (parsed.success) return parsed.data;
  }
  return schema.parse(fabricate(schema));
}
