/** Carrière Studio (clé interne « tech », gardée pour les projets existants) : tout ce qui est compté, daté ou vérifié. Même règle que money.ts : le modèle
    donne des parts (poids d'une compétence, part d'une partie du pitch), jamais des minutes,
    des secondes ou des dates, et c'est ici que l'arithmétique se fait. */

/* ---------- Entrées du wizard, normalisées avant d'atteindre un prompt ---------- */

/** Trois entrées dans le même studio, pour tous les métiers : préparer un entretien, raconter
    un projet, ou écrire sa candidature (CV et lettre de motivation). */
export const TECH_TYPES = ["entretien", "etude-de-cas", "candidature"] as const;
export type TechType = (typeof TECH_TYPES)[number];

/** Le type vient du wizard (id exact) ou du brief lu par le modèle (texte libre, « Make it
    real ») : CV, lettre ou candidature donnent une candidature, projet ou portfolio une étude
    de cas, le reste un entretien, qui est l'entrée la plus fréquente. */
export function parseTechType(value: unknown): TechType {
  if ((TECH_TYPES as readonly unknown[]).includes(value)) return value as TechType;
  if (typeof value !== "string") return "entretien";
  if (/\bcv\b|lettre|candidature|motivation|curriculum/i.test(value)) return "candidature";
  return /cas|projet|portfolio|case/i.test(value) ? "etude-de-cas" : "entretien";
}

/** Temps de révision par jour, liste fermée (wizard, étape Entretien). */
export const STUDY_TIMES = ["30min", "1h", "2h", "3h"] as const;
export type StudyTime = (typeof STUDY_TIMES)[number];
const STUDY_MINUTES: Record<StudyTime, number> = { "30min": 30, "1h": 60, "2h": 120, "3h": 180 };
export const parseStudyTime = (value: unknown): StudyTime | null =>
  (STUDY_TIMES as readonly unknown[]).includes(value) ? (value as StudyTime) : null;
/** Une heure par jour quand elle n'a rien choisi : assez pour avancer, tenable à côté des cours ou du travail. */
export const studyMinutes = (t: StudyTime | null) => STUDY_MINUTES[t ?? "1h"];

/** Poste visé, entreprise : texte court qui part tel quel dans un prompt. Sauts de ligne
    retirés (une ligne du contexte = un champ, voir prompts/tech.ts), longueur bornée. */
export function parseShortText(value: unknown, max = 80): string | null {
  if (typeof value !== "string") return null;
  const clean = value.replace(/\s+/g, " ").trim().slice(0, max);
  return clean.length >= 2 ? clean : null;
}

/* ---------- Répartition entière ---------- */

/** Répartit `total` unités entières selon des poids, somme exacte garantie (méthode du plus
    fort reste). Des poids tous nuls donnent une répartition égale. */
export function largestRemainder(weights: number[], total: number): number[] {
  if (!weights.length) return [];
  const sum = weights.reduce((s, w) => s + Math.max(0, w), 0);
  const norm = sum > 0 ? weights.map((w) => Math.max(0, w) / sum) : weights.map(() => 1 / weights.length);
  const raw = norm.map((w) => w * total);
  const out = raw.map(Math.floor);
  let left = total - out.reduce((s, n) => s + n, 0);
  const order = raw.map((r, i) => ({ i, rest: r - Math.floor(r) })).sort((a, b) => b.rest - a.rest || a.i - b.i);
  for (let k = 0; left > 0; k = (k + 1) % order.length, left--) out[order[k]!.i]!++;
  return out;
}

/* ---------- Planning de révision (entrée Entretien) ---------- */

/** Jours de révision affichés au plus : au-delà, le plan commence plus tard plutôt que de
    s'étaler sur des semaines que personne ne suit. */
export const MAX_PLAN_DAYS = 14;
/** Sans date d'entretien (ou une date passée) : une semaine, le temps de tout couvrir une fois. */
export const DEFAULT_PLAN_DAYS = 7;
/** La veille, une simulation à voix haute avant tout le reste. */
export const REHEARSAL_MINUTES = 30;
const SLOT = 5;

const DAY_MS = 86_400_000;
const isoDay = (d: Date) => d.toISOString().slice(0, 10);
function parseDay(value: string | null | undefined): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Les jours de révision, du premier à la veille de l'entretien. */
export function planDays(today: string, interviewDate: string | null): string[] {
  const start = parseDay(today) ?? parseDay(isoDay(new Date()))!;
  const interview = parseDay(interviewDate);
  const until = interview ? Math.round((interview.getTime() - start.getTime()) / DAY_MS) : 0;
  if (until <= 0) return Array.from({ length: DEFAULT_PLAN_DAYS }, (_, i) => isoDay(new Date(start.getTime() + i * DAY_MS)));
  const n = Math.min(until, MAX_PLAN_DAYS);
  return Array.from({ length: n }, (_, i) => isoDay(new Date(interview!.getTime() - (n - i) * DAY_MS)));
}

