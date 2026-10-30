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
/** Taille de police pour qu'une ligne tienne dans `avail` : `em` est la largeur moyenne d'un
    caractère, espacement des lettres compris, en fraction de la taille (capitales espacées
    vers 0,8, bas de casse vers 0,55). */
export const fitLine = (text: string, avail: number, max: number, em: number): number =>
  Math.min(max, avail / (Math.max(text.length, 1) * em));
export const initials = (s: unknown): string =>
  (String(s).split(/\s+/).filter(w => /^\p{L}/u.test(w)).slice(0, 2).map(w => w[0]!.toUpperCase()).join("") || "A");

/** Fond de carte : la photo générée, cadrée pour remplir, sinon un aplat de la palette. */
function backdrop(url: string | null | undefined, w: number, h: number, fallback: string): string {
  if (!url) return `<rect width="${w}" height="${h}" fill="${fallback}"/>`;
  return `<image href="${E(url)}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/>`;
}

interface BlockCol { ink: string; soft: string; titleStyle?: string; }
/* bloc de texte centré, empilé séquentiellement avec séparateur d'orfèvre */
function block(i: InvitationView, cx: number, y0: number, w: number, title: string[], ts: number, col: BlockCol, goldGrad = ""): { svg: string; end: number } {
  const es = w * .028, ds = w * .04, fs = w * .027, lh = ts * 1.06;
  const t = (y: number, s: number, f: string, fill: string, txt: unknown, extra = "") =>
    `<text x="${cx}" y="${y.toFixed(1)}" text-anchor="middle" font-family="${f}" font-size="${s.toFixed(1)}" fill="${fill}" ${extra}>${E(txt)}</text>`;
  let y = y0, out = "";
  if (i.line1) {
    out += t(y, es, SANS, col.soft, i.line1.toUpperCase(), `letter-spacing="${(w * .016).toFixed(1)}" font-weight="600"`);
  }
  title.forEach((l, ix) => { y += ix ? lh : ts * 1.15; out += t(y, ts, SERIF, col.ink, l, col.titleStyle || ""); });
  y += ts * .55;
  const strokeCol = goldGrad || col.soft;
  const lw = w * .12;
  out += `<line x1="${(cx - lw).toFixed(1)}" y1="${y.toFixed(1)}" x2="${(cx + lw).toFixed(1)}" y2="${y.toFixed(1)}" stroke="${strokeCol}" stroke-width="0.8"/>
    <polygon points="${cx},${(y - 2.5).toFixed(1)} ${(cx + 2.5).toFixed(1)},${y.toFixed(1)} ${cx},${(y + 2.5).toFixed(1)} ${(cx - 2.5).toFixed(1)},${y.toFixed(1)}" fill="${strokeCol}"/>`;
  if (i.line3) { y += ds * 1.6; out += t(y, ds, SERIF, col.ink, i.line3, `font-weight="400"`); }
  if (i.line4) { y += ds * 1.35; out += t(y, ds, SERIF, col.ink, i.line4, `font-weight="400"`); }
  if (i.line5) { y += ds * 2.1; out += t(y, fs, SANS, col.soft, i.line5.slice(0, 42), `letter-spacing="${(w * .006).toFixed(1)}"`); }
  return { svg: out, end: y };
}

/** Carte d'invitation : cinq mises en page prestigieuses du texte sur photo de fond ou vélin d'orfèvre.
    `photoUrl` vient de photoUrl(p, "invitation") côté projet, ou de la page publique (PublicInvite.photo). */
