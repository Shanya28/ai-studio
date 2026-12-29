/**
 * Photos fixes de l'interface, générées une fois pour toutes avec le même modèle que les
 * projets (API Gemini, Gemini 3.1 Flash Image, voir src/ai/images.ts) et commitées dans
 * frontend/public/images. Elles habillent les pages qui n'ont pas de projet derrière (accueil,
 * connexion) et les aperçus de palette (écran de création, profil).
 *
 *   cd backend && npx tsx scripts/generate-static-images.ts            # tout
 *   cd backend && npx tsx scripts/generate-static-images.ts palettes   # un seul groupe
 *
 * Coût : 6 photos, environ 0,30 $ (0,045 $ l'une), une fois. Un fichier déjà présent
 * n'est pas refait (le supprimer pour le régénérer). Nécessite GEMINI_API_KEY.
 */
import { mkdirSync, existsSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { generateImage, paletteWords, type ImageSize } from "../src/ai/images.js";

const OUT = resolve(import.meta.dirname, "../../frontend/public/images");
const STYLE = "Photographie éditoriale, lumière naturelle douce, décor et objets uniquement, surfaces unies.";
/** Couleurs de la marque Wura (or champagne, prune, crème, blush). */
const BRAND = "crème, blush, bois de rose";

type Job = { file: string; prompt: string; size: ImageSize };

const UI: Job[] = [
  { file: "ui/brand.jpg", size: "square", prompt: `Image d'ambiance de marque artisanale : matières nobles, papier kraft, tissu, lumière rasante, centre calme et uni. Couleurs dominantes : ${BRAND}. ${STYLE}` },
];

const PALETTE_KEYS = ["rose-argent", "rose-or", "sauge", "bordeaux", "lavande"];
const PALETTES: Job[] = PALETTE_KEYS.map((key) => ({
  file: `palettes/${key}.jpg`, size: "square",
  prompt: `Composition à plat de matières et de fleurs : tissu, papier, pétales, ruban. Couleurs dominantes : ${paletteWords(key)}. ${STYLE}`,
}));

const GROUPS: Record<string, Job[]> = { ui: UI, palettes: PALETTES };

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
