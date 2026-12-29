// Le matériel : équipements avec leur voile, leur harnais et leurs pitchs (extracteurs), tenues, accessoires.
// Un saut garde le nom écrit, comme sur le carnet papier ; le lien se fait par ce nom.
import { load, save } from "./store.js";
import { views, miniArt } from "./dessins.js";
import { stage } from "./trois.js";
import { openMarket, tagIcon } from "./occasion.js";
import { COLORS, safe, plain, day, arrow, fr, refused, overlay, guide, modify, shown } from "./champs.js";

const NAME = { key: "name", name: "Nom", type: "text" };
const OWN = [{ key: "bought", name: "Depuis le", title: "Tu l'as depuis le", type: "date" }, { key: "notes", name: "Notes", type: "long" }];

// `slot` : la donnée du saut où ce matériel est noté.
const TYPES = {
  rig: { title: "Équipement", plural: "Équipements", slot: "gear", fields: [
    { ...NAME, title: "Nom de l'équipement", hint: "Le nom de ton pack" },
    { key: "canopy", name: "Voile", title: "Nom de la voile", type: "text", hint: "Marque et modèle", part: 0 },
    { key: "size", name: "Taille voile", title: "Taille de la voile", type: "size", unit: "pi²", part: 0 },
    { key: "container", name: "Harnais", title: "Nom du harnais", type: "text", hint: "Marque et modèle", part: 1 },
    { key: "fit", name: "Taille harnais", title: "Taille du harnais", type: "text", hint: "Taille du harnais", part: 1 },
    { key: "colors", name: "Couleurs", title: "Tes couleurs", type: "colors", show: i => i.colors.map(c => COLORS[c][0]).join(", ") }, ...OWN] },
  pilot: { title: "Pitch", plural: "Pitchs", slot: "pitch", fields: [
    { key: "size", name: "Taille", title: "Taille du pitch", type: "size", unit: "pouces" },
    { key: "colors", name: "Couleurs", title: "Couleurs du pitch", type: "colors", show: i => i.colors.map(c => COLORS[c][0]).join(", ") },
    { ...NAME, title: "Nom ou modèle", hint: "Seulement si tu veux" }, ...OWN] },
  suit: { title: "Tenue", plural: "Tenues", slot: "suit", fields: [{ ...NAME, hint: "Aura 5" }, ...OWN] },
  other: { title: "Accessoire", plural: "Accessoires", slot: "extras", fields: [{ ...NAME, hint: "Casque, caméra…" }, ...OWN] },
};

