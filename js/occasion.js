// Le matériel d'occasion. VERSION D'ESSAI : aucun serveur, rien n'est envoyé, et les annonces des autres
// sont inventées. L'app ne vérifie jamais un suivi : c'est écrit sur chaque annonce.
import { edit, guide, modify, safe, day, today, fr, refused } from "./champs.js";
import { sheetPage, top, pill, when, report } from "./communaute.js";
import { portraits, history, ownGear } from "./materiel.js";
import { mountMedias, dropMedias, cover } from "./medias.js";

const KEY = "basejump:ventes", TRIAL = "Version d'essai : annonces et prix inventés, rien n'est envoyé.";
const KINDS = { set: ["Équipement", "Équipements"], canopy: ["Voile", "Voiles"], container: ["Harnais", "Harnais"], pilot: ["Pitch", "Pitchs"], other: ["Autre", "Autres"] };
const NOTICE = "Suivi écrit par le vendeur. L'app ne le vérifie pas et ne le garantit pas. Fais contrôler le matériel avant de sauter avec.";

const EXAMPLES = [
  { id: "ex-voile", tall: 178, weight: 74, kind: "canopy", name: "Voile exemple", price: 900, state: "Bon", year: 2019, size: 240, jumps: 310, where: "Isère", who: "Sauteur A", colors: ["rouge", "blanc"], about: "Voile saine, pliée au sec. Traces d'herbe sur le bord de fuite.", log: [["2019-05", "Achetée neuve"], ["2021-10", "Suspentes de commande changées, à 160 sauts"], ["2023-06", "Petite déchirure réparée, troisième caisson à gauche"], ["2026-03", "Contrôle complet, à 290 sauts"]] },
  { id: "ex-pack", tall: 184, weight: 80, kind: "set", name: "Équipement exemple", price: 3200, state: "Très bon", year: 2022, size: 260, fit: "M", jumps: 120, where: "Haute-Savoie", who: "Sauteur C", colors: ["bleu", "jaune"], about: "Vendu avec son sac. Essai au sol possible.", log: [["2022-04", "Acheté neuf"], ["2024-09", "Contrôle complet, rien à signaler"]] },
  { id: "ex-harnais", tall: 190, weight: 88, kind: "container", name: "Harnais exemple", price: 600, state: "À réviser", year: 2017, fit: "L", jumps: 450, where: "Tessin", who: "Sauteur G", colors: ["noir", "orange"], about: "Velcro fatigué, à refaire avant de sauter.", log: [["2017-07", "Acheté neuf"], ["2022-05", "Cuissarde gauche recousue"]] },
  { id: "ex-pitch", kind: "pilot", name: "Pitch exemple", price: 120, state: "Très bon", year: 2023, size: 42, jumps: 60, where: "Lyon", who: "Sauteur D", colors: ["vert"], about: "", log: [] },
];

const read = () => { try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; } };
const write = list => { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch { return false; } };
const put = ad => write([...read().filter(a => a.id !== ad.id), ad]);
const mine = id => read().find(a => a.id === id);
const euros = n => n == null ? "Prix à fixer" : `${fr(n)} €`;
// La corpulence de la personne pour qui le matériel a été fait. Un pitch n'en dépend pas ici.
const BODY = ["set", "canopy", "container"];
const metre = cm => `${Math.floor(cm / 100)},${String(cm % 100).padStart(2, "0")} m`;
const bodyOf = a => BODY.includes(a.kind) ? [a.tall && metre(a.tall), a.weight && `${fr(a.weight)} kg`].filter(Boolean).join(", ") : "";
const jumpsText = n => n == null ? "sauts non dits" : `${fr(n)} saut${n > 1 ? "s" : ""}`;

