// Fiche d'un saut : les données du carnet papier, sous le décor de sa catégorie. Tout se modifie en le touchant.
import { objects, kinds } from "./sections.js";
import { tint, tinted, safe, day, today, arrow, fr, refused, overlay, edit, guide, modify, shown } from "./champs.js";
import { STAYS, presetFor, rememberSpot, dropAutoSpots, spotOffers, readSpots, readPins, followPlace, nearby, pinNew } from "./messpots.js";
import { mountMedias, dropMedias, keepMedias, sweepDrafts, countMedias, allMedias, mediaInfos, mediaFile, fileName, readInfos, putMedia } from "./medias.js";
import { offers, readItems, asPitch } from "./materiel.js";
import { load, save } from "./store.js";
import { REPO, state, connect, disconnect, fetchCopy, adopted, fetchMedias, problem } from "./sauvegarde.js";
import { zip, unzip } from "./zip.js";
import { compare } from "./comparer.js";
import { spots } from "./spots.js";
import { details } from "./details.js";
import { scenes } from "./scenes.js";
import { addJumper } from "./jumper.js";
import { readTrace, drawTrack, mountTrack, tidyTrack } from "./trace.js";

const duration = s => {
  const m = Math.floor(s / 60), r = Math.round((s - m * 60) * 10) / 10;
  return [m && `${m} min`, (r || !m) && `${fr(r)} s`].filter(Boolean).join(" ");
};
const wind = ([a, b]) => `${a === b ? fr(a) : `${fr(a)}-${fr(b)}`} km/h`;

// Lieux proposés : chaque départ connu, sinon le spot. `wall` vient des fiches.
const known = spots.flatMap(s => {
  const object = kinds.find(k => k.letter === s.letter).id, exits = details[s.name]?.exits;
  if (!exits) return [{ name: s.name, object, height: s.height || null }];
  return exits.map(e => ({ name: exits.length > 1 || e.name !== s.name ? `${s.name}, ${e.name}` : s.name, object, height: e.wall }));
});

// En wingsuit, Earth pose ses propres questions. `fits` : le champ existe pour ce saut. `ask` : on le demande.
const flies = j => j.object === "earth" && j.flight === "Wingsuit", walks = j => !flies(j);
const FLIGHT = ["flight", "wing", "air", "distance", "drop", "speed", "track", "line", "path", "openAt"];
const flown = () => load().jumps.filter(j => flies(j) && j.track);
const glide = j => j.distance && j.drop ? fr(Math.round(j.distance / j.drop * 10) / 10) : "";
// Les données du carnet papier. `zone` : place sur la page. L'ordre est celui de la saisie pas à pas.
export const FIELDS = [
  { key: "number", name: "Saut n°", type: "number" },
  { key: "place", name: "Lieu", type: "place", known, quick: () => spotOffers(), near: (here, object) => nearby(here, object), hint: "Spot ou autre lieu" },
  { key: "date", name: "Date", type: "date" },
  { key: "object", name: "Catégorie", type: "kind" },
  // Demandé juste après Earth, corrigé dans « Modifier ». Ouvre le mode wingsuit d'Earth.
  { key: "flight", name: "Wingsuit", type: "check", yes: "Wingsuit", fits: j => j.object === "earth" },
  // La trace remplit les chiffres du vol. Ils restent tous modifiables.
  { key: "track", name: "Trace GPS", type: "track", fits: flies, read: readTrace, draw: drawTrack, mount: mountTrack, show: () => "Ajoutée",
    say: r => `${duration(r.air)} de vol, ${fr(r.distance)}\u00a0m parcourus, ${fr(r.drop)}\u00a0m de dénivelé, ${fr(r.speed)}\u00a0km/h au maximum. Tu pourras tout corriger ensuite.` },
  { key: "wing", name: "Wingsuit", title: "Modèle de wingsuit", zone: "details", type: "text", hint: "Modèle", quick: () => offers("suit"), fits: flies },
  { key: "line", name: "Ligne", title: "Ligne suivie", zone: "details", type: "text", hint: "Nom ou repère de la ligne", fits: flies },
  { key: "path", name: "Trajectoire", zone: "details", type: "choice", of: ["Au large", "En proximité"], fits: flies },
  { key: "height", name: "Hauteur", zone: "chiffres", type: "metres", show: j => j.height && `${fr(j.height)}<small>m</small>` },
  { key: "air", name: "Vol", title: "Temps de vol", zone: "vol", type: "duration", fits: flies, show: j => duration(j.air).replace(/ (min|s)/g, "<small>$1</small>") },
  { key: "distance", name: "Distance", title: "Distance parcourue", zone: "vol", type: "size", unit: "m", fits: flies },
  { key: "drop", name: "Dénivelé", title: "Dénivelé du vol", zone: "details", type: "size", unit: "m", note: "Du départ à l'ouverture. Avec la distance, il donne ta finesse.", fits: flies },
  { key: "speed", name: "Vitesse max", zone: "details", type: "size", unit: "km/h", fits: flies },
  { key: "openAt", name: "Ouverture à", title: "Hauteur d'ouverture", zone: "details", type: "size", unit: "m", note: "Au-dessus du posé.", fits: flies },
  { key: "time", ask: walks, name: "Chute", title: "Temps de chute", zone: "chiffres", type: "duration", show: j => j.time != null && duration(j.time).replace(/ (min|s)/g, "<small>$1</small>") },
  { key: "wind", name: "Vent", zone: "chiffres", type: "wind", show: j => j.wind && `${wind(j.wind).replace(" km/h", "")}<small>km/h</small>` },
  { key: "launch", ask: walks, name: "Type de saut", zone: "details", type: "choice", of: ["PCA", "Static line", "Extracteur à la main", "Extracteur rangé"] },
  { key: "slider", ask: walks, name: "Glisseur", zone: "details", type: "choice", of: ["Glisseur haut", "Glisseur bas"], show: j => j.slider && safe(j.slider.replace("Glisseur ", "").replace(/^./, c => c.toUpperCase())) },
  { key: "pitch", name: "Pitch", zone: "details", type: "text", hint: "Taille, par exemple 36", quick: () => offers("pilot"), tidy: asPitch },
  { key: "opening", name: "Ouverture", zone: "details", type: "text", quick: ["Axée", "Décalée à gauche", "Décalée à droite", "180°"], hint: "Axée" },
  { key: "landing", name: "Posé", zone: "details", type: "text", hint: "Lieu du posé" },
  { key: "gear", name: "Matériel", zone: "details", type: "text", hint: "Nom de l'équipement", keep: true, quick: () => offers("rig") },
  { key: "extras", name: "Accessoires", zone: "details", type: "text", many: true, hint: "Casque, caméra…", keep: true, quick: () => offers("other"), never: /snatch|pitch|extracteur/i },
  { key: "suit", ask: walks, name: "Vêtement", zone: "details", type: "text", hint: "Tenue portée", keep: true, quick: () => offers("suit") },
  { key: "friends", name: "Amis", zone: "details", type: "text", many: true, hint: "Prénoms, avec des virgules" },
  { key: "incident", name: "Incidents", type: "long", hint: "Un problème sur ce saut ? Ce qui s'est passé, pourquoi, ce que tu en retiens." },
  { key: "notes", name: "Description", type: "long" },
];

