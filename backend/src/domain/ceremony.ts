/** Cérémonies d'Event Studio (mariage, dot, baptême) : tout ce qui est compté, daté ou chiffré.
    Même règle que money.ts : le modèle donne des parts (d'un temps dans le budget, d'un poste
    dans un temps, des invitées qui portent le pagne), des métrages par personne et des décalages
    en minutes ou en jours, jamais un total, une quantité, un horaire ou une date, et c'est ici
    que l'arithmétique se fait. */

import { buildBudget, roundTo } from "./money.js";
import { buildSchedule } from "./quantities.js";
import { parseShortText } from "./techPrep.js";

/* ---------- Type de cérémonie ---------- */

export const CEREMONY_KINDS = ["mariage", "dot", "bapteme"] as const;
export type CeremonyKind = (typeof CEREMONY_KINDS)[number];
export const CEREMONY_LABEL: Record<CeremonyKind, string> = { mariage: "Mariage", dot: "Dot", bapteme: "Baptême" };

/** Le type vient du wizard (id exact) ou du brief lu par le modèle (texte libre, « Make it
    real »). Il décide du prix du projet : un anniversaire de mariage, un EVJF ou un bridal
    shower restent des fêtes ordinaires, jamais des cérémonies. */
export function parseCeremony(value: unknown): CeremonyKind | null {
  if ((CEREMONY_KINDS as readonly unknown[]).includes(value)) return value as CeremonyKind;
  if (typeof value !== "string") return null;
  if (/anniversaire|bridal|evjf|enterrement de vie|avant le mariage|shower/i.test(value)) return null;
  if (/\bdot\b|fian[çc]ailles traditionnelles/i.test(value)) return "dot";
  if (/bapt[êe]me|imposition du nom|sortie de b[ée]b[ée]/i.test(value)) return "bapteme";
  if (/mariage|noces/i.test(value)) return "mariage";
  return null;
}

/* ---------- Les temps de la cérémonie ---------- */

/** Dans l'ordre où ils se déroulent d'habitude : c'est l'ordre d'affichage, quel que soit
    l'ordre des puces cochées dans le wizard. */
export const TEMPS_KINDS = ["veillee", "dot", "mairie", "eglise", "mosquee", "reception"] as const;
export type TempsKind = (typeof TEMPS_KINDS)[number];
export const TEMPS_LABEL: Record<TempsKind, string> = {
  veillee: "Veillée", dot: "Dot", mairie: "Mairie", eglise: "Église", mosquee: "Mosquée", reception: "Réception",
};
/** Heure de début par défaut de chaque temps, tant qu'elle n'a pas choisi la sienne. */
export const TEMPS_START: Record<TempsKind, string> = {
  veillee: "20:00", dot: "10:00", mairie: "10:00", eglise: "14:00", mosquee: "14:00", reception: "19:00",
};
export const DEFAULT_TEMPS: Record<CeremonyKind, TempsKind[]> = {
  mariage: ["dot", "mairie", "eglise", "reception"],
  dot: ["dot", "reception"],
  bapteme: ["eglise", "reception"],
};

export type CeremonyTemps = { kind: TempsKind; date: string | null; time: string | null };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Accepte des ids (wizard) ou des objets {kind, date, time} (édition) ; ignore le reste,
    retire les doublons, remet dans l'ordre du déroulé. Vide ou invalide : les temps par
    défaut du type de cérémonie, pour qu'un projet n'ait jamais zéro temps. */
