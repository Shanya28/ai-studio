import { z } from "zod";

/**
 * Fournisseur factice. Il fabrique une valeur conforme au schéma, donc l'application
 * entière tourne sans clé API : développement hors ligne, tests déterministes, démos.
 * Il ne prétend pas être intelligent, seulement valide.
 */

const PHRASE =
  "Une marque soignée, portée par une palette douce, des matières naturelles et une lumière chaude. ";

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
  const styleDNA = user.match(/Direction créative \(Style personnel choisi par l'utilisatrice\)\s*:\s*([^.\n]+)/)?.[1]?.trim()
    ?? user.match(/Style personnel choisi par l'utilisatrice\s*:\s*([^.\n]+)/)?.[1]?.trim() ?? "";
  return { raw, type, styleDNA };
}

const BRAND_CATEGORY_KEYWORDS: [string, RegExp][] = [
  ["food", /nourri|aliment|p[âa]tisserie|g[âa]teau|traiteur|cuisine|cookie|food|repas|snack|restau|boisson|jus|plat|manger|chocolat|boulangerie|glace|d[ée]jeuner|d[îi]ner|brunch|saveur|gourmand|popcorn|poulet|viande|grignot|street.?food/i],
  ["mode", /\bmode\b|v[êe]tement|chaussure|sandale|sneaker|talon|botte|robe|foulard|tote bag|\bsacs?\b|couture|textile|accessoire|pr[êe]t-[àa]-porter/i],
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

const BRAND_LABEL: Record<string, string> = { bijoux: "bijoux", mode: "mode", beaute: "beauté", food: "nourriture et gourmandises", deco: "déco", digital: "digital" };
const BRAND_NAMES: Record<string, [string, string][]> = {
  bijoux: [["Lunora", "Lune et aura, pour un bijou qui capte la lumière"], ["Fleur d'Éclat", "Direct, évoque les fleurs et la brillance"], ["Selva", "Court, mémorisable, sonne bien à l'oral"]],
  mode: [["Maison Noor", "Noor veut dire lumière, registre couture"], ["Ivoire & Co", "Matière et couleur, facile à retenir"], ["Lisière", "Un mot rare et élégant"]],
  beaute: [["Peau de Lune", "Poétique, mémorable, très visuel"], ["Rosée", "Un seul mot, évoque la fraîcheur du soin"], ["Baume & Or", "Le produit et la valeur dans le même nom"]],
  food: [["Sucre Doux", "Chaleureux, se retient tout de suite"], ["Maison Mielle", "Sonne artisanal et premium"], ["La Part Belle", "Expression connue, ton généreux"]],
  deco: [["Cire & Sable", "Les matières, très sensoriel"], ["Foyer", "Un mot, chaleureux, large"], ["Ambre Maison", "Évoque l'odeur et l'intérieur"]],
  digital: [["Studio Halo", "Moderne, sonne agence"], ["Claire & Co", "Humain, accessible"], ["Onde", "Court et moderne"]],
};
const BRAND_PRODUCTS: Record<string, [string, number][]> = {
  bijoux: [["Collier Étoile", 18000], ["Boucles Pétale", 12500], ["Bague Fine", 9500], ["Bracelet Jonc", 15000]],
  mode: [["Sandales en cuir", 18500], ["Mules à talon", 24000], ["Robe midi", 35000], ["Tote bag brodé", 12000]],
  beaute: [["Huile visage", 14000], ["Baume lèvres", 4500], ["Gommage sucre", 9500], ["Brume parfumée", 11000]],
  food: [["Layer cake 12 parts", 25000], ["Boîte de 9 douceurs", 12000], ["Box déjeuner gourmand", 15000], ["Plateau dégustation", 30000]],
  deco: [["Bougie 180 g", 12000], ["Photophore", 8000], ["Diffuseur", 18000], ["Coffret trois bougies", 30000]],
  digital: [["Pack contenu mensuel", 75000], ["Audit de compte", 25000], ["Séance photo produit", 60000], ["Formation express", 15000]],
};

function clip(text: string, n: number): string {
  if (text.length <= n) return text;
  return text.slice(0, n).replace(/\s+\S*$/, "").replace(/[\d\s.,]+$/, "").trim() + "…";
}

const COLOR_WORDS: [string, RegExp][] = [
  ["rose-argent", /argent/i], ["sauge", /sauge|vert/i], ["lavande", /lavande|violet/i], ["bordeaux", /bordeaux|rouge|vin\b/i],
];
const paletteOf = (text: string) => COLOR_WORDS.find(([, re]) => re.test(text))?.[0];

const OVERRIDES: Record<string, (user: string) => unknown> = {
  brief: (user) => ({
    type: detectBrandCategory(user),
    title: "Ma marque",
    palette: paletteOf(user) ?? "rose-or",
    vibe: /fun|color|festi/i.test(user) ? "Coloré" : /boh[èe]me|nature/i.test(user) ? "Bohème" : "Élégant",
    place: /cotonou/i.test(user) ? "Cotonou" : null,
    missing: ["ville"],
  }),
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
      { group: "Semaine 1 : poser les bases", items: ["Créer le compte Instagram", "Coller la bio et le lien de la boutique", "Acheter de quoi fabriquer les premières pièces"] },
      { group: "Semaine 2 : produire", items: ["Finaliser les premières pièces", "Commander le packaging", "Préparer les cartes de remerciement"] },
      { group: "Semaine 3 : contenu", items: ["Photographier chaque pièce à la lumière du jour", "Ajouter ces photos dans la boutique", "Publier la première légende"] },
      { group: "Semaine 4 : lancer", items: ["Publier le compte à rebours", "Ouvrir les commandes", "Relancer les personnes intéressées"] },
    ],
  }),
  assistant: (user) => {
    // La demande réelle est la dernière chaîne entre guillemets, après le contexte du projet.
    const demand = user.match(/Demande de l'utilisatrice\s*:\s*"([^"]*)"/)?.[1] ?? user;
    const palette = paletteOf(demand);
    if (palette) return { reply: `Palette passée en ${palette}.`, focus: "identite", ops: [{ op: "setPalette", value: palette }] };
    if (/moins cher|baisse/i.test(demand)) return { reply: "Tous les prix ont baissé de 10 %.", focus: "produits", ops: [{ op: "scalePrices", factor: 0.9 }] };
    return { reply: "Je peux changer le nom, les couleurs, le logo ou les prix.", focus: null, ops: [] };
  },
};

export async function mockGenerate<T extends z.ZodTypeAny>(module: string, schema: T, user: string): Promise<z.infer<T>> {
  await new Promise((r) => setTimeout(r, 15));
  const override = OVERRIDES[module];
  if (override) {
    const parsed = schema.safeParse(override(user));
    if (parsed.success) return parsed.data;
  }
  return schema.parse(fabricate(schema));
}