// Totaux par type jusqu'à ce saut compris, comme dans le carnet.
function totals(jump, jumps) {
  const all = [...jumps.filter(j => j.id !== jump.id), jump].filter(j => j.number <= jump.number);
  return `<p class="totals" aria-label="Totaux à ce saut">${objects.map(k => `<span${k.id === jump.object ? ' class="on"' : ""}>${k.letter} <b>${all.filter(j => j.object === k.id).length}</b></span>`).join("")}</p>`;
}

// Le bonhomme se dessine avec des repères nommés : chaque panneau a les siens.
let marks = 0;
function ownIds(art) {
  const n = ++marks, names = [...art.querySelectorAll("[id]")].map(el => el.id);
  for (const el of [art, ...art.querySelectorAll("*")]) for (const a of [...el.attributes]) for (const id of names)
    if (a.name === "id" ? a.value === id : a.value === `#${id}` || a.value === `url(#${id})`) { el.setAttribute(a.name, a.value.replace(id, `${id}-${n}`)); break; }
}
const decor = scene => `<svg class="decor" viewBox="0 232 390 612" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${scene.art}</svg>`;

// Supprimer un ou plusieurs sauts : on demande toujours avant, et on peut recaler les numéros des suivants.
function askDelete(ids, host, done) {
  const { jumps } = load(), gone = jumps.filter(j => ids.includes(j.id)).sort((a, b) => a.number - b.number), many = gone.length > 1;
  const gap = jumps.some(j => !ids.includes(j.id) && j.number > gone[0].number);
  let shift = gap, medias = "";
  const { box, end } = overlay(host, "ask", "");
  const about = gone.slice(0, 6).map(j => `<p><b>Saut n°\u00a0${j.number}</b>${[j.place, j.date && day(j.date)].filter(Boolean).map(t => `, ${safe(t)}`).join("")}</p>`).join("") + (gone.length > 6 ? `<p>Et ${gone.length - 6} autre${gone.length > 7 ? "s" : ""}.</p>` : "");
  const show = (message = "") => {
    box.innerHTML = `<h1>Supprimer ${many ? `ces ${gone.length} sauts` : `le saut n°\u00a0${gone[0].number}`}\u00a0?</h1><div class="gone">${about}</div><p>${many ? "Ils seront effacés" : "Il sera effacé"} pour de bon${medias && `, avec ${medias}`}.</p>
      ${gap ? `<button type="button" class="tick" data-shift aria-pressed="${shift}"><i></i>Renuméroter les sauts suivants, pour ne pas laisser de trou</button>` : ""}
      <p class="wrong" role="alert">${message}</p><button type="button" class="keep" data-yes>Supprimer</button><button type="button" class="keep line" data-no>Annuler</button>`;
  };
  box.addEventListener("click", event => {
    const b = event.target.closest("button");
    if (!b) return;
    if ("shift" in b.dataset) { shift = !shift; return show(); }
    if ("no" in b.dataset) return end();
    const now = load();
    now.jumps = now.jumps.filter(j => !ids.includes(j.id));
    if (now.spots) dropAutoSpots(now, gone);
    if (shift) for (const j of now.jumps) j.number -= gone.filter(g => g.number < j.number).length;
    try { save(now); } catch { return show(refused); }
    for (const id of ids) dropMedias(`saut:${id}`);
    end(); done();
  });
  show();
  countMedias(ids.map(id => `saut:${id}`)).then(text => { if (text && box.isConnected) { medias = text; show(); box.querySelector("[data-no]").focus({ preventScroll: true }); } }, () => {});
  box.querySelector("[data-no]").focus({ preventScroll: true });
}
// Dans la liste des sauts : toucher ceux à supprimer, puis confirmer. `done` redessine la liste.
export function pickJumps(page, done) {
  const list = page.querySelector(".list"), picked = new Set(), title = page.querySelector("h1"), count = page.querySelector(".count");
  page.classList.add("picking");
  title.textContent = "Supprimer"; count.textContent = "Touche les sauts à supprimer.";
  const cancel = document.createElement("button"), go = document.createElement("button");
  cancel.type = go.type = "button"; cancel.className = "stop"; cancel.textContent = "Annuler"; go.className = "keep"; go.disabled = true; go.textContent = "Supprimer";
  page.prepend(cancel); list.after(go);
  for (const b of list.querySelectorAll("[data-jump]")) { b.setAttribute("aria-pressed", "false"); b.prepend(document.createElement("i")); }
  // Avant le geste habituel, qui ouvrirait le saut.
  list.addEventListener("click", event => {
    event.stopImmediatePropagation();
    const b = event.target.closest("[data-jump]"), id = b?.dataset.jump;
    if (!id) return;
    picked.has(id) ? picked.delete(id) : picked.add(id);
    b.setAttribute("aria-pressed", picked.has(id));
    go.disabled = !picked.size; go.textContent = picked.size ? `Supprimer ${picked.size} saut${picked.size > 1 ? "s" : ""}` : "Supprimer";
  }, true);
  cancel.onclick = () => done();
  go.onclick = () => askDelete([...picked], page, done);
  cancel.focus({ preventScroll: true });
}

