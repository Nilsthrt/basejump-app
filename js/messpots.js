// Les spots de Nils : ce qui ne change pas d'un saut à l'autre est noté une fois, puis prérempli.
import { kinds } from "./sections.js";
import { load, save } from "./store.js";
import { metres, safe, plain, arrow, fr, refused, overlay, edit, guide, modify } from "./champs.js";
import { FIELDS } from "./saut.js";
import { spots as sites } from "./spots.js";
import { mountMedias, moveMedias, dropMedias } from "./medias.js";

// Le vent, l'ouverture, les amis, la date et la description restent propres à chaque saut.
export const STAYS = ["object", "height", "time", "launch", "slider", "pitch", "gear", "extras", "suit", "landing"];
const mine = () => load().spots ?? [];
export const presetFor = place => mine().find(s => plain(s.place) === plain(place));
export const spotOffers = () => mine().map(s => ({ name: s.place, object: s.object })).sort((a, b) => a.name.localeCompare(b.name, "fr"));

// Le site connu d'où vient ce lieu : « Lauterbrunnen, Nose 1 » appartient à Lauterbrunnen.
const siteOf = place => sites.find(s => plain(s.name) === plain(place)) ?? sites.find(s => plain(place).startsWith(`${plain(s.name)}, `));
// Les photos d'un spot suivent son nom, et partent avec lui quand plus rien n'en parle.
export const spotOwner = place => `spot:${plain(siteOf(place)?.name ?? place)}`;
export function followPlace(from, to) {
  if (!from) return;
  const old = spotOwner(from), { jumps, spots = [] } = load();
  if (to && spotOwner(to) === old || [...jumps, ...spots].some(j => j.place && spotOwner(j.place) === old)) return;
  if (to) moveMedias(old, spotOwner(to));
}
function forgetPlace(place) {
  const { jumps, spots = [] } = load();
  if (![...jumps, ...spots].some(j => j.place && spotOwner(j.place) === spotOwner(place))) dropMedias(spotOwner(place));
}

export function rememberSpot(jump) {
  const data = load(), list = data.spots ??= [], old = list.find(s => plain(s.place) === plain(jump.place));
  const facts = Object.fromEntries(STAYS.filter(k => jump[k] != null).map(k => [k, jump[k]]));
  if (old) Object.assign(old, facts); else list.push({ id: `spot-${Date.now().toString(36)}`, place: jump.place, auto: true, ...facts });
  try { save(data); return true; } catch { return false; }
}
// Un spot retenu depuis un saut (`auto`) part avec le dernier saut fait là. Un spot créé ou repris à la main reste.
export function dropAutoSpots(data, gone) {
  const left = new Set(data.jumps.filter(j => j.place).map(j => plain(j.place))), places = new Set(gone.filter(j => j.place).map(j => plain(j.place)));
  data.spots = (data.spots ?? []).filter(s => !s.auto || left.has(plain(s.place)) || !places.has(plain(s.place)));
}
export function readSpots(list, tidy) {
  const seen = new Set();
  return list.map((s, i) => {
    if (typeof s?.place !== "string" || !s.place || seen.has(plain(s.place)) || !kinds.some(k => k.id === s.object)) throw new Error();
    seen.add(plain(s.place));
    const all = tidy(s);
    return { id: `spot-c${i}-${Date.now().toString(36)}`, place: s.place, ...(s.auto === true && { auto: true }), ...Object.fromEntries(STAYS.filter(k => all[k] != null).map(k => [k, all[k]])) };
  });
}

// Les spots de Nils : ceux où il a sauté et ceux qu'il a créés, avec leur place sur la carte : celle qu'il a choisie, sinon celle du site connu.
export function jumpedPlaces() {
  const { jumps, pins = [] } = load(), out = new Map();
  for (const j of jumps) {
    if (!j.place) continue;
    const site = siteOf(j.place);
    const name = site?.name ?? j.place, key = plain(name), pin = pins.find(p => plain(p.place) === key);
    const one = out.get(key) ?? { name, site, object: j.object, letter: kinds.find(k => k.id === j.object).letter, jumps: [], lat: pin?.lat ?? site?.lat, lon: pin?.lon ?? site?.lon };
    one.jumps.push(j); out.set(key, one);
  }
  // Un spot créé à l'avance est là aussi, même sans saut.
  for (const s of mine()) {
    const site = siteOf(s.place), name = site?.name ?? s.place, key = plain(name), pin = pins.find(p => plain(p.place) === key);
    const one = out.get(key) ?? { name, site, object: s.object, letter: kinds.find(k => k.id === s.object).letter, jumps: [], lat: pin?.lat ?? site?.lat, lon: pin?.lon ?? site?.lon };
    (one.presets ??= []).push(s); out.set(key, one);
  }
  for (const one of out.values()) one.jumps.sort((a, b) => a.number - b.number);
  return { list: [...out.values()], lost: jumps.filter(j => !j.place).length };
}
export function pinPlace(place, lat, lon) {
  const data = load();
  data.pins = [...(data.pins ?? []).filter(p => plain(p.place) !== plain(place)), { place, lat, lon }];
  try { save(data); return true; } catch { return false; }
}
export const readPins = list => list.filter(p => typeof p?.place === "string" && Math.abs(p.lat) <= 85 && Math.abs(p.lon) <= 180).map(({ place, lat, lon }) => ({ place, lat, lon }));

