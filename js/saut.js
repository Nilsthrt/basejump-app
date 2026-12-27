// Fiche d'un saut : la grille du carnet papier. Toucher une case ouvre son champ.
import { kinds } from "./sections.js";
import { load, save } from "./store.js";
import { spots } from "./spots.js";
import { details } from "./details.js";

export const safe = text => String(text).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const plain = text => String(text ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const day = (iso, month = "short") => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month, year: "numeric", timeZone: "UTC" }).format(new Date(iso));
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const arrow = '<svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M10 2 2 10l8 8"/></svg>';
const num = text => { const n = parseFloat(String(text).replace(",", ".")); return Number.isFinite(n) && n >= 0 ? n : null; };
const fr = n => n.toLocaleString("fr-FR");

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

// Les cases, dans l'ordre du carnet. `w` : largeur sur 6 colonnes.
const FIELDS = [
  { key: "number", name: "Saut n°", w: 2, type: "number", show: j => j.number },
  { key: "date", name: "Date", w: 2, type: "date", show: j => j.date && day(j.date) },
  { key: "object", name: "Catégorie", w: 2, type: "kind", show: j => j.object && kinds.find(k => k.id === j.object).title },
  { key: "gear", name: "Matériel", w: 2, type: "text", hint: "#1", keep: true },
  { key: "extras", name: "Accessoires", w: 4, type: "text", hint: "Snatch 36", keep: true },
  { totals: true },
  { key: "height", name: "Hauteur", w: 1, type: "metres", show: j => j.height && `${fr(j.height)} m` },
  { key: "place", name: "Localisation", w: 6, type: "place", hint: "Spot de la carte ou autre lieu" },
  { key: "time", name: "Temps de chute", w: 2, type: "duration", show: j => j.time != null && duration(j.time) },
  { key: "wind", name: "Vent", w: 2, type: "wind", show: j => j.wind && wind(j.wind) },
  { key: "opening", name: "Ouverture", w: 2, type: "text", quick: ["Axée", "Décalée à gauche", "Décalée à droite", "180°"], hint: "Axée" },
  { key: "landing", name: "Posé", w: 2, type: "text", hint: "Lieu du posé" },
  { key: "suit", name: "Vêtement", w: 2, type: "text", hint: "Tenue portée", keep: true },
  { key: "friends", name: "Amis", w: 2, type: "text", many: true, hint: "Prénoms, séparés par des virgules" },
  { key: "notes", name: "Description", w: 6, type: "long", big: true },
];

// Totaux par type jusqu'à ce saut compris, comme dans le carnet.
function totals(jump, jumps) {
  const all = [...jumps.filter(j => j.id !== jump.id), jump].filter(j => j.number <= jump.number);
  return kinds.map(k => `<div class="cell total" style="--w:1"><span>${k.letter}</span><b>${all.filter(j => j.object === k.id).length}</b></div>`).join("");
}

function overlay(host, name, html) {
  const box = document.createElement("section");
  box.className = `fiche ${name}`;
  box.innerHTML = html;
  const before = [...host.children].filter(el => !el.inert), from = document.activeElement;
  for (const el of before) el.inert = true;
  host.append(box);
  return { box, end() { for (const el of before) el.inert = false; box.remove(); if (from?.isConnected) from.focus({ preventScroll: true }); } };
}

