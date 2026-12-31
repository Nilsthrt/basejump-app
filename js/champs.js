// Saisie partagée par les sauts et le matériel : un champ, une suite de champs, ou tout en liste.
import { objects, kinds } from "./sections.js";

export const safe = text => String(text).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const plain = text => String(text ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const day = (iso, month = "short") => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month, year: "numeric", timeZone: "UTC" }).format(new Date(iso));
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
export const arrow = '<svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M10 2 2 10l8 8"/></svg>';
const num = text => { const n = parseFloat(String(text).replace(",", ".")); return Number.isFinite(n) && n >= 0 ? n : null; };
export const pencil = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.2-4.8L16.6 3.8l3.6 3.6L8.8 18.8zM14 6.4l3.6 3.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
export const fr = n => n.toLocaleString("fr-FR");

export const COLORS = {
  noir: ["Noir", "#241a24"], blanc: ["Blanc", "#fbf6ec"], gris: ["Gris", "#8f8a90"], rouge: ["Rouge", "#c22f2a"], orange: ["Orange", "#f4633a"],
  jaune: ["Jaune", "#f3b52f"], vert: ["Vert", "#4d8a4b"], bleu: ["Bleu", "#2c6aa8"], violet: ["Violet", "#6c3b8c"], rose: ["Rose", "#e27a9c"],
};
// La couleur de la barre d'état. Depuis iOS 26, une app de l'écran d'accueil ignore theme-color : elle prend
// la couleur de la page, et ne la relit que si une couche apparaît tout en haut. On en pose une, un instant.
const bar = () => document.querySelector('meta[name="theme-color"]');
export const tinted = () => bar().content;
let strip = null;
export function tint(color) {
  bar().content = color;
  strip?.remove();
  const mine = strip = document.createElement("div");
  strip.className = "strip"; strip.style.backgroundColor = color;
  document.body.append(strip);
  // Deux images suffisent à l'iPhone ; plus longtemps, on la verrait.
  requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => { mine.remove(); if (strip === mine) strip = null; })));
}
const target = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4" stroke="currentColor" stroke-width="2"/></svg>';
export const refused = "Le téléphone n'a pas pu enregistrer.";

export function overlay(host, name, html) {
  const box = document.createElement("section");
  box.className = `fiche ${name}`;
  box.innerHTML = html;
  const before = [...host.children].filter(el => !el.inert), from = document.activeElement;
  for (const el of before) el.inert = true;
  host.append(box);
  return { box, end() { for (const el of before) el.inert = false; box.remove(); if (from?.isConnected) from.focus({ preventScroll: true }); } };
}

