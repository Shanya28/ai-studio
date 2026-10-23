import { AsyncLocalStorage } from "node:async_hooks";
import { z } from "zod";
import { env, aiMode } from "../env.js";
import { mockGenerate } from "./mock.js";

export type Usage = { module: string; ms: number; inputTokens: number; outputTokens: number; costUsd: number; repaired: boolean;
  /** Texte rejeté même après réparation, ou photo non obtenue : compté par la santé du service. */
  failed?: boolean };
export type UsageRow = Usage & { userId?: string; projectId?: string; studio?: string };

/* Le projet auquel rattacher les appels de la requête en cours, pour le coût réel par projet
   et par studio (espace de gestion). Posé par une requête HTTP (index.ts ouvre un contexte
   par requête) dès que le projet est connu : création (orchestrator.ts) ou route d'un projet
   existant (projects.routes.ts). La lecture de la demande, faite avant que le projet existe,
   reste sans projet. */
const usageCtx = new AsyncLocalStorage<{ projectId?: string; studio?: string }>();
export const withUsageContext = <T>(fn: () => T): T => usageCtx.run({}, fn);
export function tagUsage(projectId: string, studio: string): void {
  const ctx = usageCtx.getStore();
  if (ctx) { ctx.projectId = projectId; ctx.studio = studio; }
}
const usageLog: Usage[] = [];
export const getUsage = () => usageLog.slice(-200);

/** Écrit chaque appel dans la table ai_calls sans coupler ce module au store (qui dépend
    déjà, ailleurs, du type Project). Branché une fois par projects.routes.ts au démarrage. */
let usageSink: ((row: UsageRow) => void) | null = null;
export const onUsage = (fn: (row: UsageRow) => void) => { usageSink = fn; };
function record(row: UsageRow) {
  const ctx = usageCtx.getStore();
  if (ctx?.projectId && !row.projectId) row = { ...row, projectId: ctx.projectId, studio: ctx.studio };
  usageLog.push(row);
  addSpend(row.costUsd, row.userId);
  usageSink?.(row);
}

/* ---------- Coupe-circuit de dépense (env.aiDailyBudgetUsd, env.aiMonthlyBudgetUsd) ---------- */
let spend = { day: "", usd: 0 };
let monthSpend = { month: "", usd: 0 };
const today = () => new Date().toISOString().slice(0, 10);
const thisMonth = () => new Date().toISOString().slice(0, 7);
/* Dépense par compte depuis le début de l'enveloppe (env.aiUserBudgetSince). Changer la date
   vide le compteur : il est relu en base (index.ts, admin.routes.ts) pour la nouvelle période. */
export const userBudgetSinceIso = () =>
  /^\d{4}-\d{2}-\d{2}$/.test(env.aiUserBudgetSince) ? `${env.aiUserBudgetSince}T00:00:00.000Z` : `${thisMonth()}-01T00:00:00.000Z`;
let userSpend = { since: "", byUser: new Map<string, number>() };
function addUserSpend(userId: string, usd: number) {
  if (userSpend.since !== userBudgetSinceIso()) userSpend = { since: userBudgetSinceIso(), byUser: new Map() };
  if (new Date().toISOString() < userSpend.since) return; // période pas encore commencée
  userSpend.byUser.set(userId, (userSpend.byUser.get(userId) ?? 0) + usd);
}
function addSpend(usd: number, userId?: string) {
  if (spend.day !== today()) spend = { day: today(), usd: 0 };
  spend.usd += usd;
  addMonthSpend(usd);
  if (userId) addUserSpend(userId, usd);
}
function addMonthSpend(usd: number) {
  if (monthSpend.month !== thisMonth()) monthSpend = { month: thisMonth(), usd: 0 };
  monthSpend.usd += usd;
}
/** Au démarrage : ce qui a déjà été dépensé aujourd'hui (ai_calls), pour qu'un redémarrage du
    serveur ne remette pas le compteur à zéro. */