// `id` absent : nouveau saut, gardé seulement après « Enregistrer ».
export function openJump(id, host, { close } = {}) {
  const data = load(), fresh = !id;
  const latest = data.jumps.reduce((a, j) => !a || j.number > a.number ? j : a, null);
  let jump = fresh
    ? { id: `saut-${Date.now().toString(36)}`, number: (latest?.number ?? 0) + 1, date: today(),
        ...Object.fromEntries(FIELDS.filter(f => f.keep && latest?.[f.key]).map(f => [f.key, latest[f.key]])) }
    : data.jumps.find(j => j.id === id);
  let owner = `saut:${jump.id}`;
  if (fresh) sweepDrafts();
  let changed = false, touched = false, sure = false, keep = null;
  const { box, end } = overlay(host, "saut", "");
  const plainTheme = tinted();

  function store(next) {
    const now = load(), at = now.jumps.findIndex(j => j.id === jump.id);
    if (!next) now.jumps.splice(at, 1); else if (at < 0) now.jumps.push(next); else now.jumps[at] = next;
    try { save(now); } catch { return false; }
    data.jumps = now.jumps;
    return changed = true;
  }
  // Chaque saut est un panneau. Ses voisins attendent de chaque côté, déjà dessinés.
  const track = document.createElement("div");
  track.className = "track";
  box.append(track);
  const pane = side => {
    const el = document.createElement("div");
    el.className = "pane"; el.innerHTML = '<div class="hero"></div><div class="body"></div>';
    if (side) { el.inert = true; el.style.left = `${side * 100}%`; }
    track.append(el);
    return el;
  };
  let cur = pane(0);
  const at = key => FIELDS.findIndex(f => f.key === key);
  const lacks = jump => FIELDS.filter(f => f.type !== "kind" && f.type !== "check" && jump[f.key] == null && (f.fits ?? f.ask ?? (() => true))(jump)), missing = () => lacks(jump);
  const blank = { ...jump }; // le saut avant toute réponse
  let swiper = null, auto = {}, here = null;

  function apply({ at: spotAt, ...change }) {
    if ("place" in change) here = spotAt ?? null;
    // Lieu changé pendant la création : ce que l'ancien spot avait rempli tout seul s'en va avec lui.
    if (fresh && "place" in change && change.place !== jump.place) for (const k in auto) if (jump[k] === auto[k] && !(k in change)) change = { ...change, [k]: undefined };
    // Un spot retenu remplit le saut. Sur un saut déjà noté, il ne complète que ce qui manque.
    const spot = change.place && change.place !== jump.place && presetFor(change.place);
    if ("place" in change) keep = null;
    if (spot) change = { ...change, ...Object.fromEntries(STAYS.filter(k => spot[k] != null && (!flies(jump) || !FIELDS.find(f => f.key === k).ask) && (fresh || jump[k] == null || k === "object")).map(k => [k, spot[k]])) };
    if (fresh && "place" in change && change.place !== jump.place) auto = Object.fromEntries(Object.entries(change).filter(([k, v]) => k !== "place" && k !== "object" && v !== undefined));
    const next = { ...jump, ...change };
    // Un spot d'une autre catégorie, choisi pendant la création : ce n'est plus un vol.
    if (fresh && next.object !== "earth") for (const k of FLIGHT) delete next[k];
    for (const k in next) if (next[k] === undefined) delete next[k];
    if (!fresh) { const before = jump.place; if (!store(next)) return false; followPlace(before, next.place); pinNew(next.place, here); }
    jump = next; sure = false;
    return touched = true;
  }
  const restart = () => { jump = { ...blank }; auto = {}; touched = sure = false; keep = null; draw(); };
  // `quit` : retour depuis le lieu. `lead` : questions déjà passées avant lui.
  const begin = (quit = restart, lead = 0) => guide([FIELDS[at("place")], ...missing().filter(f => f.key !== "place")], { ...tools, quit, lead });
  // Earth commence par là : la réponse décide des questions qui suivent.
  function askWing() {
    const last = data.jumps.filter(j => flies(j) && j.wing).sort((a, b) => b.number - a.number)[0];
    edit({ key: "answer", name: "Wingsuit\u00a0?", type: "yesno", of: ["Oui", "Non"] }, {}, [], host, ({ answer }) => {
      // On repart du saut vide : changer d'avis ne laisse rien derrière.
      const yes = answer === "Oui", { suit, ...rest } = blank;
      jump = { ...(yes ? rest : blank), object: "earth" }; auto = {}; keep = null;
      if (yes) apply({ flight: "Wingsuit", wing: last?.wing });
      draw(); begin(askWing, 1);
    }, { at: 1, of: 1, back: restart });
  }
  const drop = () => askDelete([jump.id], host, () => { changed = true; leave(); });
  const tools = { item: () => jump, list: () => data.jumps, host, apply, done: message => draw(message) };
  // Le décor de la catégorie, le même que sur sa page. Redessiné seulement si elle change.
  function hero(el, jump) {
    const scene = scenes[jump.object], top = el.querySelector(".hero");
    if (top.children.length && top.dataset.scene === String(jump.object)) return;
    top.dataset.scene = jump.object;
    top.style.cssText = scene ? `--sky:${scene.bg};--ink:${scene.ink}` : "";
    top.classList.toggle("bare", !scene);
    top.innerHTML = `<div class="top"><button type="button" class="back">${arrow}Retour</button>${jump.object ? '<button type="button" data-modify>Modifier</button>' : ""}</div>${scene ? decor(scene) : ""}`;
    if (scene) { const art = top.querySelector(".decor"); addJumper(art, scene.jumper, null); ownIds(art); }
  }
  const shade = () => tint(scenes[jump.object]?.bg ?? plainTheme);
  function draw(message = "") { paint(cur, jump, message); shade(); swiper?.stale(); }
  function paint(el, jump, message = "") {
    hero(el, jump);
    const body = el.querySelector(".body"), missing = () => lacks(jump);
    if (!jump.object) {
      body.innerHTML = `<h1>D'où as-tu sauté ?</h1><div class="choice">${objects.map(k => {
        const scene = scenes[k.id];
        return `<button type="button" data-pick="${k.id}"${scene ? ` style="background:${scene.bg};color:${scene.ink}"` : ""}><b>${k.title}</b>${scene ? decor(scene) : ""}</button>`;
      }).join("")}</div>`;
      return;
    }
    // Seulement ce qui est rempli : le reste attend derrière « Ajouter des détails ».
    const zone = name => {
      const html = FIELDS.map((f, i) => {
        const value = f.zone === name && (!f.fits || f.fits(jump)) && shown(f, jump);
        return value ? `<button type="button" data-field="${i}"><b>${value}</b><span>${f.name}</span></button>` : "";
      }).join("");
      return html && `<div class="${name}">${html}${name === "vol" && glide(jump) ? `<button type="button" data-field="${at("distance")}"><b>${glide(jump)}</b><span>Finesse</span></button>` : ""}</div>`;
    };
    const left = missing().length, known = jump.place && presetFor(jump.place), news = jump.place && (!known || STAYS.some(k => jump[k] != null && JSON.stringify(jump[k]) !== JSON.stringify(known[k])));
    // Premier saut sur ce spot : on retient par défaut. Ensuite, seulement si Nils le demande.
    const hold = keep ?? !known, words = known ? "Mettre à jour ce spot avec ces infos" : "Retenir pour ce spot la prochaine fois";
    const memory = !news ? "" : fresh ? `<button type="button" class="tick" data-keep aria-pressed="${hold}"><i></i>${words}</button>` : known ? "" : `<button type="button" class="more" data-hold>Retenir ces infos pour ce spot</button>`;
    const wing = flies(jump) && !jump.wing ? '<p class="wing">Wingsuit</p>' : "";
    body.innerHTML = `<div class="head"><button type="button" data-field="${at("number")}"><h1>Saut n°\u00a0${jump.number}</h1></button>${jump.date ? `<button type="button" data-field="${at("date")}">${day(jump.date)}</button>` : ""}</div>
      <button type="button" class="spot${jump.place ? "" : " void"}" data-field="${at("place")}">${jump.place ? safe(jump.place) : "Ajouter le lieu"}</button>
      ${wing}${zone("chiffres")}${zone("vol")}${flies(jump) && jump.track ? `<button type="button" class="trace" data-field="${at("track")}">${drawTrack(jump.track)}${jump.track.arc ? `<span><i></i>Arc de départ\u00a0: ${fr(jump.track.arc)}\u00a0m</span>` : ""}</button>${!fresh && flown().length > 1 ? '<button type="button" class="more" data-compare>Comparer à un autre vol</button>' : ""}` : ""}${zone("details")}
      ${jump.incident ? `<button type="button" class="story incident" data-field="${at("incident")}"><b>Incidents</b><span>${safe(jump.incident)}</span></button>` : ""}
      ${jump.notes ? `<button type="button" class="story" data-field="${at("notes")}"><span>${safe(jump.notes)}</span></button>` : ""}
      <div data-medias></div>
      ${left ? `<button type="button" class="more quiet" data-fill>Ajouter des détails</button>` : ""}
      ${memory}<p class="wrong" role="alert">${message}</p>${fresh ? '<button type="button" class="keep" data-save>Enregistrer le saut</button>' : totals(jump, data.jumps)}`;
    if (flies(jump) && jump.track) mountTrack(body, jump.track);
    mountMedias(body.querySelector("[data-medias]"), `saut:${jump.id}`, host, { draft: fresh, changed: () => { touched = true; sure = false; } });
  }
  const leave = saved => { if (fresh && !saved) dropMedias(owner); tint(plainTheme); end(); close?.(changed); };
  box.addEventListener("click", event => {
    const b = event.target.closest("button");
    if (!b) return;
    // Retour à la première question : on rechoisit la catégorie, ou on quitte.
    if (b.dataset.pick) { apply({ object: b.dataset.pick }); draw(); b.dataset.pick === "earth" ? askWing() : begin(); }
    else if (b.dataset.field) edit(FIELDS[b.dataset.field], jump, data.jumps, host, change => draw(apply(change) ? "" : refused));
    else if ("fill" in b.dataset) guide([...missing()].sort((a, c) => (c.key === "place") - (a.key === "place")), tools);
    else if ("modify" in b.dataset) modify(FIELDS, { ...tools, remove: fresh ? null : { ask: "Supprimer ce saut", now: drop } });
    else if ("compare" in b.dataset) compare(host, jump, flown());
    else if ("keep" in b.dataset) { keep = b.getAttribute("aria-pressed") !== "true"; draw(); }
    else if ("hold" in b.dataset) draw(rememberSpot(jump) ? "Ce spot est retenu." : refused);
    else if ("save" in b.dataset) {
      const wanted = jump.place && (keep ?? !presetFor(jump.place));
      if (!store(jump)) draw(refused);
      else { if (wanted) rememberSpot(jump); pinNew(jump.place, here); keepMedias(owner); leave(true); }
    }
    else if (fresh && touched && !sure) { sure = true; draw("Saut non enregistré. Touche encore Retour pour l'abandonner."); if (!jump.object) leave(); }
    else leave();
  });
  if (!fresh) swiper = swipe();
  // Glisser vers la gauche montre le saut suivant, vers la droite le précédent. La page suit le doigt.
  function swipe() {
    const near = new Map(); // -1 et 1 : { jump, el }
    let from = null, side = 0, settle = null, timer = 0, slid = false, dx = 0, frame = 0;
    const move = (x, time = 0) => { track.style.transition = time ? `transform ${time}ms cubic-bezier(.22,.8,.3,1)` : "none"; track.style.transform = x ? `translate3d(${x}px,0,0)` : "none"; };
    const clear = () => { for (const { el } of near.values()) el.remove(); near.clear(); };
    // Dessine un voisin, s'il y en a un.
    function ready(way) {
      if (near.has(way)) return near.get(way);
      const all = [...data.jumps].sort((a, b) => a.number - b.number), next = all[all.findIndex(j => j.id === jump.id) + way];
      if (!next) return null;
      const el = pane(way), one = { jump: next, el };
      paint(el, next); near.set(way, one);
      return one;
    }
    // Un voisin à la fois, quand rien ne bouge.
    const later = () => { clearTimeout(timer); timer = setTimeout(() => { if (!box.isConnected || from || settle) return; ready(1); timer = setTimeout(() => { if (box.isConnected && !from && !settle) ready(-1); }, 40); }, 60); };
    function commit(way) {
      const { jump: next, el } = near.get(way), old = cur;
      near.delete(way); near.get(-way)?.el.remove(); near.delete(-way);
      // L'ancien saut devient le voisin d'en face, sans être redessiné.
      near.set(-way, { jump, el: old }); old.inert = true; old.style.left = `${-way * 100}%`; old.querySelector(".body").scrollTop = 0;
      cur = el; cur.inert = false; cur.style.left = ""; track.prepend(cur);
      jump = next; owner = `saut:${next.id}`; keep = null; sure = false;
      move(0); shade(); later();
    }
    box.addEventListener("pointerdown", event => {
      if (!event.isPrimary) { return; }
      settle?.(); slid = false;
      if (event.clientX > 16) from = { x: event.clientX, y: event.clientY, last: event.clientX, t: event.timeStamp, speed: 0, on: false };
    });
    box.addEventListener("pointermove", event => {
      if (!from || !event.isPrimary) return;
      const x = event.clientX - from.x, y = event.clientY - from.y;
      if (!from.on) {
        if (Math.abs(y) > 10 && Math.abs(y) > Math.abs(x)) { from = null; return; }
        if (Math.abs(x) < 8 || Math.abs(x) < Math.abs(y) * 1.2) return;
        from.on = slid = true; from.x = event.clientX; from.last = event.clientX; from.t = event.timeStamp; dx = 0;
        box.setPointerCapture(event.pointerId);
        return;
      }
      const dt = event.timeStamp - from.t;
      if (dt > 0) { from.speed = from.speed * 0.4 + (event.clientX - from.last) / dt * 0.6; from.last = event.clientX; from.t = event.timeStamp; }
      // Au bout de la liste, la page résiste.
      dx = event.clientX - from.x; side = dx < 0 ? 1 : -1;
      if (!ready(side)) dx *= 0.22;
      frame ||= requestAnimationFrame(() => { frame = 0; if (from?.on) move(dx); });
    });
    const lift = event => {
      if (!from || !event.isPrimary) return;
      const { on, speed, t } = from, v = event.timeStamp - t > 80 ? 0 : speed;
      from = null;
      if (!on) return;
      cancelAnimationFrame(frame); frame = 0;
      const width = box.clientWidth, way = side, go = event.type === "pointerup" && dx && near.has(way) && (Math.abs(v) > 0.3 ? v * -way > 0 : Math.abs(dx) > width * 0.35);
      const left = go ? width - Math.abs(dx) : Math.abs(dx), time = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : Math.round(Math.max(140, Math.min(300, left / Math.max(1.1, Math.abs(v)))));
      let wait = 0;
      settle = () => { clearTimeout(wait); settle = null; go ? commit(way) : move(0); if (!go) later(); };
      if (!time) return settle();
      move(go ? -way * width : 0, time);
      wait = setTimeout(() => settle?.(), time + 20);
    };
    box.addEventListener("pointerup", lift);
    box.addEventListener("pointercancel", lift);
    // Un glissement qui finit sur un bouton ne l'actionne pas.
    box.addEventListener("click", event => { if (slid && event.isTrusted) { slid = false; event.stopImmediatePropagation(); event.preventDefault(); } }, true);
    return { stale() { clear(); later(); } };
  }
  draw();
  if (fresh && jump.object) guide([FIELDS[at("place")], ...missing().filter(f => f.key !== "place")], tools);
  else cur.querySelector(".back").focus({ preventScroll: true });
}

