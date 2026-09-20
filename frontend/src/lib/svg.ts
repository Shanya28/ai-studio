import type { InvitationView } from "../types";

/* ============================================================
   SCÈNES SVG : moodboard dessiné à partir de la palette
   Logique de dessin copiée telle quelle depuis le prototype : aucun calcul
   ni tracé ne change, seuls des types de paramètres minimaux sont ajoutés.
   ============================================================ */

/** Vraie photo si un fournisseur d'images est branché côté serveur et l'a produite,
    sinon la scène SVG de secours (jamais une image de banque figée, voir CLAUDE.md).
    alt décrit ce que l'image montre : une photo générée est un contenu à part entière
    (une légende générique comme "Moodboard" ne dit rien de ce qu'elle représente
    vraiment), contrairement à la scène SVG de secours, décorative par nature. */
export function photoOr(url: string | null | undefined, kind: string, c: string[], alt: string): string {
  if (!url) return scene(kind, c);
  return `<img src="${String(url).replace(/"/g, "&quot;")}" alt="${String(alt).replace(/"/g, "&quot;")}" class="scene" loading="lazy">`;
}

let _gid = 0;
export function scene(kind: string, c: string[]): string {
  const id = "s" + (_gid++);
  const grad = (a: string, b: string) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const W = 200, H = 150, body: Record<string, string> = {};

  // Un vrai centre de table (nappe, bougies fines, bouquet), plutôt qu'une arche abstraite :
  // réutilise bloom()/sprig(), les mêmes fonctions qui dessinent déjà les fleurs d'invitation,
  // pour rester cohérent avec le reste du dessin plutôt que d'inventer des formes à part.
  body.table = `<defs>${grad(c[3]!, c[1]!)}</defs><rect width="${W}" height="${H}" fill="url(#${id})"/>
    <rect x="0" y="98" width="${W}" height="52" fill="${c[0]}"/>
    <rect x="0" y="98" width="${W}" height="9" fill="${c[1]}" opacity=".55"/>
    ${[36, 164].map(x => `<rect x="${x - 1.3}" y="74" width="2.6" height="32" rx="1.3" fill="#FFFDFB" opacity=".95"/><ellipse cx="${x}" cy="70" rx="3.2" ry="5.5" fill="${c[2]}"/><ellipse cx="${x}" cy="70" rx="1.4" ry="2.4" fill="#FFF3E2"/>`).join("")}
    ${[64, 136].map(x => `<ellipse cx="${x}" cy="121" rx="14" ry="12" fill="#fff" opacity=".96"/><circle cx="${x}" cy="121" r="8" fill="none" stroke="${c[2]}" stroke-width="1"/>`).join("")}
    ${sprig(88, 100, 30, -22, c[2]!, .55)}${sprig(112, 100, 28, 20, c[2]!, .5)}
    ${bloom(90, 76, 8, "#FFFDFB", c[2]!)}${bloom(108, 80, 6.5, c[1]!, c[2]!)}${bloom(99, 68, 5.5, "#FFFDFB", c[1]!)}`;

  body.cake = `<defs>${grad(c[1]!, c[0]!)}</defs><rect width="${W}" height="${H}" fill="url(#${id})"/>
    <ellipse cx="100" cy="140" rx="78" ry="12" fill="${c[2]}" opacity=".3"/>
    <rect x="52" y="86" width="96" height="48" rx="6" fill="#fff"/>
    <path d="M52 92 q12 12 24 0 q12 12 24 0 q12 12 24 0 q12 12 24 0 v-8 H52 Z" fill="${c[2]}" opacity=".55"/>
    <rect x="72" y="52" width="56" height="36" rx="5" fill="#fff"/>
    <path d="M72 58 q9 10 18 0 q9 10 18 0 q9 10 18 0 v-6 H72 Z" fill="${c[3]}" opacity=".5"/>
    ${[88, 100, 112].map(x => `<rect x="${x - 1.5}" y="34" width="3" height="18" fill="${c[2]}"/><ellipse cx="${x}" cy="31" rx="3" ry="5.5" fill="${c[1]}"/>`).join("")}
    <circle cx="66" cy="76" r="4" fill="${c[1]}"/><circle cx="134" cy="76" r="4" fill="${c[1]}"/>`;

  body.flowers = `<defs>${grad(c[0]!, c[1]!)}</defs><rect width="${W}" height="${H}" fill="url(#${id})"/>
    <path d="M78 150 L86 96 h28 l8 54 Z" fill="${c[3]}" opacity=".85"/>
    ${[[62, 52], [100, 34], [138, 54], [80, 74], [122, 74], [100, 62]].map(([x, y], i) => `
      <path d="M${x} ${y! + 6} Q100 82 100 96" stroke="${c[2]}" stroke-width="1.4" fill="none" opacity=".7"/>
      ${[0, 72, 144, 216, 288].map(a => `<ellipse cx="${x! + Math.cos(a * Math.PI / 180) * 8}" cy="${y! + Math.sin(a * Math.PI / 180) * 8}" rx="6.5" ry="5" fill="${i % 2 ? c[1] : "#fff"}" opacity=".95"/>`).join("")}
      <circle cx="${x}" cy="${y}" r="4" fill="${c[2]}"/>`).join("")}`;

  body.lights = `<defs>${grad(c[4]!, c[3]!)}</defs><rect width="${W}" height="${H}" fill="url(#${id})"/>
    ${[26, 60, 94].map(y => `<path d="M-4 ${y} Q100 ${y + 34} 204 ${y}" stroke="${c[0]}" stroke-width=".8" fill="none" opacity=".5"/>`).join("")}
    ${[26, 60, 94].map(y => [16, 52, 88, 124, 160, 192].map(x => {
      const dy = Math.sin((x / 200) * Math.PI) * 26;
      return `<circle cx="${x}" cy="${y + dy}" r="9" fill="${c[1]}" opacity=".22"/><circle cx="${x}" cy="${y + dy}" r="3.4" fill="#FFF3E2"/>`;
    }).join("")).join("")}`;

  body.drape = `<defs>${grad(c[1]!, c[3]!)}</defs><rect width="${W}" height="${H}" fill="url(#${id})"/>
    ${[0, 1, 2, 3, 4].map(i => `<path d="M${-20 + i * 48} 150 C${10 + i * 48} 96 ${-6 + i * 48} 54 ${24 + i * 48} -10 L${48 + i * 48} -10 C${18 + i * 48} 54 ${34 + i * 48} 96 ${4 + i * 48} 150 Z" fill="${i % 2 ? "#fff" : c[0]}" opacity="${i % 2 ? .22 : .38}"/>`).join("")}`;

  body.balloons = `<defs>${grad(c[0]!, c[2]!)}</defs><rect width="${W}" height="${H}" fill="url(#${id})"/>
    ${[[46, 48, 22, c[1]], [86, 32, 26, "#fff"], [128, 50, 20, c[3]], [164, 34, 17, c[1]], [104, 74, 15, c[2]]].map(([x, y, r, f]) => `
      <ellipse cx="${x}" cy="${y}" rx="${(r as number) * .86}" ry="${r}" fill="${f}" opacity=".92"/>
      <path d="M${x} ${(y as number) + (r as number)} Q${(x as number) + 8} ${(y as number) + (r as number) + 22} ${(x as number) - 3} ${(y as number) + (r as number) + 44}" stroke="${c[4]}" stroke-width=".8" fill="none" opacity=".45"/>
      <ellipse cx="${(x as number) - (r as number) * .3}" cy="${(y as number) - (r as number) * .35}" rx="${(r as number) * .2}" ry="${(r as number) * .28}" fill="#fff" opacity=".45"/>`).join("")}`;

  body.jewels = `<defs>${grad(c[3]!, c[4]!)}</defs><rect width="${W}" height="${H}" fill="url(#${id})"/>
    <path d="M20 44 Q100 108 180 44" stroke="${c[0]}" stroke-width="1.2" fill="none" opacity=".8"/>
    ${[26, 44, 64, 86, 110, 132, 152, 172].map((x, i) => {
      const y = 44 + Math.sin((x / 200) * Math.PI) * 32;
      return `<circle cx="${x}" cy="${y}" r="${i === 3 || i === 4 ? 6 : 4}" fill="#FFF7F1" opacity=".95"/>`;
    }).join("")}
    <circle cx="100" cy="112" r="16" fill="none" stroke="${c[1]}" stroke-width="3"/>
    <path d="M100 90 l5 9 -5 6 -5 -6 Z" fill="${c[0]}"/>`;

  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" class="scene" xmlns="http://www.w3.org/2000/svg">${body[kind] || body.drape}</svg>`;
}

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

