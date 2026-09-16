import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { store } from "../store/index.js";
import { asyncRoute, auth, sign, type AuthedRequest } from "./middleware.js";
import { grantCredits } from "../billing/index.js";
import { FREE_SIGNUP_CREDITS } from "../domain/pricing.js";

export const authRoutes = Router();

const Credentials = z.object({
  email: z.string().email(),
  password: z.string().min(8, "Huit caractères minimum"),
  name: z.string().min(1).max(40).optional(),
});

authRoutes.post("/register", asyncRoute(async (req, res) => {
  const { email, password, name } = Credentials.parse(req.body);
  if (await store.findUserByEmail(email)) return res.status(409).json({ error: "Ce compte existe déjà" });
  const user = await store.createUser({
    email: email.toLowerCase(),
    passwordHash: await bcrypt.hash(password, 10),
    name: name ?? email.split("@")[0]!,
    prefs: {},
  });
  await grantCredits(user.id, FREE_SIGNUP_CREDITS, "signup_free_grant");
  res.status(201).json({ token: sign(user.id), user: { id: user.id, email: user.email, name: user.name } });
}));

authRoutes.post("/login", asyncRoute(async (req, res) => {
  const { email, password } = Credentials.omit({ name: true }).parse(req.body);
  const user = await store.findUserByEmail(email);
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    return res.status(401).json({ error: "Identifiants incorrects" });
  res.json({ token: sign(user.id), user: { id: user.id, email: user.email, name: user.name } });
}));

authRoutes.get("/me", auth, asyncRoute(async (req: AuthedRequest, res) => {
  const user = await store.findUserById(req.userId!);
  if (!user) return res.status(404).json({ error: "Compte introuvable" });
  res.json({ id: user.id, email: user.email, name: user.name, prefs: user.prefs });
}));

authRoutes.put("/me/prefs", auth, asyncRoute(async (req: AuthedRequest, res) => {
  const prefs = z.record(z.unknown()).parse(req.body);
  await store.updatePrefs(req.userId!, prefs);
  res.json({ ok: true, prefs });
}));