export function invitationCard(p: { invitation: InvitationView }, w = 340, tpl?: string, photoUrl?: string | null): string {
  const i = p.invitation, t = tpl || i.template || "arche", h = w * 1.4, id = "i" + (_iid++);
  const c = i.palette || [i.bg, i.bg, i.accent, i.accent, i.ink];
  const title = wrap(i.line2, 12);
  const goldLight = "#F6E3BA", goldMid = "#D4AF37", goldDark = "#9B7216";
  const defs = `
    <defs>
      <linearGradient id="${id}-gold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${goldLight}"/>
        <stop offset="40%" stop-color="${goldMid}"/>
        <stop offset="75%" stop-color="${goldDark}"/>
        <stop offset="100%" stop-color="${goldLight}"/>
      </linearGradient>
      <linearGradient id="${id}-paper" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#FFFCFA"/>
        <stop offset="100%" stop-color="#F9F4EE"/>
      </linearGradient>
      <linearGradient id="${id}-bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#FFFDFB"/>
        <stop offset="100%" stop-color="${c[0] || "#F5EFEB"}"/>
      </linearGradient>
      <filter id="${id}-shadow" x="-8%" y="-8%" width="120%" height="120%">
        <feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="rgba(43,31,34,0.18)"/>
      </filter>
      <filter id="${id}-soft-shadow" x="-6%" y="-6%" width="112%" height="112%">
        <feDropShadow dx="0" dy="3" stdDeviation="5" flood-color="rgba(43,31,34,0.10)"/>
      </filter>
    </defs>`;
  const box = (inner: string) => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg" style="max-width:100%;height:auto;border-radius:12px;box-shadow:0 26px 52px -28px rgba(43,31,34,.45);overflow:hidden">${defs}${inner}</svg>`;
  const lift = (title.length - 1) * w * .038;
  const bg = backdrop(photoUrl, w, h, `url(#${id}-bg)`);

  if (t === "arche") {
    const ts = fit(title, w * .62, w * .145), m = w * .085, aw = w - m * 2, top = h * .085, r = aw / 2, bot = h * .82;
    const B = block(i, w / 2, h * .31 - lift, w, title, ts, { ink: c[4]!, soft: c[2]!, titleStyle: 'font-style="italic" font-weight="300"' }, `url(#${id}-gold)`);
    const rsvpY = h * .9;
    return box(`${bg}
      <!-- Arche principale en vélin ivoire avec ombre portée -->
      <path d="M${m} ${bot} V${top + r} A${r} ${r} 0 0 1 ${m + aw} ${top + r} V${bot} Z" fill="url(#${id}-paper)" opacity="${photoUrl ? ".94" : "1"}" filter="url(#${id}-shadow)"/>
      <!-- Filet d'or extérieur de l'arche -->
      <path d="M${m + 4} ${bot - 4} V${top + r + 4} A${r - 4} ${r - 4} 0 0 1 ${m + aw - 4} ${top + r + 4} V${bot - 4} Z" fill="none" stroke="url(#${id}-gold)" stroke-width="1.2"/>
      <!-- Filet pointillé intérieur -->
      <path d="M${m + 7.5} ${bot - 7.5} V${top + r + 7.5} A${r - 7.5} ${r - 7.5} 0 0 1 ${m + aw - 7.5} ${top + r + 7.5} V${bot - 7.5} Z" fill="none" stroke="url(#${id}-gold)" stroke-width="0.6" stroke-dasharray="3 2" opacity=".7"/>
      <!-- Clé de voûte : étoile d'orfèvre en sommet d'arche -->
      <path d="M${w / 2} ${top + 13} L${w / 2 + 3} ${top + 18} L${w / 2 + 8} ${top + 19} L${w / 2 + 4} ${top + 22.5} L${w / 2 + 5} ${top + 27} L${w / 2} ${top + 24} L${w / 2 - 5} ${top + 27} L${w / 2 - 4} ${top + 22.5} L${w / 2 - 8} ${top + 19} L${w / 2 - 3} ${top + 18} Z" fill="url(#${id}-gold)"/>
      ${B.svg}
      <!-- Capsule RSVP dorée -->
      <rect x="${w * .16}" y="${rsvpY - h * .03}" width="${w * .68}" height="${h * .06}" rx="${h * .03}" fill="#FFFDFB" opacity=".96" stroke="url(#${id}-gold)" stroke-width="0.9" filter="url(#${id}-soft-shadow)"/>
      <text x="${w / 2}" y="${rsvpY + h * .012}" text-anchor="middle" font-family="${SANS}" font-size="${(w * .027).toFixed(1)}" font-weight="600" fill="${c[4] || "#2B1F22"}" letter-spacing="${(w * .014).toFixed(1)}">${E((i.rsvp || "CONFIRMATION SOUHAITÉE").toUpperCase())}</text>`);
  }

  if (t === "botanique") {
    const ts = fit(title, w * .66, w * .15);
    const B = block(i, w / 2, h * .34 - lift, w, title, ts, { ink: c[4]!, soft: c[2]! }, `url(#${id}-gold)`);
    const m = w * .07;
    return box(`${bg}
      <!-- Cartouche vélin central -->
      <rect x="${m}" y="${m}" width="${w - m * 2}" height="${h - m * 2}" rx="10" fill="url(#${id}-paper)" opacity="${photoUrl ? ".93" : "1"}" filter="url(#${id}-shadow)"/>
      <rect x="${m + 5}" y="${m + 5}" width="${w - m * 2 - 10}" height="${h - m * 2 - 10}" rx="6" fill="none" stroke="url(#${id}-gold)" stroke-width="1.2"/>
      <rect x="${m + 8.5}" y="${m + 8.5}" width="${w - m * 2 - 17}" height="${h - m * 2 - 17}" rx="4" fill="none" stroke="url(#${id}-gold)" stroke-width="0.6" stroke-dasharray="3 2" opacity=".7"/>
      
      <!-- Ornements floraux aux 4 coins -->
      <!-- Haut gauche -->
      <path d="M${m + 7} ${m + 22} L${m + 7} ${m + 7} L${m + 22} ${m + 7} M${m + 12} ${m + 12} Q${m + 19} ${m + 19} ${m + 25} ${m + 12} M${m + 12} ${m + 12} Q${m + 19} ${m + 19} ${m + 12} ${m + 25}" fill="none" stroke="url(#${id}-gold)" stroke-width="1.1"/>
      <!-- Haut droite -->
      <path d="M${w - m - 7} ${m + 22} L${w - m - 7} ${m + 7} L${w - m - 22} ${m + 7} M${w - m - 12} ${m + 12} Q${w - m - 19} ${m + 19} ${w - m - 25} ${m + 12} M${w - m - 12} ${m + 12} Q${w - m - 19} ${m + 19} ${w - m - 12} ${m + 25}" fill="none" stroke="url(#${id}-gold)" stroke-width="1.1"/>
      <!-- Bas gauche -->
      <path d="M${m + 7} ${h - m - 22} L${m + 7} ${h - m - 7} L${m + 22} ${h - m - 7} M${m + 12} ${h - m - 12} Q${m + 19} ${h - m - 19} ${m + 25} ${h - m - 12} M${m + 12} ${h - m - 12} Q${m + 19} ${h - m - 19} ${m + 12} ${h - m - 25}" fill="none" stroke="url(#${id}-gold)" stroke-width="1.1"/>
      <!-- Bas droite -->
      <path d="M${w - m - 7} ${h - m - 22} L${w - m - 7} ${h - m - 7} L${w - m - 22} ${h - m - 7} M${w - m - 12} ${h - m - 12} Q${w - m - 19} ${h - m - 19} ${w - m - 25} ${h - m - 12} M${w - m - 12} ${h - m - 12} Q${w - m - 19} ${h - m - 19} ${w - m - 12} ${h - m - 25}" fill="none" stroke="url(#${id}-gold)" stroke-width="1.1"/>
      
      <!-- Fleuron au centre supérieur -->
      <path d="M${w / 2 - 18} ${m + 24} Q${w / 2} ${m + 21} ${w / 2 + 18} ${m + 24} M${w / 2} ${m + 18} L${w / 2} ${m + 25}" fill="none" stroke="url(#${id}-gold)" stroke-width="1.2"/>
      <circle cx="${w / 2}" cy="${m + 18}" r="2" fill="url(#${id}-gold)"/>
      ${B.svg}`);
  }

  if (t === "editorial") {
    const L = w * .11, ts = fit(title, w * .78, w * .15), es = w * .028, ds = w * .038, lh = ts * 1.04;
    let y = h * .19, bodyOut = "";
    bodyOut += `<text x="${L}" y="${y}" font-family="${SANS}" font-size="${es.toFixed(1)}" font-weight="600" fill="url(#${id}-gold)" letter-spacing="${(w * .02).toFixed(1)}">${E(i.line1.toUpperCase())}</text>`;
    title.forEach((l, ix) => { y += ix ? lh : ts * 1.25; bodyOut += `<text x="${L}" y="${y.toFixed(1)}" font-family="${SERIF}" font-size="${ts.toFixed(1)}" fill="#FFFDFB" font-weight="300">${E(l)}</text>`; });
    y = Math.max(y + ts * .55, h * .54);
    bodyOut += `<line x1="${L}" y1="${y.toFixed(1)}" x2="${(L + w * .18).toFixed(1)}" y2="${y.toFixed(1)}" stroke="url(#${id}-gold)" stroke-width="1.5"/>`;
    y += ds * 2; bodyOut += `<text x="${L}" y="${y.toFixed(1)}" font-family="${SERIF}" font-size="${ds.toFixed(1)}" fill="#FFFDFB" opacity=".95">${E(i.line3)}</text>`;
    y += ds * 1.4; bodyOut += `<text x="${L}" y="${y.toFixed(1)}" font-family="${SERIF}" font-size="${ds.toFixed(1)}" fill="#FFFDFB" opacity=".95">${E(i.line4)}</text>`;
    return box(`${bg}
      <!-- Voile sombre couture -->
      <rect width="${w}" height="${h}" fill="${c[4] || "#1A1517"}" opacity="${photoUrl ? ".76" : "1"}"/>
      <!-- Encadrement doré minimaliste -->
      <rect x="${w * .05}" y="${w * .05}" width="${w * .9}" height="${h - w * .1}" fill="none" stroke="url(#${id}-gold)" stroke-width="0.8" opacity=".7"/>
      <!-- Timbre d'édition en haut à droite -->
      <rect x="${w * .71}" y="${h * .065}" width="${w * .21}" height="${h * .04}" rx="4" fill="none" stroke="url(#${id}-gold)" stroke-width="0.8"/>
      <text x="${w * .815}" y="${h * .092}" text-anchor="middle" font-family="${SANS}" font-size="${(w * .024).toFixed(1)}" font-weight="600" fill="url(#${id}-gold)" letter-spacing="1.2">ÉDITION N° 1</text>
      ${bodyOut}
      <!-- Ligne de pied et note -->
      <line x1="${L}" y1="${h * .83}" x2="${w - L}" y2="${h * .83}" stroke="url(#${id}-gold)" stroke-width="0.8" opacity=".4"/>
      <text x="${L}" y="${h * .89}" font-family="${SANS}" font-size="${(w * .026).toFixed(1)}" fill="url(#${id}-gold)" letter-spacing="${(w * .006).toFixed(1)}">${E(i.line5.slice(0, 38))}</text>
      <circle cx="${w - L}" cy="${h * .885}" r="${(w * .016).toFixed(1)}" fill="url(#${id}-gold)"/>`);
  }

  if (t === "monogramme") {
    const ts = fit(title, w * .6, w * .125), cy = h * .215, R = w * .115;
    const B = block(i, w / 2, h * .41 - lift, w, title, ts, { ink: c[4]!, soft: c[2]! }, `url(#${id}-gold)`);
    const m = w * .06;
    return box(`${bg}
      <!-- Cartouche vélin avec passe-partout -->
      <rect x="${m}" y="${m}" width="${w - m * 2}" height="${h - m * 2}" rx="8" fill="url(#${id}-paper)" opacity="${photoUrl ? ".93" : "1"}" filter="url(#${id}-shadow)"/>
      <rect x="${m + 5}" y="${m + 5}" width="${w - m * 2 - 10}" height="${h - m * 2 - 10}" rx="6" fill="none" stroke="url(#${id}-gold)" stroke-width="1.2"/>
      <rect x="${m + 8.5}" y="${m + 8.5}" width="${w - m * 2 - 17}" height="${h - m * 2 - 17}" rx="4" fill="none" stroke="url(#${id}-gold)" stroke-width="0.6" stroke-dasharray="3 2" opacity=".7"/>
      
      <!-- Sceau doré circulaire en relief -->
      <circle cx="${w / 2}" cy="${cy}" r="${R}" fill="#FFFDFB" filter="url(#${id}-soft-shadow)"/>
      <circle cx="${w / 2}" cy="${cy}" r="${R}" fill="none" stroke="url(#${id}-gold)" stroke-width="1.8"/>
      <circle cx="${w / 2}" cy="${cy}" r="${R}" fill="none" stroke="url(#${id}-gold)" stroke-width="0.7" stroke-dasharray="2.5 1.5"/>
      <!-- Étoile d'orfèvre sur le sceau -->
      <path d="M${w / 2} ${cy - R + 4} L${w / 2 + 2} ${cy - R + 7} L${w / 2 + 5} ${cy - R + 7} L${w / 2 + 2.5} ${cy - R + 9} L${w / 2 + 3.5} ${cy - R + 12} L${w / 2} ${cy - R + 10} L${w / 2 - 3.5} ${cy - R + 12} L${w / 2 - 2.5} ${cy - R + 9} L${w / 2 - 5} ${cy - R + 7} L${w / 2 - 2} ${cy - R + 7} Z" fill="url(#${id}-gold)"/>
      <!-- Initiales gravées -->
      <text x="${w / 2}" y="${cy + R * .33}" text-anchor="middle" font-family="${SERIF}" font-size="${(R * .82).toFixed(1)}" fill="${c[4] || "#2B1F22"}" font-style="italic" font-weight="300">${E(initials(i.line2))}</text>
      ${B.svg}`);
  }

  const ts = fit(title, w * .6, w * .14);
  const B = block(i, w / 2, h * .36 - lift, w, title, ts, { ink: c[4]!, soft: c[2]! }, `url(#${id}-gold)`);
  const m = w * .07;
  return box(`${bg}
    <!-- Cartouche central avec bordures festives et étoiles -->
    <rect x="${m}" y="${m}" width="${w - m * 2}" height="${h - m * 2}" rx="14" fill="url(#${id}-paper)" opacity="${photoUrl ? ".93" : "1"}" filter="url(#${id}-shadow)"/>
    <rect x="${m + 5}" y="${m + 5}" width="${w - m * 2 - 10}" height="${h - m * 2 - 10}" rx="10" fill="none" stroke="url(#${id}-gold)" stroke-width="1.2"/>
    <rect x="${m + 8.5}" y="${m + 8.5}" width="${w - m * 2 - 17}" height="${h - m * 2 - 17}" rx="8" fill="none" stroke="url(#${id}-gold)" stroke-width="0.6" stroke-dasharray="3 2" opacity=".65"/>
    
    <!-- Étoiles d'or et confettis de gala -->
    <circle cx="${w * .18}" cy="${h * .13}" r="2" fill="url(#${id}-gold)" opacity=".8"/>
    <circle cx="${w * .82}" cy="${h * .14}" r="2.5" fill="url(#${id}-gold)" opacity=".7"/>
    <circle cx="${w * .15}" cy="${h * .84}" r="2" fill="url(#${id}-gold)" opacity=".6"/>
    <circle cx="${w * .85}" cy="${h * .83}" r="1.8" fill="url(#${id}-gold)" opacity=".7"/>
    <!-- Étoile 4 branches orfèvre -->
    <path d="M${w * .8} ${h * .18 - 4} L${w * .8 + 3} ${h * .18} L${w * .8} ${h * .18 + 4} L${w * .8 - 3} ${h * .18} Z" fill="url(#${id}-gold)"/>
    <path d="M${w * .2} ${h * .8 - 4} L${w * .2 + 3} ${h * .8} L${w * .2} ${h * .8 + 4} L${w * .2 - 3} ${h * .8} Z" fill="url(#${id}-gold)"/>
    ${B.svg}`);
}

