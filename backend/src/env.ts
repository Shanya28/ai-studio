import "dotenv/config";

export const env = {
  port: Number(process.env.PORT ?? 3000),
  jwtSecret: process.env.JWT_SECRET ?? "dev-secret-change-me",
  anthropicKey: process.env.ANTHROPIC_API_KEY ?? "",
  model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5",
  databaseUrl: process.env.DATABASE_URL ?? "",
  publicBaseUrl: process.env.PUBLIC_BASE_URL ?? "http://localhost:3000",
};

/** Deux modes assumés : réel si la clé existe, maquette sinon. Jamais d'échec silencieux. */
export const aiMode = env.anthropicKey ? "anthropic" : "mock";
export const storeMode = env.databaseUrl ? "postgres" : "memory";