function bloom(x: number, y: number, r: number, fill: string, core: string): string {
  return `${[0, 60, 120, 180, 240, 300].map(a => {
    const px = x + Math.cos(a * Math.PI / 180) * r * .95, py = y + Math.sin(a * Math.PI / 180) * r * .95;
    return `<ellipse cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" rx="${(r * .72).toFixed(1)}" ry="${(r * .55).toFixed(1)}" transform="rotate(${a} ${px.toFixed(1)} ${py.toFixed(1)})" fill="${fill}"/>`;
  }).join("")}<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r * .42).toFixed(1)}" fill="${core}"/>`;
}
function sprig(x: number, y: number, len: number, rot: number, color: string, op = 1): string {
  const leaves = [.28, .46, .64, .82].map(t => {
    const lx = x + len * t * .22, ly = y - len * t;
    return `<ellipse cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" rx="${(len * .085).toFixed(1)}" ry="${(len * .034).toFixed(1)}" transform="rotate(${-32 + t * 10} ${lx.toFixed(1)} ${ly.toFixed(1)})" fill="${color}" opacity="${op}"/>
    <ellipse cx="${(x - len * t * .1).toFixed(1)}" cy="${(ly + len * .06).toFixed(1)}" rx="${(len * .075).toFixed(1)}" ry="${(len * .03).toFixed(1)}" transform="rotate(${32 - t * 10} ${(x - len * t * .1).toFixed(1)} ${(ly + len * .06).toFixed(1)})" fill="${color}" opacity="${op * .8}"/>`;
  }).join("");
  return `<g transform="rotate(${rot} ${x} ${y})"><path d="M${x} ${y} Q${x + len * .18} ${y - len * .5} ${x + len * .2} ${y - len}" stroke="${color}" stroke-width="${(len * .018).toFixed(2)}" fill="none" opacity="${op}"/>${leaves}</g>`;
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

export function invSVG(p: { invitation: InvitationView }, w = 340, tpl?: string): string {
  const i = p.invitation, t = tpl || i.template || "arche", h = w * 1.4, id = "i" + (_iid++);
  const c = i.palette || [i.bg, i.bg, i.accent, i.accent, i.ink];
  const title = wrap(i.line2, 12);
  const box = (inner: string) => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg" style="max-width:100%;height:auto;border-radius:3px;box-shadow:0 26px 52px -28px rgba(58,42,45,.6)">${inner}</svg>`;
  const lift = (title.length - 1) * w * .038;

  if (t === "arche") {
    const ts = fit(title, w * .62, w * .145), m = w * .085, aw = w - m * 2, top = h * .095, r = aw / 2, bot = h * .8;
    const B = block(i, w / 2, h * .3 - lift, w, title, ts, { ink: c[4]!, soft: c[2]!, titleStyle: 'font-style="italic" font-weight="300"' });
    return box(`
      <defs><linearGradient id="g${id}" x1="0" y1="0" x2=".35" y2="1">
        <stop offset="0" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient></defs>
      <rect width="${w}" height="${h}" fill="url(#g${id})"/>
      <path d="M${m} ${bot} V${top + r} A${r} ${r} 0 0 1 ${m + aw} ${top + r} V${bot} Z" fill="#FFFDFB"/>
      ${sprig(m + aw * .13, top + r * 1.45, w * .26, 16, c[2]!, .42)}
      ${sprig(m + aw * .87, top + r * 1.35, w * .22, -20, c[2]!, .38)}
      ${bloom(m + aw * .19, top + r * .34, w * .032, c[1]!, c[2]!)}
      ${bloom(m + aw * .82, top + r * .26, w * .024, c[1]!, c[2]!)}
      ${B.svg}
      <text x="${w / 2}" y="${h * .9}" text-anchor="middle" font-family="${SANS}" font-size="${(w * .027).toFixed(1)}" fill="#FFFDFB" letter-spacing="${(w * .012).toFixed(1)}" opacity=".92">${E((i.rsvp || "Réponds sur le lien").toUpperCase())}</text>`);
  }

  if (t === "botanique") {
    const ts = fit(title, w * .66, w * .15);
    const B = block(i, w / 2, h * .33 - lift, w, title, ts, { ink: c[4]!, soft: c[2]! });
    return box(`
      <rect width="${w}" height="${h}" fill="#FFFCF9"/>
      <rect x="${w * .05}" y="${h * .036}" width="${w * .9}" height="${h * .928}" fill="none" stroke="${c[2]}" stroke-width=".7" opacity=".5"/>
      <g>${sprig(w * .17, h * .25, w * .26, -26, c[2]!, .5)}${bloom(w * .2, h * .115, w * .036, c[1]!, c[2]!)}${bloom(w * .115, h * .175, w * .026, c[0]!, c[2]!)}</g>
      <g>${sprig(w * .83, h * .93, w * .26, 22, c[2]!, .45)}${bloom(w * .8, h * .815, w * .034, c[1]!, c[2]!)}${bloom(w * .885, h * .87, w * .024, c[0]!, c[2]!)}</g>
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
    return box(`
      <rect width="${w}" height="${h}" fill="${c[4]}"/>
      <circle cx="${w * .88}" cy="${h * .12}" r="${w * .28}" fill="${c[2]}" opacity=".2"/>
      <line x1="${L}" y1="${h * .1}" x2="${w - L}" y2="${h * .1}" stroke="${c[0]}" stroke-width=".8" opacity=".45"/>
      ${bodyOut}
      <line x1="${L}" y1="${h * .82}" x2="${w - L}" y2="${h * .82}" stroke="${c[0]}" stroke-width=".8" opacity=".28"/>
      <text x="${L}" y="${h * .885}" font-family="${SANS}" font-size="${(w * .026).toFixed(1)}" fill="${c[1]}" letter-spacing="${(w * .005).toFixed(1)}">${E(i.line5.slice(0, 38))}</text>
      <circle cx="${w - L}" cy="${h * .878}" r="${(w * .016).toFixed(1)}" fill="${c[1]}"/>`);
  }

  if (t === "monogramme") {
    const ts = fit(title, w * .6, w * .125), cy = h * .215, R = w * .105;
    const B = block(i, w / 2, h * .4 - lift, w, title, ts, { ink: c[4]!, soft: c[2]! });
    return box(`
      <rect width="${w}" height="${h}" fill="${c[0]}"/>
      <rect x="${w * .06}" y="${h * .043}" width="${w * .88}" height="${h * .914}" fill="none" stroke="${c[2]}" stroke-width=".6"/>
      <rect x="${w * .08}" y="${h * .057}" width="${w * .84}" height="${h * .886}" fill="none" stroke="${c[2]}" stroke-width=".6" opacity=".4"/>
      <circle cx="${w / 2}" cy="${cy}" r="${R}" fill="${c[1]}" opacity=".35"/>
      <circle cx="${w / 2}" cy="${cy}" r="${R}" fill="none" stroke="${c[2]}" stroke-width=".9"/>
      <circle cx="${w / 2}" cy="${cy}" r="${R * 1.14}" fill="none" stroke="${c[2]}" stroke-width=".5" opacity=".5"/>
      <text x="${w / 2}" y="${cy + R * .32}" text-anchor="middle" font-family="${SERIF}" font-size="${(R * .82).toFixed(1)}" fill="${c[4]}" font-style="italic" font-weight="300">${E(initials(i.line2))}</text>
      ${B.svg}`);
  }

  const ts = fit(title, w * .6, w * .14);
  const B = block(i, w / 2, h * .36 - lift, w, title, ts, { ink: c[4]!, soft: c[2]! });
  const dots: [number, number, number][] = [[.1, .07, .03], [.88, .1, .022], [.17, .93, .026], [.91, .86, .03], [.5, .04, .016], [.06, .55, .015], [.95, .52, .018], [.33, .97, .014]];
  return box(`
    <defs><linearGradient id="g${id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#${id})"/>
    ${dots.map(([x, y, r], ix) => `<circle cx="${(w * x).toFixed(1)}" cy="${(h * y).toFixed(1)}" r="${(w * r).toFixed(1)}" fill="${[c[2], c[3], "#FFFDFB"][ix % 3]}" opacity=".7"/>`).join("")}
    ${[[.13, .17], [.87, .72]].map(([x, y]) => `<path d="M${w * x! - w * .05} ${h * y!} a${w * .05} ${w * .05} 0 0 1 ${w * .1} 0" stroke="${c[2]}" stroke-width="1.6" fill="none" opacity=".55"/>`).join("")}
    <rect x="${w * .095}" y="${h * .11}" width="${w * .81}" height="${h * .78}" rx="${(w * .055).toFixed(1)}" fill="#FFFDFB" opacity=".97"/>
    ${B.svg}`);
}

export const INV_TEMPLATES: [string, string][] = [["arche", "Arche"], ["botanique", "Botanique"], ["editorial", "Éditorial"], ["monogramme", "Monogramme"], ["confetti", "Confetti"]];
export const TEMPLATES: string[] = INV_TEMPLATES.map(x => x[0]);

/* ---------- LOGOS ---------- */
export function logoSVG(name: string, c: string[], kind: string, w = 200): string {
  const h = w * .72; void (_iid++);
  const ini = initials(name), short = name.length > 14 ? name.slice(0, 14) : name;
  const S = "Fraunces, Georgia, serif", N = "Instrument Sans, sans-serif";
  const frame = `<rect width="${w}" height="${h}" fill="${c[0]}"/>`;
  if (kind === "monogramme") return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">${frame}
    <circle cx="${w / 2}" cy="${h * .42}" r="${h * .24}" fill="none" stroke="${c[2]}" stroke-width="1"/>
    <circle cx="${w / 2}" cy="${h * .42}" r="${h * .27}" fill="none" stroke="${c[2]}" stroke-width=".5" opacity=".5"/>
    <text x="${w / 2}" y="${h * .5}" text-anchor="middle" font-family="${S}" font-size="${h * .26}" font-style="italic" font-weight="300" fill="${c[4]}">${E(ini)}</text>
    <text x="${w / 2}" y="${h * .82}" text-anchor="middle" font-family="${N}" font-size="${h * .075}" letter-spacing="${w * .02}" fill="${c[3]}">${E(short.toUpperCase())}</text></svg>`;
  if (kind === "embleme") return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">${frame}
    <path d="M${w / 2} ${h * .12} L${w * .66} ${h * .42} L${w / 2} ${h * .72} L${w * .34} ${h * .42} Z" fill="${c[1]}" opacity=".55"/>
    <path d="M${w / 2} ${h * .12} L${w * .66} ${h * .42} L${w / 2} ${h * .72} L${w * .34} ${h * .42} Z" fill="none" stroke="${c[2]}" stroke-width=".9"/>
    ${bloom(w / 2, h * .42, h * .07, "#FFFDFB", c[2]!)}
    <text x="${w / 2}" y="${h * .88}" text-anchor="middle" font-family="${S}" font-size="${h * .14}" fill="${c[4]}">${E(short)}</text></svg>`;
  return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">${frame}
    ${sprig(w * .5, h * .3, h * .2, 0, c[2]!, .6)}
    <text x="${w / 2}" y="${h * .58}" text-anchor="middle" font-family="${S}" font-size="${Math.min(h * .2, w * .72 / (short.length * .5))}" fill="${c[4]}">${E(short)}</text>
    <line x1="${w * .35}" y1="${h * .68}" x2="${w * .65}" y2="${h * .68}" stroke="${c[2]}" stroke-width=".7"/>
    <text x="${w / 2}" y="${h * .82}" text-anchor="middle" font-family="${N}" font-size="${h * .07}" letter-spacing="${w * .018}" fill="${c[3]}">COTONOU · PETITE SÉRIE</text></svg>`;
}

/* ---------- ICÔNES STUDIO ---------- */
/** Petites icônes trait fin, dessinées à la main, jamais d'emoji ni d'image de banque. */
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
  };
  return `<svg viewBox="0 0 24 24" width="15" height="15" xmlns="http://www.w3.org/2000/svg">${body[id] || body.event}</svg>`;
}

/* ---------- PRODUITS BEAUTY : icône trait fin par catégorie ----------
   Jamais une vraie photo de marque tierce (aucun droit d'usage, et ça romprait la règle
   "pas d'images de banque figées") : une forme dessinée dans la palette du projet, sur le
   même principe que nailSVG ci-dessous. */
export function productSVG(category: string, c: string[], w = 160): string {
  const h = w * .72; void (_iid++);
  const cx = w / 2, cy = h / 2;
  const bottle = (bw: number, bh: number, neck = true) => `
    <rect x="${cx - bw / 2}" y="${cy - bh / 2}" width="${bw}" height="${bh}" rx="${bw * .16}" fill="${c[1]}"/>
    ${neck ? `<rect x="${cx - bw * .18}" y="${cy - bh / 2 - bh * .16}" width="${bw * .36}" height="${bh * .18}" rx="${bw * .06}" fill="${c[2]}"/>` : ""}`;
  const body: Record<string, string> = {
    nettoyant: `${bottle(w * .34, h * .58)}
      <rect x="${cx - w * .05}" y="${cy - h * .54}" width="${w * .1}" height="${h * .16}" fill="${c[3]}"/>
      <path d="M${cx - w * .09} ${cy - h * .56} h${w * .18} v${h * .06} h-${w * .18} Z" fill="${c[2]}"/>`,
    hydratant: `<ellipse cx="${cx}" cy="${cy + h * .06}" rx="${w * .24}" ry="${h * .26}" fill="${c[1]}"/>
      <ellipse cx="${cx}" cy="${cy - h * .2}" rx="${w * .24}" ry="${h * .08}" fill="${c[2]}"/>`,
    serum: `${bottle(w * .22, h * .5)}
      <rect x="${cx - w * .04}" y="${cy - h * .5}" width="${w * .08}" height="${h * .18}" fill="${c[3]}"/>
      <circle cx="${cx}" cy="${cy - h * .56}" r="${w * .05}" fill="${c[2]}"/>`,
    spf: `${bottle(w * .3, h * .52)}
      <circle cx="${cx + w * .26}" cy="${cy - h * .3}" r="${w * .09}" fill="${c[3]}"/>
      ${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<line x1="${(cx + w * .26 + Math.cos(a * Math.PI / 180) * w * .12).toFixed(1)}" y1="${(cy - h * .3 + Math.sin(a * Math.PI / 180) * w * .12).toFixed(1)}" x2="${(cx + w * .26 + Math.cos(a * Math.PI / 180) * w * .17).toFixed(1)}" y2="${(cy - h * .3 + Math.sin(a * Math.PI / 180) * w * .17).toFixed(1)}" stroke="${c[3]}" stroke-width="1.4"/>`).join("")}`,
    traitement: `${bottle(w * .16, h * .44)}
      <rect x="${cx - w * .03}" y="${cy - h * .44}" width="${w * .06}" height="${h * .12}" fill="${c[3]}"/>`,
    maquillage: `<rect x="${cx - w * .26}" y="${cy - h * .22}" width="${w * .52}" height="${h * .44}" rx="${w * .04}" fill="${c[1]}"/>
      <circle cx="${cx}" cy="${cy}" r="${h * .14}" fill="${c[2]}"/>
      <circle cx="${cx}" cy="${cy}" r="${h * .06}" fill="${c[3]}"/>`,
    cheveux: `${bottle(w * .3, h * .56)}
      ${[0, 1, 2, 3, 4].map((i) => `<line x1="${(cx + w * .22).toFixed(1)}" y1="${(cy - h * .18 + i * h * .09).toFixed(1)}" x2="${(cx + w * .34).toFixed(1)}" y2="${(cy - h * .18 + i * h * .09).toFixed(1)}" stroke="${c[2]}" stroke-width="1.6"/>`).join("")}`,
    ongles: `${bottle(w * .2, h * .42)}
      <path d="M${cx - w * .05} ${cy - h * .21} h${w * .1} v${h * .1} l-${w * .05} ${h * .06} l-${w * .05} -${h * .06} Z" fill="${c[2]}"/>`,
  };
  return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">
    <rect width="${w}" height="${h}" fill="${c[0]}"/>${body[category] || body.hydratant}</svg>`;
}

