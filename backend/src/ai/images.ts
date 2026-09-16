/**
 * Génération d'images pour les moodboards et le packaging, via l'API Images d'OpenAI
 * (gpt-image-1). Anthropic ne génère pas d'images, d'où ce second fournisseur, activé
 * uniquement si OPENAI_API_KEY est renseignée.
 *
 * Sans clé, generateImage() renvoie null et l'appelant retombe sur la scène SVG (jamais une
 * image de banque figée, voir la règle correspondante dans CLAUDE.md). Un échec réseau ou une
 * réponse inattendue de l'API renvoie aussi null plutôt que de faire échouer la génération du
 * projet : la photo est un bonus, pas une dépendance dure.
 */
import { env } from "../env.js";

export interface GeneratedImage {
  url: string;
}

const OPENAI_IMAGES_URL = "https://api.openai.com/v1/images/generations";

/** Pure et testable sans réseau : ce que fetch() renvoie une fois décodé. */
export function parseImageResponse(body: { data?: { url?: string; b64_json?: string }[] }): GeneratedImage | null {
  const item = body.data?.[0];
  if (item?.url) return { url: item.url };
  if (item?.b64_json) return { url: `data:image/png;base64,${item.b64_json}` };
  return null;
}

export async function generateImage(prompt: string): Promise<GeneratedImage | null> {
  if (!env.openaiApiKey) return null;
  try {
    const res = await fetch(OPENAI_IMAGES_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.openaiApiKey}` },
      body: JSON.stringify({ model: "gpt-image-1", prompt, size: "1024x1024", quality: "low", n: 1 }),
    });
    if (!res.ok) {
      console.error(`Génération d'image refusée par OpenAI (${res.status}) : ${await res.text().catch(() => "")}`);
      return null;
    }
    return parseImageResponse(await res.json());
  } catch (err) {
    console.error("Génération d'image échouée :", err);
    return null;
  }
}

/** Compose la description visuelle à partir de données déjà validées par le modèle.
    Pas de nouvel appel IA ici : une simple mise en texte, côté serveur. */
export function moodboardPrompt(theme: { concept: string; lighting: string }, palette: string): string {
  return `${theme.concept} ${theme.lighting} Palette de couleurs : ${palette}. Photographie éditoriale, lumière naturelle, sans texte ni logo.`;
}

export function packagingPrompt(packaging: { items: { name: string; detail: string }[] }, palette: string): string {
  const items = packaging.items.map((i) => `${i.name} (${i.detail})`).join(", ");
  return `Packaging soigné posé à plat, composé de : ${items}. Palette de couleurs : ${palette}. Photographie produit, fond neutre, sans texte ni logo.`;
}