export type RevisionTask = { kind: "revision" | "simulation"; skill: string; minutes: number };
export type RevisionPlan = { days: { date: string; tasks: RevisionTask[] }[]; minutesPerDay: number; totalMinutes: number; interviewDate: string | null };

/**
 * Le modèle a donné un poids par compétence (TechSkillsSchema) ; ici, ces poids deviennent
 * des minutes réelles, posées jour par jour dans le temps qu'elle a annoncé. Les compétences
 * les plus lourdes passent en premier, une compétence peut déborder sur le jour suivant. La
 * veille commence par une simulation d'entretien.
 */
export function buildRevisionPlan(
  skills: { name: string; weight: number }[],
  opts: { today: string; interviewDate: string | null; minutesPerDay: number },
): RevisionPlan {
  const days = planDays(opts.today, opts.interviewDate);
  const perDay = Math.max(SLOT, Math.round(opts.minutesPerDay / SLOT) * SLOT);
  const rehearsal = Math.min(REHEARSAL_MINUTES, perDay);
  const capacity = days.map((_, i) => (i === days.length - 1 ? perDay - rehearsal : perDay));
  const totalSlots = capacity.reduce((s, c) => s + c, 0) / SLOT;

  const order = skills.map((s, i) => ({ ...s, i })).sort((a, b) => b.weight - a.weight || a.i - b.i);
  const slots = largestRemainder(order.map((s) => s.weight), totalSlots);
  const queue = order.map((s, k) => ({ skill: s.name, left: slots[k]! * SLOT })).filter((q) => q.left > 0);

  const out = days.map((date, i) => {
    const tasks: RevisionTask[] = [];
    if (i === days.length - 1) tasks.push({ kind: "simulation", skill: "Simulation d'entretien à voix haute", minutes: rehearsal });
    let cap = capacity[i]!;
    while (cap > 0 && queue.length) {
      const q = queue[0]!;
      const take = Math.min(cap, q.left);
      tasks.push({ kind: "revision", skill: q.skill, minutes: take });
      q.left -= take; cap -= take;
      if (q.left === 0) queue.shift();
    }
    return { date, tasks };
  });
  return {
    days: out, minutesPerDay: perDay,
    totalMinutes: out.reduce((s, d) => s + d.tasks.reduce((t, x) => t + x.minutes, 0), 0),
    interviewDate: parseDay(opts.interviewDate) ? opts.interviewDate : null,
  };
}

/* ---------- Pitch oral (entrée Étude de cas) ---------- */

/** Deux minutes : la réponse attendue à « Parle-moi d'un projet dont tu es fière ». */
export const PITCH_SECONDS = 120;

/** Parts du modèle → secondes, par tranches de 5, somme exacte. */
export function buildPitchTiming(parts: { label: string; share: number }[], totalSeconds = PITCH_SECONDS) {
  const units = largestRemainder(parts.map((p) => p.share), Math.round(totalSeconds / 5));
  return { totalSeconds: units.reduce((s, u) => s + u * 5, 0), parts: parts.map((p, i) => ({ label: p.label, seconds: units[i]! * 5 })) };
}

/* ---------- Honnêteté : aucun chiffre inventé ---------- */

/** Un nombre isolé (pas collé à une lettre comme HTML5 ou ES6, qui sont des noms de
    technologies), avec ses séparateurs de milliers (« 1 500 », « 1.500 ») et une décimale à
    virgule. */
const NUMBER_RE = /(?<![\p{L}\d/])\d+(?:[   .]\d{3})*(?:,\d+)?(?![\p{L}\d])/gu;
const normalize = (n: string) => n.replace(/[   .]/g, "");

/** Les nombres qu'elle a écrits elle-même, seuls autorisés dans ce qui parle d'elle. */
export function numbersIn(text: string): Set<string> {
  return new Set((text.match(NUMBER_RE) ?? []).map(normalize));
}

/** Nombres de 10 et plus absents de son texte. Sous 10, les faux positifs l'emportent
    (« Python 3 », « en 2 minutes », « trois étapes » écrit en chiffres) sur le risque : un
    résultat inventé qui coûte un poste, c'est « 200 utilisateurs » ou « 40 % ». */
export function inventedNumbers(texts: string[], allowed: Set<string>): string[] {
  const found = texts.flatMap((t) => t.match(NUMBER_RE) ?? []).map(normalize);
  return [...new Set(found.filter((n) => Number(n.replace(",", ".")) >= 10 && !allowed.has(n)))];
}

/** Toutes les chaînes d'une sortie de modèle, à plat (les nombres structurés, comme une part,
    ne sont pas du texte adressé à un recruteur et ne comptent pas). */
export function stringsOf(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(stringsOf);
  if (value && typeof value === "object") return Object.values(value).flatMap(stringsOf);
  return [];
}
