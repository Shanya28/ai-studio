/* Noir par défaut, à la manière de TikTok (demande de l'opératrice, 29 décembre 2026) ; un seul
   autre affichage, blanc, avec le même doré. Le choix d'avant (crème ou sombre) n'est pas repris :
   il portait sur une autre identité, d'où la nouvelle clé. */
const KEY = "wura_look";
export type ThemeId = "rose" | "velours";

export interface ThemeDef {
  id: ThemeId;
  name: string;
  kind: "light" | "dark";
  /** Fond de la page, pour la barre du navigateur (meta theme-color). */
  bg: string;
}

export const THEMES: ThemeDef[] = [
  { id: "rose", name: "Clair", kind: "light", bg: "#FFFFFF" },
  { id: "velours", name: "Sombre", kind: "dark", bg: "#000000" },
];

export function getTheme(): ThemeId {
  const t = document?.documentElement?.getAttribute?.("data-theme") as ThemeId;
  if (t && THEMES.some(x => x.id === t)) return t;
  try {
    if (localStorage.getItem(KEY) === "rose") return "rose";
  } catch {}
  return "velours";
}

export function getThemeDef(id?: ThemeId): ThemeDef {
  const currentId = id || getTheme();
  return THEMES.find(t => t.id === currentId) || THEMES[0]!;
}

export function isDarkTheme(): boolean {
  return getThemeDef().kind === "dark";
}

export function setTheme(themeId: ThemeId): void {
  const theme = THEMES.find(t => t.id === themeId) || THEMES[0]!;
  const root = document.documentElement;
  root.classList.remove("theme-rose", "theme-velours", "theme-sauge", "theme-cafe", "theme-minuit", "theme-dark");
  root.setAttribute("data-theme", theme.id);
  root.classList.add(`theme-${theme.id}`);
  if (theme.kind === "dark") root.classList.add("theme-dark");
  try { localStorage.setItem(KEY, theme.id); } catch {}
  document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute("content", theme.bg));
}

export function initTheme(): void {
  setTheme(getTheme());
}

/** Passe du clair au sombre et inversement ; renvoie vrai si le sombre est actif. */
export function toggleTheme(): boolean {
  const next: ThemeId = isDarkTheme() ? "rose" : "velours";
  setTheme(next);
  return next === "velours";
}
