// Fiche d'un spot, en plein écran : profil à l'échelle, puis trois volets.
import { details } from "./details.js";
import { statuses } from "./spots.js";
import { objects } from "./sections.js";

const metres = n => `${n.toLocaleString("fr-FR")} m`;
const none = '<span class="none">Non renseigné</span>';
const nb = t => t.replace(/ ([:?!;])/g, "\u00a0$1");
const list = items => items?.length ? items.map(t => `<p>${nb(t)}</p>`).join("") : none;

// Profil : la hauteur est à l'échelle, la largeur est libre.
function profile(place, exit, highest) {
  const W = 345, H = 230, top = 26, base = 212, total = exit.land ?? exit.wall;
  const y = m => base - (base - top) * m / highest;
  const up = y(total), foot = y(total - exit.wall), step = highest > 900 ? 500 : highest > 250 ? 100 : 50;
  let marks = "";
  for (let m = step; y(m) > up + 14; m += step) marks += `<path class="mark" d="M0 ${y(m)}H8"/><text class="tick" x="13" y="${y(m) + 4}">${m.toLocaleString("fr-FR")}</text>`;
  const bridge = place.letter === "S";
  const ground = bridge
    ? `<path class="rock" d="M0 ${up}H60L78 ${base}H0zM345 ${up}H318L300 ${base}H345z"/><path class="deck" d="M50 ${up}H326"/><path class="arch" d="M70 ${up + 52}Q189 ${up - 26} 308 ${up + 52}M110 ${up}V${up + 27}M150 ${up}V${up + 15}M228 ${up}V${up + 15}M268 ${up}V${up + 27}"/>`
    : `<path class="rock" d="M0 ${up + 5}L52 ${up + 2}L128 ${up}L122 ${up + (foot - up) * .3}L126 ${up + (foot - up) * .62}L122 ${foot}${total > exit.wall ? `L176 ${foot + (base - foot) * .45}L236 ${base}` : ""}V${base}H0z"/>`;
  const x = bridge ? 189 : 132, gap = foot - up;
  const total2 = total > exit.wall ? `<path class="size" d="M286 ${up}H298M292 ${up}V${base}M286 ${base}H298"/>` : "";
  const wallText = up + Math.max(16, gap / 2 + 1);
  return `<svg class="profile" preserveAspectRatio="xMinYMax meet" viewBox="0 0 ${W} ${H}" role="img" aria-label="Profil : ${metres(exit.wall)} de ${bridge ? "vide" : "paroi"}${exit.land ? `, ${metres(exit.land)} jusqu'au posé` : ""}">
    <path class="earth" d="M0 ${base}H${W}V${H}H0z"/>${ground}<g class="scale">${marks}</g>
    <path class="drop" d="M${x + 10} ${up}V${foot}"/><path class="drop end" d="M${x + 4} ${foot}H${x + 16}"/><circle class="exit" cx="${x - 4}" cy="${up - 5}" r="5"/>
    <text class="value" x="${x + 24}" y="${wallText}">${metres(exit.wall)}</text><text class="name" x="${x + 24}" y="${wallText + 16}">${bridge ? "de vide" : "de paroi"}${exit.time ? `, ${String(exit.time).replace(".", ",")} s` : ""}</text>
    ${total2}${total2 ? `<text class="value" x="338" y="${up - 8}" text-anchor="end">${metres(total)} au posé</text>` : ""}</svg>`;
}

export const hasFiche = place => place.name in details;

export function openFiche(place, host, close) {
  const d = details[place.name], page = document.createElement("section");
  const highest = Math.max(...d.exits.map(e => e.land ?? e.wall));
  let exit = d.exits[0], tab = "saut";
  page.className = "fiche";
  page.innerHTML = `<button type="button" class="back"><svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M10 2 2 10l8 8"/></svg>Carte</button>
    <h1>${place.name}</h1><p class="where">${place.country}, ${objects.find(o => o.letter === place.letter).title}. <b>${statuses[place.status]}</b></p>
    ${d.exits.length > 1 ? `<div class="exits" role="group" aria-label="Départ">${d.exits.map((e, i) => `<button type="button" data-exit="${i}">${e.name}</button>`).join("")}</div>` : ""}
    <div class="drawing"></div>
    <div class="tabs" role="group" aria-label="Volet">${[["saut", "Le saut"], ["acces", "Accès"], ["regles", "Règles"]].map(([id, t]) => `<button type="button" data-tab="${id}">${t}</button>`).join("")}</div>
    <div class="panel"></div><p class="source"><a href="${d.url ?? place.source}" target="_blank" rel="noopener">Source : ${d.from}</a></p>`;
  const row = (name, html) => `<div><h2>${name}</h2>${html}</div>`;
  const draw = () => {
    page.querySelector(".drawing").innerHTML = profile(place, exit, highest);
    for (const b of page.querySelectorAll("[data-exit]")) b.setAttribute("aria-pressed", d.exits[b.dataset.exit] === exit);
    for (const b of page.querySelectorAll("[data-tab]")) b.setAttribute("aria-pressed", b.dataset.tab === tab);
    const maps = `https://maps.apple.com/?ll=${place.lat},${place.lon}&q=${encodeURIComponent(place.name)}&z=13&t=k`;
    const panel = page.querySelector(".panel");
    panel.innerHTML = tab === "saut"
      ? (d.exits.length > 1 || exit.name === place.name ? "" : row("Départ", `<p>${exit.name}</p>`)) + row("Dangers", (exit.warn ? `<p class="alert">${nb(exit.warn)}</p>` : "") + list(d.dangers))
      : tab === "acces"
      ? row("Montée", d.walk ? `<p>${d.walk}</p>` : none) + row("Départ", d.start ? `<p>${nb(d.start)}</p>` : none) + row("Posé", d.landing ? `<p>${d.landing}</p>` : none) + `<a href="${maps}" target="_blank" rel="noopener">Vue satellite</a>`
      : row("Règles", list([exit.rule && `<b>${exit.name}</b> : ${exit.rule}`, ...(d.rules ?? [])].filter(Boolean))) + `<p class="from">Les règles changent : vérifie sur place avant de sauter.</p>`;
    panel.scrollTop = 0;
  };
  page.addEventListener("click", event => {
    const b = event.target.closest("button");
    if (!b) return;
    if (b.dataset.exit) exit = d.exits[b.dataset.exit];
    else if (b.dataset.tab) tab = b.dataset.tab;
    else { for (const el of host.children) el.inert = false; page.remove(); close?.(); return; }
    draw();
  });
  draw();
  for (const el of host.children) el.inert = true;
  host.append(page);
  page.querySelector(".back").focus({ preventScroll: true });
}
