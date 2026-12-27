import { sections, objects } from "./sections.js";
import { scenes } from "./scenes.js";

const home = document.getElementById("home");
const page = document.getElementById("page");
const menu = document.getElementById("menu");
const letters = document.getElementById("letters");

letters.innerHTML = objects.map(o =>
  `<button type="button" data-open="${o.id}" aria-label="${o.title}">${o.letter}</button>`).join("");

menu.innerHTML = sections.map(s =>
  `<li><button type="button" data-open="${s.id}"><b>${s.title}</b><span>${s.hint}</span></button></li>`).join("");

const themeColor = document.querySelector('meta[name="theme-color"]');
const homeColor = themeColor.content;

// La couleur du décor va jusque sous la barre d'état et le bas de l'écran.
function paint(scene) {
  const style = document.documentElement.style;
  for (const [name, value] of [["--sky", scene?.bg], ["--ink", scene?.ink], ["--soft", scene?.soft]])
    value ? style.setProperty(name, value) : style.removeProperty(name);
  themeColor.content = scene?.bg ?? homeColor;
}

function open(section) {
  const scene = scenes[section.id];
  paint(scene);
  page.classList.toggle("scene", Boolean(scene));
  page.innerHTML = `<button type="button" class="back"><svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M10 2 2 10l8 8"/></svg>Accueil</button><h1>${section.title}</h1><p class="empty">${section.empty}</p>${scene ? `<svg class="art" viewBox="0 232 390 612" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${scene.art}</svg>` : ""}`;
  home.hidden = true;
  page.hidden = false;
  page.querySelector(".back").onclick = () => {
    paint(null);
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