export function parseTemps(value: unknown, kind: CeremonyKind): CeremonyTemps[] {
  const raw = Array.isArray(value) ? value : [];
  const byKind = new Map<TempsKind, CeremonyTemps>();
  for (const item of raw) {
    const k = typeof item === "string" ? item : item && typeof item === "object" ? (item as any).kind : null;
    if (!(TEMPS_KINDS as readonly unknown[]).includes(k) || byKind.has(k)) continue;
    const date = typeof item === "object" && DATE_RE.test((item as any).date ?? "") ? (item as any).date : null;
    const time = typeof item === "object" && TIME_RE.test((item as any).time ?? "") ? (item as any).time : null;
    byKind.set(k, { kind: k, date, time });
  }
  const list = TEMPS_KINDS.filter((k) => byKind.has(k)).map((k) => byKind.get(k)!);
  return list.length ? list : DEFAULT_TEMPS[kind].map((k) => ({ kind: k, date: null, time: null }));
}

export type TempsPlan = {
  kind: TempsKind; label: string; why: string;
  /** Date effective : celle du temps, sinon celle du projet. */
  date: string | null; time: string;
  envelope: number;
  lines: { cat: string; est: number; why: string }[];
  timeline: { time: string; label: string }[];
};

/**
 * Le modèle a donné, pour chaque temps, sa part du budget, les parts de ses postes et son
 * déroulé en minutes (TempsSchema) ; ici, les parts deviennent des montants (enveloppes par
 * temps, puis postes dans chaque enveloppe, sommes exactes) et les décalages des horaires.
 */
export function buildTemps(
  generated: { kind: string; share: number; why: string; lines: { cat: string; share: number; why: string }[]; steps: { offsetMin: number; label: string }[] }[],
  chosen: CeremonyTemps[],
  opts: { budget: number | null; date: string | null },
): TempsPlan[] {
  const rows = chosen
    .map((t) => ({ t, g: generated.find((x) => x.kind === t.kind) }))
    .filter((r): r is { t: CeremonyTemps; g: NonNullable<typeof r.g> } => !!r.g);
  if (!rows.length) return [];
  const envelopes = opts.budget != null
    ? buildBudget(opts.budget, rows.map((r) => ({ cat: r.t.kind, share: r.g.share, why: r.g.why }))).map((l) => l.est)
    : rows.map(() => 0);
  return rows.map(({ t, g }, i) => {
    const envelope = envelopes[i]!;
    const time = t.time ?? TEMPS_START[t.kind];
    return {
      kind: t.kind, label: TEMPS_LABEL[t.kind], why: g.why,
      date: t.date ?? opts.date, time, envelope,
      lines: envelope > 0 ? buildBudget(envelope, g.lines).map((l) => ({ cat: l.cat, est: l.est, why: l.why })) : g.lines.map((l) => ({ cat: l.cat, est: 0, why: l.why })),
      timeline: buildSchedule(time, g.steps),
    };
  });
}

/** Libellé d'une ligne de budget d'un temps, dans la table Budget commune (m.budget) : c'est
    la clé des dépenses réelles saisies à la main (PATCH spent). */
export const tempsBudgetCat = (label: string, cat: string) => `${label} · ${cat}`;

/* ---------- Pagne commun ---------- */

/** Le pagne se vend à la pièce de 6 yards à Cotonou (Dantokpa, boutiques de wax) : le modèle
    donne un métrage par personne et un prix de pièce estimé, le serveur compte les pièces. */
export const YARDS_PER_PIECE = 6;

export type PagneOverrides = { wearers: number | null; piecePrice: number | null };
export type PagnePlan = {
  wearers: number; yardsPerPerson: number; pieces: number; piecePrice: number;
  /** Ce que la famille avance pour tout acheter. */
  cost: number;
  /** Prix à annoncer par personne, arrondi au 500 supérieur : la famille ne perd rien. */
  perPerson: number;
  /** Ce qui reste une fois chaque personne ayant payé son prix : l'arrondi, jamais négatif. */
  surplus: number;
  /** Date limite de commande, si la date de la cérémonie est connue. */
  orderBy: string | null;
  estimated: { wearers: boolean; piecePrice: boolean };
};