export const INV_TEMPLATES: [string, string][] = [["arche", "Arche"], ["botanique", "Botanique"], ["editorial", "Éditorial"], ["monogramme", "Monogramme"], ["confetti", "Confetti"]];
export const TEMPLATES: string[] = INV_TEMPLATES.map(x => x[0]);

/* ---------- LOGOS HAUTE COUTURE ---------- */
/** Trois compositions graphiques et typographiques prestigieuses du nom de marque
    avec dégradés dorures, sceaux de joaillerie et cartouches de luxe. */
export function logoCard(name: string, c: string[], kind: string, w = 240, photoUrl?: string | null): string {
  const h = w * .72;
  const uid = "lg" + (_iid++);
  const ini = initials(name), short = name.length > 15 ? name.slice(0, 14) + "…" : name;
  const S = "Fraunces, Georgia, serif", N = "Instrument Sans, sans-serif";
  const primaryInk = c[4] || "#2B1F22";
  const goldLight = "#F6E3BA", goldMid = "#D4AF37", goldDark = "#9B7216";

  const defs = `
    <defs>
      <linearGradient id="${uid}-gold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${goldLight}"/>
        <stop offset="40%" stop-color="${goldMid}"/>
        <stop offset="75%" stop-color="${goldDark}"/>
        <stop offset="100%" stop-color="${goldLight}"/>
      </linearGradient>
      <linearGradient id="${uid}-bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#FFFCFA"/>
        <stop offset="100%" stop-color="${c[0] || "#F7EFEA"}"/>
      </linearGradient>
      <filter id="${uid}-shadow" x="-8%" y="-8%" width="120%" height="120%">
        <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="rgba(43,31,34,0.12)"/>
      </filter>
    </defs>`;

  const open = `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block;border-radius:12px;box-shadow:0 8px 24px -10px rgba(43,31,34,0.18)">${defs}${backdrop(photoUrl, w, h, `url(#${uid}-bg)`)}`;

  if (kind === "monogramme") {
    const cx = w / 2, cy = h * .44, r = h * .27;
    return `${open}
      <!-- Carte médaillon joaillerie -->
      <rect x="${w * .04}" y="${h * .06}" width="${w * .92}" height="${h * .88}" rx="10" fill="url(#${uid}-bg)" opacity="${photoUrl ? ".88" : "1"}" filter="url(#${uid}-shadow)"/>
      <rect x="${w * .06}" y="${h * .085}" width="${w * .88}" height="${h * .83}" rx="8" fill="none" stroke="url(#${uid}-gold)" stroke-width="0.8" opacity=".7"/>
      
      <!-- Sceau circulaire brossé -->
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFFDFB" opacity=".95"/>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="url(#${uid}-gold)" stroke-width="1.6"/>
      <circle cx="${cx}" cy="${cy}" r="${r - 3.5}" fill="none" stroke="url(#${uid}-gold)" stroke-width="0.7" stroke-dasharray="2.5 1.5"/>
      
      <!-- Étoile d'orfèvre supérieure -->
      <path d="M${cx} ${cy - r + 6} L${cx + 2} ${cy - r + 9} L${cx + 5} ${cy - r + 9} L${cx + 2.5} ${cy - r + 11} L${cx + 3.5} ${cy - r + 14} L${cx} ${cy - r + 12} L${cx - 3.5} ${cy - r + 14} L${cx - 2.5} ${cy - r + 11} L${cx - 5} ${cy - r + 9} L${cx - 2} ${cy - r + 9} Z" fill="url(#${uid}-gold)"/>
      
      <!-- Initiales Monogramme -->
      <text x="${cx}" y="${cy + r * .33}" text-anchor="middle" font-family="${S}" font-size="${(r * .82).toFixed(1)}" font-style="italic" font-weight="300" fill="${primaryInk}" letter-spacing="1">${E(ini)}</text>
      
      <!-- Cartouche nom complet -->
      <rect x="${w * .18}" y="${h * .75}" width="${w * .64}" height="${h * .15}" rx="999" fill="#FFFDFB" opacity=".95" stroke="url(#${uid}-gold)" stroke-width="0.8"/>
      ${(() => { const fs = fitLine(short, w * .54, h * .076, .82); return `<text x="${cx}" y="${h * .825 + fs * .36}" text-anchor="middle" font-family="${N}" font-size="${fs.toFixed(1)}" font-weight="600" letter-spacing="${(fs * .16).toFixed(1)}" fill="${primaryInk}">${E(short.toUpperCase())}</text>`; })()}
    </svg>`;
  }

  if (kind === "embleme") {
    const cx = w / 2, cy = h * .5;
    return `${open}
      <!-- Blason haute couture biseauté -->
      <rect x="${w * .05}" y="${h * .07}" width="${w * .9}" height="${h * .86}" rx="8" fill="url(#${uid}-bg)" opacity="${photoUrl ? ".88" : "1"}" filter="url(#${uid}-shadow)"/>
      <rect x="${w * .08}" y="${h * .11}" width="${w * .84}" height="${h * .78}" rx="6" fill="none" stroke="url(#${uid}-gold)" stroke-width="1.2"/>
      <rect x="${w * .105}" y="${h * .145}" width="${w * .79}" height="${h * .71}" rx="4" fill="none" stroke="url(#${uid}-gold)" stroke-width="0.6" stroke-dasharray="3 2" opacity=".7"/>
      
      <!-- Fleuron géométrique chic -->
      <path d="M${cx} ${h * .22} L${cx + 6} ${h * .27} L${cx} ${h * .32} L${cx - 6} ${h * .27} Z" fill="url(#${uid}-gold)"/>
      
      <!-- Nom de marque majestueux -->
      <text x="${cx}" y="${cy + 2}" text-anchor="middle" font-family="${S}" font-size="${fitLine(short, w * .68, h * .19, .56).toFixed(1)}" font-weight="400" fill="${primaryInk}" letter-spacing="0.5">${E(short)}</text>
      
      <!-- Filet d'or et sous-titre prestigieux -->
      <line x1="${cx - w * .22}" y1="${h * .68}" x2="${cx + w * .22}" y2="${h * .68}" stroke="url(#${uid}-gold)" stroke-width="0.8"/>
      <circle cx="${cx}" cy="${h * .68}" r="2" fill="url(#${uid}-gold)"/>
      ${(() => { const fs = fitLine("MAISON DE CRÉATION", w * .66, h * .068, .86); return `<text x="${cx}" y="${h * .79}" text-anchor="middle" font-family="${N}" font-size="${fs.toFixed(1)}" font-weight="500" letter-spacing="${(fs * .2).toFixed(1)}" fill="${c[2] || "#8A641B"}">MAISON DE CRÉATION</text>`; })()}
    </svg>`;
  }

  // Wordmark typographique Place Vendôme
  const cx = w / 2;
  return `${open}
    <!-- Plaque d'enseigne haute parfumerie -->
    <rect x="${w * .04}" y="${h * .06}" width="${w * .92}" height="${h * .88}" rx="6" fill="url(#${uid}-bg)" opacity="${photoUrl ? ".88" : "1"}" filter="url(#${uid}-shadow)"/>
    <rect x="${w * .07}" y="${h * .1}" width="${w * .86}" height="${h * .8}" fill="none" stroke="url(#${uid}-gold)" stroke-width="0.9"/>
    
    <!-- Ornements d'angle -->
    <path d="M${w * .07} ${h * .1 + 8} L${w * .07} ${h * .1} L${w * .07 + 8} ${h * .1}" fill="none" stroke="url(#${uid}-gold)" stroke-width="1.6"/>
    <path d="M${w * .93 - 8} ${h * .1} L${w * .93} ${h * .1} L${w * .93} ${h * .1 + 8}" fill="none" stroke="url(#${uid}-gold)" stroke-width="1.6"/>
    <path d="M${w * .07} ${h * .9 - 8} L${w * .07} ${h * .9} L${w * .07 + 8} ${h * .9}" fill="none" stroke="url(#${uid}-gold)" stroke-width="1.6"/>
    <path d="M${w * .93 - 8} ${h * .9} L${w * .93} ${h * .9} L${w * .93} ${h * .9 - 8}" fill="none" stroke="url(#${uid}-gold)" stroke-width="1.6"/>

    <!-- Nom de marque en lettres capitales pures -->
    <text x="${cx}" y="${h * .48}" text-anchor="middle" font-family="${S}" font-size="${fitLine(short, w * .74, h * .21, .86).toFixed(1)}" font-weight="400" fill="${primaryInk}" letter-spacing="${(fitLine(short, w * .74, h * .21, .86) * .12).toFixed(1)}">${E(short.toUpperCase())}</text>
    
    <line x1="${w * .28}" y1="${h * .62}" x2="${w * .72}" y2="${h * .62}" stroke="url(#${uid}-gold)" stroke-width="0.8"/>
    ${(() => { const fs = fitLine("ATELIER CRÉATIF · ÉDITION ORIGINALE", w * .74, h * .068, .84); return `<text x="${cx}" y="${h * .75}" text-anchor="middle" font-family="${N}" font-size="${fs.toFixed(1)}" font-weight="500" letter-spacing="${(fs * .18).toFixed(1)}" fill="${c[2] || "#8A641B"}">ATELIER CRÉATIF · ÉDITION ORIGINALE</text>`; })()}
  </svg>`;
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
  money: "/images/ui/money.jpg",
  invitation: "/images/ui/invitation.jpg",
};

/** Vignette photographique éditoriale pour un studio (remplace les icônes/emojis) */
export function studioThumbnail(id: string, size = 44, radius = "50%"): string {
  const photo = UI_PHOTO[id as keyof typeof UI_PHOTO] || UI_PHOTO.event;
  return `<div class="studio-thumb" style="width:${size}px;height:${size}px;min-width:${size}px;min-height:${size}px;border-radius:${radius};overflow:hidden;flex-shrink:0;box-shadow:0 2px 8px rgba(58,42,45,0.14);border:1.5px solid rgba(185,131,122,0.32);position:relative;background:#f5efe8;aspect-ratio:1/1">
    <img src="${E(photo)}" alt="${E(id)}" loading="lazy" style="width:100%;height:100%;display:block;object-fit:cover;border-radius:${radius}">
  </div>`;
}

/** Aperçu d'une palette (écran de création, profil) : une photo par clé de palette. */
export const paletteUiPhoto = (key: string) => `/images/palettes/${key}.jpg`;
/** Fiche produit du catalogue beauté : une photo par catégorie (nettoyant, serum...). */
export const productUiPhoto = (category: string) => `/images/produits/${category}.jpg`;
export const uiPhoto = (src: string, alt: string, cls = "scene") => `<img src="${E(src)}" alt="${E(alt)}" class="${cls}" loading="lazy">`;
