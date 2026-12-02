import { defineConfig, loadEnv, type Plugin } from "vite";
import { phonePreview } from "./dev/phonePreview";

/** Politique de sécurité du contenu, posée au build seulement (sous `vite dev`, le
    rechargement à chaud a besoin de websockets et de scripts que cette règle bloquerait). Elle
    limite ce que la page peut charger : ses propres fichiers, le backend (API et photos), et
    KKiaPay au moment de payer. Si une erreur d'échappement laissait passer du HTML, un script
    injecté ne pourrait ni s'exécuter ni envoyer la session ailleurs. Google n'est permis que
    pour son bouton de connexion (accounts.google.com/gsi/). Les styles écrits en ligne
    restent permis : toute l'interface en utilise. */
function contentSecurityPolicy(apiBase: string): Plugin {
  const api = new URL(apiBase).origin;
  const kkiapay = "https://*.kkiapay.me";
  // Bouton « Continuer avec Google » (lib/googleSignIn.ts) : script, styles et fenêtre de Google.
  const google = "https://accounts.google.com/gsi/";
  const policy = [
    "default-src 'self'",
    `script-src 'self' ${kkiapay} ${google}client`,
    `style-src 'self' 'unsafe-inline' ${kkiapay} ${google}style`,
    `img-src 'self' data: blob: ${api} ${kkiapay}`,
    `font-src 'self' data: ${kkiapay}`,
    `connect-src 'self' ${api} ${kkiapay} ${google}`,
    `frame-src ${kkiapay} ${google}`,
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
  return {
    name: "wura-csp",
    apply: "build",
    transformIndexHtml: (html) =>
      html.replace("<head>", `<head>\n<meta http-equiv="Content-Security-Policy" content="${policy}">`),
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const apiBase = env.VITE_API_BASE || "http://localhost:3000";
  if (mode === "production" && !env.VITE_API_BASE)
    console.warn("\n  VITE_API_BASE manquant : l'appli compilée appellera localhost:3000 et affichera « en maintenance » en ligne.\n");
  return {
    server: { port: 5173 },
    plugins: [contentSecurityPolicy(apiBase), phonePreview()],
  };
});
