import type { InvitationView } from "../types";

/* ============================================================
   CARTES TYPOGRAPHIQUES : invitation et logo
   Une photo générée en fond (backend/src/ai/images.ts) et du texte net posé par-dessus,
   parce que les modèles d'image n'écrivent pas : « Anniversaire de Nadia, samedi 12 » ou
   le nom d'une marque sortiraient en lettres bidon. Le conteneur est un SVG pour que le
   texte se mette à l'échelle avec la carte et que le téléchargement donne un seul fichier
   (photo incluse en URI data), mais rien n'y est dessiné : ni fleur, ni motif, ni scène.
   Sans photo, la carte reste lisible sur un aplat de la palette et l'interface propose de
   régénérer la photo (lib/photo.ts).
   ============================================================ */

let _iid = 0;
const E = (s: unknown): string => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string));
const SERIF = "Fraunces, Georgia, serif", SANS = "Instrument Sans, Helvetica, sans-serif";

export function wrap(str: unknown, max: number): string[] {
  const words = String(str).split(/\s+/), lines: string[] = [];
  let cur = "";
  for (const w of words) { if ((cur + " " + w).trim().length > max && cur) { lines.push(cur); cur = w; } else cur = (cur + " " + w).trim(); }
  if (cur) lines.push(cur);
  return lines.slice(0, 3);
}
export const fit = (lines: string[], avail: number, max: number): number =>
  Math.min(max, avail / (lines.reduce((n, l) => Math.max(n, l.length), 1) * .52));
export const initials = (s: unknown): string =>
  (String(s).split(/\s+/).filter(w => /^\p{L}/u.test(w)).slice(0, 2).map(w => w[0]!.toUpperCase()).join("") || "A");

/** Fond de carte : la photo générée, cadrée pour remplir, sinon un aplat de la palette. */
function backdrop(url: string | null | undefined, w: number, h: number, fallback: string): string {
  if (!url) return `<rect width="${w}" height="${h}" fill="${fallback}"/>`;
  return `<image href="${E(url)}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/>`;
}

interface BlockCol { ink: string; soft: string; titleStyle?: string; }
/* bloc de texte centré, empilé séquentiellement */
function block(i: InvitationView, cx: number, y0: number, w: number, title: string[], ts: number, col: BlockCol): { svg: string; end: number } {
  const es = w * .028, ds = w * .04, fs = w * .027, lh = ts * 1.06;
  const t = (y: number, s: number, f: string, fill: string, txt: unknown, extra = "") =>
    `<text x="${cx}" y="${y.toFixed(1)}" text-anchor="middle" font-family="${f}" font-size="${s.toFixed(1)}" fill="${fill}" ${extra}>${E(txt)}</text>`;
  let y = y0, out = "";
  out += t(y, es, SANS, col.soft, i.line1.toUpperCase(), `letter-spacing="${(w * .015).toFixed(1)}"`);
  title.forEach((l, ix) => { y += ix ? lh : ts * 1.15; out += t(y, ts, SERIF, col.ink, l, col.titleStyle || ""); });
  y += ts * .6;
  out += `<line x1="${(cx - w * .06).toFixed(1)}" y1="${y.toFixed(1)}" x2="${(cx + w * .06).toFixed(1)}" y2="${y.toFixed(1)}" stroke="${col.soft}" stroke-width=".9"/>`;
  y += ds * 1.6; out += t(y, ds, SERIF, col.ink, i.line3);
  y += ds * 1.35; out += t(y, ds, SERIF, col.ink, i.line4);
  y += ds * 2.1; out += t(y, fs, SANS, col.soft, i.line5.slice(0, 42), `letter-spacing="${(w * .004).toFixed(1)}"`);
  return { svg: out, end: y };
}

/** Carte d'invitation : cinq mises en page du texte sur la photo de fond. `photoUrl` vient de
    photoUrl(p, "invitation") côté projet, ou de la page publique (PublicInvite.photo). */
