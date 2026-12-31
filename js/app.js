import { sections, objects, kinds } from "./sections.js";
import { scenes } from "./scenes.js";
import { load } from "./store.js";
import { addJumper } from "./jumper.js";
import { addWingsuit, wingIcon } from "./wingsuit.js";
import { spotsMap } from "./map.js";
import { glass, searchScreen } from "./search.js";
import { openJump, openSettings, pickJumps } from "./saut.js";
import { startBackup, state as backup } from "./sauvegarde.js";
import { gearScreen } from "./materiel.js";
import { opening } from "./ouverture.js";
import { swipeBack } from "./retour.js";
import { safe, day, tint } from "./champs.js";

const search = { id: "recherche", title: "Rechercher", empty: "" };
document.getElementById("glass").innerHTML = glass;

const home = document.getElementById("home");
const page = document.getElementById("page");
const menu = document.getElementById("menu");
const letters = document.getElementById("letters");

letters.innerHTML = objects.map(o =>
  `<button type="button" data-open="${o.id}" aria-label="${o.title}">${o.letter}</button>`).join("");

menu.innerHTML = sections.map(s =>
  `<li><button type="button" data-open="${s.id}"><b>${s.title}</b><span>${s.hint}</span></button></li>`).join("");


// La couleur du décor va jusque sous la barre d'état et le bas de l'écran.
function paint(scene) {
  const style = document.documentElement.style;
  for (const [name, value] of [["--sky", scene?.bg], ["--ink", scene?.ink], ["--soft", scene?.soft]])
    value ? style.setProperty(name, value) : style.removeProperty(name);
  tint(scene?.bg ?? getComputedStyle(document.documentElement).getPropertyValue("--sky").trim());
}

// Mode jour ou nuit, choisi par le bouton de l'accueil et gardé sur le téléphone.
const mode = document.getElementById("mode");
const icons = {
  jour: '<circle cx="12" cy="12" r="5" fill="currentColor"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  nuit: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="currentColor"/>',
};

function setMode(name) {
  if (name === "nuit") document.documentElement.dataset.mode = "nuit";
  else delete document.documentElement.dataset.mode;
  const next = name === "nuit" ? "jour" : "nuit";
  mode.innerHTML = `<svg width="32" height="32" viewBox="0 0 24 24" aria-hidden="true">${icons[next]}</svg>`;
  mode.setAttribute("aria-label", `Mode ${next}`);
  mode.onclick = () => {
    try { localStorage.setItem("basejump:mode", next); } catch {}
    setMode(next);
  };
  paint(null);
}
setMode(document.documentElement.dataset.mode ?? "jour");

// Une lettre montre ses sauts, le menu Sauts les montre tous.
function jumpList(section) {
  const isObject = objects.some(o => o.id === section.id);
  if (!isObject && section.id !== "sauts") return "";
  const jumps = load().jumps.filter(j => !isObject || j.object === section.id).sort((a, b) => a.number - b.number);
  if (!jumps.length) return "";
  const count = `<p class="count">${jumps.length} saut${jumps.length > 1 ? "s" : ""}</p>`;
  const items = jumps.map(j => {
    const about = j.place ? safe(j.place) : j.date && day(j.date);
    return `<li><button type="button" data-jump="${safe(j.id)}"><b>Saut n°\u00a0${j.number}</b>${isObject ? "" : `<span>${about || kinds.find(k => k.id === j.object).title}</span>`}</button></li>`;
  }).join("");
  return `${count}<ol class="list">${items}</ol>`;
}

const WINGS = "basejump:wingsuit";
const wingMode = () => { try { return localStorage.getItem(WINGS) === "oui"; } catch { return false; } };

