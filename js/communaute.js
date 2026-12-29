// Les spots partagés. VERSION D'ESSAI : aucun serveur, rien ne quitte le téléphone, et les spots
// et avis des autres sont inventés. Jamais de faux avis sur un vrai site : quelqu'un pourrait s'y fier.
import { kinds } from "./sections.js";
import { overlay, edit, safe, arrow, fr, refused } from "./champs.js";
import { spotOwner } from "./messpots.js";

const KEY = "basejump:partage";
const LEVELS = ["Premiers sauts", "Intermédiaire", "Confirmé", "Expert"];
const TIMES = ["Moins de 30 min", "30 min à 1 h", "1 h et plus"];
const GROUPS = [
  { key: "access", title: "Accès", of: [...TIMES, "Sentier facile", "Corde utile", "Bateau"], like: "Parking à 10 min" },
  { key: "gear", title: "Matériel et départ", of: ["PCA", "Static line", "Extracteur à la main", "Extracteur rangé", "Glisseur bas", "Glisseur haut"], like: "Pitch 44" },
  { key: "watch", title: "À surveiller", of: ["Vent rabattant", "Posé étroit", "Câbles", "Rivière", "Relief proche"], like: "Bétail au posé" },
];
const SHOWS = { point: "Point exact", zone: "Zone de 2 km", name: "Nom seulement" };
const TRIAL = "Version d'essai : rien n'est envoyé.";

const note = (who, date, level, access, gear, watch, text = "") => ({ who, date, level, access, gear, watch, text });
const EXAMPLES = [
  { id: "ex-pont", name: "Pont exemple", letter: "S", height: 120, lat: 46.9, lon: 1.8, show: "zone", all: [
    note("Sauteur A", "2026-09", "Confirmé", ["Moins de 30 min", "Corde utile"], ["PCA", "Glisseur bas"], ["Vent rabattant", "Câbles"], "Posé rive gauche. Reconnaître à pied avant."),
    note("Sauteur B", "2026-06", "Confirmé", ["Moins de 30 min"], ["PCA", "Glisseur bas"], ["Vent rabattant"], "Vent dans le dos l'après-midi, mieux le matin."),
    note("Sauteur C", "2026-05", "Intermédiaire", ["Sentier facile"], ["PCA", "Glisseur bas"], ["Câbles"]),
    note("Sauteur D", "2025-10", "Confirmé", ["Moins de 30 min", "Corde utile"], ["Static line", "Glisseur bas"], ["Vent rabattant", "Câbles"], "La barrière glisse quand il a plu."),
    note("Sauteur E", "2025-08", "Confirmé", ["Sentier facile"], ["PCA", "Glisseur bas"], ["Rivière"]),
    note("Sauteur F", "2025-07", "Intermédiaire", [], ["PCA", "Glisseur bas"], ["Vent rabattant"])] },
  { id: "ex-falaise", name: "Falaise exemple", letter: "E", height: 310, lat: 44.2, lon: -0.8, show: "zone", all: [
    note("Sauteur G", "2026-08", "Expert", ["1 h et plus", "Corde utile"], ["Extracteur à la main", "Glisseur haut"], ["Relief proche"], "Vire visible du départ, à regarder avant de s'équiper."),
    note("Sauteur B", "2026-07", "Confirmé", ["1 h et plus"], ["Extracteur à la main", "Glisseur haut"], ["Relief proche", "Posé étroit"]),
    note("Sauteur H", "2025-09", "Expert", ["1 h et plus"], ["Extracteur rangé", "Glisseur haut"], ["Relief proche"], "Sentier mal marqué sur la fin.")] },
  { id: "ex-antenne", name: "Antenne exemple", letter: "A", height: 150, lat: 48.9, lon: 4.2, show: "zone", all: [
    note("Sauteur C", "2026-04", "Expert", ["Moins de 30 min"], ["PCA", "Glisseur bas"], ["Câbles"], "Haubans des deux côtés."),
    note("Sauteur I", "2025-11", "Expert", ["Moins de 30 min"], ["Static line", "Glisseur bas"], ["Câbles"])] },
  { id: "ex-immeuble", name: "Immeuble exemple", letter: "B", height: 95, show: "name", all: [
    note("Sauteur D", "2026-03", "Expert", [], ["PCA", "Glisseur bas"], ["Posé étroit", "Câbles"], "Position gardée secrète par celui qui l'a partagé.")] },
];