export function invitationCard(p: { invitation: InvitationView }, w = 340, tpl?: string, photoUrl?: string | null): string {
  const i = p.invitation, t = tpl || i.template || "arche", h = w * 1.4, id = "i" + (_iid++);
  const c = i.palette || [i.bg, i.bg, i.accent, i.accent, i.ink];
  const title = wrap(i.line2, 12);
  const box = (inner: string) => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg" style="max-width:100%;height:auto;border-radius:3px;box-shadow:0 26px 52px -28px rgba(58,42,45,.6)">${inner}</svg>`;
  const lift = (title.length - 1) * w * .038;
  const bg = backdrop(photoUrl, w, h, c[1]!);

  if (t === "arche") {
    const ts = fit(title, w * .62, w * .145), m = w * .085, aw = w - m * 2, top = h * .095, r = aw / 2, bot = h * .8;
    const B = block(i, w / 2, h * .3 - lift, w, title, ts, { ink: c[4]!, soft: c[2]!, titleStyle: 'font-style="italic" font-weight="300"' });
    return box(`${bg}
      <path d="M${m} ${bot} V${top + r} A${r} ${r} 0 0 1 ${m + aw} ${top + r} V${bot} Z" fill="#FFFDFB" opacity=".94"/>
      ${B.svg}
      <text x="${w / 2}" y="${h * .9}" text-anchor="middle" font-family="${SANS}" font-size="${(w * .027).toFixed(1)}" fill="#FFFDFB" letter-spacing="${(w * .012).toFixed(1)}" opacity=".92" style="text-shadow:0 1px 6px rgba(0,0,0,.4)">${E((i.rsvp || "Réponds sur le lien").toUpperCase())}</text>`);
  }

  if (t === "botanique") {
    const ts = fit(title, w * .66, w * .15);
    const B = block(i, w / 2, h * .33 - lift, w, title, ts, { ink: c[4]!, soft: c[2]! });
    return box(`${bg}
      <rect x="${w * .1}" y="${h * .2}" width="${w * .8}" height="${h * .6}" fill="#FFFCF9" opacity=".9"/>
      <rect x="${w * .05}" y="${h * .036}" width="${w * .9}" height="${h * .928}" fill="none" stroke="#FFFCF9" stroke-width=".9" opacity=".8"/>
      ${B.svg}`);
  }

  if (t === "editorial") {
    const L = w * .11, ts = fit(title, w * .78, w * .15), es = w * .028, ds = w * .038, lh = ts * 1.04;
    let y = h * .17, bodyOut = "";
    bodyOut += `<text x="${L}" y="${y}" font-family="${SANS}" font-size="${es.toFixed(1)}" fill="${c[1]}" letter-spacing="${(w * .016).toFixed(1)}">${E(i.line1.toUpperCase())}</text>`;
    title.forEach((l, ix) => { y += ix ? lh : ts * 1.25; bodyOut += `<text x="${L}" y="${y.toFixed(1)}" font-family="${SERIF}" font-size="${ts.toFixed(1)}" fill="#FFFDFB" font-weight="300">${E(l)}</text>`; });
    y = Math.max(y + ts * .55, h * .55); bodyOut += `<rect x="${L}" y="${y.toFixed(1)}" width="${(w * .13).toFixed(1)}" height="1.6" fill="${c[1]}"/>`;
    y += ds * 2; bodyOut += `<text x="${L}" y="${y.toFixed(1)}" font-family="${SERIF}" font-size="${ds.toFixed(1)}" fill="#FFFDFB" opacity=".93">${E(i.line3)}</text>`;
    y += ds * 1.4; bodyOut += `<text x="${L}" y="${y.toFixed(1)}" font-family="${SERIF}" font-size="${ds.toFixed(1)}" fill="#FFFDFB" opacity=".93">${E(i.line4)}</text>`;
    return box(`${bg}
      <rect width="${w}" height="${h}" fill="${c[4]}" opacity="${photoUrl ? ".72" : "1"}"/>
      <line x1="${L}" y1="${h * .1}" x2="${w - L}" y2="${h * .1}" stroke="${c[0]}" stroke-width=".8" opacity=".45"/>
      ${bodyOut}
      <line x1="${L}" y1="${h * .82}" x2="${w - L}" y2="${h * .82}" stroke="${c[0]}" stroke-width=".8" opacity=".28"/>
      <text x="${L}" y="${h * .885}" font-family="${SANS}" font-size="${(w * .026).toFixed(1)}" fill="${c[1]}" letter-spacing="${(w * .005).toFixed(1)}">${E(i.line5.slice(0, 38))}</text>
      <circle cx="${w - L}" cy="${h * .878}" r="${(w * .016).toFixed(1)}" fill="${c[1]}"/>`);
  }

  if (t === "monogramme") {
    const ts = fit(title, w * .6, w * .125), cy = h * .215, R = w * .105;
    const B = block(i, w / 2, h * .4 - lift, w, title, ts, { ink: c[4]!, soft: c[2]! });
    return box(`${bg}
      <rect x="${w * .06}" y="${h * .043}" width="${w * .88}" height="${h * .914}" fill="${c[0]}" opacity=".9"/>
      <rect x="${w * .08}" y="${h * .057}" width="${w * .84}" height="${h * .886}" fill="none" stroke="${c[2]}" stroke-width=".6" opacity=".6"/>
      <circle cx="${w / 2}" cy="${cy}" r="${R}" fill="${c[1]}" opacity=".5"/>
      <circle cx="${w / 2}" cy="${cy}" r="${R}" fill="none" stroke="${c[2]}" stroke-width=".9"/>
      <text x="${w / 2}" y="${cy + R * .32}" text-anchor="middle" font-family="${SERIF}" font-size="${(R * .82).toFixed(1)}" fill="${c[4]}" font-style="italic" font-weight="300">${E(initials(i.line2))}</text>
      ${B.svg}`);
  }

  const ts = fit(title, w * .6, w * .14);
  const B = block(i, w / 2, h * .36 - lift, w, title, ts, { ink: c[4]!, soft: c[2]! });
  return box(`${bg}
    <rect x="${w * .095}" y="${h * .11}" width="${w * .81}" height="${h * .78}" rx="${(w * .055).toFixed(1)}" fill="#FFFDFB" opacity=".95"/>
    ${B.svg}`);
}

