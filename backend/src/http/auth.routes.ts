import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { store } from "../store/index.js";
import { asyncRoute, auth, rateLimit, sign, type AuthedRequest } from "./middleware.js";
import { generateResetToken, hashResetToken } from "../domain/passwordReset.js";
import { generateEmailVerification, hashVerificationToken } from "../domain/emailVerification.js";
import { sendPasswordResetEmail, sendVerificationEmail } from "../email/index.js";
import { env, emailMode } from "../env.js";

export const authRoutes = Router();
const resetLimit = rateLimit(5, 15 * 60 * 1000);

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
    emailVerified: false,
  });

  const { code, token, hash, expiresAt } = generateEmailVerification();
  await store.createEmailVerification(user.id, user.email, code, hash, expiresAt);
  const verifyUrl = `${env.frontendUrl}/#/verify-email?email=${encodeURIComponent(user.email)}&token=${token}`;
  await sendVerificationEmail(user.email, user.name, code, verifyUrl);

  res.status(201).json({
    requiresVerification: true,
    email: user.email,
    token: sign(user.id),
    user: { id: user.id, email: user.email, name: user.name, emailVerified: false },
    mockCode: emailMode === "mock" ? code : undefined,
    message: "Compte créé. Saisis le code reçu par email pour confirmer ton inscription.",
  });
}));

authRoutes.post("/verify-email", asyncRoute(async (req, res) => {
  const { email, code, token } = z.object({
    email: z.string().email().optional(),
    code: z.string().min(4).max(10).optional(),
    token: z.string().min(10).optional(),
  }).refine((d) => d.code || d.token, "Code ou lien de confirmation requis").parse(req.body);

  const key = token ? hashVerificationToken(token) : code!;
  const claim = await store.consumeEmailVerification(email ?? "", key);
  if (!claim) {
    return res.status(400).json({ error: "Code ou lien de confirmation invalide ou expiré." });
  }

  const user = await store.findUserById(claim.userId);
  if (!user) return res.status(404).json({ error: "Compte introuvable." });

  res.json({
    ok: true,
    token: sign(user.id),
    user: { id: user.id, email: user.email, name: user.name, emailVerified: true },
    message: "Ton adresse email a été confirmée avec succès !",
  });
}));

authRoutes.post("/resend-verification", resetLimit, asyncRoute(async (req, res) => {
  const { email } = z.object({ email: z.string().email() }).parse(req.body);
  const user = await store.findUserByEmail(email);
  if (user && !user.emailVerified) {
    const { code, token, hash, expiresAt } = generateEmailVerification();
    await store.createEmailVerification(user.id, user.email, code, hash, expiresAt);
    const verifyUrl = `${env.frontendUrl}/#/verify-email?email=${encodeURIComponent(user.email)}&token=${token}`;
    await sendVerificationEmail(user.email, user.name, code, verifyUrl);
  }
  res.json({ ok: true, message: "Si ton compte est en attente, un nouveau code a été envoyé." });
}));

authRoutes.post("/login", asyncRoute(async (req, res) => {
  const { email, password } = Credentials.omit({ name: true }).parse(req.body);
  const user = await store.findUserByEmail(email);
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    return res.status(401).json({ error: "Identifiants incorrects" });
  res.json({ token: sign(user.id), user: { id: user.id, email: user.email, name: user.name, emailVerified: user.emailVerified ?? false } });
}));

authRoutes.get("/me", auth, asyncRoute(async (req: AuthedRequest, res) => {
  const user = await store.findUserById(req.userId!);
  if (!user) return res.status(404).json({ error: "Compte introuvable" });
  res.json({ id: user.id, email: user.email, name: user.name, emailVerified: user.emailVerified ?? false, prefs: user.prefs });
}));

authRoutes.put("/me/prefs", auth, asyncRoute(async (req: AuthedRequest, res) => {
  const prefs = z.record(z.unknown()).parse(req.body);
  await store.updatePrefs(req.userId!, prefs);
  res.json({ ok: true, prefs });
}));

authRoutes.put("/me/password", auth, asyncRoute(async (req: AuthedRequest, res) => {
  const { oldPassword, newPassword } = z.object({
    oldPassword: z.string().min(1),
    newPassword: z.string().min(8, "Huit caractères minimum"),
  }).parse(req.body);
  const user = await store.findUserById(req.userId!);
  if (!user || !(await bcrypt.compare(oldPassword, user.passwordHash)))
    return res.status(401).json({ error: "Mot de passe actuel incorrect" });
  await store.updatePassword(user.id, await bcrypt.hash(newPassword, 10));
  res.json({ ok: true, message: "Mot de passe mis à jour avec succès" });
}));

/** Supprime le compte et tout ce qui en dépend (voir store.deleteUser). Exige le mot de passe
    en plus du jeton de session : une session ouverte oubliée sur un appareil ne doit pas
    suffire à elle seule à détruire le compte. Irréversible, pas de délai de grâce pour l'instant. */
authRoutes.delete("/me", auth, asyncRoute(async (req: AuthedRequest, res) => {
  const { password } = z.object({ password: z.string().min(1) }).parse(req.body);
  const user = await store.findUserById(req.userId!);
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    return res.status(401).json({ error: "Mot de passe incorrect" });
  await store.deleteUser(user.id);
  res.json({ ok: true });
}));

/** Toujours la même réponse, qu'un compte existe ou non pour cet email : sinon la différence
    de réponse devient un moyen de deviner quelles adresses sont inscrites (énumération de
    comptes). Le lien n'est envoyé (ou, sans Resend configurée, journalisé) que si le compte existe. */
authRoutes.post("/forgot-password", resetLimit, asyncRoute(async (req, res) => {
  const { email } = z.object({ email: z.string().email() }).parse(req.body);
  const user = await store.findUserByEmail(email);
  if (user) {
    const { token, hash, expiresAt } = generateResetToken();
    await store.createPasswordReset(user.id, hash, expiresAt);
    await sendPasswordResetEmail(user.email, `${env.frontendUrl}/#/reset-password?token=${token}`);
  }
  res.json({ ok: true, message: "Si un compte existe avec cet email, un lien de réinitialisation vient d'être envoyé." });
}));

authRoutes.post("/reset-password", resetLimit, asyncRoute(async (req, res) => {
  const { token, password } = z.object({ token: z.string().min(10), password: z.string().min(8, "Huit caractères minimum") }).parse(req.body);
  const claim = await store.consumePasswordReset(hashResetToken(token));
  if (!claim) return res.status(400).json({ error: "Lien invalide ou expiré, refais une demande." });
  await store.updatePassword(claim.userId, await bcrypt.hash(password, 10));
  res.json({ ok: true });
}));