const fieldsOf = ad => [
  { key: "name", name: "Titre", title: "Titre de l'annonce", type: "text", max: 60, check: t => t ? "" : "Donne un titre." },
  { key: "price", name: "Prix", type: "size", unit: "€" },
  { key: "state", name: "État", type: "choice", of: ["Neuf", "Très bon", "Bon", "À réviser"] },
  ...(BODY.includes(ad.kind) ? [
    { key: "tall", name: "Personne", title: "Fait pour quelle taille de personne ?", type: "size", unit: "cm", show: a => metre(a.tall), check: n => !n || Number.isInteger(n) && n >= 120 && n <= 230 ? "" : "Entre une taille en centimètres, comme 178." },
    { key: "weight", name: "Poids", title: "Et pour quel poids, sans équipement ?", type: "size", unit: "kg", check: n => !n || n >= 30 && n <= 200 ? "" : "Entre un poids en kilos, comme 74." }] : []),
  { key: "year", name: "Année", title: "Année de fabrication", type: "size", unit: "", show: a => a.year, check: n => !n || Number.isInteger(n) && n > 1979 && n <= new Date().getFullYear() + 1 ? "" : "Entre une année, comme 2019." },
  ...(["set", "canopy"].includes(ad.kind) ? [{ key: "size", name: "Taille voile", title: "Taille de la voile", type: "size", unit: "pi²" }] : []),
  ...(ad.kind === "pilot" ? [{ key: "size", name: "Taille", title: "Taille du pitch", type: "size", unit: "pouces" }] : []),
  ...(["set", "container"].includes(ad.kind) ? [{ key: "fit", name: "Taille harnais", title: "Taille du harnais", type: "text", max: 20 }] : []),
  { key: "jumps", name: "Sauts", title: "Nombre de sauts en tout", type: "size", unit: "sauts", show: a => fr(a.jumps), check: n => !n || Number.isInteger(n) ? "" : "Entre un nombre entier." },
  { key: "where", name: "Région", title: "Où est le matériel ?", type: "text", max: 40, hint: "Ville ou région, pas ton adresse" },
  { key: "about", name: "Description", type: "long", hint: "Exemple : pliée au sec, traces d'herbe sur le bord de fuite." },
  { key: "who", name: "Ton nom", title: "Ton nom ou surnom", type: "text", max: 30 },
];

// La liste des annonces, ouverte par l'étiquette de Matériel.
export function openMarket(host) {
  let kind = "";
  sheetPage(host, () => {
    const all = [...read().map(a => ({ ...a, own: true })), ...EXAMPLES], some = all.filter(a => !kind || a.kind === kind);
    return `${top("Matériel", "Vendre", "line")}<div class="flow"><h1>Occasions</h1><div class="pills kindsof">${["", ...Object.keys(KINDS)].map(k => pill(k ? KINDS[k][1] : "Tout", k === kind, `data-kind="${k}"`)).join("")}</div>
      <div class="gears ads">${some.map(a => `<button type="button" data-ad="${safe(a.id)}">${portraits(a.kind, a.colors, a.art, "mini", a.name)[0][1]}<b>${safe(a.name)}<small>${[jumpsText(a.jumps), a.year, a.where && safe(a.where)].filter(Boolean).join(", ")}${bodyOf(a) ? `<br>Pour ${bodyOf(a)}` : ""}</small></b><span>${a.own && !a.live ? "Brouillon" : euros(a.price)}${a.own && a.live ? "<br>à moi" : ""}</span></button>`).join("") || '<p class="soft">Aucune annonce ici.</p>'}</div><p class="soft trial">${TRIAL}</p></div>`;
  }, (data, page) => {
    if (data.back) page.end();
    else if (data.next) sell(host, page.paint);
    else if (data.ad) openAd(host, data.ad, page.paint);
    else { kind = data.kind; page.paint(); }
  }, "market");
}