// Un champ en plein écran, saisie tout en haut : le clavier ne la recouvre jamais.
function edit(field, jump, jumps, host, done) {
  const value = jump[field.key];
  const control = {
    number: () => `<input name="a" type="text" inputmode="numeric" value="${value}">`,
    metres: () => `<label class="unit"><input name="a" type="text" inputmode="decimal" value="${value ?? ""}"><span>mètres</span></label><p>La paroi, avant le premier relief.</p>`,
    date: () => `<input name="a" type="date" value="${value ?? ""}">`,
    kind: () => `<div class="kinds">${kinds.map(k => `<button type="button" data-kind="${k.id}" aria-pressed="${k.id === value}">${k.title}</button>`).join("")}</div>`,
    duration: () => `<div class="pair"><label class="unit"><input name="a" type="text" inputmode="numeric" value="${value == null ? "" : Math.floor(value / 60) || ""}"><span>min</span></label><label class="unit"><input name="b" type="text" inputmode="decimal" value="${value == null ? "" : fr(Math.round((value % 60) * 10) / 10)}"><span>s</span></label></div>`,
    wind: () => `<div class="pair"><label class="unit"><span>de</span><input name="a" type="text" inputmode="decimal" value="${value?.[0] ?? ""}"></label><label class="unit"><span>à</span><input name="b" type="text" inputmode="decimal" value="${value?.[1] ?? ""}"><span>km/h</span></label></div>`,
    long: () => `<textarea name="a" maxlength="2000">${safe(value ?? "")}</textarea>`,
  }[field.type] ?? (() => `<input name="a" type="text" maxlength="120" autocomplete="off" enterkeyhint="done" placeholder="${field.hint ?? ""}" value="${safe(value ?? "")}">`);
  const { box, end } = overlay(host, "edit", `<form><div class="top"><button type="button" data-cancel>Annuler</button>${field.type === "kind" ? "" : '<button type="submit">OK</button>'}</div>
    <h1>${field.name}</h1>${control()}<p class="wrong" role="alert"></p><div class="quick"></div></form>`);
  const form = box.querySelector("form"), quick = box.querySelector(".quick"), wrong = box.querySelector(".wrong");
  const input = form.elements.a;
  input?.setAttribute("aria-label", field.name);
  if (form.elements.b) form.elements.b.setAttribute("aria-label", field.type === "wind" ? "Vent maximum" : "Secondes");
  const finish = change => { end(); done(change); };

  // Propositions : choix rapides, puis ce qui a déjà été écrit dans ce carnet.
  let offers = [];
  function suggest() {
    if (field.type !== "text" && field.type !== "place") return;
    const typed = field.many ? input.value.split(",").pop().trim() : input.value.trim();
    const used = [...jumps].sort((a, b) => b.number - a.number).map(j => j[field.key]).filter(Boolean).flatMap(v => field.many ? v.split(",").map(t => t.trim()) : [v]);
    const names = [...new Set([...(field.quick ?? []), ...used])].map(name => ({ name }));
    if (field.type === "place") names.push(...known.filter(k => !names.some(n => n.name === k.name)));
    const has = field.many ? input.value.split(",").map(t => plain(t).trim()) : [];
    const words = plain(typed).split(/[\s,'-]+/).filter(Boolean), same = plain(typed) === plain(value);
    offers = names.filter(n => !has.includes(plain(n.name)) && (same && field.type !== "place" || words.every(w => plain(n.name).split(/[\s,'-]+/).some(p => p.startsWith(w))))).slice(0, 6);
    quick.innerHTML = offers.map((o, i) => `<button type="button" data-offer="${i}">${safe(o.name)}</button>`).join("");
  }
  input?.addEventListener("input", () => { wrong.textContent = ""; suggest(); });
  suggest();

  box.addEventListener("click", event => {
    const b = event.target.closest("button");
    if (!b) return;
    if ("cancel" in b.dataset) end();
    else if (b.dataset.kind) finish({ object: b.dataset.kind });
    else if (b.dataset.offer) {
      const offer = offers[b.dataset.offer];
      if (field.type === "place") {
        const spot = known.find(k => k.name === offer.name);
        finish(spot ? { place: spot.name, object: spot.object, height: spot.height ?? undefined } : { place: offer.name });
      } else if (field.many) {
        input.value = [...input.value.split(",").slice(0, -1).map(t => t.trim()), offer.name].join(", ") + ", ";
        input.focus(); suggest();
      } else { input.value = offer.name; finish({ [field.key]: offer.name }); }
    }
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    const a = input.value.trim(), b = form.elements.b?.value.trim() ?? "";
    const stop = text => { wrong.textContent = text; };
    if (field.type === "number") {
      if (!/^[1-9]\d{0,5}$/.test(a)) return stop("Entre un numéro, à partir de 1.");
      if (jumps.some(j => j.id !== jump.id && j.number === Number(a))) return stop(`Le saut ${a} existe déjà.`);
      return finish({ number: Number(a) });
    }
    if (field.type === "metres") {
      if (a && !num(a)) return stop("Entre une hauteur en mètres.");
      return finish({ height: a ? num(a) : undefined });
    }
    if (field.type === "duration") {
      if ((a && num(a) === null) || (b && num(b) === null)) return stop("Entre des chiffres seulement.");
      return finish({ time: a || b ? (num(a) ?? 0) * 60 + (num(b) ?? 0) : undefined });
    }
    if (field.type === "wind") {
      if ((a && num(a) === null) || (b && num(b) === null)) return stop("Entre des chiffres seulement.");
      const list = [a, b].filter(Boolean).map(num).sort((x, y) => x - y);
      return finish({ wind: list.length ? [list[0], list.at(-1)] : undefined });
    }
    const text = field.many ? a.split(",").map(t => t.trim()).filter(Boolean).join(", ") : a;
    finish({ [field.key]: text || undefined });
  });
  if (field.type !== "date") (input ?? box.querySelector("button")).focus({ preventScroll: true });
}

// `id` absent : nouveau saut, gardé seulement après « Enregistrer ».
export function openJump(id, host, { object, close } = {}) {
  const data = load(), fresh = !id;
  const latest = data.jumps.reduce((a, j) => !a || j.number > a.number ? j : a, null);
  let jump = fresh
    ? { id: `saut-${Date.now().toString(36)}`, number: (latest?.number ?? 0) + 1, date: today(), object,
        ...Object.fromEntries(FIELDS.filter(f => f.keep && latest?.[f.key]).map(f => [f.key, latest[f.key]])) }
    : data.jumps.find(j => j.id === id);
  let changed = false, touched = false, sure = false;
  const { box, end } = overlay(host, "saut", "");

  function store(next) {
    const now = load(), at = now.jumps.findIndex(j => j.id === jump.id);
    if (!next) now.jumps.splice(at, 1); else if (at < 0) now.jumps.push(next); else now.jumps[at] = next;
    try { save(now); } catch { return false; }
    data.jumps = now.jumps;
    return changed = true;
  }
  function draw(message = "") {
    const cells = FIELDS.map((f, i) => {
      if (f.totals) return totals(jump, data.jumps);
      const text = f.show ? f.show(jump) : jump[f.key];
      return `<button type="button" class="cell${f.big ? " big" : ""}" style="--w:${f.w}" data-field="${i}"><span>${f.name}</span><b>${text || text === 0 ? safe(text) : ""}</b></button>`;
    }).join("");
    box.innerHTML = `<div class="top"><button type="button" class="back">${arrow}Retour</button>${fresh ? "" : `<button type="button" class="drop" data-delete>${sure ? "Oui, supprimer" : "Supprimer"}</button>`}</div>
      <h1>Saut ${jump.number}</h1><div class="grid">${cells}</div>
      <p class="wrong" role="alert">${message}</p>${fresh ? '<button type="button" class="keep" data-save>Enregistrer le saut</button>' : ""}`;
  }
  const leave = () => { end(); close?.(changed); };
  box.addEventListener("click", event => {
    const b = event.target.closest("button");
    if (!b) return;
    if (b.dataset.field) {
      sure = false;
      const key = b.dataset.field;
      edit(FIELDS[key], jump, data.jumps, host, change => {
        const next = { ...jump, ...change };
        for (const k in next) if (next[k] === undefined) delete next[k];
        const ok = fresh || store(next);
        if (ok) { jump = next; touched = true; }
        draw(ok ? "" : "Le téléphone n'a pas pu enregistrer.");
        box.querySelector(`[data-field="${key}"]`)?.focus({ preventScroll: true });
      });
    } else if ("save" in b.dataset) {
      if (!jump.object) return draw("Choisis d'abord la catégorie.");
      store(jump) ? leave() : draw("Le téléphone n'a pas pu enregistrer.");
    } else if ("delete" in b.dataset) {
      if (!sure) { sure = true; draw(`Le saut ${jump.number} sera effacé pour de bon.`); }
      else store(null) ? leave() : draw("Le téléphone n'a pas pu enregistrer.");
    } else if (fresh && touched && !sure) { sure = true; draw("Saut non enregistré. Touche encore Retour pour l'abandonner."); }
    else leave();
  });
  draw();
  box.querySelector(".back").focus({ preventScroll: true });
}

// Copie de sauvegarde : un fichier que l'on range où l'on veut, et que l'on peut relire.
const TEXTS = ["place", "gear", "extras", "opening", "landing", "suit", "friends", "notes"];
function read(raw) {
  const data = JSON.parse(raw), ids = new Set(), numbers = new Set();
  if (data?.app !== "basejump" || !Array.isArray(data.jumps)) throw new Error();
  const jumps = data.jumps.map((j, i) => {
    if (!Number.isInteger(j.number) || j.number < 1 || numbers.has(j.number) || !kinds.some(k => k.id === j.object)) throw new Error();
    numbers.add(j.number);
    const id = typeof j.id === "string" && /^[\w-]{1,60}$/.test(j.id) && !ids.has(j.id) ? j.id : `copie-${i}-${Date.now().toString(36)}`;
    ids.add(id);
    const out = { id, number: j.number, object: j.object };
    if (/^\d{4}-\d\d-\d\d$/.test(j.date) && !Number.isNaN(Date.parse(j.date))) out.date = j.date;
    for (const k of TEXTS) if (typeof j[k] === "string") out[k] = j[k];
    for (const k of ["height", "time"]) if (Number.isFinite(j[k]) && j[k] >= 0) out[k] = j[k];
    if (Array.isArray(j.wind) && j.wind.length === 2 && j.wind.every(Number.isFinite)) out.wind = j.wind;
    return out;
  });
  return { version: 1, jumps };
}

export function openBackup(host, close) {
  let changed = false, waiting = null;
  const { box, end } = overlay(host, "copie", "");
  const s = n => `${n} saut${n > 1 ? "s" : ""}`;
  const draw = (message = "") => {
    const count = load().jumps.length;
    box.innerHTML = `<div class="top"><button type="button" class="back">${arrow}Sauts</button></div><h1>Copie du carnet</h1>
      <p>Tes ${s(count)} sont gardés sur ce téléphone seulement. Une copie permet de les retrouver si tu changes de téléphone ou supprimes l'app.</p>
      <button type="button" class="keep" data-out>Sauvegarder une copie</button>
      ${waiting ? `<button type="button" class="keep line" data-yes>Remplacer mes ${s(count)} par les ${s(waiting.jumps.length)} de la copie</button>` : '<label class="keep line">Relire une copie<input type="file" accept=".json,application/json"></label>'}
      <p class="wrong" role="alert">${message}</p>`;
    box.querySelector("input")?.addEventListener("change", async event => {
      try { waiting = read(await event.target.files[0].text()); draw("Ton carnet actuel sera remplacé."); }
      catch { waiting = null; draw("Ce fichier n'est pas une copie du carnet. Rien n'a changé."); }
    });
  };
  box.addEventListener("click", async event => {
    const b = event.target.closest("button");
    if (!b) return;
    if ("out" in b.dataset) {
      const name = `BASE carnet ${today()}.json`, file = new File([JSON.stringify({ app: "basejump", ...load() }, null, 1)], name, { type: "application/json" });
      if (navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file] }); draw("Copie prête."); } catch (error) { if (error.name !== "AbortError") draw("La copie n'a pas pu partir. Réessaie."); }
      } else {
        const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = name; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000); draw("Copie téléchargée.");
      }
    } else if ("yes" in b.dataset) {
      try { save(waiting); waiting = null; changed = true; draw("Carnet remplacé."); } catch { draw("Le téléphone n'a pas pu enregistrer. Rien n'a changé."); }
    } else { end(); close?.(changed); }
  });
  draw();
  box.querySelector(".back").focus({ preventScroll: true });
}
