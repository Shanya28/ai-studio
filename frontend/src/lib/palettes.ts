import type { Palette, PaletteKey, StudioId, StudioDef, TypeDef } from "../types";

export const PALETTES: Record<PaletteKey, Palette> = {
  "rose-argent": { name: "Rose poudré & argent", c: ["#F3DDD8", "#D9A7A0", "#B9837A", "#C9CBD1", "#5B4145"] },
  "rose-or": { name: "Blush & or", c: ["#F6E3DA", "#E8C9B4", "#C79A6B", "#B9837A", "#4A3236"] },
  "sauge": { name: "Sauge & crème", c: ["#E9EDE4", "#C5D0BE", "#9BAE92", "#E6D9C9", "#3F4A3D"] },
  "bordeaux": { name: "Bordeaux & champagne", c: ["#F2E4DC", "#D9BFA7", "#A6555E", "#7B2F3B", "#331C21"] },
  "lavande": { name: "Lavande & perle", c: ["#EDE7F2", "#D3C6E3", "#A895C4", "#EFE3D8", "#3C3245"] },
};

export const EVENT_TYPES: TypeDef[] = [
  { id: "birthday", label: "Anniversaire", hint: "18, 20, 25 ans…" },
  { id: "girls", label: "Soirée entre filles", hint: "pyjama, ciné, jeux" },
  { id: "baby", label: "Baby shower", hint: "future maman" },
  { id: "bridal", label: "Bridal shower", hint: "avant le mariage" },
  { id: "brunch", label: "Brunch", hint: "matinée douce" },
  { id: "grad", label: "Graduation", hint: "fin d'études" },
  { id: "dinner", label: "Dîner à thème", hint: "table dressée" },
  { id: "other", label: "Autre chose", hint: "décris-le toi-même" },
];

/** Cérémonies familiales : un projet à part (prix CEREMONY_PRICE côté serveur), miroir de
    backend/src/domain/ceremony.ts CEREMONY_KINDS. */
export const CEREMONY_TYPES: TypeDef[] = [
  { id: "mariage", label: "Mariage", hint: "dot, mairie, église, réception" },
  { id: "dot", label: "Dot", hint: "cérémonie traditionnelle" },
  { id: "bapteme", label: "Baptême", hint: "église ou mosquée, réception" },
];
export const isCeremonyType = (type: string | null | undefined): boolean => CEREMONY_TYPES.some(t => t.id === type);
/** Miroir de TEMPS_KINDS / DEFAULT_TEMPS (backend/src/domain/ceremony.ts), dans l'ordre du déroulé. */
export const CEREMONY_TEMPS_OPTIONS: { id: string; label: string }[] = [
  { id: "veillee", label: "Veillée" }, { id: "dot", label: "Dot" }, { id: "mairie", label: "Mairie" },
  { id: "eglise", label: "Église" }, { id: "mosquee", label: "Mosquée" }, { id: "reception", label: "Réception" },
];
export const DEFAULT_CEREMONY_TEMPS: Record<string, string[]> = {
  mariage: ["dot", "mairie", "eglise", "reception"], dot: ["dot", "reception"], bapteme: ["eglise", "reception"],
};
export const tempsLabel = (id: string): string => CEREMONY_TEMPS_OPTIONS.find(o => o.id === id)?.label ?? id;

export const fcfa = (n: number | null | undefined): string =>
  new Intl.NumberFormat("fr-FR").format(Math.round((n || 0) / 500) * 500) + " FCFA";

/** Prix exact (offre Créatrice, projet à l'unité) : jamais arrondi au multiple de 500 comme fcfa(),
    qui est fait pour des budgets estimés, pas pour un montant contractuel comme 3 900 FCFA. */
export const priceFcfa = (n: number): string => `${new Intl.NumberFormat("fr-FR").format(n)} FCFA`;

/** Creative DNA : un style choisi par l'utilisatrice, jamais déduit. Passé au modèle
    (backend/src/ai/prompts/common.ts) pour garder une cohérence d'une création à l'autre. */
export const DNA_STYLES = ["Minimal", "Élégant", "Romantique", "Affirmé", "Luxueux", "Ludique", "Y2K", "Doux", "Éditorial", "Coloré"];

/** Palette de démonstration par style : réutilise les 5 palettes existantes, n'en invente
    pas une nouvelle par mot. Sert seulement à donner un aperçu visuel avant de créer. */