// Ajouté et non posé : les appels faits pendant la lecture de la base ne sont pas effacés.
export const seedDailySpend = (usd: number) => { if (spend.day !== today()) spend = { day: today(), usd: 0 }; spend.usd += usd; };
/** Même chose pour le mois en cours, lu séparément (il contient aussi les jours précédents). */
export const seedMonthlySpend = (usd: number) => addMonthSpend(usd);
export const dailySpendUsd = () => (spend.day === today() ? spend.usd : 0);
export const monthlySpendUsd = () => (monthSpend.month === thisMonth() ? monthSpend.usd : 0);
export const monthlyBudgetExhausted = (budget = env.aiMonthlyBudgetUsd) => budget > 0 && monthlySpendUsd() >= budget;
export const budgetExhausted = (budget = env.aiDailyBudgetUsd) => (budget > 0 && dailySpendUsd() >= budget) || monthlyBudgetExhausted();
/** Ce que chaque compte a dépensé depuis le début de l'enveloppe (ai_calls), au démarrage et à
    chaque changement de date : remplace le compteur, il ne s'y ajoute pas. */
export const seedUserSpend = (byUser: Record<string, number>) => {
  userSpend = { since: userBudgetSinceIso(), byUser: new Map(Object.entries(byUser)) };
};
export const userSpentUsd = (userId: string) => (userSpend.since === userBudgetSinceIso() ? userSpend.byUser.get(userId) ?? 0 : 0);
export const userBudgetExhausted = (userId: string | undefined, budget = env.aiUserBudgetUsd) =>
  !!userId && budget > 0 && userSpentUsd(userId) >= budget;
export const USER_BUDGET_MESSAGE = "Tu as utilisé toutes les créations prévues pour toi pour le moment. Merci !";
export const BUDGET_MESSAGE = "La génération est en pause pour aujourd'hui, réessaie demain.";
const MONTHLY_BUDGET_MESSAGE = "La génération est en pause pour le moment, réessaie un peu plus tard.";

/** Tarifs par million de jetons (ai.google.dev/gemini-api/docs/pricing, relevés le
    28 septembre 2026), ajustables sans toucher au code appelant. Gemini 3.8 Flash a un tarif
    de lancement jusqu'au 31 décembre 2026, puis double : `until` porte cette date. Les jetons
    de réflexion (thoughtsTokenCount) sont facturés comme des jetons de sortie. */
const PRICE: Record<string, { in: number; out: number; until?: string; after?: { in: number; out: number } }> = {
  "gemini-3.8-flash": { in: 0.75, out: 3.75, until: "2027-01-01", after: { in: 1.5, out: 7.5 } },
  "gemini-3.7-flash": { in: 0.75, out: 3.75, until: "2027-01-01", after: { in: 1.5, out: 7.5 } },
  "gemini-3.5-flash-lite": { in: 0.3, out: 2.5 },
  "gemini-3.1-pro-preview": { in: 2, out: 12 },
};
export const textCost = (model: string, i: number, o: number, now = new Date()) => {
  const row = PRICE[model] ?? PRICE["gemini-3.8-flash"]!;
  const p = row.until && row.after && now >= new Date(row.until) ? row.after : row;
  return (i / 1e6) * p.in + (o / 1e6) * p.out;
};

/** Pour les appels qui ne passent pas par generate() (les photos, voir images.ts) : même
    journal, même table ai_calls, pour que le coût réel d'un projet soit mesurable en entier. */
export const recordUsage = (row: UsageRow) => record(row);

const GEMINI_URL = (model: string) => `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

/** Appel REST brut à generateContent avec retry et basculement automatique en cas de forte charge (503 / 429). */
export async function geminiCall(model: string, body: unknown, retries = 2): Promise<any> {
  const models = [model, "gemini-flash-lite-latest"].filter((m, i, arr) => arr.indexOf(m) === i);
  let lastErr = "";
  for (const currentModel of models) {
    for (let attempt = 0; attempt <= retries; attempt++) {
      const res = await fetch(GEMINI_URL(currentModel), {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": env.geminiKey },
        body: JSON.stringify(body),
      });
      if (res.ok) return res.json();
      const text = await res.text().catch(() => "");
      lastErr = `Gemini ${currentModel} a refusé l'appel (${res.status}) : ${text.slice(0, 300)}`;
      if ((res.status === 503 || res.status === 429) && attempt < retries) {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
        continue;
      }
      if (res.status === 503 && currentModel !== models[models.length - 1]) {
        // En cas de forte demande temporaire sur le modèle principal, bascule sur gemini-flash-lite-latest
        break;
      }
      if (currentModel === models[models.length - 1]) {
        throw new Error(lastErr);
      }
    }
  }
  throw new Error(lastErr);
}

