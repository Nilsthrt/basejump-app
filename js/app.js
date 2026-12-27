import { sections } from "./sections.js";

export const APP_VERSION = "0.1";
const screen = document.getElementById("screen");

const cliff = `<svg class="cliff" viewBox="0 0 160 800" preserveAspectRatio="none" aria-hidden="true">
<path fill="currentColor" d="M160 96 58 104 40 112 62 128 74 170 98 196 92 262 112 300 104 372 124 420 116 500 134 548 126 640 112 690 70 730 0 752V800H160Z"/></svg>`;

function home() {
  return `<div class="home">${cliff}<h1>BASE</h1><ul class="drop">${sections.map(s =>
    `<li><a href="#/${s.id}"><b>${s.title}</b><span>${s.hint}</span></a></li>`).join("")}</ul>
    <a class="ground" href="#/reglages">Réglages</a></div>`;
}

function page(title, body) {
  return `<div class="page"><a class="back" href="#/"><svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M10 2 2 10l8 8"/></svg>Accueil</a><h1>${title}</h1>${body}</div>`;
}

function settings() {
  const installed = navigator.standalone || matchMedia("(display-mode: standalone)").matches;
  const offline = Boolean(navigator.serviceWorker?.controller);
  return page("Réglages", `<dl><div><dt>Version</dt><dd>${APP_VERSION}</dd></div>
    <div><dt>Sur l'écran d'accueil</dt><dd>${installed ? "Oui" : "Non"}</dd></div>
    <div><dt>Utilisable sans réseau</dt><dd>${offline ? "Oui" : "Pas encore"}</dd></div></dl>`);
}

function render(moveFocus) {
  const id = location.hash.replace(/^#\//, "");
  const section = sections.find(s => s.id === id);
  screen.innerHTML = section ? page(section.title, `<p class="empty">${section.empty}</p>`)
    : id === "reglages" ? settings() : home();
  scrollTo(0, 0);
  if (moveFocus) screen.focus({ preventScroll: true });
}

addEventListener("hashchange", () => render(true));
render(false);

// Mise à jour : proposée, jamais imposée pendant l'utilisation.
if ("serviceWorker" in navigator) {
  const button = document.getElementById("update");
  const hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (hadController) location.reload();
    else if (location.hash === "#/reglages") render(false);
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
