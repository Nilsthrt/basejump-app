import { sections } from "./sections.js";

export const APP_VERSION = "0.2";
const pager = document.getElementById("pager");
const dots = document.getElementById("dots");

const cliff = `<svg class="cliff" viewBox="0 0 160 800" preserveAspectRatio="none" aria-hidden="true">
<path fill="currentColor" d="M160 96 58 104 40 112 62 128 74 170 98 196 92 262 112 300 104 372 124 420 116 500 134 548 126 640 112 690 70 730 0 752V800H160Z"/></svg>`;

const home = () => `${cliff}<h1>BASE</h1><ul class="drop">${sections.map(s =>
  `<li><button type="button" data-go="${s.id}"><b>${s.title}</b><span>${s.hint}</span></button></li>`).join("")}</ul>
  <button type="button" class="ground" data-go="reglages">Réglages</button>`;

const page = (title, body) => `<button type="button" class="back" data-go="accueil"><svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M10 2 2 10l8 8"/></svg>Accueil</button><h1>${title}</h1>${body}`;

function settings() {
  const installed = navigator.standalone || matchMedia("(display-mode: standalone)").matches;
  const offline = Boolean(navigator.serviceWorker?.controller);
  return page("Réglages", `<dl><div><dt>Version</dt><dd>${APP_VERSION}</dd></div>
    <div><dt>Sur l'écran d'accueil</dt><dd>${installed ? "Oui" : "Non"}</dd></div>
    <div><dt>Utilisable sans réseau</dt><dd>${offline ? "Oui" : "Pas encore"}</dd></div></dl>`);
}

// Écrans de gauche à droite : accueil, rubriques, réglages.
const screens = [
  { id: "accueil", title: "Accueil", html: home },
  ...sections.map(s => ({ id: s.id, title: s.title, html: () => page(s.title, `<p class="empty">${s.empty}</p>`) })),
  { id: "reglages", title: "Réglages", html: settings },
];

pager.innerHTML = screens.map((s, i) =>
  `<section id="${s.id}" class="${i ? "page" : "home"}" aria-label="${s.title}">${s.html()}</section>`).join("");
dots.innerHTML = screens.map(() => "<i></i>").join("");

let current = -1;
function sync() {
  const index = Math.max(0, Math.min(screens.length - 1, Math.round(pager.scrollLeft / pager.clientWidth)));
  if (index === current) return;
  current = index;
  [...pager.children].forEach((el, i) => { el.inert = i !== index; });
  [...dots.children].forEach((el, i) => el.classList.toggle("on", i === index));
}

pager.addEventListener("scroll", sync, { passive: true });
pager.addEventListener("click", event => {
  const target = event.target.closest("[data-go]")?.dataset.go;
  if (!target) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const index = screens.findIndex(s => s.id === target);
  pager.scrollTo({ left: index * pager.clientWidth, behavior: calm ? "auto" : "smooth" });
});
sync();

// Mise à jour : proposée, jamais imposée pendant l'utilisation.
if ("serviceWorker" in navigator) {
  const button = document.getElementById("update");
  const hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (hadController) location.reload();
    else document.getElementById("reglages").innerHTML = settings();
  });
  navigator.serviceWorker.register("./sw.js").then(reg => {
    const offer = worker => {
      if (!navigator.serviceWorker.controller) return;
      button.hidden = false;
      button.onclick = () => worker.postMessage("activer");
    };
    if (reg.waiting) offer(reg.waiting);
    reg.addEventListener("updatefound", () => {
      const worker = reg.installing;
      worker.addEventListener("statechange", () => worker.state === "installed" && offer(worker));
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) reg.update().catch(() => {});
    });
  }).catch(error => console.warn("Mode hors ligne indisponible", error));
}