/** Conversion Zod vers JSON Schema, limitée aux formes que nous utilisons réellement. */
export function toJsonSchema(schema: z.ZodTypeAny): any {
  const def: any = (schema as any)._def;
  switch (def.typeName) {
    case "ZodObject": {
      const shape = def.shape();
      const properties: any = {};
      const required: string[] = [];
      for (const [k, v] of Object.entries<any>(shape)) {
        properties[k] = toJsonSchema(v);
        if (!v.isOptional()) required.push(k);
      }
      return { type: "object", properties, required, additionalProperties: false };
    }
    case "ZodArray": {
      const out: any = { type: "array", items: toJsonSchema(def.type) };
      if (def.minLength) out.minItems = def.minLength.value;
      if (def.maxLength) out.maxItems = def.maxLength.value;
      if (def.exactLength) { out.minItems = def.exactLength.value; out.maxItems = def.exactLength.value; }
      return out;
    }
    case "ZodString": {
      const out: any = { type: "string" };
      for (const c of def.checks ?? []) {
        if (c.kind === "min") out.minLength = c.value;
        if (c.kind === "max") out.maxLength = c.value;
      }
      return out;
    }
    case "ZodNumber": {
      const out: any = { type: def.checks?.some((c: any) => c.kind === "int") ? "integer" : "number" };
      for (const c of def.checks ?? []) {
        if (c.kind === "min") out.minimum = c.value;
        if (c.kind === "max") out.maximum = c.value;
      }
      return out;
    }
    case "ZodBoolean": return { type: "boolean" };
    case "ZodEnum": return { type: "string", enum: def.values };
    case "ZodLiteral": return { const: def.value };
    case "ZodNullable": return { anyOf: [toJsonSchema(def.innerType), { type: "null" }] };
    case "ZodOptional": return toJsonSchema(def.innerType);
    case "ZodDefault": return toJsonSchema(def.innerType);
    case "ZodDiscriminatedUnion": return { anyOf: def.options.map((o: any) => toJsonSchema(o)) };
    case "ZodUnion": return { anyOf: def.options.map((o: any) => toJsonSchema(o)) };
    // .refine/.superRefine (honnêteté des chiffres, Tech Studio) : invisible en JSON Schema,
    // la forme est celle du schéma enveloppé, la règle est revérifiée par Zod derrière.
    case "ZodEffects": return toJsonSchema(def.schema);
    default: return {};
  }
}

/**
 * Gemini n'accepte qu'un sous-ensemble de JSON Schema (type, enum, items, minItems, maxItems,
 * minimum, maximum, anyOf, properties, additionalProperties, required...). `minLength`,
 * `maxLength` et `const` n'en font pas partie : on les retire (ou `const` devient un `enum`
 * d'une seule valeur) plutôt que de risquer un refus. Rien n'est perdu, Zod revérifie tout
 * derrière, longueurs comprises, et une sortie trop courte passe par la réparation.
 */
export function forGemini(js: any): any {
  if (Array.isArray(js)) return js.map(forGemini);
  if (!js || typeof js !== "object") return js;
  const out: any = {};
  for (const [k, v] of Object.entries(js)) {
    if (k === "minLength" || k === "maxLength") continue;
    if (k === "const") { out.enum = [v]; if (typeof v === "string") out.type = "string"; continue; }
    out[k] = forGemini(v);
  }
  return out;
}

type GenArgs<T extends z.ZodTypeAny> = {
  module: string;
  schema: T;
  system: string;
  user: string;
  maxTokens?: number;
  userId?: string;
};

/**
 * Un appel = une sortie structurée validée. Gemini renvoie du JSON contraint par le schéma
 * (responseMimeType application/json + responseJsonSchema), qui est ensuite relu par Zod. En
 * cas d'échec, une seule tentative de réparation : la réponse rejetée repart en tour du
 * modèle, suivie de l'erreur de validation.
 */