// `back` : hauteur à retrouver quand la page est redessinée. `from` : la page qui a ouvert la recherche, pour y revenir.
function open(section, back = null, from = null) {
  const isObject = objects.includes(section), book = isObject || section.id === "sauts";
  const scene = scenes[section.id];
  const list = jumpList(section);
  // La wingsuit n'apparaît dans Earth qu'avec au moins un saut noté « Wingsuit ».
  const winged = section.id === "earth" && load().jumps.some(j => j.object === "earth" && j.flight === "Wingsuit");
  paint(scene);
  page.classList.toggle("scene", Boolean(scene));
  page.innerHTML = `<button type="button" class="back"><svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M10 2 2 10l8 8"/></svg>${from?.title ?? "Accueil"}</button>${section.id === "sauts" && list ? `<button type="button" class="seek" aria-label="Rechercher un saut">${glass}</button>` : ""}${winged ? `<button type="button" class="wings" aria-label="Mode wingsuit" aria-pressed="${wingMode()}">${wingIcon}</button>` : ""}${section.id === "sauts" ? '<button type="button" class="add" aria-label="Ajouter un saut">+</button>' : ""}${section.id === "sauts" && list ? '<button type="button" class="trash" aria-label="Supprimer des sauts"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9.5 7V4h5v3M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>' : ""}<h1>${section.title}</h1>${list || `<p class="empty">${section.empty}</p>`}${scene ? `<svg class="art" viewBox="0 232 390 612" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${scene.art}</svg>` : ""}`;
  page.classList.toggle("book", section.id === "sauts");
  page.classList.remove("picking");
  let startJumper;
  if (scene) {
    const items = page.querySelector(".list");
    let scroller = null;
    if (items) {
      items.style.color = scene.jumps ?? "";
      scroller = document.createElement("div");
      scroller.className = "fall";
      items.replaceWith(scroller);
      scroller.append(items);
    }
    startJumper = hold => {
      const art = page.querySelector(".art"), jumper = addJumper(art, scene.jumper, scroller, hold), wings = page.querySelector(".wings");
      if (!wings) return;
      // Le mode reste choisi : tant qu'il est allumé, Earth s'ouvre en wingsuit.
      const flight = addWingsuit(art, jumper, scroller);
      wings.onclick = () => {
        const on = !wingMode();
        try { localStorage.setItem(WINGS, on ? "oui" : "non"); } catch {}
        wings.setAttribute("aria-pressed", on);
        on ? flight.play() : flight.stop();
      };
      if (hold && wingMode()) flight.play();
    };
  }
  home.hidden = true;
  page.hidden = false;
  const strip = page.querySelector(".fall, .book > .list");
  // Une lettre s'ouvre sur les derniers sauts, en bas. La liste ne bouge pas : seul le bonhomme saute.
  const fresh = Boolean(scene) && back === null;
  if (strip) strip.scrollTop = fresh ? strip.scrollHeight : back ?? 0;
  startJumper?.(fresh ? 600 : 0);
  if (book) {
    // Rien n'a changé : on garde la page telle quelle, bonhomme compris.
    const again = changed => { if (changed) open(section, strip?.scrollTop ?? 0); };
    // Un saut ne s'ajoute que dans Sauts : les lettres ne font que montrer.
    const add = page.querySelector(".add");
    if (add) add.onclick = () => openJump(null, page, { close: again });
    page.querySelector(".list")?.addEventListener("click", event => {
      const id = event.target.closest("[data-jump]")?.dataset.jump;
      if (id) openJump(id, page, { close: again });
    });
    const seek = page.querySelector(".seek");
    if (seek) seek.onclick = () => open(search, 0, section);
    const trash = page.querySelector(".trash");
    if (trash) trash.onclick = () => pickJumps(page, () => again(true));
  }
  const fill = section === search ? searchScreen : { spots: spotsMap, materiel: gearScreen }[section.id];
  if (fill) {
    const root = document.createElement("div");
    root.className = section === search ? "finder" : section.id === "spots" ? "atlas" : "shed";
    page.querySelector(".empty").replaceWith(root);
    fill(root);
  }
  page.querySelector(".back").onclick = () => {
    if (from) { open(from); page.querySelector(".seek")?.focus({ preventScroll: true }); return; }
    paint(null);
    page.hidden = true;
    home.hidden = false;
    home.querySelector(`[data-open="${section.id}"]`).focus({ preventScroll: true });
  };
}

home.addEventListener("click", event => {
  const id = event.target.closest("[data-open]")?.dataset.open;
  if (id) open([...objects, ...sections, search].find(s => s.id === id));
});

// Les réglages, discrets sous la lune. Un point signale une sauvegarde à vérifier.
const gear = document.getElementById("gear");
gear.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.3 2.5h3.4l.5 2.7 1.9.8 2.3-1.6 2.4 2.4-1.6 2.3.8 1.9 2.7.5v3l-2.7.5-.8 1.9 1.6 2.3-2.4 2.4-2.3-1.6-1.9.8-.5 2.7h-3.4l-.5-2.7-1.9-.8-2.3 1.6-2.4-2.4 1.6-2.3-.8-1.9-2.7-.5v-3l2.7-.5.8-1.9L3.2 6.8l2.4-2.4L7.9 6l1.9-.8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="12.2" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
gear.onclick = () => openSettings(document.body);
const warn = () => { const bad = Boolean(backup()?.error); gear.classList.toggle("alert", bad); gear.setAttribute("aria-label", bad ? "Réglages, sauvegarde à vérifier" : "Réglages"); };
addEventListener("basejump-sauvegarde", warn);
warn();
startBackup();
opening(home);
swipeBack(home, page);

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