// Copie de sauvegarde : un fichier que l'on range où l'on veut, et que l'on peut relire.
const TEXTS = ["place", "flight", "wing", "line", "path", "launch", "slider", "pitch", "gear", "extras", "opening", "landing", "suit", "friends", "incident", "notes"];
function read(raw) {
  const data = JSON.parse(raw), ids = new Set(), numbers = new Set();
  if (data?.app !== "basejump" || !Array.isArray(data.jumps)) throw new Error();
  const jumps = data.jumps.map((j, i) => {
    if (!Number.isInteger(j.number) || j.number < 1 || numbers.has(j.number) || !kinds.some(k => k.id === j.object)) throw new Error();
    numbers.add(j.number);
    const id = typeof j.id === "string" && /^[\w-]{1,60}$/.test(j.id) && !ids.has(j.id) ? j.id : `copie-${i}-${Date.now().toString(36)}`;
    ids.add(id);
    return { id, number: j.number, ...tidy(j) };
  });
  // Ne garde que des données connues et bien formées.
  function tidy(j) {
    const out = { object: j.object };
    if (/^\d{4}-\d\d-\d\d$/.test(j.date) && !Number.isNaN(Date.parse(j.date))) out.date = j.date;
    for (const k of TEXTS) if (typeof j[k] === "string") out[k] = j[k];
    for (const k of ["height", "time", "air", "distance", "drop", "speed", "openAt"]) if (Number.isFinite(j[k]) && j[k] >= 0) out[k] = j[k];
    const track = tidyTrack(j.track);
    if (track) out.track = track;
    if (Array.isArray(j.wind) && j.wind.length === 2 && j.wind.every(Number.isFinite)) out.wind = j.wind;
    return out;
  }
  // Une copie d'avant la partie Matériel ne l'efface pas.
  return { ...load(), version: 1, jumps, ...(Array.isArray(data.spots) && { spots: readSpots(data.spots, tidy) }), ...(Array.isArray(data.pins) && { pins: readPins(data.pins) }), ...(Array.isArray(data.items) && { items: readItems(data.items), kit: Number.isInteger(data.kit) ? data.kit : 1 }) };
}

