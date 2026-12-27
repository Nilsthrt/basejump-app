// Augmenter le numéro à chaque mise en ligne, et lister tout nouveau fichier.
const PREFIX = "basejump-";
const CACHE = PREFIX + "v2";
const FILES = ["./", "./index.html", "./manifest.json", "./css/app.css", "./js/app.js",
  "./js/sections.js", "./js/store.js", "./icons/icon-180.png", "./icons/icon-192.png", "./icons/icon-512.png"];

self.addEventListener("install", event => event.waitUntil(
  caches.open(CACHE).then(cache => cache.addAll(FILES.map(url => new Request(url, { cache: "reload" }))))));

self.addEventListener("message", event => { if (event.data === "activer") self.skipWaiting(); });

// Ne supprime que ses propres caches : HÉRITAGE partage le même domaine.
self.addEventListener("activate", event => event.waitUntil(
  caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim())));

// Copie locale d'abord : l'app s'ouvre tout de suite, même sans réseau.
self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  const key = request.mode === "navigate" ? "./index.html" : request;
  event.respondWith(caches.open(CACHE).then(cache => cache.match(key)).then(hit => hit || fetch(request)));
});