// Vendre : on part de son matériel, l'annonce est déjà à moitié remplie.
function sell(host, close) {
  const gear = ownGear();
  let rig = null;
  sheetPage(host, () => `${top("Retour")}<div class="flow"><h1>${rig ? "Que vends-tu ?" : "Vendre"}</h1><p class="soft">${rig ? safe(rig.name) : gear.length ? "Choisis dans ton matériel. L'annonce reprend ce que l'app sait déjà." : "Ajoute d'abord ton matériel dans l'app."}</p>
    <div class="lines">${rig ? [["set", "Tout l'équipement"], ["canopy", "La voile seule"], ["container", "Le harnais seul"]].map(([k, t]) => `<button type="button" data-part="${k}">${t}</button>`).join("") : gear.map((i, n) => `<button type="button" data-gear="${n}">${safe(i.name)}</button>`).join("")}</div></div>`,
  (data, page) => {
    if (data.back) { if (rig) { rig = null; return page.paint(); } page.end(); return; }
    const from = rig ?? gear[data.gear];
    if (from.type === "rig" && !data.part) { rig = from; return page.paint(); }
    const kind = data.part ?? (from.type === "pilot" ? "pilot" : "other"), past = history(from.id, kind);
    let ad = { id: `vente-${Date.now().toString(36)}`, item: from.id, kind, name: { canopy: from.canopy, container: from.container }[kind] || from.name, colors: from.colors, art: from.art, jumps: past?.count || undefined, who: read().at(-1)?.who, log: [], live: false,
      ...(kind === "container" ? {} : { size: from.size }), ...(["set", "container"].includes(kind) ? { fit: from.fit } : {}), about: "" };
    if (from.bought) ad.log.push([from.bought, "Acheté"]);
    page.end();
    guide(fieldsOf(ad), { item: () => ad, list: () => [], host, apply: change => { ad = { ...ad, ...change }; return true; }, quit: () => {},
      done: () => { if (put(ad)) openAd(host, ad.id, close); } });
  });
}