export const DNA_PALETTE: Record<string, PaletteKey> = {
  Minimal: "sauge", Élégant: "rose-argent", Romantique: "rose-or", Affirmé: "bordeaux",
  Luxueux: "bordeaux", Ludique: "rose-or", Y2K: "lavande", Doux: "rose-or",
  Éditorial: "sauge", Coloré: "lavande",
};

/** Beauty ne suit plus la palette choisie par le projet pour ses illustrations (retiré à
    la demande, la fonctionnalité "palette" jugée sans utilité dans ce studio) : ses SVG
    (nail art, produits, scènes) utilisent toujours ce jeu de couleurs fixe plutôt que
    PALETTES[p.palette]. Event et Brand ne sont pas concernés. */
export const BEAUTY_INK = PALETTES["rose-or"].c;

/** Brand en tête : studio vedette, choisi par l'opératrice le 22 octobre 2026. */
export const STUDIOS: StudioDef[] = [
  { id: "brand", name: "Brand Studio", desc: "Transformer une idée en marque structurée." },
  { id: "event", name: "Event Studio", desc: "Organiser un événement de A à Z." },
  { id: "beauty", name: "Beauty Studio", desc: "Routine, looks et préparation." },
  { id: "tech", name: "Carrière Studio", desc: "CV, lettre, entretien, projet à présenter." },
  { id: "money", name: "Money Studio", desc: "Budget perso, rentabilité micro-business & challenge d'épargne." },
];

export const MONEY_TYPES: TypeDef[] = [
  { id: "budget", label: "Mon Budget Mensuel", hint: "répartition 50/30/20, enveloppes MoMo/Cash" },
  { id: "business", label: "Rentabilité Business", hint: "prix de vente, marges, seuil de rentabilité" },
  { id: "savings", label: "Objectif Épargne", hint: "challenge par paliers, fonds d'urgence" },
];

/** Les trois entrées de Carrière Studio (clé interne « tech »), miroir de
    backend/src/domain/techPrep.ts TECH_TYPES. */
export const TECH_TYPES: TypeDef[] = [
  { id: "candidature", label: "Écrire ma candidature", hint: "CV et lettre de motivation" },
  { id: "entretien", label: "Préparer un entretien", hint: "questions, exercices, planning" },
  { id: "etude-de-cas", label: "Présenter un projet", hint: "étude de cas, pitch, LinkedIn" },
];
/** Miroir de backend/src/domain/techPrep.ts STUDY_TIMES : le planning se calcule dessus. */
export const STUDY_TIME_OPTIONS: { id: string; label: string }[] = [
  { id: "30min", label: "30 min" }, { id: "1h", label: "1 h" }, { id: "2h", label: "2 h" }, { id: "3h", label: "3 h et plus" },
];

export const BRAND_TYPES: TypeDef[] = [
  { id: "bijoux", label: "Bijoux", hint: "colliers, bagues" },
  { id: "mode", label: "Mode", hint: "vêtements, accessoires" },
  { id: "beaute", label: "Beauté", hint: "soins, maquillage" },
  { id: "food", label: "Food", hint: "pâtisserie, traiteur" },
  { id: "deco", label: "Déco", hint: "bougies, objets" },
  { id: "digital", label: "Digital", hint: "contenu, service" },
];
export const BEAUTY_TYPES: TypeDef[] = [
  { id: "routine", label: "Routine", hint: "matin et soir" },
  { id: "event", label: "Préparer un événement", hint: "get ready plan" },
  { id: "makeup", label: "Nouveau look", hint: "maquillage" },
  { id: "nails", label: "Ongles & cheveux", hint: "idées et entretien" },
];

/* ---------- Onboarding Beauty : peau, cheveux, objectifs, temps, budget ----------
   Miroir des constantes backend (backend/src/domain/beautyCatalogData.ts SkinType,
   backend/src/domain/beautyTime.ts HAIR_TYPES/SkinTimeBudget/HairTimeBudget) : les valeurs
   choisies ici partent telles quelles en overrides, jamais reformulées côté serveur. */
export const SKIN_TYPES: string[] = ["Sèche", "Mixte", "Mixte à grasse", "Grasse", "Sensible", "Normale"];
export const HAIR_TYPES: string[] = ["Raides", "Ondulés", "Bouclés", "Crépus"];