// Les spots autour d'une position, du plus proche au plus loin. Ceux de la liste mondiale sont placés à peu près.
const NEAR = 3000;
export function nearby({ lat, lon }, object) {
  const far = p => Math.hypot((p.lat - lat) * 111320, (p.lon - lon) * 111320 * Math.cos(lat * Math.PI / 180));
  const { pins = [] } = load(), mine = jumpedPlaces().list.filter(p => p.lat != null), kind = p => kinds.find(k => k.letter === p.letter)?.id;
  return [...mine, ...sites.filter(s => !mine.some(m => m.name === s.name))].filter(p => !object || kind(p) === object)
    .map(p => ({ name: p.name, m: far(p), rough: !pins.some(q => plain(q.place) === plain(p.name)) })).filter(p => p.m < NEAR).sort((a, b) => a.m - b.m).slice(0, 4).map(p => ({ name: p.name, about: `à ${p.rough ? "environ " : ""}${metres(p.m)}` }));
}
// Place un spot qui n'a pas encore d'endroit sur la carte. Un spot déjà placé ne bouge pas.
export function pinNew(place, at) {
  if (place && at && !siteOf(place) && !(load().pins ?? []).some(p => plain(p.place) === plain(place))) pinPlace(place, Math.round(at.lat * 1e5) / 1e5, Math.round(at.lon * 1e5) / 1e5);
}

const fields = () => ["place", "object", ...STAYS.slice(1)].map(k => FIELDS.find(f => f.key === k)).map(f => f.key === "place" ? { ...f, quick: undefined } : f);
// Ce qui est retenu pour un spot, en une ligne.
export const about = spot => ["height", "launch", "slider", "pitch", "landing"].filter(k => spot[k] != null).map(k => k === "height" ? `${fr(spot.height)} m` : k === "landing" ? `posé ${spot.landing}` : spot[k]).join(", ");

// Les infos d'un spot : `q` vient de la carte. Sans `q`, un nouveau spot. `close` dit que quelque chose a pu changer.
export function openSpot(host, q, close) {
  const known = q?.presets ?? [];
  if (known.length < 2) return editSpot(host, known[0]?.id, close, q && { place: q.name, object: q.object });
  // Plusieurs exits retenus au même endroit : lequel ?
  const { box, end } = overlay(host, "spotlist", `<div class="top"><button type="button" class="back">${arrow}Retour</button></div><h1>${safe(q.name)}</h1><div class="rows">${known.map(s => `<button type="button" data-spot="${s.id}"><b>${safe(s.place)}</b><span>${s.height ? `${fr(s.height)} m` : ""}</span></button>`).join("")}</div>`);
  box.addEventListener("click", event => {
    const b = event.target.closest("button");
    if (b) { end(); if (b.dataset.spot) editSpot(host, b.dataset.spot, close); }
  });
}
function editSpot(host, id, close, start) {
  let spot = id ? mine().find(s => s.id === id) : { id: `spot-${Date.now().toString(36)}`, ...start };
  const write = next => {
    const data = load(), list = data.spots ??= [], at = list.findIndex(s => s.id === spot.id), before = list[at]?.place ?? start?.place;
    if (!next) list.splice(at, 1);
    else {
      // Renommé : les sauts faits là suivent.
      if (before && before !== next.place) for (const j of [...data.jumps, ...(data.pins ?? [])]) if (plain(j.place) === plain(before)) j.place = next.place;
      if (at < 0) list.push(next); else list[at] = next;
    }
    try { save(data); if (next) followPlace(before, next.place); else forgetPlace(before); return true; } catch { return false; }
  };
  let here = null;
  const apply = ({ at, ...change }) => {
    if ("place" in change) here = at ?? null;
    // Ce lieu est déjà retenu : on ouvre celui qui existe plutôt que d'en faire deux.
    const twin = change.place && mine().find(s => s.id !== spot.id && plain(s.place) === plain(change.place));
    if (twin && !id && !start) { spot = twin; id = twin.id; return true; }
    if (twin) return true;
    const next = { ...spot, ...change };
    delete next.auto;
    for (const k in next) if (next[k] === undefined) delete next[k];
    if (!next.place) return true;
    if ((id || start) && !write(next)) return false;
    if (id || start) pinNew(next.place, here);
    spot = next;
    return true;
  };
  const tools = { item: () => spot, list: () => load().jumps, host, apply };
  const review = () => modify(fields(), { ...tools, done: close, title: () => safe(spot.place), foot: el => mountMedias(el, spotOwner(spot.place), host), remove: !mine().some(s => s.id === spot.id) ? null : { ask: "Oublier ce spot", sure: load().jumps.some(j => j.place && spotOwner(j.place) === spotOwner(spot.place)) ? "Oublier ces infos, sans toucher aux sauts" : "Oublier ce spot et ses photos", run: () => write(null) && (close(), true) } });
  if (id || start) return review();
  const finish = () => {
    if (!spot.place) return close();
    if (!spot.object) return edit(fields()[1], spot, [], host, change => { apply(change); finish(); });
    if (!id) { if (!write(spot)) return close(refused); id = spot.id; pinNew(spot.place, here); }
    review();
  };
  guide(fields(), { ...tools, done: finish, quit: () => close(), ready: () => Boolean(id) });
}