export const INV_TEMPLATES: [string, string][] = [["arche", "Arche"], ["botanique", "Botanique"], ["editorial", "Éditorial"], ["monogramme", "Monogramme"], ["confetti", "Confetti"]];
export const TEMPLATES: string[] = INV_TEMPLATES.map(x => x[0]);

/* ---------- LOGOS ---------- */
/** Trois compositions typographiques du nom sur la photo d'ambiance de la marque
    (photoUrl(p, "brand")). Le nom est le seul dessin : une marque se reconnaît à ses lettres. */
export function logoCard(name: string, c: string[], kind: string, w = 200, photoUrl?: string | null): string {
  const h = w * .72; void (_iid++);
  const ini = initials(name), short = name.length > 14 ? name.slice(0, 14) : name;
  const S = "Fraunces, Georgia, serif", N = "Instrument Sans, sans-serif";
  const open = `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">${backdrop(photoUrl, w, h, c[0]!)}`;
  if (kind === "monogramme") return `${open}
    <circle cx="${w / 2}" cy="${h * .42}" r="${h * .27}" fill="#FFFDFB" opacity=".88"/>
    <circle cx="${w / 2}" cy="${h * .42}" r="${h * .24}" fill="none" stroke="${c[2]}" stroke-width="1"/>
    <text x="${w / 2}" y="${h * .5}" text-anchor="middle" font-family="${S}" font-size="${h * .26}" font-style="italic" font-weight="300" fill="${c[4]}">${E(ini)}</text>
    <rect x="${w * .2}" y="${h * .74}" width="${w * .6}" height="${h * .14}" fill="#FFFDFB" opacity=".85"/>
    <text x="${w / 2}" y="${h * .84}" text-anchor="middle" font-family="${N}" font-size="${h * .075}" letter-spacing="${w * .02}" fill="${c[3]}">${E(short.toUpperCase())}</text></svg>`;
  if (kind === "embleme") return `${open}
    <rect x="${w * .16}" y="${h * .18}" width="${w * .68}" height="${h * .64}" fill="#FFFDFB" opacity=".88"/>
    <rect x="${w * .2}" y="${h * .24}" width="${w * .6}" height="${h * .52}" fill="none" stroke="${c[2]}" stroke-width=".9"/>
    <text x="${w / 2}" y="${h * .55}" text-anchor="middle" font-family="${S}" font-size="${Math.min(h * .16, w * .5 / (short.length * .5))}" fill="${c[4]}">${E(short)}</text></svg>`;
  return `${open}
    <rect x="0" y="${h * .3}" width="${w}" height="${h * .46}" fill="#FFFDFB" opacity=".86"/>
    <text x="${w / 2}" y="${h * .55}" text-anchor="middle" font-family="${S}" font-size="${Math.min(h * .2, w * .72 / (short.length * .5))}" fill="${c[4]}">${E(short)}</text>
    <line x1="${w * .35}" y1="${h * .63}" x2="${w * .65}" y2="${h * .63}" stroke="${c[2]}" stroke-width=".7"/>
    <text x="${w / 2}" y="${h * .71}" text-anchor="middle" font-family="${N}" font-size="${h * .07}" letter-spacing="${w * .018}" fill="${c[3]}">COTONOU · PETITE SÉRIE</text></svg>`;
}

