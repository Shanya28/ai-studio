// Service worker Wura : cache l'app shell pour l'expérience mobile PWA, garde les projets
// déjà ouverts pour le hors ligne et les photos pour ne pas les retélécharger.
const CACHE = "wura-app-v6";
// Données du compte : projets et photos. Effacé à la déconnexion (message "clear-user-data",
// envoyé par events.ts), pour qu'un téléphone partagé ne montre rien à la personne suivante.
const DATA = "wura-data-v1";
// Adresse du backend, passée à l'enregistrement (main.ts) : le service worker ne la connaît pas.
const API = new URL(self.location.href).searchParams.get("api") || "";
// Bornes : sans elles, chaque version de l'appli et chaque photo vue s'ajouteraient sans fin.
const MAX_FILES = 80;
const MAX_DATA = 300;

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
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== DATA).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "clear-user-data") event.waitUntil(caches.delete(DATA));
});

/** Garde les `max` entrées les plus récentes (l'ordre des clés est celui d'insertion), sans
    jamais toucher à la coquille de l'appli : sans elle, plus rien ne s'ouvre hors ligne. */
async function trim(name, max) {
  const cache = await caches.open(name);
  const shell = new Set(SHELL.map((u) => new URL(u, self.location.origin).href));
  const keys = (await cache.keys()).filter((k) => !shell.has(k.url));
  await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((k) => cache.delete(k)));
}

async function put(name, req, res, max) {
  const cache = await caches.open(name);
  await cache.put(req, res);
  await trim(name, max);
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Backend : photos (adresse immuable, voir backend http/imageLinks.ts) en cache d'abord ;
  // projets en réseau d'abord, la dernière version reçue servant seulement hors ligne.
  if (API && req.url.startsWith(API)) {
    const path = url.pathname;
    if (path.startsWith("/img/")) {
      event.respondWith(
        caches.match(req).then((cached) => cached || fetch(req).then((res) => {
          if (res.ok) event.waitUntil(put(DATA, req, res.clone(), MAX_DATA));
          return res;
        }))
      );
    } else if (/^\/projects(\/[A-Za-z0-9]+)?$/.test(path)) {
      event.respondWith(
        fetch(req).then((res) => {
          if (res.ok) event.waitUntil(put(DATA, req, res.clone(), MAX_DATA));
          return res;
        }).catch(() => caches.match(req).then((cached) => cached || Response.error()))
      );
    }
    return;
  }
  if (url.origin !== self.location.origin) return;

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
      if (res.ok) event.waitUntil(put(CACHE, req, res.clone(), MAX_FILES));
      return res;
    }))
  );
});