/** Libellés fermés, volontairement alignés sur les regex TACHE_OBJ/ACNE_OBJ de
    backend/src/domain/beautyAdvice.ts pour que le boost de conseils continue de
    fonctionner quand ces objectifs sont cochés explicitement. */
export const BEAUTY_OBJECTIFS: string[] = [
  "Uniformiser le teint", "Calmer les imperfections", "Hydrater en profondeur",
  "Teint lumineux", "Peau nette et apaisée", "Routine simple",
];

export const SKIN_TIME_OPTIONS: { id: string; label: string }[] = [
  { id: "5", label: "5 min" }, { id: "10", label: "10 min" }, { id: "15", label: "15 min" }, { id: "30plus", label: "30 min et plus" },
];
export const HAIR_TIME_OPTIONS: { id: string; label: string }[] = [
  { id: "quotidien", label: "Quelques minutes par jour" },
  { id: "15-30-semaine", label: "15 à 30 min par semaine" },
  { id: "30-60-semaine", label: "30 à 60 min par semaine" },
  { id: "1h-plus-semaine", label: "Plus d'une heure par semaine" },
];
export const BEAUTY_BUDGET_CHIPS: number[] = [10000, 20000, 35000, 60000];

/** Catégories sélectionnables à l'étape "Sur quoi veux-tu travailler ?" : seuls les modules
    correspondants sont générés côté serveur (voir backend Project.beautyFocus). */
/** Miroir de backend/src/domain/beautyNails.ts NAIL_SHAPES : les ids partent tels quels en
    overrides (onglesForme), le serveur rejette tout id hors liste. */
export const NAIL_SHAPE_OPTIONS: { id: string; label: string }[] = [
  { id: "courts", label: "Courts et naturels" }, { id: "amande", label: "En amande" },
  { id: "carres", label: "Carrés" }, { id: "longs", label: "Longs" },
];

export const BEAUTY_FOCUS_OPTIONS: { id: string; label: string }[] = [
  { id: "peau", label: "Peau" }, { id: "cheveux", label: "Cheveux" }, { id: "levres", label: "Lèvres" },
  { id: "dents", label: "Dents" }, { id: "corps", label: "Corps" }, { id: "ongles", label: "Ongles & maquillage" },
  { id: "bien-etre", label: "Bien-être" },
];
const BEAUTY_FOCUS_MODULE: Record<string, string> = {
  peau: "routine", cheveux: "hairCare", levres: "lipsCare", dents: "oralCare", corps: "bodyCare", ongles: "looks", "bien-etre": "selfCare",
};

export interface StudioCopy { h: string; p: string; label: string; ph: string; chips: string[]; }
export const STUDIO_COPY: Record<StudioId, StudioCopy> = {
  event: {
    h: "Qu'est-ce que tu organises ?", p: "Choisis un point de départ, le reste se décide en écrivant.",
    label: "Raconte-moi ce que tu as en tête",
    ph: "Ex : mon anniversaire des 20 ans, 15 filles, ambiance élégante rose et argent, budget 150 000 FCFA, chez moi le 18 octobre.",
    chips: ["15 personnes", "budget 150 000 FCFA", "rose et argent", "ambiance élégante", "ambiance cosy et intime"],
  },
  brand: {
    h: "Quelle marque veux-tu créer ?", p: "Décris ton idée : Wura te propose un nom, un slogan, des couleurs et les prix de ta collection.",
    label: "Décris ta marque",
    ph: "Ex : une marque de bijoux féminine inspirée des fleurs et des étoiles, accessible mais élégante, vendue sur Instagram à Cotonou.",
    chips: ["inspirée des fleurs", "accessible mais élégante", "fait main en petite série", "couleurs sauge", "ton lavande"],
  },
  beauty: {
    h: "Sur quoi veux-tu travailler ?", p: "Conseil et organisation beauté, pas de diagnostic médical.",
    label: "Parle-moi de ta peau et de tes envies",
    ph: "Ex : peau mixte à grasse, quelques boutons, je veux une routine simple et un look naturel pour mon anniversaire, budget 25 000 FCFA.",
    chips: ["peau mixte à grasse", "peau sèche", "look naturel", "soft glam", "budget 25 000 FCFA"],
  },
  // Tech : le libellé et l'exemple changent selon l'entrée (voir TECH_COPY), ceux-ci servent
  // tant qu'aucune n'est choisie.
  tech: {
    h: "Qu'est-ce que tu prépares ?", p: "Pour tous les métiers. Rien n'est inventé sur toi : tout part de ce que tu écris.",
    label: "Parle-moi de ton parcours", ph: "", chips: [],
  },
  money: {
    h: "Que veux-tu piloter ?", p: "Budget 50/30/20, rentabilité de ton activité ou challenge d'épargne. Des chiffres clairs et bienveillants.",
    label: "Décris ta situation financière ou ton projet",
    ph: "Ex : mon budget avec un salaire de 150 000 FCFA à Cotonou, je veux épargner pour mon fonds d'urgence sans me priver sur mes repas.",
    chips: ["revenu 150 000 FCFA", "loyer 45 000 FCFA", "commerce de sacs", "fonds d'urgence", "challenge 200 000 FCFA"],
  },
};

