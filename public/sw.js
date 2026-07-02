/* The Daily Muse — Service Worker
 * Stratégie :
 *  - /api/*        → JAMAIS de cache (toujours réseau : données live + auth par cookie)
 *  - navigation    → network-first, repli sur le cache puis page hors-ligne
 *  - assets same-origin (js/css/img/font) → stale-while-revalidate
 *  - autres méthodes (POST...) & cross-origin → réseau direct, non interceptés
 *
 * Pense à incrémenter VERSION à chaque déploiement pour purger l'ancien cache.
 */
const VERSION = "v1.0.0";
const CACHE_STATIQUE = `dm-static-${VERSION}`;
const CACHE_RUNTIME = `dm-runtime-${VERSION}`;
const PAGE_OFFLINE = "/offline.html";

// Ressources minimales à précacher (le "shell" de l'app)
const PRECACHE = [
  "/",
  "/index.html",
  PAGE_OFFLINE,
  "/manifest.webmanifest",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_STATIQUE)
      // addAll échoue si une seule ressource 404 → on tolère les manquants
      .then((cache) =>
        Promise.allSettled(PRECACHE.map((url) => cache.add(url))),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cles) =>
        Promise.all(
          cles
            .filter((c) => c !== CACHE_STATIQUE && c !== CACHE_RUNTIME)
            .map((c) => caches.delete(c)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

// Permet à la page de forcer l'activation d'un nouveau SW
self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // On ne gère que le GET
  if (request.method !== "GET") return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  // Ne jamais intercepter le cross-origin (CDN, Google Fonts, Dicebear, backend direct...)
  if (url.origin !== self.location.origin) return;

  // Ne JAMAIS mettre en cache les appels API
  if (url.pathname.startsWith("/api/")) return;

  // Navigation (pages HTML) → network-first avec repli hors-ligne
  const estNavigation =
    request.mode === "navigate" ||
    (request.headers.get("accept") || "").includes("text/html");

  if (estNavigation) {
    event.respondWith(
      fetch(request)
        .then((reponse) => {
          const copie = reponse.clone();
          caches.open(CACHE_RUNTIME).then((cache) => cache.put(request, copie));
          return reponse;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_RUNTIME);
          return (
            (await cache.match(request)) ||
            (await caches.match("/index.html")) ||
            (await caches.match(PAGE_OFFLINE))
          );
        }),
    );
    return;
  }

  // Assets statiques → stale-while-revalidate
  event.respondWith(
    caches.match(request).then((enCache) => {
      const reseau = fetch(request)
        .then((reponse) => {
          if (reponse && reponse.status === 200 && reponse.type === "basic") {
            const copie = reponse.clone();
            caches
              .open(CACHE_STATIQUE)
              .then((cache) => cache.put(request, copie));
          }
          return reponse;
        })
        .catch(() => enCache);
      return enCache || reseau;
    }),
  );
});
