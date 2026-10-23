import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { store, type User } from "../store/index.js";
import { asyncRoute, auth, isAdminUser, rateLimit, sign, type AuthedRequest } from "./middleware.js";
import { generateResetToken, hashResetToken } from "../domain/passwordReset.js";
import { generateEmailVerification, hashVerificationToken } from "../domain/emailVerification.js";
import { sendPasswordResetEmail, sendVerificationEmail } from "../email/index.js";
import { env, emailMode } from "../env.js";
import { referrerOf, referralStatus } from "../billing/referral.js";
import { randomBytes } from "node:crypto";
import { verifyGoogleIdToken } from "./googleAuth.js";

export const authRoutes = Router();

const resetLimit = rateLimit(5, 15 * 60 * 1000);
/** Par adresse IP : deviner un mot de passe ou créer des comptes en masse (chacun avec sa propre
    limite IA) doit rester lent. Assez large pour une famille derrière la même box. */
const loginLimit = rateLimit(10, 15 * 60 * 1000);
const registerLimit = rateLimit(10, 60 * 60 * 1000);
/** Le vrai rempart est le compteur par code (MAX_VERIFICATION_ATTEMPTS, domain/emailVerification.ts) ;
    celle-ci freine seulement une adresse qui essaierait des codes sur beaucoup de comptes. */
const verifyLimit = rateLimit(30, 15 * 60 * 1000);

/** Le code n'est renvoyé dans la réponse qu'en mode maquette ET hors production : sans ça, une
    appli déployée sans clé Resend afficherait le code à l'écran et la confirmation ne prouverait
    plus que l'adresse est la sienne (productionConfigProblems() refuse de toute façon ce cas). */
const exposeMockCode = (code: string) => (emailMode === "mock" && env.nodeEnv !== "production" ? code : undefined);

/** Le compte tel que l'appli le voit : isAdmin affiche les liens de l'espace admin (la garde
    reste requireAdmin côté serveur), feedbackOpen le bouton « Mon avis ». */
function accountOf(user: User) {
  return { id: user.id, email: user.email, name: user.name, emailVerified: user.emailVerified ?? false,
    isAdmin: isAdminUser(user), feedbackOpen: env.feedbackOpen };
}

/** Nouveau code (l'ancien est remplacé) envoyé par email. Aussi utilisé par l'espace de
    gestion pour renvoyer le code à une inscrite qui ne l'a pas reçu. */
export async function sendNewVerification(user: { id: string; email: string; name: string }) {
  const { code, token, hash, expiresAt } = generateEmailVerification();
  await store.createEmailVerification(user.id, user.email, code, hash, expiresAt);
  const verifyUrl = `${env.frontendUrl}/#/verify-email?email=${encodeURIComponent(user.email)}&token=${token}`;
  await sendVerificationEmail(user.email, user.name, code, verifyUrl);
  return code;
}

const Credentials = z.object({
  email: z.string().email(),
  password: z.string().min(8, "Huit caractères minimum"),
  name: z.string().min(1).max(40).optional(),
  /** Code de parrainage du lien par lequel elle est arrivée (frontend : ?ref=). Inconnu, ignoré. */
  ref: z.string().max(20).optional(),
});

/** Aucune session avant la confirmation de l'email : le jeton n'est délivré que par
    /verify-email. Sinon la confirmation ne protège rien (on pourrait l'ignorer et utiliser
    l'appli avec l'adresse de quelqu'un d'autre). */
authRoutes.post("/register", registerLimit, asyncRoute(async (req, res) => {
  const { email, password, name, ref } = Credentials.parse(req.body);
  if (await store.findUserByEmail(email)) return res.status(409).json({ error: "Ce compte existe déjà", pourUtilisatrice: true });

  const user = await store.createUser({
    email: email.toLowerCase(),
    passwordHash: await bcrypt.hash(password, 10),
    name: name ?? email.split("@")[0]!,
    prefs: {},
    emailVerified: false,
    referredBy: await referrerOf(ref),
  });
  const code = await sendNewVerification(user);

  res.status(201).json({
    requiresVerification: true,
    email: user.email,
    mockCode: exposeMockCode(code),
    message: "Compte créé. Saisis le code reçu par email pour confirmer ton inscription.",
  });
}));

authRoutes.post("/verify-email", verifyLimit, asyncRoute(async (req, res) => {
  const { email, code, token } = z.object({
    email: z.string().email().optional(),
    code: z.string().min(4).max(10).optional(),
    token: z.string().min(10).max(200).optional(),
  }).refine((d) => d.token || (d.code && d.email), "Code et email, ou lien de confirmation, requis").parse(req.body);

  const claim = token
    ? await store.consumeEmailVerificationToken(hashVerificationToken(token))
    : await store.consumeEmailVerificationCode(email!, code!);
  if (!claim) {
    return res.status(400).json({ error: "Code ou lien de confirmation invalide ou expiré.", pourUtilisatrice: true });
  }

  const user = await store.findUserById(claim.userId);
  if (!user) return res.status(404).json({ error: "Compte introuvable." });

  res.json({
    ok: true,
    token: sign(user.id),
    user: accountOf({ ...user, emailVerified: true }),
    message: "Ton adresse email a été confirmée avec succès !",
  });
}));

/** Ce que l'appli doit savoir avant d'afficher l'écran de connexion. */
authRoutes.get("/config", (_req, res) => res.json({ googleClientId: env.googleClientId || null }));

