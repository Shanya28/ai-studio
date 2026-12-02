import type { Plugin } from "vite";

/** Aperçu téléphone pendant le développement : http://localhost:5173/telephone montre l'appli dans
    un cadre de téléphone, sur l'écran de l'ordinateur. L'appli y tourne dans une iframe à la largeur
    du modèle choisi, donc ses règles mobiles s'appliquent, et le rechargement à chaud de Vite la met
    à jour à chaque fichier enregistré. Servi par `vite dev` seulement (apply: "serve") : la page
    n'existe pas dans le build et n'est jamais mise en ligne. */
const MODELS: [id: string, label: string, w: number, h: number][] = [
  ["android", "Android courant (360 × 780)", 360, 780],
  ["iphone", "iPhone 15 (393 × 852)", 393, 852],
  ["se", "Petit écran, iPhone SE (375 × 667)", 375, 667],
  ["grand", "Grand Android (412 × 915)", 412, 915],
];

const PAGE = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><title>Wura · aperçu téléphone</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  *{box-sizing:border-box}
  body{margin:0;min-height:100vh;background:#2b2326;color:#f3e9e5;font:14px system-ui,sans-serif;display:flex;flex-direction:column;align-items:center}
  header{display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:center;padding:12px}
  select,button{font:inherit;padding:6px 10px;border-radius:8px;border:1px solid #6b5a5e;background:#3a2a2d;color:inherit;cursor:pointer}
  .stage{flex:1;display:flex;align-items:flex-start;justify-content:center;padding:8px 12px 24px;width:100%}
  .phone{background:#111;border-radius:46px;padding:14px;box-shadow:0 20px 60px rgba(0,0,0,.5),inset 0 0 0 2px #333;transform-origin:top center}
  .phone iframe{display:block;border:0;border-radius:32px;background:#fff}
  small{opacity:.7}
</style></head><body>
<header>
  <select id="model" aria-label="Modèle de téléphone">
    ${MODELS.map(([id, label]) => `<option value="${id}">${label}</option>`).join("")}
  </select>
  <button id="turn" type="button">Tourner</button>
  <button id="reload" type="button">Recharger</button>
  <small>Chaque fichier enregistré s'affiche ici tout seul.</small>
</header>
<div class="stage"><div class="phone" id="phone"><iframe id="app" src="/" title="Wura sur téléphone"></iframe></div></div>
<script>
  const MODELS = ${JSON.stringify(Object.fromEntries(MODELS.map(([id, , w, h]) => [id, [w, h]])))};
  const sel = document.getElementById("model"), app = document.getElementById("app"), phone = document.getElementById("phone");
  let turned = false;
  sel.value = localStorage.getItem("apercu-modele") || "android";
  function fit() {
    let [w, h] = MODELS[sel.value] || MODELS.android;
    if (turned) [w, h] = [h, w];
    app.style.width = w + "px"; app.style.height = h + "px";
    // Réduit le téléphone s'il ne tient pas dans la fenêtre, sans changer la largeur vue par l'appli.
    const room = (window.innerHeight - 90) / (h + 28), roomW = (window.innerWidth - 24) / (w + 28);
    phone.style.transform = "scale(" + Math.min(1, room, roomW) + ")";
  }
  sel.onchange = () => { localStorage.setItem("apercu-modele", sel.value); fit(); };
  document.getElementById("turn").onclick = () => { turned = !turned; fit(); };
  document.getElementById("reload").onclick = () => app.contentWindow.location.reload();
  window.onresize = fit;
  fit();
</script>
</body></html>`;

export function phonePreview(): Plugin {
  return {
    name: "wura-apercu-telephone",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url !== "/telephone" && req.url !== "/telephone/") return next();
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.end(PAGE);
      });
    },
  };
}