function read() {
  try { return { spots: {}, notes: {}, hidden: [], told: [], ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; }
  catch { return { spots: {}, notes: {}, hidden: [], told: [] }; }
}
const write = change => { try { const data = read(); change(data); localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; } };
const month = () => new Date().toISOString().slice(0, 7);
export const when = iso => new Intl.DateTimeFormat("fr-FR", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}-01`));

export const shareOf = q => read().spots[spotOwner(q.name)];
export const shareText = q => { const s = shareOf(q); return s ? `Partagé : ${SHOWS[s.show].toLowerCase()}` : "Partager ce spot"; };
export function moveShare(from, to) { if (read().spots[from]) write(d => { d.spots[to] ??= d.spots[from]; delete d.spots[from]; }); }

// La zone est une case d'une grille : son centre ne dit pas où est le spot, et le point exact n'est jamais donné.
function blur({ lat, lon }) {
  const a = (Math.floor(lat / 0.02) + 0.5) * 0.02, step = 0.02 / Math.cos(a * Math.PI / 180);
  return { lat: a, lon: (Math.floor(lon / step) + 0.5) * step };
}
const heightOf = q => q.presets?.find(p => p.height)?.height ?? q.jumps?.find(j => j.height)?.height ?? q.site?.height;

// Les spots partagés : les exemples, puis ceux de Nils. `list` : ses spots.
export function sharedPlaces(list) {
  const data = read(), keep = notes => notes.filter(n => !data.hidden.includes(n.who));
  // Un spot effacé n'est plus partagé, même s'il est recréé plus tard.
  const gone = Object.keys(data.spots).filter(k => !list.some(q => spotOwner(q.name) === k));
  if (gone.length) write(d => { for (const k of gone) delete d.spots[k]; });
  const mine = list.filter(q => data.spots[spotOwner(q.name)]).map(q => {
    const s = data.spots[spotOwner(q.name)], at = q.lat == null || s.show === "name" ? {} : s.show === "zone" ? blur(q) : { lat: q.lat, lon: q.lon };
    return { id: spotOwner(q.name), name: q.name, letter: q.letter, height: heightOf(q), show: at.lat == null ? "name" : s.show, ...at, own: q, all: [{ ...s, who: s.who || "Anonyme", me: true }], jumps: [] };
  });
  return [...EXAMPLES.map(e => ({ ...e, jumps: [], all: [...(data.notes[e.id] ? [{ ...data.notes[e.id], who: data.notes[e.id].who || "Anonyme", me: true }] : []), ...keep(e.all)] })), ...mine].map(q => ({ ...q, notes: q.all.length }));
}

export const pill = (text, on, data) => `<button type="button" ${data} aria-pressed="${on}">${safe(text)}</button>`;
const kindOf = q => kinds.find(k => k.letter === q.letter)?.title ?? "";
// Une page qui se redessine sans perdre sa place.
// `name` : une classe en plus. `after` : ce qui se branche après chaque dessin.
export function sheetPage(host, draw, click, name = "", after) {
  const { box, end } = overlay(host, `commu ${name}`, ""), paint = () => {
    const top = box.querySelector(".flow")?.scrollTop ?? 0;
    box.innerHTML = draw(); box.querySelector(".flow").scrollTop = top; after?.(box);
  };
  box.addEventListener("click", event => { const b = event.target.closest("button"); if (b) click(b.dataset, { end, paint }); });
  paint();
  return { end, paint };
}
export const top = (back, action = "", line = "") => `<div class="top"><button type="button" class="back" data-back="1">${arrow}${back}</button>${action ? `<button type="button" class="${line ? "" : "go"}" data-next="1">${action}</button>` : ""}</div>`;

// Signer : le nom est demandé une fois, puis proposé.
const signer = d => `<h2>Signer</h2><div class="pills">${pill("Sans mon nom", !d.who, 'data-sign="no"')}${read().who ? pill(read().who, Boolean(d.who), 'data-sign="yes"') : ""}${pill(read().who ? "Changer" : "+ Mon nom", false, 'data-sign="new"')}</div>`;
function sign(data, d, host, paint) {
  if (data.sign === "no") d.who = "";
  else if (data.sign === "yes") d.who = read().who;
  else return edit({ key: "who", name: "Nom", title: "Ton nom ou surnom", type: "text", max: 30 }, { who: read().who }, [], host, ({ who }) => { write(x => { x.who = who ?? ""; }); d.who = who ?? ""; paint(); });
  paint();
}

// Première page : garder pour soi, ou partager, et jusqu'où.
export function shareSpot(host, q, close) {
  const old = shareOf(q), preset = q.presets?.[0], placed = q.lat != null;
  const d = structuredClone(old) ?? { show: placed ? "zone" : "name", who: "", access: [], gear: [preset?.launch, preset?.slider, preset?.pitch].filter(Boolean), watch: [], text: "" };
  if (!placed) d.show = "name";
  let open = Boolean(old), wrong = "";
  sheetPage(host, () => `${top("Retour", open ? "Suivant" : "OK")}<div class="flow"><h1>Partager ce spot ?</h1><p class="soft">${safe(q.name)}. Tu peux changer d'avis à tout moment.</p>
    <button type="button" class="way" data-way="no" aria-pressed="${!open}"><b>Le garder pour moi</b><span>Personne d'autre ne le voit.</span></button>
    <button type="button" class="way" data-way="yes" aria-pressed="${open}"><b>Avec la communauté</b><span>Tous ceux qui ont l'app.</span></button>
    ${open ? `<h2>Où le montrer sur la carte ?</h2><div class="pills">${Object.entries(SHOWS).filter(([k]) => placed || k === "name").map(([k, t]) => pill(t, d.show === k, `data-show="${k}"`)).join("")}</div>
    <p class="soft">${!placed ? "Place-le d'abord sur ta carte pour montrer aussi sa position." : { point: "Tout le monde verra l'endroit précis.", zone: "Une zone évite de griller un spot fragile.", name: "Seulement dans la liste, sans position." }[d.show]}</p>
    ${signer(d)}<p class="soft">Partagés : le nom du spot, sa catégorie, sa hauteur et tes conseils. Jamais tes sauts, tes photos ni tes notes.</p>` : ""}<p class="wrong" role="alert">${wrong}</p><p class="soft trial">${TRIAL}</p></div>`,
  (data, page) => {
    if (data.back) return page.end();
    if (data.way) { open = data.way === "yes"; page.paint(); }
    else if (data.show) { d.show = data.show; page.paint(); }
    else if (data.sign) sign(data, d, host, page.paint);
    else if (data.next && !open) {
      if (old && !write(x => { delete x.spots[spotOwner(q.name)]; })) { wrong = refused; return page.paint(); }
      page.end(); close(Boolean(old));
    } else if (data.next) advise(host, d, () => {
      if (!write(x => { x.spots[spotOwner(q.name)] = { ...d, date: month() }; })) return false;
      page.end(); close(true); return true;
    });
  });
}

// Les conseils : on touche ce qui convient, ou on ajoute le sien. `sent` rend faux si rien n'a pu être gardé.
function advise(host, d, sent, signed = true) {
  const extra = Object.fromEntries(GROUPS.map(g => [g.key, d[g.key].filter(t => !g.of.includes(t))]));
  let wrong = "";
  sheetPage(host, () => `${top("Retour", "Publier")}<div class="flow"><h1>Tes conseils</h1><p class="soft">Touche ce qui convient, ou ajoute le tien. Seulement ce que tu as vérifié toi-même.</p>
    <h2>Niveau conseillé</h2><div class="pills">${LEVELS.map(l => pill(l, d.level === l, `data-level="${l}"`)).join("")}</div>
    ${GROUPS.map(g => `<h2>${g.title}</h2><div class="pills">${[...g.of, ...extra[g.key]].map(t => pill(t, d[g.key].includes(t), `data-group="${g.key}" data-tag="${safe(t)}"`)).join("")}<button type="button" class="plus" data-add="${g.key}">+ Ajouter</button></div><p class="like">Exemple à ajouter : ${g.like}</p>`).join("")}
    <h2>Commentaire</h2><button type="button" class="words" data-text="1">${d.text ? safe(d.text) : "<span>Exemple : vent dans le dos l'après-midi, mieux le matin.</span>"}</button>
    ${signed ? "" : signer(d)}<p class="wrong" role="alert">${wrong}</p><p class="soft trial">${TRIAL}</p></div>`,
  (data, page) => {
    if (data.back) return page.end();
    if (data.next) { if (sent()) page.end(); else { wrong = refused; page.paint(); } return; }
    if (data.sign) return sign(data, d, host, page.paint);
    if (data.level) d.level = d.level === data.level ? undefined : data.level;
    else if (data.tag) {
      const has = d[data.group].includes(data.tag);
      // Un seul temps de marche à la fois.
      d[data.group] = has ? d[data.group].filter(t => t !== data.tag) : [...d[data.group].filter(t => !(TIMES.includes(data.tag) && TIMES.includes(t))), data.tag];
    } else if (data.add) return edit({ key: "tag", name: GROUPS.find(g => g.key === data.add).title, type: "text", max: 30, hint: `Exemple : ${GROUPS.find(g => g.key === data.add).like}` }, {}, [], host, ({ tag }) => {
      if (!tag) return;
      const g = GROUPS.find(o => o.key === data.add), same = [...g.of, ...extra[g.key]].find(t => t.toLowerCase() === tag.toLowerCase()) ?? tag;
      if (!g.of.includes(same) && !extra[g.key].includes(same)) extra[g.key].push(same);
      if (!d[g.key].includes(same)) d[g.key] = [...d[g.key], same];
      page.paint();
    });
    else if (data.text) return edit({ key: "text", name: "Commentaire", type: "long", hint: "Exemple : vent dans le dos l'après-midi, mieux le matin." }, d, [], host, ({ text }) => { d.text = text ?? ""; page.paint(); });
    page.paint();
  });
}

// Ce que voient les autres. `find()` rend le spot à jour, ou rien s'il n'est plus partagé.
export function openShared(host, find, close) {
  let changed = false;
  const draw = () => {
    const q = find(), all = [...q.all].sort((a, b) => b.date.localeCompare(a.date)), mine = q.all.some(n => n.me), said = LEVELS.map(l => [l, all.filter(n => n.level === l).length]).filter(([, n]) => n);
    const tags = new Map();
    for (const n of all) for (const g of GROUPS) for (const t of n[g.key]) tags.set(t, (tags.get(t) ?? 0) + 1);
    const words = all.filter(n => n.text);
    return `${top("Spots", q.own ? "Modifier" : "Signaler", "line")}<div class="flow"><h1>${safe(q.name)}</h1><p class="soft">${kindOf(q)}${q.height ? `, ${fr(q.height)} m` : ""}, ${SHOWS[q.show].toLowerCase()}. ${all.length ? `${all.length} avis, dernier en ${when(all[0].date)}.` : "Aucun avis."}${q.own ? "" : " Spot inventé, pour l'exemple."}</p>
      <p class="alert">Avis de sauteurs, pas une validation. Vérifie sur place : la hauteur, le vent et l'autorisation.</p>
      ${said.length ? `<h2>Niveau conseillé</h2>${said.map(([l, n]) => `<p class="level"><b>${l}</b><i style="--v:${n / all.length * 100}%"></i><span>${n}</span></p>`).join("")}` : ""}
      ${tags.size ? `<h2>Ce qui revient le plus</h2><ul class="pills">${[...tags].sort((a, b) => b[1] - a[1]).map(([t, n]) => `<li${n > 1 && n > all.length / 2 ? ' class="on"' : ""}>${safe(t)}<small>${n}</small></li>`).join("")}</ul>` : ""}
      ${words.length ? `<h2>Commentaires</h2>${words.map(n => `<div class="word"><p><span>${safe(n.who)}${n.me ? " (toi)" : ""}</span><span>${when(n.date)}</span></p>${safe(n.text)}</div>`).join("")}` : ""}</div>${q.own ? "" : `<button type="button" class="keep" data-mine="1">${mine ? "Modifier mon avis" : "Donner mon avis"}</button>`}`;
  };
  sheetPage(host, draw, (data, page) => {
    const q = find();
    if (data.back) { page.end(); if (changed) close(true); }
    else if (data.next && q.own) shareSpot(host, q.own, done => { if (!done) return; changed = true; if (find()) page.paint(); else { page.end(); close(true); } });
    else if (data.next) report(host, { id: q.id, name: q.name, names: [...new Set(EXAMPLES.find(e => e.id === q.id).all.map(n => n.who))] }, () => { changed = true; page.paint(); });
    else if (data.mine) {
      const d = structuredClone(read().notes[q.id]) ?? { who: "", access: [], gear: [], watch: [], text: "" };
      advise(host, d, () => { if (!write(x => { x.notes[q.id] = { ...d, date: month() }; })) return false; changed = true; page.paint(); return true; }, false);
    }
  });
}

// Signaler un spot ou une annonce, ou ne plus voir les avis de quelqu'un.
const WHY = ["Information fausse ou dangereuse", "Spot sensible, à retirer", "Propos déplacés", "Autre raison"];
export function report(host, { id, name, names, why = WHY }, close) {
  sheetPage(host, () => { const d = read(), told = d.told.includes(id); return `${top("Retour")}<div class="flow"><h1>Signaler</h1><p class="soft">${safe(name)}</p>
    ${told ? `<p class="alert" role="status">Signalement noté. ${TRIAL}</p>` : `<h2>Pourquoi ?</h2><div class="lines">${why.map(w => `<button type="button" data-why="${w}">${w}</button>`).join("")}</div>`}
    ${names.length ? `<h2>Masquer les avis de</h2><div class="pills">${names.map(n => pill(n, d.hidden.includes(n), `data-hide="${n}"`)).join("")}</div><p class="soft">Touche encore pour les revoir.</p>` : ""}</div>`; },
  (data, page) => {
    if (data.back) { page.end(); close(); }
    else { write(d => { if (data.why) d.told.push(id); else d.hidden = d.hidden.includes(data.hide) ? d.hidden.filter(n => n !== data.hide) : [...d.hidden, data.hide]; }); page.paint(); }
  });
}
export const trial = "Version d'essai : spots et avis inventés, rien n'est envoyé.";
