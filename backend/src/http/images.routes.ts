import { timingSafeEqual } from "crypto";
import { Router } from "express";
import { store } from "../store/index.js";
import { asyncRoute, rateLimit } from "./middleware.js";
import { KEY, dataFor, fingerprint, sign } from "./imageLinks.js";

/** Sert une photo d'un projet par son adresse signée (voir imageLinks.ts). Séparé des
    fonctions de signature, qu'utilise billing/access.ts, pour ne pas créer de cycle d'imports. */
export const imageRoutes = Router();
/** Une galerie ou un tableau de bord en charge plusieurs d'un coup, puis le cache les garde. */
const imgLimit = rateLimit(600, 10 * 60 * 1000);

imageRoutes.get("/:projectId/:file", imgLimit, asyncRoute(async (req, res) => {
  const { projectId, file } = req.params as { projectId: string; file: string };
  const m = /^(.+)-([0-9a-f]{16})$/.exec(file);
  const sig = typeof req.query.s === "string" ? req.query.s : "";
  if (!m || !KEY.test(m[1]!)) return res.status(404).end();
  const [, key, hash] = m as unknown as [string, string, string];
  const want = Buffer.from(sign(projectId, key, hash));
  const got = Buffer.from(sig);
  if (got.length !== want.length || !timingSafeEqual(got, want)) return res.status(404).end();

  const p = await store.getProject(projectId);
  const data = p ? dataFor(p, key) : null;
  if (!data || fingerprint(data) !== hash) return res.status(404).end();
  const comma = data.indexOf(",");
  const mime = /^data:([^;,]+)/.exec(data)?.[1] ?? "application/octet-stream";
  if (!/^image\/(jpeg|png|webp)$/.test(mime)) return res.status(404).end();
  res.setHeader("Content-Type", mime);
  res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.send(Buffer.from(data.slice(comma + 1), "base64"));
}));
