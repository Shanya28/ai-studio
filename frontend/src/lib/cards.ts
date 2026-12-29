/* ============================================================
   CARTE TYPOGRAPHIQUE : le logo
   Une photo générée en fond (backend/src/ai/images.ts) et du texte net posé par-dessus,
   pour que le nom de la marque soit toujours écrit juste. Le conteneur est un SVG pour que le
   texte se mette à l'échelle avec la carte et que le téléchargement donne un seul fichier
   (photo incluse en URI data), mais rien n'y est dessiné : ni fleur, ni motif, ni scène.
   Sans photo, la carte reste lisible sur un aplat de la palette et l'interface propose de
   régénérer la photo (lib/photo.ts).
   ============================================================ */

let _iid = 0;
const E = (s: unknown): string => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string));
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

/* ---------- PHOTOS FIXES DE L'INTERFACE ----------
   Générées une fois par backend/scripts/generate-static-images.ts et servies depuis
   frontend/public/images. Ce ne sont pas des images de banque : elles sont produites par nous
   et régénérables par le même script. */
export const BRAND_PHOTO = "/images/ui/brand.jpg";
