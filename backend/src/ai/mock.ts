import { z } from "zod";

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

function fabricate(schema: z.ZodTypeAny, key = "", depth = 0): any {
  const def: any = (schema as any)._def;
  switch (def.typeName) {
    case "ZodObject": {
      const out: any = {};
      for (const [k, v] of Object.entries<any>(def.shape())) out[k] = fabricate(v, k, depth + 1);
      return out;
    }
    case "ZodArray": {
      const min = def.minLength?.value ?? def.exactLength?.value ?? 3;
      const n = Math.max(min, def.exactLength?.value ?? min);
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
      const v = min + (max - min) * 0.2;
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
    default: return null;
  }
}

/** Contenu lisible pour les modules qu'on montre en démonstration. */
const OVERRIDES: Record<string, (user: string) => any> = {
  brief: (user) => ({
    studio: /marque|business|logo|vendre/i.test(user) ? "brand" : /peau|routine|maquillage|ongles/i.test(user) ? "beauty" : "event",
    type: /baby/i.test(user) ? "baby" : /marque/i.test(user) ? "bijoux" : "birthday",
    title: /marque/i.test(user) ? "Ma marque" : "Mon projet",
    guests: Number(user.match(/(\d{1,3})\s*(personnes|invit|filles)/i)?.[1] ?? 15),
    budget: Number((user.match(/(\d[\d\s.]{2,})\s*(f\s?cfa|fcfa|xof)/i)?.[1] ?? "150000").replace(/[\s.]/g, "")),
    currency: "XOF",
    palette: /argent/i.test(user) ? "rose-argent" : /sauge|vert/i.test(user) ? "sauge" : /lavande|violet/i.test(user) ? "lavande" : "rose-or",
    vibe: /cosy|intime/i.test(user) ? "Cosy et intime" : "Élégant",
    date: null, time: null, place: null,
    missing: ["date", "lieu"],
  }),
  theme: () => ({
    name: "Nuit de velours",
    concept: "Une réception intime portée par une palette douce, une table centrale dressée bas, et une lumière chaude qui vient uniquement des bougies.",
    dress: "Satin, longueur midi, teintes nude ou argent",
    lighting: "Guirlandes chaudes et vingt bougies chauffe-plat",
    focal: "Un mur photo derrière la table du gâteau",
  }),
  budgetSplit: () => ({
    lines: [
      { cat: "Décoration", share: 0.22, why: "Poste le plus visible sur les photos" },
      { cat: "Nourriture", share: 0.28, why: "Le repas structure la soirée" },
      { cat: "Boissons", share: 0.12, why: "Prévoir large, les invitées restent" },
      { cat: "Gâteau", share: 0.11, why: "Moment fort de la soirée" },
      { cat: "Photo et souvenirs", share: 0.08, why: "Ce qu'il reste après" },
      { cat: "Musique", share: 0.07, why: "Enceinte et playlist" },
      { cat: "Imprévu", share: 0.12, why: "Toujours prévu, toujours utilisé" },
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
  messages: () => ({
    whatsapp: "Coucou ✨\n\nJe t'invite à mon anniversaire. Tout est sur le lien, réponds-moi directement dessus 💌",
    reminder: "Petit rappel 🌸 c'est après-demain. Pense au dress code, à très vite !",
    caption: "Une table, quinze personnes, beaucoup trop de bougies. Merci d'être venues.",
    thanks: "Merci d'être venue hier 🤍 Les photos arrivent très vite.",
  }),
  shopping: () => ({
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
