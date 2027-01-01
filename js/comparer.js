// Deux vols en wingsuit l'un sur l'autre : le profil, la carte, les chiffres, puis l'évolution sur ce spot.
import { arrow, fr, safe, plain, overlay } from "./champs.js";
import { mountTrack, planHtml } from "./trace.js";

const glide = j => j.distance && j.drop ? Math.round(j.distance / j.drop * 10) / 10 : null;
const clock = s => `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, "0")}`;
// [nom, valeur, unité]. Aucun chiffre n'est dit « meilleur » : ça dépend de la ligne volée.
const FACTS = [["Temps de vol", j => j.air, "min"], ["Distance", j => j.distance, "m"], ["Dénivelé", j => j.drop, "m"], ["Finesse", glide, ""], ["Vitesse max", j => j.speed, "km/h"], ["Arc de départ", j => j.track.arc, "m"], ["Ouverture à", j => j.openAt, "m"]];
const day = j => j.date ? new Date(`${j.date}T12:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "";
const sameSpot = (a, b) => a.place && b.place && plain(a.place) === plain(b.place);
// Sur la carte, seulement si les deux départs sont voisins.
const close = (a, b) => a.track.plan && b.track.plan && Math.hypot((a.track.from[0] - b.track.from[0]) * 111320, (a.track.from[1] - b.track.from[1]) * 111320 * Math.cos(a.track.from[0] * Math.PI / 180)) < 2500;

// Les deux profils partent du même point, à la même échelle. `start` : les 350 premiers mètres seulement.
function profiles(a, b, start) {
  const cut = path => {
    if (!start) return path;
    const end = path.findIndex(([d, h]) => Math.max(d, h) > start);
    if (end < 1) return path;
    const [d0, h0] = path[end - 1], [d1, h1] = path[end], t = Math.min(d1 > d0 ? Math.max(0, (start - d0) / (d1 - d0)) : 1, h1 > h0 ? Math.max(0, (start - h0) / (h1 - h0)) : 1, 1);
    return [...path.slice(0, end), [d0 + (d1 - d0) * t, h0 + (h1 - h0) * t]];
  };
  const flights = [b, a].map(j => ({ j, path: cut(j.track.path) })), all = flights.flatMap(f => f.path);
  const long = start || Math.max(...all.map(p => p[0]), 1), top = Math.min(...all.map(p => p[1])), low = start || Math.max(...all.map(p => p[1]), 1), k = Math.min(304 / long, 230 / (low - top));
  const left = 14 + (304 - long * k) / 2, at = ([d, h]) => [left + d * k, 14 + (h - top) * k].map(v => v.toFixed(1)).join(" "), reach = Math.min(long, low), high = Math.round((low - top) * k + 30);
  const lines = flights.map(({ j, path }) => {
    const color = j === a ? "var(--ink)" : "var(--signal)", arc = j.track.arc, i = arc ? path.findIndex((p, n) => n && p[1] >= arc) : -1;
    // Le point exact où la hauteur perdue atteint l'arc.
    const bend = i > 0 && (() => { const [d0, h0] = path[i - 1], [d1, h1] = path[i], t = h1 > h0 ? (arc - h0) / (h1 - h0) : 0; return at([d0 + (d1 - d0) * t, arc]).split(" "); })();
    return `<path d="M${path.map(at).join("L")}" fill="none" stroke="${color}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>${bend ? `<circle cx="${bend[0]}" cy="${bend[1]}" r="5" fill="var(--sky)" stroke="${color}" stroke-width="3"/>` : ""}`;
  }).join("");
  const [ox, oy] = at([0, 0]).split(" ");
  return `<svg class="vue" viewBox="0 0 332 ${high}" role="img" aria-label="Profils des sauts ${a.number} et ${b.number}"><path d="M${ox} ${oy}L${at([reach, reach])}" fill="none" stroke="var(--soft)" stroke-width="1.5" stroke-dasharray="2 6" stroke-linecap="round"/>${lines}<circle cx="${ox}" cy="${oy}" r="5" fill="var(--ink)"/></svg>`;
}
// Une petite courbe par chiffre, saut après saut.
function trend(name, unit, list, value, a, b) {
  const seen = list.map(j => [j, value(j)]).filter(([, v]) => v != null);
  if (seen.length < 3) return "";
  const values = seen.map(([, v]) => v), low = Math.min(...values), high = Math.max(...values), at = ([, v], i) => [10 + i * 292 / (seen.length - 1), 40 - (high > low ? (v - low) / (high - low) : 0.5) * 30];
  const show = v => `${fr(v)}${unit ? `\u00a0${unit}` : ""}`;
  return `<div class="trend"><h3>${name}</h3><span>de ${show(low)} à ${show(high)}</span><svg viewBox="0 0 312 50" role="img" aria-label="${name}, saut après saut : ${values.map(v => fr(v)).join(", ")}"><path d="M${seen.map((s, i) => at(s, i).map(v => v.toFixed(1)).join(" ")).join("L")}" fill="none" stroke="var(--soft)" stroke-width="2" stroke-linejoin="round"/>${seen.map((s, i) => { const [x, y] = at(s, i), me = s[0].id === a.id, on = me || s[0].id === b.id; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${on ? 6 : 3.5}" fill="${me ? "var(--ink)" : on ? "var(--signal)" : "var(--soft)"}"/>`; }).join("")}</svg></div>`;
}

// `flights` : tous les vols qui ont une trace. `mine` : celui de la fiche ouverte.
export function compare(host, mine, flights) {
  const others = flights.filter(j => j.id !== mine.id).sort((a, b) => sameSpot(b, mine) - sameSpot(a, mine) || b.number - a.number);
  let other = others.find(j => sameSpot(j, mine) && j.number < mine.number) ?? others[0], start = 0, choosing = false;
  const { box, end } = overlay(host, "comparer", "");
  const tag = (j, b) => `<i${b ? ' class="b"' : ""}></i><b>Saut n°\u00a0${j.number}</b><span>${[j.place && !sameSpot(mine, other) && safe(j.place), day(j)].filter(Boolean).join(", ")}</span>`;
  function draw() {
    const scroll = box.scrollTop;
    if (choosing) {
      box.innerHTML = `<div class="top"><button type="button" class="back" data-back>${arrow}Retour</button></div><h1>Comparer avec</h1><div class="rows">${others.map(j => `<button type="button" data-with="${safe(j.id)}"><b>Saut n°\u00a0${j.number}</b><span>${[j.place && safe(j.place), day(j)].filter(Boolean).join(", ")}</span></button>`).join("")}</div>`;
      box.scrollTop = 0;
      return;
    }
    const here = [...flights].filter(j => sameSpot(j, mine)).sort((a, b) => a.number - b.number), map = close(mine, other);
    const rows = FACTS.map(([name, value, unit]) => {
      const a = value(mine), b = value(other);
      if (a == null && b == null) return "";
      const show = v => v == null ? "–" : name === "Temps de vol" ? clock(v) : fr(v), gap = a != null && b != null ? Math.round((a - b) * 10) / 10 : null;
      return `<tr><th scope="row">${name}${unit ? ` <small>${unit}</small>` : ""}</th><td>${show(a)}</td><td>${show(b)}</td><td>${gap == null ? "" : gap === 0 ? "=" : `${gap > 0 ? "+" : "−"}${fr(Math.abs(gap))}${name === "Temps de vol" ? "\u00a0s" : ""}`}</td></tr>`;
    }).join("");
    const curves = here.length > 2 ? trend("Finesse", "", here, glide, mine, other) + trend("Arc de départ", "m", here, j => j.track.arc, mine, other) : "";
    box.innerHTML = `<div class="top"><button type="button" class="back" data-back>${arrow}Retour</button></div><h1>Comparer</h1>
      <div class="pairs"><p>${tag(mine)}</p><button type="button" data-choose>${tag(other, true)}${others.length > 1 ? "<em>Changer</em>" : ""}</button></div>
      <div class="zooms" role="group" aria-label="Partie du vol"><button type="button" data-start="0" aria-pressed="${!start}">Vol entier</button><button type="button" data-start="350" aria-pressed="${Boolean(start)}">Départ</button></div>
      <div class="trace">${profiles(mine, other, start)}</div>
      <p class="hint">${start ? "Les 350 premiers mètres. " : ""}En pointillé, la ligne à 45° tirée du départ. Le rond marque l'arc de départ.</p>
      <table><thead><tr><th></th><th scope="col"><i></i><span class="sr">Saut ${mine.number}</span></th><th scope="col"><i class="b"></i><span class="sr">Saut ${other.number}</span></th><th scope="col">Écart</th></tr></thead><tbody>${rows}</tbody></table>
      ${map ? `<div class="trace">${planHtml}</div>` : ""}
      ${curves ? `<h2>Sur ce spot</h2>${curves}` : ""}`;
    if (map) mountTrack(box, mine.track, other.track);
    box.scrollTop = scroll;
  }
  box.addEventListener("click", event => {
    event.stopPropagation();
    const b = event.target.closest("button");
    if (!b) return;
    if ("back" in b.dataset) { if (!choosing) return end(); choosing = false; }
    else if ("choose" in b.dataset) { if (others.length < 2) return; choosing = true; }
    else if (b.dataset.with) { other = others.find(j => j.id === b.dataset.with); choosing = false; }
    else if (b.dataset.start) start = Number(b.dataset.start);
    draw();
    box.querySelector(".back").focus({ preventScroll: true });
  });
  draw();
  box.querySelector(".back").focus({ preventScroll: true });
}
