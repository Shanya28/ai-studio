// Service worker Wura : cache l'app shell pour l'expérience mobile PWA
// et purge les anciens caches de l'ancienne version.
const CACHE = "wura-app-v5";
const SHELL = [
  "/",
  "/manifest.webmanifest",
  "/icon.svg",
  "/favicon.png",
  "/apple-touch-icon.png",
  "/icons/logo-mark.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-512.png"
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

  // Mode navigation : toujours réseau en priorité pour ne jamais servir de vieux HTML
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        event.waitUntil(caches.open(CACHE).then((cache) => cache.put("/", copy)));
        return res;
      }).catch(() => caches.match("/"))
    );
    return;
  }

  // Fichiers statiques compilés ou shell
  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req).then((res) => {
      const copy = res.clone();
      if (res.ok) event.waitUntil(caches.open(CACHE).then((cache) => cache.put(req, copy)));
      return res;
    }))
  );
});
