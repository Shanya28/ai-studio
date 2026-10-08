// Service worker minimal : cache l'app shell (HTML, JS, CSS, polices, icônes) pour l'installation
// et un usage hors ligne basique. Ne touche jamais aux appels vers l'API (autre origine en
// production, voir VITE_API_BASE dans lib/api.ts) : ceux-ci ne passent jamais par respondWith()
// et suivent donc le chemin réseau normal du navigateur.
const CACHE = "aistudio-shell-v3";
const SHELL = [
  "/",
  "/manifest.webmanifest",
  "/icon.svg",
  "/favicon.png",
  "/apple-touch-icon.png",
  "/icons/logo-mark.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.all(SHELL.map((url) => cache.add(url).catch(() => {})))
    )
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;

  // Navigation (chargement de la page ou retour en ligne après coupure) : réseau d'abord,
  // pour ne jamais servir un index.html périmé qui référencerait des fichiers déjà purgés
  // par un déploiement plus récent. Le cache ne sert que de secours hors ligne.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).then((res) => {
        // clone() doit être appelé de façon synchrone ici, avant que la réponse ne soit
        // renvoyée au navigateur : passé ce point, son flux est verrouillé pour lecture et
        // clone() échoue silencieusement en tâche de fond (constaté en testant : cache.put()
        // ne stockait jamais rien, avec "Response body is already used" côté SW).
        const copy = res.clone();
        event.waitUntil(caches.open(CACHE).then((cache) => cache.put("/", copy)));
        return res;
      }).catch(() => caches.match("/"))
    );
    return;
  }

  // Fichiers statiques compilés (noms fingerprintés par Vite, donc immuables une fois servis) :
  // cache d'abord, réseau en secours et en remplissage.
  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req).then((res) => {
      const copy = res.clone();
      if (res.ok) event.waitUntil(caches.open(CACHE).then((cache) => cache.put(req, copy)));
      return res;
    }))
  );
});