/** Texte du wizard pour une cérémonie : les invitées deviennent des invités, la famille entre. */
export const CEREMONY_COPY: Omit<StudioCopy, "h" | "p"> = {
  label: "Raconte-moi la cérémonie",
  ph: "Ex : le mariage de ma grande sœur à Cotonou, la dot en novembre puis mairie, église et réception le 19 décembre, 150 invités, budget 3 000 000 FCFA, pagne commun pour la famille.",
  chips: ["150 invités", "budget 3 000 000 FCFA", "pagne commun", "les deux familles", "ambiance élégante"],
};

export const TECH_COPY: Record<string, { label: string; ph: string; chips: string[] }> = {
  candidature: {
    label: "Ton parcours : études, expériences, langues, avec tes vraies dates",
    ph: "Ex : BTS en commerce obtenu en 2023, stage de 3 mois chez MTN en 2024, j'aide ma tante dans sa boutique de pagnes depuis 2022, je parle fon et français, je sais utiliser Excel.",
    chips: ["mon premier emploi", "reconversion", "stage", "job étudiant", "bénévolat"],
  },
  entretien: {
    label: "Ton parcours, avec tes vrais chiffres",
    ph: "Ex : licence en gestion à l'UAC, un stage de 3 mois au service client d'une banque, responsable des finances de mon association de 40 membres.",
    chips: ["mon premier poste", "reconversion", "stage", "alternance", "entretien en ligne"],
  },
  "etude-de-cas": {
    label: "Raconte ton projet : le problème, ce que tu as fait, les résultats réels",
    ph: "Ex : une appli pour gérer la tontine de mon association, faite en React et Firebase, utilisée par 30 membres. Le plus dur a été la synchronisation hors ligne.",
    chips: ["projet d'école", "projet perso", "projet en équipe", "en ligne", "encore en cours"],
  },
};

export const MONEY_COPY: Record<string, { label: string; ph: string; chips: string[] }> = {
  budget: {
    label: "Tes revenus et tes dépenses principales (loyer, transport, courses)",
    ph: "Ex : je gagne environ 180 000 FCFA par mois, mon loyer est de 50 000 FCFA, je dépense beaucoup en Zem et au marché sans savoir où part l'argent.",
    chips: ["revenu 150 000 FCFA", "loyer 40 000 FCFA", "courses au marché", "dépenses MoMo", "épargne 20%"],
  },
  business: {
    label: "Ton activité : ce que tu vends, ce que ça te coûte et ce que tu souhaites gagner",
    ph: "Ex : je vends des coffrets de soins faits main, chaque coffret me coûte 3 500 FCFA à fabriquer, je veux fixer mon prix et savoir combien en vendre par mois.",
    chips: ["vente de vêtements", "pâtisserie maison", "prestation coiffure", "marge 50%", "charges fixes internet"],
  },
  savings: {
    label: "Ton objectif : montant cible, délai ou projet à financer",
    ph: "Ex : je veux mettre 200 000 FCFA de côté en 4 mois pour constituer mon fonds d'urgence et me sentir sereine.",
    chips: ["fonds d'urgence 3 mois", "achat matériel", "caution loyer", "challenge mensuel", "MoMo sécurisé"],
  },
};

/** Un module = un appel côté serveur (backend/src/ai/orchestrator.ts, specsFor()).
    Le nom (première valeur) doit correspondre exactement au nom d'événement NDJSON
    envoyé par /projects/stream, pour que l'écran de génération coche le bon module. */