export function buildPagne(
  gen: { shareOfGuests: number; yardsPerPerson: number; piecePrice: number; orderDaysBefore: number },
  guests: number,
  overrides: PagneOverrides,
  eventDate: string | null,
): PagnePlan {
  const wearers = overrides.wearers ?? Math.max(1, Math.ceil(Math.max(1, guests) * gen.shareOfGuests));
  const piecePrice = overrides.piecePrice ?? roundTo(gen.piecePrice, 500);
  const pieces = Math.ceil((wearers * gen.yardsPerPerson) / YARDS_PER_PIECE);
  const cost = pieces * piecePrice;
  const perPerson = Math.ceil(cost / wearers / 500) * 500;
  return {
    wearers, yardsPerPerson: gen.yardsPerPerson, pieces, piecePrice, cost, perPerson,
    surplus: perPerson * wearers - cost,
    orderBy: shiftDays(eventDate, -gen.orderDaysBefore),
    estimated: { wearers: overrides.wearers == null, piecePrice: overrides.piecePrice == null },
  };
}

export function parsePagneOverrides(value: unknown): PagneOverrides {
  const v = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const int = (x: unknown, min: number, max: number) =>
    typeof x === "number" && Number.isFinite(x) && x >= min && x <= max ? Math.round(x) : null;
  return { wearers: int(v.wearers, 1, 2000), piecePrice: int(v.piecePrice, 500, 1_000_000) };
}

/* ---------- Cotisations ---------- */

/** Saisies par elle, jamais par le modèle : qui a promis combien, qui a déjà donné. */
/** phone : son numéro WhatsApp, facultatif, pour la relancer en un geste (frontend
    panels/ceremony.ts). Jamais sur la page publique, comme le reste des cotisations. */
export type Cotisation = { id: string; name: string; promised: number; given: number; phone?: string | null };

/** Chiffres seulement, avec un « + » de tête s'il y en avait un ; trop court ou trop long, aucun. */
export function parsePhone(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const digits = value.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) return null;
  return (value.trim().startsWith("+") ? "+" : "") + digits;
}

export function parseCotisations(value: unknown): Cotisation[] {
  if (!Array.isArray(value)) return [];
  const amount = (x: unknown) => (typeof x === "number" && Number.isFinite(x) && x >= 0 ? Math.min(Math.round(x), 100_000_000) : 0);
  return value.slice(0, 200).flatMap((c) => {
    if (!c || typeof c !== "object") return [];
    const name = parseShortText((c as any).name, 60);
    if (!name) return [];
    const id = typeof (c as any).id === "string" && /^[a-z0-9-]{1,40}$/i.test((c as any).id) ? (c as any).id : Math.random().toString(36).slice(2, 10);
    return [{ id, name, promised: amount((c as any).promised), given: amount((c as any).given), phone: parsePhone((c as any).phone) }];
  });
}

export type CotisationTotals = {
  promised: number; given: number;
  /** Reste à encaisser sur les promesses : un don plus grand que la promesse ne compense pas
      la promesse d'une autre personne. */
  outstanding: number;
  /** Ce que ni les promesses ni les dons ne couvrent encore du budget. */
  gapToBudget: number | null;
  /** Part du budget déjà encaissée, en pourcentage entier. */
  coveredPct: number | null;
  people: number;
  rows: (Cotisation & { rest: number })[];
};

export function cotisationTotals(list: Cotisation[], budget: number | null): CotisationTotals {
  const rows = list.map((c) => ({ ...c, rest: Math.max(0, c.promised - c.given) }));
  const promised = rows.reduce((s, c) => s + c.promised, 0);
  const given = rows.reduce((s, c) => s + c.given, 0);
  return {
    promised, given, outstanding: rows.reduce((s, c) => s + c.rest, 0),
    gapToBudget: budget != null ? Math.max(0, budget - Math.max(promised, given)) : null,
    coveredPct: budget ? Math.min(100, Math.round((given / budget) * 100)) : null,
    people: rows.length, rows,
  };
}