function openAd(host, id, close) {
  let ad = null, at = 0, message = "", url = "", first, changed = false;
  const leave = page => { if (url) URL.revokeObjectURL(url); page.end(); if (changed) close(); };
  const save = change => { const ok = put({ ...mine(id), ...change }); if (ok) changed = true; return ok; };
  const page = sheetPage(host, () => {
    const own = mine(id);
    ad = own ?? EXAMPLES.find(a => a.id === id);
    const arts = portraits(ad.kind, ad.colors, ad.art, "gear-art", ad.name), past = own && history(ad.item, ad.kind), facts = [["État", ad.state], ["Année", ad.year], ["Taille", [ad.size && `${fr(ad.size)} ${ad.kind === "pilot" ? "pouces" : "pi²"}`, ad.fit].filter(Boolean).join(", ")], ["Région", ad.where]].filter(([, v]) => v);
    const log = ad.log.map((l, n) => [...l, n]).sort((a, b) => a[0].localeCompare(b[0]));
    return `${top(own ? "Retour" : "Occasions", own ? "Modifier" : "Signaler", "line")}<div class="flow"><div class="photo">${arts[Math.min(at, arts.length - 1)][1]}${own ? "" : "<p>Dessin d'exemple, à la place des photos</p>"}</div>
      ${own ? "<div data-medias></div>" : arts.length > 1 ? `<div class="sides" role="group" aria-label="Photos">${arts.map(([t], i) => `<button type="button" data-view="${i}" aria-pressed="${i === at}">${t}</button>`).join("")}</div>` : ""}
      <h1>${safe(ad.name)}</h1><p class="price"><b>${euros(ad.price)}</b><span>${jumpsText(ad.jumps)}</span></p>
      ${BODY.includes(ad.kind) ? `<p class="corps"><span>Fait pour une personne de</span><b>${bodyOf(ad) || "Non précisé, demande au vendeur"}</b><span>Poids sans équipement. Compare avec le tien, et fais confirmer la taille avant d'acheter.</span></p>` : ""}
      ${facts.length ? `<div class="facts">${facts.map(([k, v]) => `<div><span>${k}</span><b>${safe(v)}</b></div>`).join("")}</div>` : ""}
      ${ad.about ? `<p class="about-ad">${safe(ad.about)}</p>` : ""}
      <h2>Suivi</h2><p class="alert">${NOTICE}</p>
      ${past?.count ? `<p class="soft from">Dans le carnet du vendeur : ${jumpsText(past.count)}${past.last ? `, dernier le ${day(past.last)}` : ""}.</p>` : ""}
      ${log.length ? `<ol class="log">${log.map(([date, text, n]) => `<li><span>${when(date.slice(0, 7))}</span>${own ? `<button type="button" data-log="${n}">${safe(text)}</button>` : `<b>${safe(text)}</b>`}</li>`).join("")}</ol>` : `<p class="soft">${own ? "" : "Aucun suivi donné. Pose la question au vendeur."}</p>`}
      ${own ? `<div class="pills"><button type="button" class="plus" data-more="1">+ Ajouter au suivi</button></div><p class="like">Exemple à ajouter : Suspentes changées, à 160 sauts</p>${past?.incidents ? `<p class="soft">Visible de toi seul : tu as noté ${past.incidents > 1 ? `${past.incidents} incidents` : "un incident"} avec ce matériel. Dis-le à l'acheteur.</p>` : ""}` : `<p class="soft seller">Vendu par ${safe(ad.who)}. Annonce inventée, pour l'exemple.</p>`}
      </div><p class="wrong" role="alert">${message}</p>${own && ad.live ? '<p class="soft trial">En vente. Version d\'essai : personne d\'autre ne la voit.</p>' : `<button type="button" class="keep" data-go="1">${own ? "Publier l'annonce" : "Contacter le vendeur"}</button>`}`;
  }, (data, page) => {
    message = "";
    if (data.back) return leave(page);
    if (data.view) at = Number(data.view);
    else if (data.next && !mine(id)) return report(host, { id, name: ad.name, names: [], why: ["Annonce fausse", "Matériel dangereux", "Matériel volé", "Autre raison"] }, page.paint);
    else if (data.next) return modify(fieldsOf(ad), { item: () => mine(id), list: () => [], host, apply: save, done: () => page.paint(), title: () => "Annonce",
      remove: { ask: "Retirer cette annonce", sure: "Effacer l'annonce et ses photos, pas ton matériel", run: () => { if (!write(read().filter(a => a.id !== id))) return false; dropMedias(`vente:${id}`); changed = true; leave(page); return true; } } });
    else if (data.log) return entry(Number(data.log), page);
    else if (data.more) return entry(-1, page);
    else if (data.go && !mine(id)) message = "Version d'essai : aucun message n'est envoyé.";
    else if (data.go) message = ad.price == null ? "Fixe un prix avec Modifier." : BODY.includes(ad.kind) && !(ad.tall && ad.weight) ? "Ajoute la taille et le poids de la personne avec Modifier." : save({ live: true }) ? "" : refused;
    page.paint();
  }, "ad", box => {
    const el = box.querySelector("[data-medias]");
    if (el) mountMedias(el, `vente:${id}`, host, { drawn: all => picture(box, all.find(m => !m.video)) });
  });

  // La première vraie photo remplace le dessin.
  function picture(box, info) {
    const show = () => { const frame = box.querySelector(".photo"); if (url && frame) frame.innerHTML = `<img src="${url}" alt="Photo du matériel">`; };
    if (info?.id === first) return show();
    const had = first; first = info?.id;
    if (!info) { if (url) URL.revokeObjectURL(url); url = ""; if (had) page.paint(); return; }
    cover(info.id).then(blob => { if (!blob || first !== info.id || !box.isConnected) return; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob); show(); });
  }
  // Une ligne du suivi : ce qui a été fait, puis quand.
  function entry(n, page) {
    const old = ad.log[n], fields = [{ key: "text", name: "Suivi", title: "Qu'est-ce qui a été fait ?", type: "text", max: 90, hint: "Suspentes changées, à 160 sauts" }, { key: "date", name: "Date", title: "Quand ?", type: "date" }];
    let line = { text: old?.[1], date: old?.[0].length === 10 ? old[0] : today() };
    const keep = () => { if (!line.text) return page.paint(); const log = [...mine(id).log]; log[n < 0 ? log.length : n] = [line.date ?? today(), line.text]; if (!save({ log })) message = refused; page.paint(); };
    const tools = { item: () => line, list: () => [], host, apply: change => { line = { ...line, ...change }; return true; }, done: keep };
    if (n < 0) guide(fields, { ...tools, quit: () => {} });
    else modify(fields, { ...tools, title: () => "Suivi", remove: { ask: "Enlever du suivi", sure: "Oui, enlever", run: () => { const ok = save({ log: mine(id).log.filter((_, i) => i !== n) }); page.paint(); return ok; } } });
  }
}
export const tagIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7L20.6 12 12 20.6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="8.2" cy="8.2" r="1.7" fill="currentColor"/></svg>';
