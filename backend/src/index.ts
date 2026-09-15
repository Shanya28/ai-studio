import express from "express";
import { env, aiMode, storeMode } from "./env.js";
import { authRoutes } from "./http/auth.routes.js";
import { projectRoutes } from "./http/projects.routes.js";
import { publicRoutes } from "./http/public.routes.js";
import { errorHandler } from "./http/middleware.js";

export function createApp() {
  const app = express();
  app.use(express.json({ limit: "256kb" }));
  app.use((_req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,PUT,DELETE,OPTIONS");
    next();
  });
  app.options("*", (_req, res) => res.sendStatus(204));

  app.get("/health", (_req, res) => res.json({ ok: true, ai: aiMode, store: storeMode }));
  app.use("/auth", authRoutes);
  app.use("/projects", projectRoutes);
  app.use("/public", publicRoutes);
  app.use(errorHandler);
  return app;
}

const isMain = process.argv[1]?.endsWith("index.ts") || process.argv[1]?.endsWith("index.js");
if (isMain) {
  createApp().listen(env.port, () => {
    console.log(`AI Studio API sur http://localhost:${env.port}`);
    console.log(`Modèle : ${aiMode === "anthropic" ? env.model : "maquette (pas de clé API)"} | Stockage : ${storeMode}`);
  });
}