const items = () => load().items ?? [];
export const label = i => i.type === "rig" ? i.name || `#${i.number}` : i.type === "pilot" ? !i.size ? i.name ?? "" : `${i.name || "Pitch"} ${fr(i.size)}` : i.name ?? "";
// Un pitch noté dans les accessoires, comme avant, compte aussi.
const slots = type => type === "pilot" ? ["pitch", "extras"] : [TYPES[type].slot];
const words = (jump, slot) => String(jump[slot] ?? "").split(slot === "extras" ? "," : /$^/).map(t => plain(t).trim());
const withAny = (type, names) => load().jumps.filter(j => slots(type).some(s => words(j, s).some(w => names.includes(w)))).sort((a, b) => a.number - b.number);
const used = item => withAny(item.type, [plain(label(item))]);
// Une voile ou un harnais monté sur plusieurs équipements additionne leurs sauts.
const usedPart = (item, key) => item[key] ? withAny("rig", items().filter(i => i.type === "rig" && plain(i[key]) === plain(item[key])).map(i => plain(label(i)))) : used(item);
// « 36 » tapé dans un saut devient le nom du pitch de cette taille.
export const asPitch = text => {
  const size = parseFloat(text.replace(",", "."));
  if (!/^\d+([.,]\d+)?( ?(pouces|"))?$/.test(text)) return text;
  const some = items().filter(i => i.type === "pilot" && i.size === size);
  return some.length === 1 ? label(some[0]) : `Pitch ${fr(size)}`;
};

// Pour la fiche d'un saut : ce qu'elle propose.
export const offers = (...types) => items().filter(i => types.includes(i.type) && label(i)).map(i => ({ name: label(i), about: i.type === "rig" ? "" : (i.colors ?? []).map(c => COLORS[c][0]).join(", ") })).sort((a, b) => a.name.localeCompare(b.name, "fr", { numeric: true }));

const TEXTS = ["name", "canopy", "container", "fit", "notes"];
export function readItems(list) {
  const ids = new Set(), labels = new Set(), out = [];
  for (const [n, i] of list.entries()) {
    if (!Object.hasOwn(TYPES, i?.type)) throw new Error();
    const item = { id: typeof i.id === "string" && /^[\w-]{1,60}$/.test(i.id) && !ids.has(i.id) ? i.id : `copie-m${n}-${Date.now().toString(36)}`, type: i.type };
    if (i.type === "rig") { if (!Number.isInteger(i.number) || i.number < 1) throw new Error(); item.number = i.number; }
    for (const k of TEXTS) if (typeof i[k] === "string") item[k] = i[k];
    if (Number.isFinite(i.size) && i.size > 0) item.size = i.size;
    if (Array.isArray(i.colors)) { const c = i.colors.filter(c => Object.hasOwn(COLORS, c)).slice(0, 2); if (c.length) item.colors = c; }
    if (i.type === "rig" && i.art === "allt") item.art = i.art;
    if (/^\d{4}-\d\d-\d\d$/.test(i.bought) && !Number.isNaN(Date.parse(i.bought))) item.bought = i.bought;
    const key = `${item.type} ${plain(label(item))}`;
    if (!label(item) || labels.has(key)) throw new Error();
    ids.add(item.id); labels.add(key); out.push(item);
  }
  return out;
}

// --- Dessins, tous dans un cadre de 200 par 170.
const n1 = n => Math.round(n * 10) / 10;
function canopy(colors = []) {
  const [a, b = a] = (colors ?? []).map(c => COLORS[c][1]), at = (deg, r) => { const t = deg * Math.PI / 180; return [n1(100 + r * 1.12 * Math.sin(t)), n1(112 - r * Math.cos(t))]; };
  const step = 112 / 7, edges = Array.from({ length: 8 }, (_, i) => -56 + i * step);
  let cells = "", lines = "";
  for (let i = 0; i < 7; i++) {
    const [l, r] = [edges[i], edges[i + 1]], mid = (l + r) / 2, [p, q, s, t] = [at(l, 72), at(r, 72), at(r, 96), at(l, 96)], top = at(mid, 106), low = at(mid, 77);
    cells += `<path style="fill:${(i % 2 ? b : a) ?? "var(--hills)"}" d="M${p}Q${low} ${q}L${s}Q${top} ${t}z"/>`;
  }
  for (const e of edges) lines += `M${at(e, 72)}L${e < 0 ? 95 : 105} 133`;
  return `<path class="lines" d="${lines}"/><g class="cells">${cells}</g><g class="solid"><circle cx="100" cy="131" r="5.5"/><path d="M95 137h10l2 14-2 16h-4l-1-13-1 13h-4l-2-16zM95 139l-5-12 3-1 6 11zM105 139l5-12-3-1-6 11z"/></g>`;
}
const pilot = ([c = "bleu"] = []) => `<path class="cells" style="fill:${COLORS[c][1]}" d="M48 74Q52 24 100 22 148 24 152 74 126 84 100 84 74 84 48 74z"/><path class="lines" d="M74 80Q76 44 100 22M126 80Q124 44 100 22M48 74 100 124M74 80 100 124M126 80 100 124M152 74 100 124M100 84V124"/><path class="cord" d="M100 124C84 138 116 146 100 162"/><circle class="solid" cx="100" cy="21" r="6"/>`;
const suit = `<g class="solid"><circle cx="100" cy="30" r="13"/></g><path class="cells" style="fill:var(--signal)" d="M90 44H110L180 74 176 86 124 104 146 156 134 164 100 124 66 164 54 156 76 104 24 86 20 74z"/><path class="solid" d="M91 44h18l5 40-14 42-14-42z"/>`;
const helmet = `<path class="cells" style="fill:var(--signal)" d="M40 98Q38 34 102 32 162 34 162 92L160 104H104L96 132H58Q42 122 40 98z"/><path class="solid" d="M104 66H161Q164 86 160 104H104L98 96V72z"/><path class="lines" d="M58 132Q70 112 74 88"/>`;
const camera = `<path class="solid" d="M66 42h24v10H66z"/><rect class="cells" x="42" y="52" width="116" height="78" rx="12"/><circle class="solid" cx="116" cy="90" r="27"/><circle class="lens" cx="116" cy="90" r="12"/><path class="solid" d="M56 66h26v14H56z"/>`;
const link = `<path class="ring" d="M78 40Q100 18 124 34 140 46 136 66L124 122Q118 144 96 140 72 134 74 112z"/><path class="lines" d="M78 60 70 104"/>`;
// Un accessoire est dessiné d'après son nom : casque, caméra, ou un simple mousqueton.
const gadget = name => /casque|helmet/.test(plain(name)) ? helmet : /gopro|cam|insta|sony/.test(plain(name)) ? camera : link;
const picture = ({ box, art }, name) => `<svg class="${name}" viewBox="${box}" aria-hidden="true">${art}</svg>`;
const drawing = (item, name = "gear-art") => miniArt(item) ? picture(miniArt(item), name) : `<svg class="${name}" viewBox="0 0 200 170" aria-hidden="true">${{ rig: () => canopy(item.colors), pilot: () => pilot(item.colors), suit: () => suit, other: () => gadget(item.name) }[item.type]()}</svg>`;

// Pour les annonces d'occasion : les dessins d'un matériel, ce que l'app sait de lui, et ce que l'on possède.
export function portraits(kind, colors = [], art, name, title) {
  if (kind === "pilot") return [["Pitch", `<svg class="${name}" viewBox="0 0 200 170" aria-hidden="true">${pilot(colors.length ? colors : undefined)}</svg>`]];
  if (kind === "other") return [["Photo", `<svg class="${name}" viewBox="0 0 200 170" aria-hidden="true">${gadget(title)}</svg>`]];
  const all = views({ art, colors }, canopy(colors)), sail = all.filter(([t]) => ["Voile", "Dessus"].includes(t)), pack = all.filter(v => !sail.includes(v));
  return (kind === "set" ? all : kind === "canopy" ? sail : pack).map(([t, v]) => [t, picture(v, name)]);
}
export function history(id, kind) {
  const item = items().find(i => i.id === id);
  if (!item) return null;
  const jumps = kind === "canopy" || kind === "container" ? usedPart(item, kind) : used(item);
  return { count: jumps.length, last: jumps.filter(j => j.date).map(j => j.date).sort().at(-1), incidents: jumps.filter(j => j.incident).length };
}
export const ownGear = () => items().filter(label).map(i => ({ ...i, name: label(i) }));

const times = n => n ? `${n} saut${n > 1 ? "s" : ""}` : "Aucun saut";

export function gearScreen(root) {
  const page = root.closest(".page"), add = document.createElement("button");
  add.type = "button"; add.className = "add"; add.textContent = "+"; add.setAttribute("aria-label", "Ajouter du matériel");
  add.onclick = () => openItem(null, page, show);
  // Une petite étiquette mène au matériel d'occasion.
  const tag = document.createElement("button");
  tag.type = "button"; tag.className = "trash market-tag"; tag.innerHTML = tagIcon; tag.setAttribute("aria-label", "Matériel d'occasion");
  tag.onclick = () => openMarket(page);
  page.querySelector(".back").after(tag, add);
  function show() {
    // Les pitchs se voient dans l'équipement, pas à part.
    const all = items().filter(i => i.type !== "pilot"), top = root.querySelector(".gears")?.scrollTop ?? 0;
    root.innerHTML = all.length
      ? `<div class="gears">${Object.entries(TYPES).map(([type, t]) => {
          const some = all.filter(i => i.type === type).sort((a, b) => type === "rig" ? a.number - b.number : label(a).localeCompare(label(b), "fr", { numeric: true }));
          return some.length ? `<h2>${some.length > 1 ? t.plural : t.title}</h2>${some.map(i => `<button type="button" data-item="${i.id}">${drawing(i, "mini")}<b>${safe(label(i))}${type === "rig" && (i.canopy || i.container) ? `<small>${safe([i.canopy, i.container].filter(Boolean).join(", "))}</small>` : ""}</b><span>${times(used(i).length)}</span></button>`).join("")}` : "";
        }).join("")}</div>`
      : `<div class="none-yet">${drawing({ type: "rig", colors: ["orange", "jaune"] })}<p>Ajoute ton premier équipement. L'app comptera les sauts faits avec.</p><button type="button" class="keep" data-first>Ajouter un équipement</button></div>`;
    if (all.length) root.querySelector(".gears").scrollTop = top;
  }
  root.addEventListener("click", event => {
    const b = event.target.closest("button");
    if (b?.dataset.item) openItem(b.dataset.item, page, show);
    else if (b && "first" in b.dataset) openItem(null, page, show, "rig");
  });
  show();
}

// Une note entière, à lire seulement : elle se change par « Modifier ».
function readNote(item, host) {
  const { box, end } = overlay(host, "lecture", `<div class="top"><button type="button" class="back">${arrow}Retour</button></div><h1>${safe(label(item))}</h1><p>${safe(item.notes)}</p>`);
  box.querySelector(".back").onclick = event => { event.stopPropagation(); end(); };
  box.querySelector(".back").focus({ preventScroll: true });
}

// `id` absent : nouveau matériel, gardé seulement après « Enregistrer ».
// `direct` : ouvre tout de suite la liste à modifier, sans passer par sa page.
function openItem(id, host, close, type, direct) {
  const fresh = !id;
  let item = fresh ? null : items().find(i => i.id === id), touched = false, sure = false, changed = false, view = 0, model, picked = null;
  const { box, end } = overlay(host, "item", "");
  const same = () => items().filter(i => i.type === item.type);
  const taken = next => items().some(i => i.id !== next.id && i.type === next.type && plain(label(i)) === plain(label(next)));
  // Un nom vide ou déjà pris est refusé pendant la saisie. Un pitch se reconnaît d'abord à sa taille.
  const clash = change => taken({ ...item, ...change }) ? `${label({ ...item, ...change })} existe déjà.` : "";
  const check = { name: text => !text && item.type !== "pilot" ? "Donne-lui un nom." : clash({ name: text }), size: n => item.type !== "pilot" ? "" : !n ? "Entre sa taille en pouces." : clash({ size: n }) };
  // Un dessin fait pour lui a déjà ses couleurs.
  const fields = () => TYPES[item.type].fields.filter(f => !(item.art && f.key === "colors")).map(f => check[f.key] ? { ...f, check: check[f.key] } : f);

  function store(next) {
    const now = load(), list = now.items ??= [], at = list.findIndex(i => i.id === item.id);
    if (!next) list.splice(at, 1);
    else if (at < 0) list.push(next);
    else {
      // Renommé : les sauts déjà notés avec suivent.
      const old = plain(label(item)), fin = label(next);
      if (label(item) !== fin) for (const j of [...now.jumps, ...(now.spots ?? [])]) for (const slot of slots(item.type)) if (words(j, slot).includes(old))
        j[slot] = slot === "extras" ? j[slot].split(",").map(t => plain(t).trim() === old ? fin : t.trim()).join(", ") : fin;
      list[at] = next;
    }
    try { save(now); } catch { return false; }
    return changed = true;
  }
  function apply(change) {
    const next = { ...item, ...change };
    for (const k in next) if (next[k] === undefined) delete next[k];
    if (!fresh && !store(next)) return false;
    item = next; sure = false;
    return touched = true;
  }
  const tools = { item: () => item, list: same, host, apply, done: message => draw(message) };
  function start(kind) {
    item = { id: `mat-${Date.now().toString(36)}`, type: kind };
    if (kind === "rig") item.number = Math.max(0, ...same().map(i => i.number)) + 1;
    if (kind === "pilot") item.colors = ["bleu"];
    draw();
    // Quitter dès la première question : rien n'est gardé.
    guide(fields(), { ...tools, quit: () => { item = null; touched = sure = false; type ? leave() : draw(); } });
  }
  // En volume si le téléphone le permet ; une seule scène, gardée d'un affichage à l'autre.
  function solid() {
    if (model === undefined) {
      model = stage("Matériel en volume, à faire tourner du doigt");
      model?.canvas.addEventListener("touched", () => { box.querySelector(".hint")?.remove(); model.known = true; });
    }
    return model;
  }
  function draw(message = "") {
    const head = `<div class="top"><button type="button" class="back">${arrow}Retour</button>${item ? '<button type="button" data-modify>Modifier</button>' : ""}</div>`;
    if (!item) {
      box.innerHTML = `${head}<h1>Qu'est-ce que tu ajoutes ?</h1><div class="choice">${Object.entries(TYPES).filter(([key]) => key !== "pilot").map(([key, t]) => `<button type="button" data-pick="${key}"><b>${t.title}</b>${drawing({ type: key, name: "casque", colors: ["orange", "jaune"] })}</button>`).join("")}</div>`;
      return;
    }
    const rig = item.type === "rig", turns = (rig || item.type === "pilot") && solid();
    const tabs = turns ? ["Voile", "Harnais", "Pitch"] : views(item, canopy(item.colors)).map(v => v[0]);
    // L'onglet Pitch montre tous les pitchs, communs à tous les équipements.
    const pitches = rig && tabs[view] === "Pitch" ? items().filter(i => i.type === "pilot").sort((a, b) => (a.size ?? 0) - (b.size ?? 0)) : null;
    const shownPitch = pitches?.find(i => i.id === picked) ?? pitches?.[0], part = rig ? Math.min(view, 1) : null;
    const all = fields().filter(f => part === null || f.part === undefined ? part !== 1 || f.part === 1 : f.part === part).filter(f => f.key !== "number");
    const main = rig ? part ? "container" : "canopy" : "name";
    const jumps = rig ? usedPart(item, main) : used(item), last = jumps.filter(j => j.date).map(j => j.date).sort().at(-1);
    const facts = all.filter(f => ![main, "name", "colors", "notes"].includes(f.key)).map(f => {
      const value = shown(f, item);
      return value && `<div><b>${value}</b><span>${f.name}</span></div>`;
    }).join("");
    const title = rig ? `<h1${item[main] ? "" : ' class="void"'}>${item[main] ? safe(item[main]) : part ? "Harnais sans nom" : "Voile sans nom"}</h1>`
      : `<h1>${safe(label(item) || TYPES[item.type].title)}</h1>${item.type === "pilot" ? "" : `<p class="soft">${TYPES[item.type].title}</p>`}`;
    const sheet = pitches ? `<div class="pitches">${pitches.map(i => `<div><button type="button" data-pitch="${i.id}" aria-pressed="${i === shownPitch}"><b>${safe(label(i))}</b><span>${times(used(i).length)}</span></button></div>${i === shownPitch && i.notes ? `<button type="button" class="about" data-note="${i.id}">${safe(i.notes)}</button>` : ""}`).join("")}</div>
      <button type="button" class="${pitches.length ? "more" : "keep"}" data-new>${pitches.length ? "Ajouter un pitch" : "Ajouter mon premier pitch"}</button>`
      : `${title}${fresh ? "" : `<div class="chiffres"><div><b>${jumps.length}</b><span>${jumps.length > 1 ? "Sauts" : "Saut"}</span></div>${last ? `<div><b>${day(last)}</b><span>Dernier saut</span></div>` : ""}</div>`}
      ${facts && `<div class="details">${facts}</div>`}
      ${item.notes && part !== 1 ? `<button type="button" class="story" data-note="${item.id}"><span>${safe(item.notes)}</span></button>` : ""}`;
    box.innerHTML = `${pitches && !shownPitch ? head.replace(" data-modify", " hidden data-modify") : head}${rig ? `<p class="pack">${safe(label(item))}</p>` : ""}<div class="stage">${turns ? model.known ? "" : '<p class="hint">Fais tourner, pince pour zoomer</p>' : rig ? picture(views(item, canopy(item.colors))[view][1], "gear-art") : drawing(item)}</div>
      ${rig ? `<div class="sides" role="group" aria-label="Partie">${tabs.map((word, i) => `<button type="button" data-view="${i}" aria-pressed="${i === view}">${word}</button>`).join("")}</div>` : ""}
      ${sheet}<p class="wrong" role="alert">${message}</p>${fresh ? '<button type="button" class="keep" data-save>Enregistrer</button>' : ""}`;
    if (turns) {
      box.querySelector(".stage").prepend(model.canvas);
      pitches ? model.show("pitch", shownPitch ?? { colors: ["bleu"] }) : model.show(rig ? view ? "harnais" : "voile" : "pitch", item);
    }
    shownId = shownPitch?.id;
  }
  let shownId; // le pitch à l'écran : c'est lui que « Modifier » ouvre
  const leave = () => { model?.end(); end(); if (changed) close?.(); };
  box.addEventListener("click", event => {
    const b = event.target.closest("button");
    if (!b) return;
    if (b.dataset.view) { view = Number(b.dataset.view); draw(); }
    else if (b.dataset.pitch) { picked = b.dataset.pitch; draw(); }
    else if (b.dataset.note) readNote(items().find(i => i.id === b.dataset.note) ?? item, host);
    else if ("new" in b.dataset) openItem(null, host, () => { changed = true; draw(); }, "pilot");
    else if (b.dataset.pick) start(b.dataset.pick);
    else if ("modify" in b.dataset) shownId ? openItem(shownId, host, () => { changed = true; draw(); }, null, true) : change();
    else if ("save" in b.dataset) !label(item) ? draw(item.type === "pilot" ? "Entre sa taille." : "Donne-lui un nom.") : taken(item) ? draw(`${safe(label(item))} existe déjà.`) : store(item) ? leave() : draw(refused);
    else if (fresh && item && touched && !sure) { sure = true; draw("Pas encore enregistré. Touche encore Retour pour l'abandonner."); }
    else leave();
  });
  function change(more) {
    modify(fields(), { ...tools, ...more, remove: fresh ? null : {
      ask: "Supprimer ce matériel", sure: `Effacer ${safe(label(item))}, sans toucher aux sauts`, run: () => store(null) && (leave(), true) } });
  }
  if (direct) return change({ title: () => safe(label(item)), done: leave });
  type ? start(type) : draw();
  if (!type) box.querySelector(".back").focus({ preventScroll: true });
}
