import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { env, aiMode } from "../env.js";
import { mockGenerate } from "./mock.js";

export type Usage = { module: string; ms: number; inputTokens: number; outputTokens: number; costUsd: number; repaired: boolean };
export type UsageRow = Usage & { userId?: string };
const usageLog: Usage[] = [];
export const getUsage = () => usageLog.slice(-200);

/** Écrit chaque appel dans la table ai_calls sans coupler ce module au store (qui dépend
    déjà, ailleurs, du type Project). Branché une fois par projects.routes.ts au démarrage. */
let usageSink: ((row: UsageRow) => void) | null = null;
export const onUsage = (fn: (row: UsageRow) => void) => { usageSink = fn; };
function record(row: UsageRow) {
  usageLog.push(row);
  usageSink?.(row);
}

/** Tarifs indicatifs par million de jetons, ajustables sans toucher au code appelant. */
const PRICE: Record<string, { in: number; out: number }> = {
  "claude-sonnet-5": { in: 3, out: 15 },
  "claude-haiku-4-5-20251001": { in: 0.8, out: 4 },
  "claude-opus-5": { in: 15, out: 75 },
};
const cost = (model: string, i: number, o: number) => {
  const p = PRICE[model] ?? PRICE["claude-sonnet-5"]!;
  return (i / 1e6) * p.in + (o / 1e6) * p.out;
};

const client = aiMode === "anthropic" ? new Anthropic({ apiKey: env.anthropicKey }) : null;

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
    default: return {};
  }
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
 * Un appel = une sortie structurée validée. La sortie est obtenue par appel d'outil forcé,
 * puis relue par Zod. En cas d'échec, une seule tentative de réparation avec l'erreur en contexte.
 */
export async function generate<T extends z.ZodTypeAny>(args: GenArgs<T>): Promise<z.infer<T>> {
  const started = Date.now();
  if (!client) {
    const data = await mockGenerate(args.module, args.schema, args.user);
    record({ module: args.module, ms: Date.now() - started, inputTokens: 0, outputTokens: 0, costUsd: 0, repaired: false, userId: args.userId });
    return data;
  }
  const tool = {
    name: "reponse",
    description: "Renvoie la réponse structurée. Aucun texte en dehors de cet outil.",
    input_schema: toJsonSchema(args.schema),
  };
  let repaired = false;
  let lastError = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    const messages: Anthropic.MessageParam[] = [{ role: "user", content: args.user }];
    if (attempt === 1) {
      messages.push({ role: "user", content: `La réponse précédente a été rejetée par la validation : ${lastError}. Renvoie une réponse corrigée qui respecte strictement le schéma.` });
      repaired = true;
    }
    const res = await client.messages.create({
      model: env.model,
      max_tokens: args.maxTokens ?? 2000,
      system: args.system,
      tools: [tool as any],
      tool_choice: { type: "tool", name: "reponse" },
      messages,
    });
    const block = res.content.find((c) => c.type === "tool_use");
    const parsed = args.schema.safeParse(block && "input" in block ? block.input : undefined);
    if (parsed.success) {
      record({
        module: args.module, ms: Date.now() - started,
        inputTokens: res.usage.input_tokens, outputTokens: res.usage.output_tokens,
        costUsd: cost(env.model, res.usage.input_tokens, res.usage.output_tokens), repaired, userId: args.userId,
      });
      return parsed.data;
    }
    lastError = parsed.error.issues.slice(0, 4).map((i) => `${i.path.join(".")}: ${i.message}`).join(" | ");
  }
  throw new AiError(args.module, lastError);
}

export class AiError extends Error {
  constructor(public module: string, public detail: string) {
    super(`Le module ${module} n'a pas pu être généré`);
  }
}