/** « Continuer avec Google ». L'adresse est déjà vérifiée par Google : pas de code à saisir.
    Même adresse qu'un compte existant : c'est le même compte. Un compte jamais confirmé à
    cette adresse a pu être créé par quelqu'un d'autre avec un mot de passe à lui : ce mot de
    passe est remplacé (et ses sessions annulées) avant de confirmer le compte, sinon il ouvrirait
    le compte de la vraie propriétaire de l'adresse. Nouveau compte : mot de passe aléatoire
    que personne ne connaît, « Mot de passe oublié » permet d'en choisir un. */
authRoutes.post("/google", loginLimit, asyncRoute(async (req, res) => {
  const { credential, ref } = z.object({ credential: z.string().min(20).max(4096), ref: z.string().max(20).optional() }).parse(req.body);
  if (!env.googleClientId) return res.status(404).json({ error: "Connexion Google indisponible", pourUtilisatrice: true });
  const identity = await verifyGoogleIdToken(credential);
  if (!identity) return res.status(401).json({ error: "Connexion Google refusée, réessaie.", pourUtilisatrice: true });

  const randomHash = async () => bcrypt.hash(randomBytes(32).toString("hex"), 10);
  let user = await store.findUserByEmail(identity.email);
  if (user && !user.emailVerified) {
    await store.updatePassword(user.id, await randomHash());
    await store.setEmailVerified(user.id);
    user = await store.findUserById(user.id);
  }
  if (!user) {
    user = await store.createUser({
      email: identity.email,
      passwordHash: await randomHash(),
      name: (identity.name ?? identity.email.split("@")[0]!).slice(0, 40),
      prefs: {},
      emailVerified: true,
      referredBy: await referrerOf(ref),
    });
  }
  res.json({ token: sign(user!.id), user: accountOf({ ...user!, emailVerified: true }) });
}));

authRoutes.post("/resend-verification", resetLimit, asyncRoute(async (req, res) => {
  const { email } = z.object({ email: z.string().email() }).parse(req.body);
  const user = await store.findUserByEmail(email);
  if (user && !user.emailVerified) await sendNewVerification(user);
  res.json({ ok: true, message: "Si ton compte est en attente, un nouveau code a été envoyé." });
}));

authRoutes.post("/login", loginLimit, asyncRoute(async (req, res) => {
  const { email, password } = Credentials.omit({ name: true }).parse(req.body);
  const user = await store.findUserByEmail(email);
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    return res.status(401).json({ error: "Identifiants incorrects", pourUtilisatrice: true });
  // Compte pas encore confirmé (ou créé avant que la confirmation soit exigée) : pas de
  // session, un nouveau code part, et l'interface ouvre l'écran de saisie (même réponse que
  // /register). Seulement après le bon mot de passe : rien ne se révèle sur les autres comptes.
  if (!user.emailVerified) {
    const code = await sendNewVerification(user);
    return res.json({ requiresVerification: true, email: user.email, mockCode: exposeMockCode(code),
      message: "Confirme d'abord ton adresse : un nouveau code vient de t'être envoyé." });
  }
  res.json({ token: sign(user.id), user: accountOf(user) });
}));

/** Son lien de parrainage et où elle en est (billing/referral.ts) : tout est compté ici, jamais
    lu dans ses préférences. Accorde le mois offert s'il est dû. */
authRoutes.get("/referral", auth, asyncRoute(async (req: AuthedRequest, res) => {
  res.json(await referralStatus(req.userId!));
}));

authRoutes.get("/me", auth, asyncRoute(async (req: AuthedRequest, res) => {
  const user = await store.findUserById(req.userId!);
  if (!user) return res.status(404).json({ error: "Compte introuvable" });
  res.json({ ...accountOf(user), prefs: user.prefs });
}));

authRoutes.put("/me/prefs", auth, asyncRoute(async (req: AuthedRequest, res) => {
  const prefs = z.record(z.unknown()).refine((o) => Object.keys(o).length <= 100 && JSON.stringify(o).length <= 20_000, "Préférences trop volumineuses").parse(req.body);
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
    return res.status(401).json({ error: "Mot de passe actuel incorrect", pourUtilisatrice: true });
  await store.updatePassword(user.id, await bcrypt.hash(newPassword, 10));
  // Toutes les sessions ouvertes avant ce changement tombent (voir auth()), celle-ci comprise :
  // un nouveau jeton la garde ouverte sur l'appareil où elle vient de le changer.
  res.json({ ok: true, token: sign(user.id), message: "Mot de passe mis à jour avec succès" });
}));

/** Supprime le compte et tout ce qui en dépend (voir store.deleteUser). Exige le mot de passe
    en plus du jeton de session : une session ouverte oubliée sur un appareil ne doit pas
    suffire à elle seule à détruire le compte. Irréversible, pas de délai de grâce pour l'instant. */
authRoutes.delete("/me", auth, asyncRoute(async (req: AuthedRequest, res) => {
  const { password } = z.object({ password: z.string().min(1) }).parse(req.body);
  const user = await store.findUserById(req.userId!);
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    return res.status(401).json({ error: "Mot de passe incorrect", pourUtilisatrice: true });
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
  if (!claim) return res.status(400).json({ error: "Lien invalide ou expiré, refais une demande.", pourUtilisatrice: true });
  await store.updatePassword(claim.userId, await bcrypt.hash(password, 10));
  res.json({ ok: true });
}));