// Un champ en plein écran, saisie tout en haut : le clavier ne la recouvre jamais.
// Position du téléphone, seulement quand on la demande. Rend { lat, lon, off } ou un message.
export const locate = () => new Promise(done => {
  if (!navigator.geolocation) return done("Position indisponible sur ce téléphone.");
  navigator.geolocation.getCurrentPosition(p => done({ lat: p.coords.latitude, lon: p.coords.longitude, off: Math.round(p.coords.accuracy) }),
    error => done(error.code === 1 ? "Position refusée. Autorise-la dans les réglages de l'iPhone, ou écris le lieu." : "Position introuvable ici. Écris le lieu, tu le placeras sur la carte."),
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
});
export const metres = m => m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${fr(Math.round(m / 100) / 10)} km`;
const PRECISE = 200; // au-delà, la position aide à chercher mais ne place pas un spot

export function edit(field, jump, jumps, host, done, guide) {
  const value = jump[field.key];
  const control = {
    number: () => `<input name="a" type="text" inputmode="numeric" value="${value}">`,
    metres: () => `<label class="unit"><input name="a" type="text" inputmode="decimal" value="${value ?? ""}"><span>mètres</span></label><p>La paroi, avant le premier relief.</p>`,
    size: () => `<label class="unit"><input name="a" type="text" inputmode="decimal" value="${value ?? ""}"><span>${field.unit}</span></label>${field.note ? `<p>${field.note}</p>` : ""}`,
    colors: () => `<div class="colors">${Object.entries(COLORS).map(([id, [name, hex]]) => `<button type="button" data-color="${id}" aria-pressed="${(value ?? []).includes(id)}"><i style="background:${hex}"></i>${name}</button>`).join("")}</div><p>Une ou deux couleurs.</p>`,
    date: () => `<input name="a" type="date" value="${value ?? ""}">`,
    kind: () => `<div class="kinds">${objects.map(k => `<button type="button" data-kind="${k.id}" aria-pressed="${k.id === value}">${k.title}</button>`).join("")}</div>`,
    track: () => `<div class="trace">${value ? field.draw(value) : ""}</div><p role="status">${value ? "" : "Le fichier GPX de ta montre, ou le CSV de ton FlySight. Il remplit les chiffres du vol tout seul."}</p><label class="file"><span>${value ? "Changer de fichier" : "Choisir un fichier"}</span><input type="file"></label>${value ? '<button type="button" class="more" data-untrack>Retirer la trace</button>' : ""}`,
    yesno: () => `<div class="kinds">${field.of.map(o => `<button type="button" data-choice="${o}">${o}</button>`).join("")}</div>`,
    choice: () => `<div class="kinds">${field.of.map(o => `<button type="button" data-choice="${o}" aria-pressed="${o === value}">${o}</button>`).join("")}</div>`,
    duration: () => `<div class="pair"><label class="unit"><input name="a" type="text" inputmode="numeric" value="${value == null ? "" : Math.floor(value / 60) || ""}"><span>min</span></label><label class="unit"><input name="b" type="text" inputmode="decimal" value="${value == null ? "" : fr(Math.round((value % 60) * 10) / 10)}"><span>s</span></label></div>`,
    wind: () => `<div class="pair"><label class="unit"><span>de</span><input name="a" type="text" inputmode="decimal" value="${value?.[0] ?? ""}"></label><label class="unit"><span>à</span><input name="b" type="text" inputmode="decimal" value="${value?.[1] ?? ""}"><span>km/h</span></label></div>`,
    long: () => `<textarea name="a" maxlength="2000" placeholder="${field.hint ?? ""}">${safe(value ?? "")}</textarea>`,
  }[field.type] ?? (() => `<input name="a" type="text" maxlength="${field.max ?? 120}" autocomplete="off" enterkeyhint="done" placeholder="${field.hint ?? ""}" value="${safe(value ?? "")}">`);
  const { box, end } = overlay(host, "edit", `<form><div class="top">${guide ? `<button type="button" class="back" data-prev>${arrow}Retour</button>` : '<button type="button" data-cancel>Annuler</button>'}${guide && guide.at < guide.of ? '<button type="button" class="stop" data-stop>Terminer</button>' : ""}${["kind", "yesno"].includes(field.type) ? "" : `<button type="submit">${guide && guide.at < guide.of ? "Suivant" : "OK"}</button>`}</div>${guide ? `<div class="steps" role="img" aria-label="Étape ${guide.at} sur ${guide.of}">${Array.from({ length: guide.of }, (_, i) => `<i${i < guide.at ? ' class="on"' : ""}></i>`).join("")}</div>` : ""}
    <h1>${field.title ?? field.name}</h1>${control()}${field.type === "place" ? '<div class="gps"><button type="button" data-gps aria-pressed="false">' + target + '<span>Utiliser ma position</span></button><p role="status"></p></div>' : ""}<p class="wrong" role="alert"></p><div class="quick"></div></form>`);
  const form = box.querySelector("form"), quick = box.querySelector(".quick"), wrong = box.querySelector(".wrong");
  const input = form.elements.a;
  input?.setAttribute("aria-label", field.name);
  if (form.elements.b) form.elements.b.setAttribute("aria-label", field.type === "wind" ? "Vent maximum" : "Secondes");
  if (field.type === "track" && value) field.mount(box, value);
  let read = {}; // ce que le fichier choisi a donné
  const file = box.querySelector(".file input");
  if (file) file.onchange = async () => {
    const [chosen] = file.files, say = box.querySelector("[role=status]");
    if (!chosen) return;
    wrong.textContent = ""; say.textContent = "Lecture…";
    try {
      if (chosen.size > 60e6) throw new Error("Ce fichier est trop lourd.");
      const { date, ...found } = field.read(await chosen.text());
      read = found;
      box.querySelector(".trace").innerHTML = field.draw(found.track); field.mount(box, found.track);
      say.textContent = field.say(found); box.querySelector(".file span").textContent = "Changer de fichier";
    } catch (error) { say.textContent = ""; wrong.textContent = error.message; }
    file.value = "";
  };
  let stop = false, picked = field.type === "colors" ? [...(value ?? [])] : [];
  const finish = change => { end(); done(change, stop); };
  // La position part avec le lieu choisi : elle placera ce spot sur la carte s'il est nouveau.
  const found = () => here && here.off <= PRECISE ? { at: { lat: here.lat, lon: here.lon } } : {};
  async function gps(button) {
    const say = box.querySelector(".gps p"), on = !here;
    here = null;
    if (on) {
      button.disabled = true; say.textContent = "Recherche de ta position…";
      const p = await locate();
      if (!box.isConnected) return;
      button.disabled = false;
      if (typeof p === "string") say.textContent = p;
      else {
        here = p;
        const close = field.near?.(p, jump.object).length;
        say.textContent = p.off > PRECISE ? `Position trop vague, à ${metres(p.off)} près : elle ne placera pas le spot sur la carte.` : `Position trouvée, à ${metres(p.off)} près. ${close ? "Choisis un spot proche, ou écris un nom : un nouveau spot sera placé ici." : "Écris le nom du spot, il sera placé ici."}`;
      }
    } else say.textContent = "";
    button.setAttribute("aria-pressed", Boolean(here));
    button.querySelector("span").textContent = here ? "Ne pas utiliser ma position" : "Utiliser ma position";
    suggest();
  }

  // Le lieu : rien tant qu'il n'a rien tapé, sauf les spots tout près s'il a donné sa position.
  // Puis ses spots d'abord, créés ou déjà sautés, avant ceux de la carte ; et la catégorie choisie avant les autres.
  function places() {
    const typed = input.value.trim(), words = plain(typed).split(/[\s,'-]+/).filter(Boolean), out = [];
    const mine = [...field.quick?.() ?? [], ...[...jumps].sort((a, b) => b.number - a.number).filter(j => j.place).map(j => ({ name: j.place, object: j.object }))];
    const add = (list, own) => { for (const o of list) if (!out.some(n => plain(n.name) === plain(o.name))) out.push({ ...o, own }); };
    add(mine, true); add(field.known, false);
    whole = out.some(n => plain(n.name) === plain(typed));
    const near = here && field.near ? field.near(here, jump.object) : [];
    if (!words.length || plain(typed) === plain(value ?? "")) return near;
    const fits = n => words.every(w => plain(`${n.name} ${n.about ?? ""}`).split(/[\s,'-]+/).some(p => p.startsWith(w)));
    const score = n => (n.own ? 0 : 4) + (!jump.object || n.object === jump.object ? 0 : 2) + (plain(n.name).startsWith(plain(typed)) ? 0 : 1);
    return [...near.filter(fits), ...out.filter(n => fits(n) && !near.some(q => q.name === n.name)).sort((a, b) => score(a) - score(b))];
  }
  // Propositions : choix rapides, puis ce qui a déjà été écrit dans ce carnet.
  let offers = [], whole = false, here = null;
  function suggest() {
    const show = list => { offers = list.slice(0, 6); quick.innerHTML = offers.map((o, i) => `<button type="button" data-offer="${i}">${safe(o.name)}${o.about || o.own ? `<span>${safe([o.about, o.own && "Mon spot"].filter(Boolean).join(" · "))}</span>` : ""}</button>`).join(""); };
    if (field.type === "place") return show(places());
    if (field.type !== "text") return;
    const typed = field.many ? input.value.split(",").pop().trim() : input.value.trim();
    const used = [...jumps].sort((a, b) => b.number - a.number).map(j => j[field.key]).filter(Boolean).flatMap(v => field.many ? v.split(",").map(t => t.trim()) : [v]);
    // Un choix rapide est un texte, ou { name, about } pour ajouter une précision.
    const ready = (typeof field.quick === "function" ? field.quick() : field.quick ?? []).map(q => q.name ? q : { name: q });
    const names = [...ready, ...[...new Set(used)].filter(u => !ready.some(q => q.name === u) && !field.never?.test(u)).map(name => ({ name }))];
    whole = names.some(n => plain(n.name) === plain(typed));
    const has = field.many ? input.value.split(",").map(t => plain(t).trim()) : [];
    const words = plain(typed).split(/[\s,'-]+/).filter(Boolean), same = plain(typed) === plain(value);
    show(names.filter(n => !has.includes(plain(n.name)) && (same || words.every(w => plain(`${n.name} ${n.about ?? ""}`).split(/[\s,'-]+/).some(p => p.startsWith(w))))));
  }
  input?.addEventListener("input", () => { wrong.textContent = ""; suggest(); });
  suggest();

  box.addEventListener("click", event => {
    const b = event.target.closest("button");
    if (!b) return;
    if ("cancel" in b.dataset) end();
    else if ("gps" in b.dataset) gps(b);
    else if ("prev" in b.dataset) { event.stopPropagation(); end(); guide.back(); }
    else if ("stop" in b.dataset) { stop = true; form.requestSubmit(); }
    else if ("untrack" in b.dataset) finish({ [field.key]: undefined });
    else if (b.dataset.kind) finish({ object: b.dataset.kind });
    // Toucher le choix déjà fait l'enlève ; pas à pas, il le confirme.
    else if (b.dataset.choice) finish({ [field.key]: b.dataset.choice === value && !guide ? undefined : b.dataset.choice });
    else if (b.dataset.color) {
      // Deux au plus : la troisième remplace la plus ancienne.
      b.setAttribute("aria-pressed", !picked.includes(b.dataset.color));
      picked = picked.includes(b.dataset.color) ? picked.filter(c => c !== b.dataset.color) : [...picked, b.dataset.color].slice(-2);
      for (const c of box.querySelectorAll("[data-color]")) c.setAttribute("aria-pressed", picked.includes(c.dataset.color));
    }
    else if (b.dataset.offer) {
      const offer = offers[b.dataset.offer];
      if (field.type === "place") {
        const spot = field.known.find(k => k.name === offer.name);
        finish({ ...(spot ? { place: spot.name, object: spot.object, height: spot.height ?? undefined } : { place: offer.name }), ...found() });
      } else if (field.many) {
        // Un mot entamé est remplacé, un nom complet est gardé.
        const said = input.value.split(",").map(t => t.trim()).filter(Boolean);
        if (said.length && !whole && !/,\s*$/.test(input.value)) said.pop();
        input.value = [...said, offer.name].join(", ") + ", ";
        input.focus(); suggest();
      } else { input.value = offer.name; finish({ [field.key]: offer.name }); }
    }
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (field.type === "colors") return finish({ [field.key]: picked.length ? picked : undefined });
    if (field.type === "track") return finish(read);
    if (!input) return finish({});
    const a = input.value.trim(), b = form.elements.b?.value.trim() ?? "";
    const refuse = text => { stop = false; wrong.textContent = text; };
    if (field.type === "number") {
      if (!/^[1-9]\d{0,5}$/.test(a)) return refuse("Entre un numéro, à partir de 1.");
      if (jumps.some(j => j.id !== jump.id && j.number === Number(a))) return refuse(`${field.one ?? "Le saut "}${a} existe déjà.`);
      return finish({ number: Number(a) });
    }
    if (field.type === "metres") {
      if (a && !num(a)) return refuse("Entre une hauteur en mètres.");
      return finish({ height: a ? num(a) : undefined });
    }
    if (field.type === "size") {
      if (a && !num(a)) return refuse("Entre un nombre.");
      const bad = field.check?.(a ? num(a) : undefined);
      if (bad) return refuse(bad);
      return finish({ [field.key]: a ? num(a) : undefined });
    }
    if (field.type === "duration") {
      if ((a && num(a) === null) || (b && num(b) === null)) return refuse("Entre des chiffres seulement.");
      return finish({ [field.key]: a || b ? (num(a) ?? 0) * 60 + (num(b) ?? 0) : undefined });
    }
    if (field.type === "wind") {
      if ((a && num(a) === null) || (b && num(b) === null)) return refuse("Entre des chiffres seulement.");
      const list = [a, b].filter(Boolean).map(num).sort((x, y) => x - y);
      return finish({ wind: list.length ? [list[0], list.at(-1)] : undefined });
    }
    const spot = field.type === "place" && a !== value && field.known.find(k => plain(k.name) === plain(a));
    if (spot) return finish({ place: spot.name, object: spot.object, height: spot.height ?? undefined, ...found() });
    const text = field.many ? a.split(",").map(t => t.trim()).filter(Boolean).join(", ") : a;
    const wrongText = field.check?.(text, jump);
    if (wrongText) return refuse(wrongText);
    finish({ [field.key]: (field.tidy ? field.tidy(text) : text) || undefined, ...found() });
  });
  if (field.type !== "date") input?.focus({ preventScroll: true });
}

// Saisie pas à pas : un champ par écran, « Suivant » passe ce qu'on ne sait pas.
// `item()` rend l'objet à jour, `list()` ceux du même genre, `apply(change)` garde la réponse.
// `ready()` vrai après le lieu : ce spot existe déjà, on ouvre directement sa fiche.
// Retour revient à la question d'avant ; à la première, `quit` abandonne la création.
export function guide(fields, { item, list, host, apply, done, ready, lead = 0, quit = () => done("") }) {
  const past = [];
  const step = n => edit(fields[n], item(), list(), host, (change, stop) => {
    const ok = apply(change);
    // Un spot connu remplit la suite : chaque question reste posée, avec sa réponse déjà là, à garder ou à changer.
    let next = n + 1;
    // La catégorie, elle, vient avec le lieu.
    while (fields[next]?.type === "kind" && item()[fields[next].key] != null || fields[next]?.fits && !fields[next].fits(item())) next++;
    if (ok && fields[n].key === "place" && ready?.()) return done("");
    if (ok && !stop && next < fields.length) { past.push(n); step(next); } else done(ok ? "" : refused);
  }, { at: n + 1 + lead, of: fields.length + lead, back: () => past.length ? step(past.pop()) : quit() });
  if (fields.length) step(0);
}

export const shown = (field, item) => {
  const value = item[field.key];
  if (value == null) return "";
  if (field.show) return field.show(item);
  return field.type === "kind" ? kinds.find(k => k.id === value).title : field.type === "date" ? day(value) : field.type === "size" ? `${fr(value)}<small>${field.unit}</small>` : safe(value);
};

// Tout en liste, pour corriger ou supprimer. `remove` absent : rien à supprimer encore.
export function modify(fields, { item, list, host, apply, done, remove, foot, title = () => "Modifier" }) {
  const { box, end } = overlay(host, "modif", "");
  let sure = false;
  const rows = (message = "") => {
    const top = box.querySelector(".rows")?.scrollTop ?? 0;
    box.innerHTML = `<div class="top"><h1>${title()}</h1><button type="button" data-ok>OK</button></div><div class="rows">${fields.map((f, i) => f.fits && !f.fits(item()) ? "" : f.type === "check" ? `<button type="button" class="tick" data-field="${i}" aria-pressed="${item()[f.key] === f.yes}"><span>${f.name}</span><i></i></button>` :
      `<button type="button" data-field="${i}"><span>${f.name}</span><b>${shown(f, item()) || "+"}</b></button>`).join("")}${remove ? `<button type="button" class="drop" data-delete>${sure ? remove.sure : remove.ask}</button>` : ""}</div>${foot ? "<div data-foot></div>" : ""}<p class="wrong" role="alert">${message}</p>`;
    box.querySelector(".rows").scrollTop = top;
    foot?.(box.querySelector("[data-foot]"));
  };
  box.addEventListener("click", event => {
    const b = event.target.closest("button");
    if (!b) return;
    const field = fields[b.dataset.field];
    if (field?.type === "check") { sure = false; rows(apply({ [field.key]: item()[field.key] === field.yes ? undefined : field.yes }) ? "" : refused); }
    else if (field) edit(field, item(), list(), host, change => { sure = false; rows(apply(change) ? "" : refused); });
    else if ("delete" in b.dataset) {
      if (remove.now) { end(); done(""); remove.now(); }
      else if (!sure) { sure = true; rows(); }
      else { end(); remove.run() || done(refused); }
    } else { end(); done(""); }
  });
  rows();
  box.querySelector("[data-ok]").focus({ preventScroll: true });
}
