import { api } from "./api";
import { state, renderFn, toast } from "../state";

/* Préférences du compte (PUT /auth/me/prefs) : mission de test, étapes du parcours guidé.
   Les enregistrements partent un par un, chacun avec les préférences du moment : deux cases
   cochées vite l'une après l'autre envoyaient deux requêtes simultanées, et la plus ancienne
   arrivée en dernier effaçait la seconde case. */
let saving: Promise<void> = Promise.resolve();

export function savePrefs(patch: Record<string, unknown>): Promise<void> {
  if (!state.user) return Promise.resolve();
  state.user.prefs = { ...(state.user.prefs ?? {}), ...patch };
  renderFn();
  saving = saving.then(async () => {
    try { await api("/auth/me/prefs", { method: "PUT", body: state.user?.prefs ?? {} }); }
    catch (err: any) { toast(err.message); }
  });
  return saving;
}