// La clé GitHub, avec les deux choses à préparer avant.
function askKey(host, done) {
  const [, name] = REPO.split("/");
  const { box, end } = overlay(host, "edit cle", `<form><div class="top"><button type="button" data-cancel>Annuler</button><button type="submit">OK</button></div><h1>Activer la sauvegarde</h1>
    <ol><li><a href="https://github.com/new?name=${name}&visibility=private" target="_blank" rel="noopener">Crée le dépôt ${name}</a>, en privé.</li>
    <li><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Crée une clé</a> limitée à ce dépôt, avec le droit Contents en « Read and write ».</li>
    <li>Colle la clé ici. Elle reste sur ce téléphone.</li></ol>
    <input name="a" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…" aria-label="Clé GitHub"><p class="wrong" role="alert"></p></form>`);
  const form = box.querySelector("form"), wrong = box.querySelector(".wrong"), ok = box.querySelector("[type=submit]");
  box.querySelector("[data-cancel]").onclick = event => { event.stopPropagation(); end(); };
  form.onsubmit = async event => {
    event.preventDefault();
    const key = form.a.value.trim();
    if (!key) return void (wrong.textContent = "Colle ta clé d'abord.");
    ok.disabled = true; wrong.textContent = "Connexion…";
    const problem = await connect(key);
    if (!box.isConnected) return;
    ok.disabled = false;
    if (problem) wrong.textContent = problem; else { end(); done(); }
  };
}

