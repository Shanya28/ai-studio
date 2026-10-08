export function isDarkTheme(): boolean {
  return document.documentElement.classList.contains("theme-dark");
}

export function initTheme(): void {
  const saved = localStorage.getItem("ai_studio_theme");
  if (saved === "dark" || (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
    document.documentElement.classList.add("theme-dark");
  } else {
    document.documentElement.classList.remove("theme-dark");
  }
}

export function toggleTheme(): boolean {
  const isDark = document.documentElement.classList.toggle("theme-dark");
  localStorage.setItem("ai_studio_theme", isDark ? "dark" : "light");
  return isDark;
}