/* ---------- Rôles de la famille ---------- */

/** Le nom de la personne qui tient chaque rôle, saisi par elle : clé = nom du rôle. */
export type Assignees = Record<string, string>;

export function parseAssignees(value: unknown): Assignees {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Assignees = {};
  for (const [role, who] of Object.entries(value).slice(0, 30)) {
    const r = parseShortText(role, 60), w = parseShortText(who, 60);
    if (r && w) out[r] = w;
  }
  return out;
}

export const UNASSIGNED = "À attribuer";

export type RolesPlan = {
  roles: { role: string; profil: string; who: string | null; tasks: { key: string; label: string; due: string | null }[] }[];
  /** La même checklist, regroupée par personne : ce que chacune doit faire, trié par échéance. */
  byPerson: { who: string; tasks: { key: string; role: string; label: string; due: string | null }[] }[];
};

/** Le modèle donne les rôles et, pour chaque tâche, un nombre de jours avant la cérémonie ;
    ici, les jours deviennent des dates et les tâches se regroupent par personne. La clé de
    chaque tâche (cochée dans p.checked) suit le rôle et sa position, pas la personne : changer
    d'attribution ne décoche rien. */
export function buildRoles(
  roles: { role: string; profil: string; tasks: { label: string; daysBefore: number }[] }[],
  assignees: Assignees,
  eventDate: string | null,
): RolesPlan {
  const out = roles.map((r) => {
    const who = assignees[r.role] ?? null;
    const tasks = r.tasks
      .map((t, i) => ({ key: `r:${r.role}:${i}`, label: t.label, daysBefore: t.daysBefore, due: shiftDays(eventDate, -t.daysBefore) }))
      .sort((a, b) => b.daysBefore - a.daysBefore)
      .map(({ key, label, due }) => ({ key, label, due }));
    return { role: r.role, profil: r.profil, who, tasks };
  });
  const groups = new Map<string, RolesPlan["byPerson"][number]["tasks"]>();
  for (const r of out) {
    const who = r.who ?? UNASSIGNED;
    const list = groups.get(who) ?? [];
    list.push(...r.tasks.map((t) => ({ ...t, role: r.role })));
    groups.set(who, list);
  }
  const byPerson = [...groups.entries()]
    .sort(([a], [b]) => (a === UNASSIGNED ? 1 : b === UNASSIGNED ? -1 : a.localeCompare(b, "fr")))
    .map(([who, tasks]) => ({ who, tasks }));
  return { roles: out, byPerson };
}

/* ---------- Dates ---------- */

export function shiftDays(date: string | null, days: number): string | null {
  if (!date || !DATE_RE.test(date)) return null;
  const d = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/* ---------- Données de la cérémonie portées par le projet ---------- */

/** Tout ce qui, dans une cérémonie, vient d'elle et non du modèle : le type, les temps choisis
    (avec leurs dates et heures), le nombre de porteuses et le prix de pièce négocié, les
    cotisations, les attributions de rôles. Hors de p.modules, pour qu'une régénération ou la
    restauration d'une version ne l'efface jamais. */
export type Ceremony = {
  kind: CeremonyKind;
  temps: CeremonyTemps[];
  pagne: PagneOverrides;
  cotisations: Cotisation[];
  assignees: Assignees;
  tresorierNom?: string | null;
  tresorierMomo?: string | null;
};

export function newCeremony(
  kind: CeremonyKind,
  temps: unknown,
  tresorierNom?: unknown,
  tresorierMomo?: unknown,
): Ceremony {
  return {
    kind,
    temps: parseTemps(temps, kind),
    pagne: { wearers: null, piecePrice: null },
    cotisations: [],
    assignees: {},
    tresorierNom: typeof tresorierNom === "string" ? parseShortText(tresorierNom, 60) : null,
    tresorierMomo: typeof tresorierMomo === "string" ? parseShortText(tresorierMomo, 40) : null,
  };
}