const LAST = "basejump:copie", moment = iso => new Date(iso).toLocaleString("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
export function openSettings(host) {
  // `parcel` : photos et vidéos de la copie choisie. `full` : copie complète prête à ranger. `busy` : travail en cours.
  let waiting = null, sha = null, medias = "", sure = false, parcel = null, full = null, busy = "";
  const many = (n, one, more) => `${n} ${n > 1 ? more : one}`, mass = size => size < 1e9 ? `${Math.max(1, Math.round(size / 1e6))} Mo` : `${fr(Math.round(size / 1e8) / 10)} Go`;
  const online = m => {
    if (!m) return "";
    const all = (m.sent ?? 0) + (m.left ?? 0), lines = [];
    if (m.error) lines.push(m.error);
    else if (m.left) lines.push(`Photos et vidéos\u00a0: ${m.sent} sur ${all} en ligne, envoi en cours…`);
    else if (m.sent) lines.push(`Photos et vidéos\u00a0: ${m.sent > 1 ? `les ${m.sent} sont` : "1"} en ligne.`);
    if (m.heavy) lines.push(`${many(m.heavy, "vidéo dépasse 25 Mo et reste", "vidéos dépassent 25 Mo et restent")} hors ligne\u00a0: mets-${m.heavy > 1 ? "les" : "la"} dans une copie complète.`);
    return lines.map(l => `<p>${l}</p>`).join("");
  };
  const { box, end } = overlay(host, "copie", "");
  const s = n => `${n} saut${n > 1 ? "s" : ""}`;
  const draw = (message = "") => {
    const held = load().jumps.length, auto = state();
    let last = null; try { last = localStorage.getItem(LAST); } catch {}
    box.innerHTML = `<div class="top"><button type="button" class="back">${arrow}Accueil</button></div><h1>Réglages</h1>
      ${waiting ? `<p>Ton carnet actuel sera remplacé par cette copie.${parcel?.length ? ` Ses ${parcel.length > 1 ? `${parcel.length} photos et vidéos s'ajouteront` : "photo ou vidéo s'ajoutera"} à celles de l'app.` : ""}</p><button type="button" class="keep" data-yes>Remplacer mes ${s(held)} par les ${s(waiting.jumps.length)} de la copie</button><button type="button" class="keep line" data-no>Annuler</button>` : `
      <h2>Sauvegarde automatique</h2><p>${!auto ? "Après chaque changement, ton carnet part dans un dépôt GitHub privé, comme pour HÉRITAGE." : auto.error ? auto.error : auto.date ? `À jour, le ${moment(auto.date)}.` : "Premier envoi en cours…"}</p>${auto ? online(auto.medias) : ""}
      ${auto?.medias?.away ? `<button type="button" class="keep" data-fetch${busy ? " disabled" : ""}>Récupérer ${many(auto.medias.away, "photo ou vidéo", "photos et vidéos")}</button>` : ""}
      ${auto ? `<button type="button" class="keep${auto.ahead ? "" : " line"}" data-get>Récupérer la copie en ligne</button><button type="button" class="more quiet" data-off>${sure ? "Oui, désactiver" : "Désactiver"}</button>` : '<button type="button" class="keep" data-on>Activer</button>'}
      <h2>Copie sur l'iPhone</h2><p>${last ? `Dernière copie le ${moment(last)}.` : "Un fichier à ranger dans Fichiers ou iCloud Drive."}</p>
      <button type="button" class="keep line" data-out>Copie du carnet seul</button>${medias ? `<button type="button" class="keep${full ? "" : " line"}" data-full${busy ? " disabled" : ""}>${full ? `Ranger la copie complète, ${mass(full.size)}` : "Copie complète, avec photos et vidéos"}</button>` : ""}<label class="more quiet">Relire une copie<input type="file" accept=".json,.zip,application/json,application/zip"></label>
      <p class="weight">${medias ? `Dans l'app\u00a0: ${medias}. Garde quand même tes originaux dans Photos.` : ""}</p>`}
      <p class="wrong" role="alert">${message || busy}</p>`;
    box.querySelector("input")?.addEventListener("change", async event => {
      const [chosen] = event.target.files;
      try {
        parcel = null;
        if (/\.zip$/i.test(chosen.name)) {
          const files = await unzip(chosen), list = readInfos(JSON.parse(await files.get("medias.json").text()).medias).filter(m => files.has(m.file));
          waiting = read(await files.get("carnet.json").text()); parcel = list.map(m => [m, files.get(m.file)]);
        } else waiting = read(await chosen.text());
        sha = null; draw();
      } catch { waiting = parcel = null; draw("Ce fichier n'est pas une copie du carnet. Rien n'a changé."); }
    });
  };
  // Confie un fichier à l'iPhone : feuille de partage, sinon téléchargement.
  async function hand(file, words) {
    const done = message => { try { localStorage.setItem(LAST, new Date().toISOString()); } catch {} full = null; draw(message); };
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); done(words); } catch (error) { if (error.name !== "AbortError") draw("La copie n'a pas pu partir. Réessaie."); }
    } else {
      const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000); done("Copie téléchargée.");
    }
  }
  const count = () => allMedias().then(text => { if (box.isConnected && text !== medias) { medias = text; if (!waiting) draw(busy ? "" : box.querySelector(".wrong").textContent); } }, () => {});
  const live = () => { if (!box.isConnected) removeEventListener("basejump-sauvegarde", live); else if (!waiting && !sure && !busy) draw(box.querySelector(".wrong").textContent); };
  addEventListener("basejump-sauvegarde", live);
  box.addEventListener("click", async event => {
    const b = event.target.closest("button");
    if (!b) return;
    if ("on" in b.dataset) askKey(host, () => draw());
    else if ("off" in b.dataset) { if (sure) disconnect(); sure = !sure; draw(); }
    else if ("no" in b.dataset) { waiting = parcel = null; draw(); }
    else if ("fetch" in b.dataset) {
      const say = text => { busy = text; if (box.isConnected) draw(); };
      say("Récupération…");
      try { const n = await fetchMedias((i, all) => say(`Récupération ${i + 1} sur ${all}…`)); busy = ""; if (box.isConnected) draw(n > 1 ? `${n} photos et vidéos récupérées.` : "C'est récupéré."); }
      catch (error) { busy = ""; if (box.isConnected) draw(error.name === "QuotaExceededError" ? "Plus assez de place sur le téléphone." : error.status ? problem(error) : "La récupération s'est arrêtée. Réessaie, elle reprendra où elle en était."); }
      count();
    } else if ("full" in b.dataset) {
      if (full) return hand(full, "La copie complète est rangée.");
      busy = "Préparation…"; draw();
      try {
        const infos = await mediaInfos(), files = [], list = [];
        for (const m of infos) { const blob = await mediaFile(m.id); if (!blob) continue; const type = blob.type || (m.video ? "video/mp4" : "image/jpeg"), file = fileName(m, type); files.push([file, blob]); list.push({ id: m.id, owner: m.owner, added: m.added, size: blob.size, type, file }); }
        const text = data => new Blob([JSON.stringify(data, null, 1)], { type: "application/json" });
        const pack = await zip([["carnet.json", text({ app: "basejump", ...load() })], ["medias.json", text({ medias: list })], ...files], n => { busy = `Préparation ${Math.min(n, files.length)} sur ${files.length}…`; const say = box.querySelector(".wrong"); if (say) say.textContent = busy; });
        full = new File([pack], `BASE complet ${today()}.zip`, { type: "application/zip" }); busy = "";
        if (box.isConnected) draw("Elle est prête. Touche le bouton pour la ranger dans Fichiers.");
      } catch (error) { busy = ""; if (box.isConnected) draw(error.message === "trop lourd" ? "Plus de 4 Go : trop lourd pour un seul fichier." : "La copie n'a pas pu être préparée. Réessaie."); }
    }
    else if ("get" in b.dataset) {
      b.disabled = true;
      const copy = await fetchCopy();
      if (!box.isConnected) return;
      if (copy.error) return draw(copy.error);
      try { waiting = read(copy.text); sha = copy.sha; draw(); } catch { draw("La copie en ligne est illisible. Rien n'a changé."); }
    } else if ("out" in b.dataset) {
      const name = `BASE carnet ${today()}.json`, file = new File([JSON.stringify({ app: "basejump", ...load() }, null, 1)], name, { type: "application/json" });
      hand(file, "Copie prête.");
    } else if ("yes" in b.dataset) {
      try { save(waiting); } catch { return draw("Le téléphone n'a pas pu enregistrer. Rien n'a changé."); }
      if (sha) adopted(sha);
      const all = parcel ?? [];
      waiting = sha = parcel = null; full = null;
      let n = 0, lost = 0;
      for (const [m, blob] of all) { busy = `Carnet remplacé. Photos et vidéos ${++n} sur ${all.length}…`; if (box.isConnected) draw(); try { await putMedia(m, blob); } catch (error) { console.warn("Photo non remise", error); lost++; } }
      busy = ""; if (all.length) dispatchEvent(new Event("basejump-saved"));
      if (box.isConnected) draw(lost ? `Carnet remplacé, mais ${many(lost, "photo ou vidéo n'a pas pu revenir", "photos et vidéos n'ont pas pu revenir")}.` : all.length ? "Carnet, photos et vidéos remis en place." : "Carnet remplacé.");
      count();
    } else end();
  });
  draw();
  count();
  box.querySelector(".back").focus({ preventScroll: true });
}