export const GEN_MODULES: Record<StudioId, [string, string][]> = {
  event: [
    ["theme", "Thème"], ["mood", "Moodboard"], ["budgetSplit", "Budget"],
    ["shopping", "Courses"], ["food", "Menu"], ["playlist", "Playlist"],
    ["activities", "Activités"], ["schedule", "Planning"], ["messages", "Messages"],
    ["checklist", "Checklist"], ["invitation", "Invitation"], ["images", "Photos"],
  ],
  brand: [
    ["strategy", "Positionnement"], ["names", "Noms"], ["visual", "Visuel"],
    ["products", "Produits"], ["packaging", "Packaging"], ["social", "Instagram"],
    ["launch", "Lancement"], ["images", "Photos"],
  ],
  beauty: [
    ["profile", "Profil"], ["routine", "Routine"], ["hairCare", "Cheveux"],
    ["lipsCare", "Lèvres"], ["oralCare", "Dents"], ["bodyCare", "Corps"], ["selfCare", "Bien-être"],
    ["looks", "Looks"], ["shopping", "Shopping"], ["getready", "Get ready"], ["images", "Photos"],
  ],
  tech: [
    ["skills", "Compétences"], ["questions", "Questions"], ["exercises", "Exercices"], ["askBack", "Tes questions"],
    ["jourj", "Jour J"], ["story", "Étude de cas"], ["pitch", "Pitch"], ["linkedin", "LinkedIn"],
    ["cv", "CV"], ["lettre", "Lettre"], ["images", "Photos"],
  ],
  money: [
    ["budgetPlan", "Budget 50/30/20"], ["businessPlan", "Rentabilité & Marges"], ["savingsPlan", "Challenge Épargne"],
  ],
};

/** Modules d'une cérémonie : voir backend orchestrator.ts, specsFor(). */
export const CEREMONY_MODULES: [string, string][] = [
  ["theme", "Thème"], ["mood", "Moodboard"], ["temps", "Les temps"], ["pagne", "Pagne"],
  ["cotisations", "Cotisations"], ["roles", "Rôles"], ["shopping", "Courses"], ["food", "Menu"],
  ["playlist", "Playlist"], ["messages", "Messages"], ["invitation", "Invitation"], ["images", "Photos"],
];
export const eventModulesFor = (type: string | null | undefined): [string, string][] => isCeremonyType(type) ? CEREMONY_MODULES : GEN_MODULES.event;

/** Sous-ensemble de GEN_MODULES.tech réellement généré pour une entrée : voir backend
    orchestrator.ts, specsFor(). */
export function techModulesFor(type: string | null): [string, string][] {
  const wanted = type === "candidature" ? ["cv", "lettre", "images"]
    : type === "etude-de-cas" ? ["story", "pitch", "linkedin", "images"] : ["skills", "questions", "exercises", "askBack", "jourj", "images"];
  return GEN_MODULES.tech.filter(([name]) => wanted.includes(name!));
}

/** Sous-ensemble de GEN_MODULES.money réellement généré pour un parcours donné. */
export function moneyModulesFor(type: string | null): [string, string][] {
  const mod = type === "business" ? "businessPlan" : type === "savings" ? "savingsPlan" : "budgetPlan";
  return GEN_MODULES.money.filter(([name]) => name === mod);
}

/** Sous-ensemble de GEN_MODULES.beauty réellement généré pour un focus donné : profile,
    shopping et getready toujours inclus (transverses, pas liés à une catégorie), les
    modules par catégorie seulement si choisis à l'étape "Sur quoi veux-tu travailler ?".
    Utilisé partout où l'écran doit savoir QUELS modules attendre pour Beauty (écran de
    génération, aperçu Creative DNA, barre de progression du projet). */
export function beautyModulesFor(focus: string[]): [string, string][] {
  const always = new Set(["profile", "shopping", "getready"]);
  const wanted = new Set(focus.map((f) => BEAUTY_FOCUS_MODULE[f]).filter(Boolean));
  // Les photos Beauty (look, ongles) viennent du module looks : seulement avec le focus "ongles".
  if (wanted.has("looks")) wanted.add("images");
  return GEN_MODULES.beauty.filter(([name]) => always.has(name) || wanted.has(name!));
}
