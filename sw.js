// Augmenter le numéro à chaque mise en ligne, et lister tout nouveau fichier.
const PREFIX = "basejump-";
const CACHE = PREFIX + "v53";
const FILES = ["./", "./index.html", "./manifest.json", "./css/app.css", "./fonts/carnet.woff", "./fonts/dm-sans.woff", "./js/app.js", "./js/sections.js", "./js/scenes.js", "./js/store.js", "./js/search.js", "./js/jumper.js", "./js/wingsuit.js", "./js/trace.js", "./js/zip.js", "./js/comparer.js", "./js/champs.js", "./js/saut.js", "./js/materiel.js", "./js/messpots.js", "./js/medias.js", "./js/ouverture.js", "./js/retour.js", "./js/sauvegarde.js", "./js/dessins.js", "./js/trois.js", "./js/map.js", "./js/detail.js", "./js/curseurs.js", "./js/fiche.js", "./js/details.js", "./js/spots.js", "./data/world.json",
  "./icons/base-180.png", "./icons/base-192.png", "./icons/base-512.png"];

self.addEventListener("install", event => event.waitUntil(
  caches.open(CACHE).then(cache => cache.addAll(FILES.map(url => new Request(url, { cache: "reload" }))))));

// En v3, le bouton « Actualiser » était recouvert : ces téléphones passent seuls à la suite.
self.addEventListener("install", event => event.waitUntil(
  caches.has(PREFIX + "v3").then(stuck => stuck && self.skipWaiting())));

self.addEventListener("message", event => { if (event.data === "activer") self.skipWaiting(); });

// Ne supprime que ses anciennes versions : les tuiles de la carte restent, et HÉRITAGE partage le même domaine.
self.addEventListener("activate", event => event.waitUntil(
  caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(PREFIX + "v") && key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim())));

// Copie locale d'abord : l'app s'ouvre tout de suite, même sans réseau.
self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  const key = request.mode === "navigate" ? "./index.html" : request;
  event.respondWith(caches.open(CACHE).then(cache => cache.match(key)).then(hit => hit || fetch(request)));
});
