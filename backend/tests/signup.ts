/** Inscription complète pour les tests : depuis que la session n'est délivrée qu'après la
    confirmation de l'email (auth.routes.ts), inscrire puis confirmer avec le code que le mode
    maquette renvoie hors production. Le statut est celui de l'inscription (201, 409, 400...),
    le corps porte le jeton de la confirmation. */
type Call = (path: string, init?: RequestInit) => Promise<{ status: number; body: any }>;

export const signupWith = (call: Call) => async (creds: { email: string; password: string; name?: string }) => {
  const reg = await call("/auth/register", { method: "POST", body: JSON.stringify(creds) });
  if (reg.status !== 201) return reg;
  const ok = await call("/auth/verify-email", { method: "POST", body: JSON.stringify({ email: creds.email, code: reg.body.mockCode }) });
  return { status: reg.status, body: { ...reg.body, ...ok.body } };
};
