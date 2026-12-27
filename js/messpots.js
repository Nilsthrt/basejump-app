// Les spots de Nils : ce qui ne change pas d'un saut à l'autre est noté une fois, puis prérempli.
import { kinds } from "./sections.js";
import { load, save } from "./store.js";
import { safe, plain, arrow, fr, refused, overlay, edit, guide, modify } from "./champs.js";
import { FIELDS } from "./saut.js";

// Le vent, l'ouverture, les amis, la date et la description restent propres à chaque saut.
export const STAYS = ["object", "height", "time", "launch", "slider", "pitch", "gear", "extras", "suit", "landing"];
const mine = () => load().spots ?? [];
export const presetFor = place => mine().find(s => plain(s.place) === plain(place));
export const spotOffers = () => mine().map(s => ({ name: s.place, about: "prérempli" })).sort((a, b) => a.name.localeCompare(b.name, "fr"));

export function rememberSpot(jump) {
  const data = load(), list = data.spots ??= [], old = list.find(s => plain(s.place) === plain(jump.place));
  const facts = Object.fromEntries(STAYS.filter(k => jump[k] != null).map(k => [k, jump[k]]));
  if (old) Object.assign(old, facts); else list.push({ id: `spot-${Date.now().toString(36)}`, place: jump.place, ...facts });
  try { save(data); return true; } catch { return false; }
}
export function readSpots(list, tidy) {
  const seen = new Set();
  return list.map((s, i) => {
    if (typeof s?.place !== "string" || !s.place || seen.has(plain(s.place)) || !kinds.some(k => k.id === s.object)) throw new Error();
    seen.add(plain(s.place));
    const all = tidy(s);
    return { id: `spot-c${i}-${Date.now().toString(36)}`, place: s.place, ...Object.fromEntries(STAYS.filter(k => all[k] != null).map(k => [k, all[k]])) };
  });
}

// Les lieux où Nils a sauté, avec leur place sur la carte : celle qu'il a choisie, sinon celle du site connu.
export function jumpedPlaces(sites) {
  const { jumps, pins = [] } = load(), out = new Map();
  for (const j of jumps) {
    if (!j.place) continue;
    const site = sites.find(s => plain(s.name) === plain(j.place)) ?? sites.find(s => plain(j.place).startsWith(`${plain(s.name)}, `));
    const name = site?.name ?? j.place, key = plain(name), pin = pins.find(p => plain(p.place) === key);
    const one = out.get(key) ?? { name, site, object: j.object, letter: kinds.find(k => k.id === j.object).letter, jumps: [], lat: pin?.lat ?? site?.lat, lon: pin?.lon ?? site?.lon };
    one.jumps.push(j); out.set(key, one);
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

export function openList(host, close) {
  const { box, end } = overlay(host, "spotlist", "");
  const fields = ["place", "object", ...STAYS.slice(1)].map(k => FIELDS.find(f => f.key === k)).map(f => f.key === "place" ? { ...f, quick: undefined } : f);
  const draw = () => {
    const list = mine().sort((a, b) => a.place.localeCompare(b.place, "fr")), jumps = load().jumps;
    box.innerHTML = `<div class="top"><button type="button" class="back">${arrow}Carte</button></div><button type="button" class="add" aria-label="Ajouter un spot">+</button><h1>Infos par spot</h1>
      ${list.length ? `<div class="rows">${list.map(s => {
        const n = jumps.filter(j => plain(j.place) === plain(s.place)).length;
        return `<button type="button" data-spot="${s.id}"><b>${safe(s.place)}</b><span>${s.height ? `${fr(s.height)} m, ` : ""}${n ? `${n} saut${n > 1 ? "s" : ""}` : "aucun saut"}</span></button>`;
      }).join("")}</div>` : `<p class="soft">Note une fois la hauteur, le type de saut, le pitch ou le posé d'un spot. Tes prochains sauts là-bas seront déjà remplis, tu n'auras qu'à confirmer.</p><button type="button" class="keep" data-new>Ajouter un spot</button>`}`;
  };
  function open(id) {
    let spot = id ? mine().find(s => s.id === id) : { id: `spot-${Date.now().toString(36)}` };
    const write = next => {
      const data = load(), list = data.spots ??= [], at = list.findIndex(s => s.id === spot.id);
      if (!next) list.splice(at, 1);
      else {
        // Renommé : les sauts faits là suivent.
        if (at >= 0 && list[at].place !== next.place) for (const j of [...data.jumps, ...(data.pins ?? [])]) if (plain(j.place) === plain(list[at].place)) j.place = next.place;
        if (at < 0) list.push(next); else list[at] = next;
      }
      try { save(data); return true; } catch { return false; }
    };
    const apply = change => {
      // Ce lieu est déjà retenu : on ouvre celui qui existe plutôt que d'en faire deux.
      const twin = change.place && mine().find(s => s.id !== spot.id && plain(s.place) === plain(change.place));
      if (twin && !id) { spot = twin; id = twin.id; return true; }
      if (twin) return true;
      const next = { ...spot, ...change };
      for (const k in next) if (next[k] === undefined) delete next[k];
      if (!next.place) return true;
      if (id && !write(next)) return false;
      spot = next;
      return true;
    };
    const tools = { item: () => spot, list: () => load().jumps, host, apply };
    const review = () => modify(fields, { ...tools, done: draw, title: () => safe(spot.place), remove: { ask: "Oublier ce spot", sure: "Oublier ce spot, sans toucher aux sauts", run: () => write(null) && (draw(), true) } });
    if (id) return review();
    const finish = () => {
      if (!spot.place) return draw();
      if (!spot.object) return edit(fields[1], spot, [], host, change => { apply(change); finish(); });
      if (!id) { if (!write(spot)) return draw(refused); id = spot.id; }
      draw(); review();
    };
    guide(fields, { ...tools, done: finish, ready: () => Boolean(id) });
  }
  box.addEventListener("click", event => {
    const b = event.target.closest("button");
    if (!b) return;
    if (b.dataset.spot) open(b.dataset.spot);
    else if ("new" in b.dataset || b.classList.contains("add")) open();
    else { end(); close?.(); }
  });
  draw();
  box.querySelector(".back").focus({ preventScroll: true });
}
