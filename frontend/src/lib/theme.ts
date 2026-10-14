import { esc } from "../state";

export type ThemeId = "rose" | "velours" | "sauge" | "cafe" | "minuit";

export interface ThemeDef {
  id: ThemeId;
  name: string;
  kind: "light" | "dark";
  badge: string;
  desc: string;
  colors: [string, string, string, string];
}

export const THEMES: ThemeDef[] = [
  {
    id: "rose",
    name: "Rose Poudré",
    kind: "light",
    badge: "Clair Signature",
    desc: "L'univers signature Wura : porcelaine, blush poudré et bois de rose.",
    colors: ["#FCF8F6", "#FFFFFF", "#B9837A", "#2B1F22"],
  },
  {
    id: "velours",
    name: "Nuit Velours",
    kind: "dark",
    badge: "Sombre Feutré",
    desc: "Sombre feutré, prune et bois de rose adouci. Zéro reflet éblouissant.",
    colors: ["#140E11", "#1D1518", "#C99187", "#EFE6E2"],
  },
  {
    id: "sauge",
    name: "Sauge & Lin",
    kind: "light",
    badge: "Végétal & Zen",
    desc: "Végétal, zen et apaisant : lin écru, vert sauge doux et eucalyptus.",
    colors: ["#F5F7F3", "#FFFFFF", "#6E8864", "#222B21"],
  },
  {
    id: "cafe",
    name: "Café & Terracotta",
    kind: "light",
    badge: "Chaud & Ambré",
    desc: "Chaud, solaire et ambré : ivoire chaud, terre cuite et café expresso.",
    colors: ["#FDF9F5", "#FFFFFF", "#C47959", "#2E211A"],
  },
  {
    id: "minuit",
    name: "Minuit & Or",
    kind: "dark",
    badge: "Sombre Luxe",
    desc: "Sombre haute couture : noir graphite, or champagne et blanc soyeux.",
    colors: ["#0F1115", "#161920", "#D4AF77", "#F0ECE4"],
  },
];

export function getTheme(): ThemeId {
  const t = document?.documentElement?.getAttribute?.("data-theme") as ThemeId;
  if (t && THEMES.some(x => x.id === t)) return t;
  try {
    const saved = localStorage.getItem("ai_studio_theme");
    if (saved === "dark") return "velours";
    if (saved === "light") return "rose";
    if (saved && THEMES.some(x => x.id === saved)) return saved as ThemeId;
  } catch {}
  if (window?.matchMedia?.("(prefers-color-scheme: dark)")?.matches) return "velours";
  return "rose";
}

export function getThemeDef(id?: ThemeId): ThemeDef {
  const currentId = id || getTheme();
  return THEMES.find(t => t.id === currentId) || THEMES[0]!;
}

export function isDarkTheme(): boolean {
  const t = getThemeDef();
  return t.kind === "dark" || Boolean(document?.documentElement?.classList?.contains("theme-dark"));
}

export function setTheme(themeId: ThemeId): void {
  const theme = THEMES.find(t => t.id === themeId) || THEMES[0]!;
  THEMES.forEach(t => document.documentElement.classList.remove(`theme-${t.id}`));
  document.documentElement.classList.remove("theme-dark");
  document.documentElement.setAttribute("data-theme", theme.id);
  document.documentElement.classList.add(`theme-${theme.id}`);
  if (theme.kind === "dark") {
    document.documentElement.classList.add("theme-dark");
  }
  localStorage.setItem("ai_studio_theme", theme.id);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", theme.colors[0]);
}

export function initTheme(): void {
  const current = getTheme();
  setTheme(current);
}

export function toggleTheme(): boolean {
  const current = getThemeDef();
  const nextId: ThemeId = current.kind === "dark" ? "rose" : "velours";
  setTheme(nextId);
  return nextId === "velours";
}

export function ThemePickerModal(): string {
  const current = getTheme();
  return `
    <div class="modal-overlay" id="theme-modal-overlay">
      <div class="modal-card" style="max-width:540px;text-align:left">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
          <div style="display:flex;align-items:center;gap:10px">
            <div style="width:36px;height:36px;border-radius:10px;background:var(--blush);color:var(--bois-fonce);display:grid;place-items:center;flex-shrink:0">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>
            </div>
            <div>
              <h2 style="font-size:20px;margin:0;color:var(--bois-fonce);font-family:Fraunces,serif">Thèmes d'affichage</h2>
              <p style="margin:2px 0 0;font-size:12.5px;color:var(--gris)">Personnalise ton expérience visuelle dans l'Atelier</p>
            </div>
          </div>
          <button class="btn-close" data-act="close-theme-modal" style="background:none;border:none;font-size:24px;cursor:pointer;color:var(--gris);padding:4px;line-height:1" aria-label="Fermer">×</button>
        </div>

        <div style="display:grid;gap:10px;margin-top:16px">
          ${THEMES.map(t => {
            const isSel = t.id === current;
            return `
            <button class="theme-choice-card ${isSel ? "on" : ""}" data-act="select-theme" data-theme-id="${t.id}" style="
              display:flex;align-items:center;justify-content:space-between;gap:14px;padding:12px 14px;
              border-radius:14px;border:1.5px solid ${isSel ? "var(--bois)" : "var(--trait)"};
              background:${isSel ? "var(--fond-carte-subtil)" : "var(--fond-carte)"};
              cursor:pointer;text-align:left;width:100%;transition:border-color .15s,background .15s
            ">
              <div style="display:flex;align-items:center;gap:12px;min-width:0">
                <div style="display:flex;gap:3px;padding:4px;border-radius:8px;background:rgba(0,0,0,.04);border:1px solid var(--trait);flex-shrink:0">
                  ${t.colors.map(col => `<span style="width:12px;height:24px;border-radius:3px;background:${col};border:1px solid rgba(0,0,0,.08);display:inline-block"></span>`).join("")}
                </div>
                <div style="min-width:0">
                  <div style="display:flex;align-items:center;gap:8px">
                    <b style="font-size:14px;color:var(--encre);font-weight:600">${esc(t.name)}</b>
                    <span class="pill" style="font-size:10px;padding:2px 7px">${esc(t.badge)}</span>
                  </div>
                  <small style="color:var(--gris);font-size:11.5px;display:block;margin-top:3px;line-height:1.3">${esc(t.desc)}</small>
                </div>
              </div>
              <div style="flex-shrink:0;color:${isSel ? "var(--bois)" : "var(--trait)"}">
                ${isSel 
                  ? `<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>`
                  : `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/></svg>`}
              </div>
            </button>`;
          }).join("")}
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:16px;padding-top:12px;border-top:1px solid var(--trait)">
          <span style="font-size:12px;color:var(--gris)">Application instantanée & mémorisée</span>
          <button class="btn sm" data-act="close-theme-modal" style="padding:6px 16px;font-size:13px">Terminé</button>
        </div>
      </div>
    </div>`;
}
