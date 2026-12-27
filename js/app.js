import { sections, objects } from "./sections.js";

const home = document.getElementById("home");
const page = document.getElementById("page");
const menu = document.getElementById("menu");
const letters = document.getElementById("letters");

letters.innerHTML = objects.map(o =>
  `<button type="button" data-open="${o.id}" aria-label="${o.word}, ${o.title}">${o.letter}</button>`).join("");

menu.innerHTML = sections.map(s =>
  `<li><button type="button" data-open="${s.id}"><b>${s.title}</b><span>${s.hint}</span></button></li>`).join("");

function open(section) {
  page.innerHTML = `<button type="button" class="back"><svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M10 2 2 10l8 8"/></svg>Accueil</button><h1>${section.title}</h1>${section.word ? `<p class="word"><b>${section.letter}</b>${section.word.slice(1)}</p>` : ""}<p class="empty">${section.empty}</p>`;
  home.hidden = true;
  page.hidden = false;
  page.querySelector(".back").onclick = () => {
    page.hidden = true;
    home.hidden = false;
    home.querySelector(`[data-open="${section.id}"]`).focus({ preventScroll: true });
  };
}

home.addEventListener("click", event => {
  const id = event.target.closest("[data-open]")?.dataset.open;
  if (id) open([...objects, ...sections].find(s => s.id === id));
});

// Mise à jour : proposée, jamais imposée pendant l'utilisation.
if ("serviceWorker" in navigator) {
  const button = document.getElementById("update");
  const hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (hadController) location.reload();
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