/* ---------- NAIL ART ---------- */
export function nailSVG(style: string, c: string[], w = 170): string {
  const h = w * .62; void (_iid++);
  const nail =(x: number, y: number, s: number, fill: string, deco: string) => `<g transform="translate(${x},${y}) scale(${s})">
    <rect x="-11" y="-20" width="22" height="40" rx="11" fill="${fill}"/>${deco}</g>`;
  const deco = (i: number): string => {
    if (style === "french") return `<path d="M-11 -12 a11 11 0 0 1 22 0 z" fill="#FFFDFB"/>`;
    if (style === "dots") return [0, 1, 2].map(k => `<circle cx="0" cy="${-8 + k * 9}" r="2.6" fill="${k % 2 ? c[0] : "#FFFDFB"}"/>`).join("");
    if (style === "fleur") return `${bloom(0, -4, 5, "#FFFDFB", c[2]!)}`;
    return `<path d="M-11 6 L11 -6 L11 20 L-11 20 Z" fill="${c[2]}" opacity=".8"/>`;
  };
  return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">
    <rect width="${w}" height="${h}" fill="${c[0]}"/>
    ${[0, 1, 2, 3].map(i => nail(w * .22 + i * w * .19, h * (.55 - Math.sin(i * .9) * .07), .9 - i * .06, c[1]!, deco(i))).join("")}</svg>`;
}
