/**
 * Génération d'images pour les moodboards et le packaging, via Cloudflare Workers AI
 * (modèle FLUX.1 schnell, open source). Anthropic ne génère pas d'images, d'où ce second
 * fournisseur, activé uniquement si CLOUDFLARE_ACCOUNT_ID et CLOUDFLARE_API_TOKEN sont
 * renseignés. Choisi pour son palier gratuit récurrent (10 000 neurons par jour, environ
 * 170 images en 1024×1024 à 4 étapes) et parce que Cloudflare n'entraîne pas ses modèles
 * sur les données envoyées ni ne les conserve.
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

const MODEL = "@cf/black-forest-labs/flux-1-schnell";
const imagesUrl = (accountId: string) => `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${MODEL}`;

/** Pure et testable sans réseau : ce que fetch() renvoie une fois décodé. */
export function parseImageResponse(body: { result?: { image?: string } }): GeneratedImage | null {
  const image = body.result?.image;
  if (typeof image === "string" && image.length > 0) return { url: `data:image/jpeg;base64,${image}` };
  return null;
}

export async function generateImage(prompt: string): Promise<GeneratedImage | null> {
  if (!env.cloudflareAccountId || !env.cloudflareApiToken) return null;
  try {
    const res = await fetch(imagesUrl(env.cloudflareAccountId), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.cloudflareApiToken}` },
      body: JSON.stringify({ prompt, steps: 4 }),
    });
    if (!res.ok) {
      console.error(`Génération d'image refusée par Cloudflare (${res.status}) : ${await res.text().catch(() => "")}`);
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
