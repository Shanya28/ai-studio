import "./styles.css";
import { api, authToken, setAuthToken } from "./lib/api";
import type { User } from "./types";
import { state } from "./state";
import { render } from "./render";
import "./events";

(async function init() {
  if (authToken()) {
    try {
      state.user = await api<User>("/auth/me");
      if (state.user.prefs) state.draft = { ...state.draft, ...(state.user.prefs as any) };
    } catch { setAuthToken(null); }
  }
  render();
})();