/* ---------- ICÔNES STUDIO ---------- */
/** Petites icônes trait fin pour les listes et menus (pas des visuels de projet) : jamais
    d'emoji ni d'image de banque. */
export function studioIcon(id: string): string {
  const body: Record<string, string> = {
    event: `<path d="M12 3c-3.3 0-5.6 2.7-5.6 5.8 0 3.5 2.6 6.7 5.6 6.7s5.6-3.2 5.6-6.7C17.6 5.7 15.3 3 12 3Z" fill="none" stroke="currentColor" stroke-width="1.3"/>
      <path d="M12 15.4 11 17.6h2l-.9 3.4" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>
      <ellipse cx="9.8" cy="7.3" rx="1.3" ry="1.9" fill="currentColor" opacity=".45"/>`,
    brand: `<path d="M12 12.2c-1.7-2.6-4.5-4-6.6-3-1.6.7-1.9 2.6-.5 3.7 1.6 1.3 4.5 1 7.1-.7Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M12 12.2c1.7-2.6 4.5-4 6.6-3 1.6.7 1.9 2.6.5 3.7-1.6 1.3-4.5 1-7.1-.7Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>
      <circle cx="12" cy="12.2" r="1.3" fill="currentColor"/><path d="M12 13.5v6.8" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/>`,
    beauty: `<path d="M9.6 9h4.8l-.9 3.8h-3l-.9-3.8Z" fill="currentColor" opacity=".8"/>
      <rect x="8.6" y="12.8" width="6.8" height="6.6" rx="1.4" fill="none" stroke="currentColor" stroke-width="1.2"/>
      <path d="M9.1 12.8h5.8" stroke="currentColor" stroke-width=".9"/>`,
    // Carrière (clé « tech ») : une mallette, valable pour tous les métiers.
    tech: `<rect x="4" y="8" width="16" height="11" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.3"/>
      <path d="M9.2 8V6.4c0-.8.6-1.4 1.4-1.4h2.8c.8 0 1.4.6 1.4 1.4V8" fill="none" stroke="currentColor" stroke-width="1.2"/>
      <path d="M4 12.6h16" stroke="currentColor" stroke-width="1.1"/><rect x="10.8" y="11.6" width="2.4" height="2" rx=".5" fill="currentColor"/>`,
    // Money Studio : cercle financier & devise sobre
    money: `<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.3"/>
      <path d="M12 7.2v9.6M9.5 9.6c.6-.7 1.4-1 2.5-1 1.6 0 2.6.8 2.6 1.9 0 2.2-5.2 1.6-5.2 3.8 0 1.1 1 1.9 2.6 1.9 1.1 0 2-.4 2.6-1.1" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>`,
  };
  return `<svg viewBox="0 0 24 24" width="15" height="15" xmlns="http://www.w3.org/2000/svg">${body[id] || body.event}</svg>`;
}

/* ---------- PHOTOS FIXES DE L'INTERFACE ----------
   Pages sans projet derrière (accueil, connexion, aperçu Creative DNA, fiches produit du
   catalogue beauté) : des photos générées une fois pour toutes avec le même modèle, dans
   les couleurs de la marque ou de chaque palette (backend/scripts/generate-static-images.ts),
   servies depuis frontend/public/images. Ce ne sont pas des images de banque : elles sont
   produites par nous et régénérables par le même script. */
export const UI_PHOTO: Record<"event" | "brand" | "beauty" | "tech" | "money" | "invitation", string> = {
  event: "/images/ui/event.jpg",
  brand: "/images/ui/brand.jpg",
  beauty: "/images/ui/beauty.jpg",
  tech: "/images/ui/tech.jpg",
  money: "/images/ui/tech.jpg",
  invitation: "/images/ui/invitation.jpg",
};
/** Aperçu d'une palette (écran de création, profil) : une photo par clé de palette. */
export const paletteUiPhoto = (key: string) => `/images/palettes/${key}.jpg`;
/** Fiche produit du catalogue beauté : une photo par catégorie (nettoyant, serum...). */
export const productUiPhoto = (category: string) => `/images/produits/${category}.jpg`;
export const uiPhoto = (src: string, alt: string, cls = "scene") => `<img src="${E(src)}" alt="${E(alt)}" class="${cls}" loading="lazy">`;
