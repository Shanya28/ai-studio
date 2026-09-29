/**
 * Photos fixes de l'interface, générées une fois pour toutes avec le même modèle que les
 * projets (API Gemini, Gemini 3.1 Flash Image, voir src/ai/images.ts) et commitées dans
 * frontend/public/images. Elles habillent les pages qui n'ont pas de projet derrière (accueil,
 * connexion), les aperçus de palette (écran de création, profil) et les fiches produit du
 * catalogue beauté (une photo par catégorie, jamais la photo d'une marque tierce).
 *
 *   cd backend && npx tsx scripts/generate-static-images.ts            # tout
 *   cd backend && npx tsx scripts/generate-static-images.ts produits   # un seul groupe
 *
 * Coût : 21 photos, environ 1 $ (0,045 à 0,067 $ l'une), une fois. Un fichier déjà présent
 * n'est pas refait (le supprimer pour le régénérer). Nécessite GEMINI_API_KEY.
 */
import { mkdirSync, existsSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { generateImage, paletteWords, type ImageSize } from "../src/ai/images.js";

const OUT = resolve(import.meta.dirname, "../../frontend/public/images");
const STYLE = "Photographie éditoriale, lumière naturelle douce, décor et objets uniquement, surfaces unies.";
/** Couleurs de la marque AI Studio for Girls (CLAUDE.md, identité visuelle). */
const BRAND = "crème, blush, bois de rose";

type Job = { file: string; prompt: string; size: ImageSize };

const UI: Job[] = [
  { file: "ui/event.jpg", size: "square", prompt: `Table de fête dressée, nappe claire, bougies fines, composition florale, guirlande lumineuse. Couleurs dominantes : ${BRAND}. ${STYLE}` },
  { file: "ui/brand.jpg", size: "square", prompt: `Image d'ambiance de marque artisanale : matières nobles, papier kraft, tissu, lumière rasante, centre calme et uni. Couleurs dominantes : ${BRAND}. ${STYLE}` },
  { file: "ui/beauty.jpg", size: "square", prompt: `Gros plan de mains soignées, ongles en amande avec un motif floral peint à la main, peau noire, lumière douce, fond uni. Couleurs dominantes : ${BRAND}. Photographie beauté professionnelle.` },
  { file: "ui/tech.jpg", size: "square", prompt: `Bureau calme prêt pour un entretien en visio : ordinateur portable ouvert, écran vierge, carnet et stylo, tasse, plante, lumière douce du matin, fond uni. Couleurs dominantes : ${BRAND}, prune. ${STYLE}` },
  { file: "ui/invitation.jpg", size: "portrait", prompt: `Arrière-plan de papeterie de fête, texture de papier fin, fleurs et feuillages délicats sur les bords, centre uni et calme. Couleurs dominantes : ${BRAND}. ${STYLE}` },
];

const PALETTE_KEYS = ["rose-argent", "rose-or", "sauge", "bordeaux", "lavande"];
const PALETTES: Job[] = PALETTE_KEYS.map((key) => ({
  file: `palettes/${key}.jpg`, size: "square",
  prompt: `Composition à plat de matières et de fleurs : tissu, papier, pétales, ruban. Couleurs dominantes : ${paletteWords(key)}. ${STYLE}`,
}));

/** Catégories du catalogue beauté (src/domain/beautyCatalogData.ts). */
const CATEGORY_WORDS: Record<string, string> = {
  nettoyant: "flacon de nettoyant visage à pompe",
  hydratant: "pot de crème hydratante ouvert",
  serum: "flacon compte-gouttes de sérum",
  spf: "tube de crème solaire",
  traitement: "petit flacon de soin ciblé",
  cheveux: "pot de masque capillaire et peigne en bois",
  levres: "baume à lèvres en stick",
  dents: "brosse à dents en bambou et tube de dentifrice",
  corps: "flacon de lait pour le corps et savon artisanal",
  ongles: "flacons de vernis à ongles et lime",
  maquillage: "palette de fards et pinceau de maquillage",
};
const PRODUITS: Job[] = Object.entries(CATEGORY_WORDS).map(([cat, words]) => ({
  file: `produits/${cat}.jpg`, size: "square",
  prompt: `Photo produit : ${words}, posé sur un socle, fond de studio uni, étiquettes vierges. Couleurs dominantes : ${BRAND}. Photographie produit professionnelle, lumière douce.`,
}));

const GROUPS: Record<string, Job[]> = { ui: UI, palettes: PALETTES, produits: PRODUITS };

async function main() {
  const only = process.argv[2];
  const jobs = only ? (GROUPS[only] ?? []) : Object.values(GROUPS).flat();
  if (!jobs.length) { console.error(`Groupe inconnu : ${only}. Choix : ${Object.keys(GROUPS).join(", ")}`); process.exit(1); }
  let done = 0, skipped = 0, failed = 0;
  for (const job of jobs) {
    const path = resolve(OUT, job.file);
    if (existsSync(path)) { skipped++; continue; }
    const img = await generateImage(job.prompt, job.size);
    if (!img) { failed++; console.error(`Échec : ${job.file}`); continue; }
    const [, mime, b64] = img.url.match(/^data:([^;]+);base64,(.+)$/) ?? [];
    if (!b64) { failed++; console.error(`Réponse inattendue : ${job.file}`); continue; }
    mkdirSync(resolve(path, ".."), { recursive: true });
    writeFileSync(path, Buffer.from(b64, "base64"));
    done++;
    console.log(`${job.file} (${mime}, ${Math.round(b64.length * 0.75 / 1024)} Ko)`);
  }
  console.log(`\n${done} générée(s), ${skipped} déjà présente(s), ${failed} échec(s).`);
  if (failed) process.exit(1);
}

main();
