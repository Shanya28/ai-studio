import type { Project } from "../types";
import { PALETTES, priceFcfa } from "./palettes";
import { assetUrl } from "./api";
import { inlinePhoto, photoUrl } from "./photo";
import { toast, esc, publicLink } from "../state";

/** Texte à envoyer aux clientes : le nom, le slogan et le lien de la boutique. Jamais le
    positionnement ni la cible, qui sont une réflexion interne ; jamais `#/projects`, ce lien
    privé n'ouvre rien chez la personne qui le reçoit. */
export function buildWhatsAppMessage(p: Project): string {
  const link = publicLink(p), tag = p.modules.names?.taglines?.[0];
  return `*${p.title}*${tag ? `\n${tag}` : ""}${link ? `\n\nDécouvre ma boutique et commande ici :\n${link}` : ""}`;
}

/** Copie le message dans le presse-papier. */
export async function copyWhatsAppText(p: Project): Promise<void> {
  const text = buildWhatsAppMessage(p);
  try {
    await navigator.clipboard.writeText(text);
    toast("Message copié. Tu peux le coller dans ton groupe WhatsApp.");
  } catch {
    toast("Impossible de copier automatiquement.");
  }
}

/** Ouvre WhatsApp avec le message pré-rempli. */
export function openWhatsAppDirect(p: Project): void {
  const text = buildWhatsAppMessage(p);
  const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
  window.open(url, "_blank");
}

const loadImage = (src: string): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = () => resolve(null); img.src = src; });

/** Texte coupé en lignes qui tiennent dans `width`, avec la police en cours. */
function linesOf(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) { lines.push(line); line = word; } else line = next;
  }
  return line ? [...lines, line] : lines;
}

/** Image pour son statut WhatsApp ou sa story (1080x1920) : sa photo en plein écran, son nom, son
    slogan, ses prix. Sa marque seulement : l'ancienne version portait « WURA » en titre. */
export async function exportStoryImage(p: Project): Promise<void> {
  toast("Je prépare ton image");
  const W = 1080, H = 1920, canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return toast("Ton navigateur ne peut pas préparer cette image");

  const c = (PALETTES[p.palette] || PALETTES["rose-argent"]).c;
  const uri = await inlinePhoto(assetUrl(p.shop?.cover ?? Object.values(p.productPhotos ?? {})[0]) ?? photoUrl(p, "brand") ?? photoUrl(p, "product"));
  const img = uri ? await loadImage(uri) : null;
  await Promise.all(["500 120px Fraunces", "italic 400 50px Fraunces", "700 44px 'Instrument Sans'"].map((f) => document.fonts?.load(f).catch(() => [])));
  if (img) {
    const k = Math.max(W / img.width, H / img.height), w = img.width * k, h = img.height * k;
    ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
    const shade = ctx.createLinearGradient(0, H * 0.35, 0, H);
    shade.addColorStop(0, `${c[4]}00`); shade.addColorStop(0.55, `${c[4]}D9`); shade.addColorStop(1, c[4]);
    ctx.fillStyle = shade;
  } else {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, c[0]); bg.addColorStop(1, c[1]);
    ctx.fillStyle = bg;
  }
  ctx.fillRect(0, 0, W, H);

  // De bas en haut, au-dessus de la zone que WhatsApp et Instagram recouvrent.
  const prices = (p.modules.products?.products ?? []).filter((x: { soldOut?: boolean }) => !x.soldOut).map((x: { price: number }) => x.price);
  ctx.fillStyle = img ? c[0] : c[4];
  let y = H - 260;
  const write = (font: string, text: string, height: number, gap: number) => {
    ctx.font = font;
    for (const line of linesOf(ctx, text, W - 160).reverse()) { ctx.fillText(line, 80, y); y -= height; }
    y -= gap;
  };
  if (p.contactPhone) write("700 44px 'Instrument Sans', sans-serif", `WhatsApp ${p.contactPhone}`, 56, 10);
  if (prices.length) write("700 44px 'Instrument Sans', sans-serif", `À partir de ${priceFcfa(Math.min(...prices))}`, 56, 40);
  const tag = p.modules.names?.taglines?.[0];
  if (tag) write("italic 400 50px Fraunces, serif", tag, 64, 40);
  write("500 120px Fraunces, serif", p.title, 126, 0);

  canvas.toBlob((blob) => {
    if (!blob) return toast("L'image n'a pas pu être préparée");
    const file = new File([blob], `statut-${p.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      navigator.share({ files: [file] }).catch(() => {});
      return;
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = file.name;
    a.click();
    toast("Image téléchargée, mets-la en statut");
  }, "image/png");
}

/** « Partager » : WhatsApp d'abord, c'est là que sont ses clientes. */
export function ShareModal(p: Project): string {
  const native = typeof navigator !== "undefined" && typeof navigator.share === "function";
  return `
    <div class="modal-overlay" id="share-modal-overlay">
      <div class="modal-card share-card" role="dialog" aria-modal="true" aria-labelledby="share-title">
        <div class="share-head"><h2 id="share-title">Partager ma boutique</h2>
          <button class="btn-close" data-act="close-share-modal" aria-label="Fermer">×</button></div>
        ${p.contactPhone ? "" : `<p class="share-warn">Ajoute d'abord ton numéro WhatsApp dans l'onglet Boutique : sans lui, tes clientes ne peuvent pas commander.</p>`}
        <p class="share-msg">${esc(buildWhatsAppMessage(p))}</p>
        <button class="btn" data-act="open-wa-direct">Envoyer sur WhatsApp</button>
        ${native ? `<button class="btn ghost" data-act="native-share">Une autre appli</button>` : ""}
        <button class="btn ghost" data-act="copy-wa-text">Copier ce message</button>
        <button class="btn ghost" data-act="export-story-916">Image pour mon statut</button>
      </div>
    </div>
  `;
}
