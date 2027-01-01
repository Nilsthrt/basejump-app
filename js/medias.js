// Photos et vidéos d'un saut ou d'un spot, gardées sur le téléphone (IndexedDB).
// Le carnet n'en dépend pas : `owner` dit à qui elles sont, « saut:… » ou « spot:… ».
// `infos` garde la miniature, `files` le fichier entier, lu seulement quand on l'ouvre.
import { arrow, overlay } from "./champs.js";

let base;
const open = () => base ??= new Promise((done, fail) => {
  const ask = indexedDB.open("basejump-medias", 1);
  ask.onupgradeneeded = () => { ask.result.createObjectStore("infos", { keyPath: "id" }).createIndex("owner", "owner"); ask.result.createObjectStore("files"); };
  ask.onsuccess = () => { ask.result.onclose = () => base = null; done(ask.result); };
  ask.onerror = () => { base = null; fail(ask.error); };
});
// Une suite d'opérations, gardée en entier ou pas du tout.
async function work(mode, run) {
  const db = await open();
  return new Promise((done, fail) => {
    const t = db.transaction(["infos", "files"], mode), out = run(t.objectStore("infos"), t.objectStore("files"));
    t.oncomplete = () => done(out?.result); t.onabort = t.onerror = () => fail(t.error);
  });
}
const known = new Map(); // dernière liste lue par propriétaire, pour redessiner sans attendre
async function list(owner) {
  const all = (await work("readonly", infos => infos.index("owner").getAll(owner))).sort((a, b) => a.added - b.added || (a.id < b.id ? -1 : 1));
  known.set(owner, all);
  return all;
}
const each = (owner, run) => work("readwrite", (infos, files) => {
  infos.index("owner").openCursor(owner).onsuccess = event => { const c = event.target.result; if (c) { run(c, files); c.continue(); } };
});
const quiet = promise => promise.catch(error => console.warn("Photos et vidéos", error));
// Ce que Nils supprime ici doit aussi partir de la sauvegarde. Noté à part : une mémoire vidée par l'iPhone n'efface rien en ligne.
const GONE = "basejump:medias-supprimes";
export const goneMedias = () => { try { return JSON.parse(localStorage.getItem(GONE)) ?? []; } catch { return []; } };
export const forgetGone = ids => { try { localStorage.setItem(GONE, JSON.stringify(goneMedias().filter(id => !ids.includes(id)))); } catch {} };
const bury = ids => { if (ids.length) try { localStorage.setItem(GONE, JSON.stringify([...new Set([...goneMedias(), ...ids])])); } catch {} };
const moved = () => dispatchEvent(new Event("basejump-saved"));
export const dropMedias = async owner => { known.delete(owner); const ids = []; await quiet(each(owner, (c, files) => { ids.push(c.value.id); files.delete(c.value.id); c.delete(); })); bury(ids); moved(); };
export const moveMedias = (from, to) => { known.delete(from); known.delete(to); return quiet(each(from, c => c.update({ ...c.value, owner: to }))).then(moved); };
// Un nouveau saut pas encore enregistré : ses photos restent un brouillon.
export const keepMedias = owner => quiet(each(owner, c => { const { draft, ...info } = c.value; if (draft) c.update(info); })).then(moved);
export const sweepDrafts = () => quiet(work("readwrite", (infos, files) => {
  infos.openCursor().onsuccess = event => { const c = event.target.result; if (c) { if (c.value.draft) { files.delete(c.value.id); c.delete(); } c.continue(); } };
}));
export const words = all => {
  const v = all.filter(m => m.video).length, p = all.length - v, s = (n, w) => n && `${n} ${w}${n > 1 ? "s" : ""}`;
  return [s(p, "photo"), s(v, "vidéo")].filter(Boolean).join(" et ");
};
export const countMedias = async owners => words((await Promise.all(owners.map(list))).flat());
export async function allMedias() {
  const all = await work("readonly", infos => infos.getAll()), mo = all.reduce((n, m) => n + m.size, 0) / 1e6;
  return all.length ? `${words(all)}, ${mo < 1000 ? `${Math.max(1, Math.round(mo))} Mo` : `${(mo / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Go`}` : "";
}

// --- Pour les sauvegardes : tout ce qui est gardé, sauf les brouillons
export const mediaInfos = async () => (await work("readonly", infos => infos.getAll())).filter(m => !m.draft);
export const mediaFile = id => work("readonly", (_, files) => files.get(id));
const ENDS = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" };
export const fileName = (m, type) => `medias/${m.id}.${ENDS[type.split(";")[0]] ?? (m.video ? "mp4" : "jpg")}`;
// Relit la liste d'une sauvegarde : seulement des entrées bien formées.
export const readInfos = list => (Array.isArray(list) ? list : []).filter(m => /^media-[\w-]{1,60}$/.test(m?.id) && typeof m.owner === "string" && /^(saut|spot):./.test(m.owner) && Number.isFinite(m.added) && typeof m.file === "string" && /^medias\/[\w.-]+$/.test(m.file) && /^(image|video)\//.test(m.type));
// Remet une photo ou une vidéo à sa place. La miniature est refaite.
export async function putMedia({ id, owner, added, type }, blob) {
  const file = blob.type === type ? blob : blob.slice(0, blob.size, type), video = type.startsWith("video/"), thumb = await glance(file, video).catch(() => "");
  await work("readwrite", (infos, files) => { files.put(file, id); infos.put({ id, owner, added, size: file.size, video, thumb }); });
  forgetGone([id]);
  await list(owner); refresh(owner);
}

// --- Préparer un fichier choisi
const wait = (target, good, ms) => new Promise((done, fail) => {
  const timer = setTimeout(() => fail(new Error("trop long")), ms);
  target.addEventListener(good, () => { clearTimeout(timer); done(); }, { once: true });
  target.addEventListener("error", () => { clearTimeout(timer); fail(new Error("illisible")); }, { once: true });
});
function canvas(source, w, h, most) {
  const k = Math.min(1, most / Math.max(w, h)), c = document.createElement("canvas");
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  c.getContext("2d").drawImage(source, 0, 0, c.width, c.height);
  return c;
}
function square(source, w, h) {
  const c = document.createElement("canvas"), s = Math.min(w, h);
  c.width = c.height = 240;
  c.getContext("2d").drawImage(source, (w - s) / 2, (h - s) / 2, s, s, 0, 0, 240, 240);
  return c.toDataURL("image/jpeg", 0.75);
}
async function glance(file, video) {
  const url = URL.createObjectURL(file);
  try {
    if (!video) { const image = new Image(), loaded = wait(image, "load", 20000); image.src = url; await loaded; return square(image, image.naturalWidth, image.naturalHeight); }
    const v = document.createElement("video");
    try {
      v.muted = v.playsInline = true; v.preload = "auto"; v.src = url; v.load();
      if (v.readyState < 2) await wait(v, "loadeddata", 8000);
      const sought = wait(v, "seeked", 4000); v.currentTime = Math.min(0.3, (v.duration || 1) / 2); await sought;
      return square(v, v.videoWidth, v.videoHeight);
    } finally { v.removeAttribute("src"); v.load(); }
  } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
}
async function prepare(file) {
  const video = file.type.startsWith("video/"), url = URL.createObjectURL(file);
  try {
    // Sans miniature, la vidéo est gardée quand même.
    if (video) return { video, thumb: await glance(file, true).catch(() => ""), blob: file };
    const image = new Image(), loaded = wait(image, "load", 20000);
    image.src = url; await loaded;
    const w = image.naturalWidth, h = image.naturalHeight, big = canvas(image, w, h, 2560);
    const blob = await new Promise(done => big.toBlob(done, "image/jpeg", 0.88));
    if (!blob) throw new Error("illisible");
    return { video, thumb: square(image, w, h), blob };
  } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
}

// --- La bande de miniatures
const play = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
const strips = new Set(), busy = new Map();
const refresh = owner => { for (const s of strips) if (!s.el.isConnected) strips.delete(s); else if (s.owner === owner) s.draw(); };

// `draft` : saut pas encore enregistré. `changed` : prévenir la page qu'il y a du nouveau.
export function mountMedias(el, owner, host, { draft = false, changed } = {}) {
  let message = "";
  const draw = () => {
    const all = known.get(owner) ?? [], left = busy.get(owner), most = 4;
    el.className = `medias${all.length ? "" : " none"}`;
    el.innerHTML = all.slice(0, most).map((m, i) => {
      const more = i === most - 1 && all.length > most ? all.length - most + 1 : 0;
      return `<button type="button" data-at="${i}" aria-label="${m.video ? "Vidéo" : "Photo"} ${i + 1} sur ${all.length}"${m.thumb ? ` style="background-image:url(${m.thumb})"` : ""}>${more ? `<b>+${more}</b>` : m.video ? play : ""}</button>`;
    }).join("") + (left ? `<span role="status">${all.length ? "…" : "Ajout en cours…"}</span>` : `<label aria-label="Ajouter des photos ou vidéos">${all.length ? "+" : "Ajouter des photos ou vidéos"}<input type="file" accept="image/*,video/*" multiple></label>`) + (message ? `<p role="alert">${message}</p>` : "");
  };
  for (const s of strips) if (!s.el.isConnected) strips.delete(s);
  strips.add({ el, owner, draw });
  draw();
  // Redessiner seulement s'il y a du nouveau : le bouton d'ajout ne change pas sous le doigt.
  const seen = JSON.stringify((known.get(owner) ?? []).map(m => m.id));
  list(owner).then(all => { if (JSON.stringify(all.map(m => m.id)) !== seen) draw(); }, () => { message = "Photos et vidéos indisponibles sur ce téléphone."; draw(); });
  // Ces gestes ne regardent pas la page qui contient la bande.
  el.onclick = event => {
    event.stopPropagation();
    const b = event.target.closest("[data-at]");
    if (b) view(owner, Number(b.dataset.at), host);
  };
  el.onchange = async event => {
    event.stopPropagation();
    const files = [...event.target.files ?? []];
    if (!files.length) return;
    changed?.(); message = ""; busy.set(owner, files.length); refresh(owner); draw();
    navigator.storage?.persist?.().catch(() => {});
    let bad = 0, full = false, n = 0;
    for (const file of files) {
      try {
        if (!/^(image|video)\//.test(file.type)) throw new Error("illisible");
        const { blob, ...facts } = await prepare(file), id = `media-${Date.now().toString(36)}-${n++}`;
        await work("readwrite", (infos, store) => { store.put(blob, id); infos.put({ id, owner, added: Date.now(), size: blob.size, ...facts, ...(draft && { draft }) }); });
        await list(owner);
      } catch (error) { if (error?.name === "QuotaExceededError") { full = true; break; } console.warn("Ajout impossible", error); bad++; }
      busy.set(owner, busy.get(owner) - 1); refresh(owner);
    }
    busy.delete(owner); if (!draft) moved();
    message = full ? "Plus assez de place sur le téléphone pour tout garder." : bad ? `${bad > 1 ? `${bad} fichiers n'ont` : "Un fichier n'a"} pas pu être ajouté${bad > 1 ? "s" : ""}.` : "";
    refresh(owner); draw();
  };
}

// --- Plein écran : une photo ou une vidéo à la fois, avec des flèches
function view(owner, at, host) {
  const { box, end } = overlay(host, "visionneuse", "");
  let url = "", file = null, sure = false, turn = 0;
  const clean = () => { box.querySelector("video")?.pause(); if (url) URL.revokeObjectURL(url); url = ""; file = null; };
  async function show(message = "") {
    const all = known.get(owner) ?? [], mine = ++turn;
    clean(); sure = false;
    if (!all.length) return end();
    at = Math.max(0, Math.min(at, all.length - 1));
    const m = all[at], arrowTo = (go, off, word) => `<button type="button" data-go="${go}" aria-label="${word}"${off ? " disabled" : ""}>${arrow}</button>`;
    box.innerHTML = `<div class="top"><button type="button" class="back" data-back>${arrow}Retour</button><span>${at + 1} / ${all.length}</span></div>
      <div class="frame">${m.thumb ? `<img src="${m.thumb}" alt="">` : ""}</div><p class="wrong" role="alert">${message}</p>
      <div class="tools"><button type="button" data-share>Partager</button><button type="button" data-drop>Supprimer</button>${all.length > 1 ? `<i>${arrowTo(-1, at === 0, "Précédente")}${arrowTo(1, at === all.length - 1, "Suivante")}</i>` : ""}</div>`;
    const blob = await work("readonly", (_, files) => files.get(m.id)).catch(() => null);
    if (mine !== turn || !box.isConnected) return;
    if (!blob) { box.querySelector(".wrong").textContent = "Ce fichier est illisible."; return; }
    const type = blob.type || (m.video ? "video/mp4" : "image/jpeg"), ext = m.video ? type.includes("quicktime") ? "mov" : type.includes("webm") ? "webm" : "mp4" : "jpg";
    file = new File([blob], `BASE ${new Date(m.added).toISOString().slice(0, 10)} ${at + 1}.${ext}`, { type });
    url = URL.createObjectURL(blob);
    const el = document.createElement(m.video ? "video" : "img");
    if (m.video) { el.controls = el.playsInline = true; el.preload = "metadata"; if (m.thumb) el.poster = m.thumb; } else el.alt = `Photo ${at + 1} sur ${all.length}`;
    el.src = url;
    const put = () => { if (mine === turn) box.querySelector(".frame").replaceChildren(el); };
    m.video ? put() : el.decode().then(put, put);
  }
  box.addEventListener("click", async event => {
    event.stopPropagation();
    const b = event.target.closest("button");
    if (!b) return;
    if ("back" in b.dataset) { turn++; clean(); end(); }
    else if (b.dataset.go) { at += Number(b.dataset.go); show(); }
    else if ("drop" in b.dataset) {
      if (!sure) { sure = true; b.textContent = "Oui, supprimer"; return; }
      const id = known.get(owner)[at].id;
      try { await work("readwrite", (infos, files) => { infos.delete(id); files.delete(id); }); bury([id]); moved(); await list(owner); refresh(owner); show(); } catch { show("Le téléphone n'a pas pu supprimer."); }
    } else if ("share" in b.dataset && file) {
      if (navigator.canShare?.({ files: [file] })) navigator.share({ files: [file] }).catch(error => { if (error.name !== "AbortError" && box.isConnected) box.querySelector(".wrong").textContent = "Le partage n'a pas marché. Réessaie."; });
      else { const a = document.createElement("a"); a.href = url; a.download = file.name; a.click(); }
    }
  });
  show();
  box.querySelector("[data-back]")?.focus({ preventScroll: true });
}