export async function generate<T extends z.ZodTypeAny>(args: GenArgs<T>): Promise<z.infer<T>> {
  const started = Date.now();
  if (aiMode !== "gemini") {
    const data = await mockGenerate(args.module, args.schema, args.user);
    record({ module: args.module, ms: Date.now() - started, inputTokens: 0, outputTokens: 0, costUsd: 0, repaired: false, userId: args.userId });
    return data;
  }
  if (budgetExhausted()) {
    const monthly = monthlyBudgetExhausted();
    console.error(monthly
      ? `Coupe-circuit IA : ${monthlySpendUsd().toFixed(2)} $ dépensés ce mois, plafond mensuel ${env.aiMonthlyBudgetUsd} $. Appel ${args.module} refusé.`
      : `Coupe-circuit IA : ${dailySpendUsd().toFixed(2)} $ dépensés aujourd'hui, plafond ${env.aiDailyBudgetUsd} $. Appel ${args.module} refusé.`);
    throw new AiError(args.module, monthly ? "budget mensuel atteint" : "budget journalier atteint", monthly ? MONTHLY_BUDGET_MESSAGE : BUDGET_MESSAGE);
  }
  if (userBudgetExhausted(args.userId)) {
    console.error(`Enveloppe du compte ${args.userId} vide (${userSpentUsd(args.userId!).toFixed(2)} $ depuis ${userBudgetSinceIso().slice(0, 10)}). Appel ${args.module} refusé.`);
    throw new AiError(args.module, "budget du compte atteint", USER_BUDGET_MESSAGE);
  }
  const schema = forGemini(toJsonSchema(args.schema));
  const contents: any[] = [{ role: "user", parts: [{ text: args.user }] }];
  let repaired = false;
  let lastError = "";
  let inputTokens = 0, outputTokens = 0;
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await geminiCall(env.model, {
      systemInstruction: { parts: [{ text: args.system }] },
      contents,
      generationConfig: {
        responseMimeType: "application/json",
        responseJsonSchema: schema,
        // La réflexion compte dans maxOutputTokens : réflexion basse (une sortie structurée
        // courte n'en demande pas plus, et elle se paie au tarif de sortie), et une marge
        // au-dessus du plafond de réponse pour qu'elle ne coupe jamais le JSON en deux.
        thinkingConfig: { thinkingLevel: "LOW" },
        maxOutputTokens: (args.maxTokens ?? 2000) + 2000,
      },
    });
    const u = res.usageMetadata ?? {};
    inputTokens += u.promptTokenCount ?? 0;
    outputTokens += (u.candidatesTokenCount ?? 0) + (u.thoughtsTokenCount ?? 0);
    const text: string = (res.candidates?.[0]?.content?.parts ?? [])
      .filter((part: any) => typeof part.text === "string" && !part.thought)
      .map((part: any) => part.text).join("");
    let json: unknown;
    try { json = JSON.parse(text); } catch { json = undefined; }
    const parsed = args.schema.safeParse(json);
    if (parsed.success) {
      record({
        module: args.module, ms: Date.now() - started, inputTokens, outputTokens,
        costUsd: textCost(env.model, inputTokens, outputTokens), repaired, userId: args.userId,
      });
      return parsed.data;
    }
    lastError = json === undefined
      ? `réponse illisible (${res.candidates?.[0]?.finishReason ?? "sans motif"})`
      : parsed.error.issues.slice(0, 4).map((i) => `${i.path.join(".")}: ${i.message}`).join(" | ");
    contents.push(
      { role: "model", parts: [{ text: text || "{}" }] },
      { role: "user", parts: [{ text: `La réponse précédente a été rejetée par la validation : ${lastError}. Renvoie une réponse corrigée qui respecte strictement le schéma.` }] },
    );
    repaired = true;
  }
  record({ module: args.module, ms: Date.now() - started, inputTokens, outputTokens, costUsd: textCost(env.model, inputTokens, outputTokens), repaired, failed: true, userId: args.userId });
  throw new AiError(args.module, lastError);
}

/** message : un texte écrit pour l'utilisatrice (forUser, affiché tel quel par le frontend),
    sinon le message générique, que le frontend remplace par le sien. */
export class AiError extends Error {
  forUser: boolean;
  constructor(public module: string, public detail: string, message?: string) {
    super(message ?? `Le module ${module} n'a pas pu être généré`);
    this.forUser = !!message;
  }
}
