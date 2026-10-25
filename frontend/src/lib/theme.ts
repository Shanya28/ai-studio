/* Deux affichages seulement, un clair et un sombre, tous deux dans la charte Wura : retour de
   test du 25 octobre 2026 (« trop de thèmes, choisis une identité fixe »). Sauge, Café et
   Minuit ont été retirés ; un choix enregistré avant retombe sur le clair ou le sombre. */
export type ThemeId = "rose" | "velours";

export interface ThemeDef {
  id: ThemeId;
  name: string;
  kind: "light" | "dark";
  /** Fond de la page, pour la barre du navigateur (meta theme-color). */
  bg: string;
}

export const THEMES: ThemeDef[] = [
  { id: "rose", name: "Clair", kind: "light", bg: "#FCF8F6" },
  { id: "velours", name: "Sombre", kind: "dark", bg: "#140E11" },
];

const OLD_DARK = new Set(["dark", "minuit"]);

export function getTheme(): ThemeId {
  const t = document?.documentElement?.getAttribute?.("data-theme") as ThemeId;
  if (t && THEMES.some(x => x.id === t)) return t;
  try {
    const saved = localStorage.getItem("ai_studio_theme");
    if (saved === "rose" || saved === "velours") return saved;
    if (saved && OLD_DARK.has(saved)) return "velours";
    if (saved) return "rose";
  } catch {}
  if (window?.matchMedia?.("(prefers-color-scheme: dark)")?.matches) return "velours";
  return "rose";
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
  try { localStorage.setItem("ai_studio_theme", theme.id); } catch {}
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
