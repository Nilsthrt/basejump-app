// Sauvegarde automatique du carnet dans un dépôt GitHub privé, comme dans HÉRITAGE.
// La clé reste sur ce téléphone : elle n'est ni dans le carnet, ni dans les copies.
import { load } from "./store.js";
import { plain, today } from "./champs.js";
import { mediaInfos, mediaFile, fileName, readInfos, putMedia, goneMedias, forgetGone } from "./medias.js";

export const REPO = "Nilsthrt/basejump-sauvegardes";
const KEY = "basejump:github", FILE = "basejump-carnet.json";
export const state = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const note = patch => { const s = state(); if (s) try { localStorage.setItem(KEY, JSON.stringify({ ...s, ...patch })); } catch {} };
export const disconnect = () => localStorage.removeItem(KEY);

async function api(token, path, { missing, raw, ...options } = {}) {
  const r = await fetch(`https://api.github.com/repos/${REPO}${path}`, { ...options, cache: "no-store", headers: { Authorization: `Bearer ${token}`, Accept: `application/vnd.github${raw ? ".raw" : ""}+json` } });
  if (missing && r.status === 404) return null;
  if (!r.ok) throw Object.assign(new Error(`GitHub ${r.status}`), { status: r.status });
  return raw ? r.blob() : r.json();
}
const encode = text => { let out = ""; for (const c of new TextEncoder().encode(text)) out += String.fromCharCode(c); return btoa(out); };
const decode = code => new TextDecoder().decode(Uint8Array.from(atob(code.replace(/\s/g, "")), c => c.charCodeAt(0)));
const sign = text => { let h = 5381; for (let i = 0; i < text.length; i++) h = (h * 33 ^ text.charCodeAt(i)) >>> 0; return `${text.length}:${h}`; };
const why = error => error.status === 401 ? "Clé refusée ou expirée. Reconnecte la sauvegarde."
  : error.status === 403 || error.status === 404 ? "La clé n'ouvre pas ce dépôt. Vérifie son nom et le droit « Contents » en écriture."
  : "Envoi en attente, faute de réseau.";

async function remote(token) {
  const about = await api(token, `/contents/${FILE}`, { missing: true });
  return about && { sha: about.sha, text: decode((await api(token, `/git/blobs/${about.sha}`)).content) };
}
// La copie en ligne contient-elle quelque chose que ce téléphone n'a pas ?
function richer(text, here) {
  let there; try { there = JSON.parse(text); } catch { return true; }
  const names = { jumps: j => j.id, spots: s => plain(s.place), pins: p => plain(p.place), items: i => [i.type, plain(i.name), i.size, i.number].join() };
  return Object.entries(names).some(([list, name]) => (there[list] ?? []).some(one => {
    const mine = (here[list] ?? []).find(o => name(o) === name(one));
    return !mine || Object.keys(one).some(k => mine[k] == null);
  }));
}

// --- Photos et vidéos : un fichier chacune dans « medias/ », et une liste qui dit à quel saut ou spot elles vont.
const LIST = "medias/liste.json", HEAVY = 25e6; // au-delà, GitHub refuse ou l'envoi n'aboutit pas
const base64 = blob => new Promise((done, fail) => { const r = new FileReader(); r.onload = () => done(r.result.slice(r.result.indexOf(",") + 1)); r.onerror = () => fail(r.error); r.readAsDataURL(blob); });
async function onlineList(token) {
  const about = await api(token, `/contents/${LIST}`, { missing: true });
  if (!about) return { all: [] };
  return { sha: about.sha, all: readInfos(JSON.parse(decode((await api(token, `/git/blobs/${about.sha}`)).content)).medias) };
}
const tell = () => dispatchEvent(new Event("basejump-sauvegarde"));
async function syncMedias(token) {
  const here = await mediaInfos(), gone = goneMedias(), signature = sign(JSON.stringify([here.map(m => [m.id, m.owner]), gone])), s = state();
  if (s.medias?.signature === signature && !s.medias.error) return;
  const { all, sha } = await onlineList(token), online = new Map(all.map(m => [m.id, m])), fits = here.filter(m => m.size <= HEAVY);
  let listSha = sha, changed = false;
  const report = (more = {}) => { note({ medias: { sent: here.filter(m => online.has(m.id)).length, heavy: here.length - fits.length, left: fits.filter(m => !online.has(m.id)).length, away: [...online.keys()].filter(id => !here.some(m => m.id === id)).length, ...more } }); tell(); };
  const write = async () => {
    if (!changed) return;
    const done = await api(token, `/contents/${LIST}`, { method: "PUT", body: JSON.stringify({ message: "Photos et vidéos", content: encode(JSON.stringify({ medias: [...online.values()] }, null, 1)), ...(listSha && { sha: listSha }) }) });
    listSha = done.content.sha; changed = false;
  };
  // La liste d'abord, le fichier ensuite : elle n'annonce jamais une photo déjà effacée.
  const dead = gone.map(id => online.get(id)).filter(Boolean);
  for (const m of dead) { online.delete(m.id); changed = true; }
  for (const m of here) { const o = online.get(m.id); if (o && o.owner !== m.owner) { o.owner = m.owner; changed = true; } }
  await write();
  for (const m of dead) await api(token, `/contents/${m.file}`, { method: "DELETE", missing: true, body: JSON.stringify({ message: "Photo ou vidéo supprimée", sha: m.sha }) });
  forgetGone(gone);
  report();
  let n = 0;
  for (const m of fits) {
    if (online.has(m.id)) continue;
    // Un changement dans le carnet passe avant : on reprendra ensuite.
    if (again) break;
    const blob = await mediaFile(m.id);
    if (!blob) continue;
    const type = blob.type || (m.video ? "video/mp4" : "image/jpeg"), file = fileName(m, type), content = await base64(blob);
    let sent;
    try { sent = (await api(token, `/contents/${file}`, { method: "PUT", body: JSON.stringify({ message: m.video ? "Vidéo" : "Photo", content }) })).content.sha; }
    // Déjà là : un envoi précédent avait abouti sans réponse.
    catch (error) { if (error.status !== 422) throw error; const there = await api(token, `/contents/${file}`, { missing: true }); if (!there) throw error; sent = there.sha; }
    online.set(m.id, { id: m.id, owner: m.owner, added: m.added, size: blob.size, type, file, sha: sent }); changed = true;
    if (++n % 5 === 0) await write();
    report();
  }
  await write();
  report(again ? {} : { signature: sign(JSON.stringify([here.map(m => [m.id, m.owner]), goneMedias()])) });
}
// Ramène sur ce téléphone ce qui n'est qu'en ligne. `step` : où on en est.
export async function fetchMedias(step) {
  const { token } = state(), have = new Set((await mediaInfos()).map(m => m.id)), gone = goneMedias(), all = (await onlineList(token)).all.filter(m => !have.has(m.id) && !gone.includes(m.id));
  let n = 0;
  for (const m of all) { step(n, all.length); await putMedia(m, await api(token, `/git/blobs/${m.sha}`, { raw: true })); n++; }
  note({ medias: null }); sync();
  return n;
}
export const problem = why;

let running = false, again = false, timer = 0;
export async function sync() {
  const s = state();
  if (!s) return;
  if (running) { again = true; return; }
  running = true;
  try {
    const here = load(), text = JSON.stringify(here), signature = sign(text);
    if (signature !== s.signature || s.error) {
      const there = await remote(s.token);
      // Écrit par un autre téléphone, ou avant une réinstallation : ne jamais l'écraser s'il est plus complet.
      if (there && there.sha !== s.sha && richer(there.text, here)) note({ error: "La copie en ligne contient des infos absentes de ce téléphone. Récupère-la avant de continuer.", ahead: true });
      else {
        const done = await api(s.token, `/contents/${FILE}`, { method: "PUT", body: JSON.stringify({ message: `Carnet du ${today()}`, content: encode(JSON.stringify({ app: "basejump", ...here }, null, 1)), ...(there && { sha: there.sha }) }) });
        note({ sha: done.content.sha, signature, date: new Date().toISOString(), error: "", ahead: false });
      }
    }
    if (!state()?.error) try { await syncMedias(s.token); } catch (error) { console.warn("Photos et vidéos", error); note({ medias: { ...state()?.medias, error: error.status ? why(error) : "Envoi des photos en attente, faute de réseau." } }); }
  } catch (error) { note({ error: why(error) }); }
  running = false;
  dispatchEvent(new Event("basejump-sauvegarde"));
  if (again) { again = false; sync(); }
}
// Rend un message si la clé ne convient pas, sinon rien.
export async function connect(token) {
  try {
    const repo = await api(token, "");
    if (!repo.private) return "Ce dépôt est public. Rends-le privé avant d'y envoyer ton carnet.";
    localStorage.setItem(KEY, JSON.stringify({ token }));
  } catch (error) { return error.status ? why(error) : "Connexion à GitHub impossible. Vérifie le réseau."; }
  await sync();
  return "";
}
export async function fetchCopy() {
  try { return await remote(state().token) ?? { error: "Aucune copie en ligne pour le moment." }; } catch (error) { return { error: why(error) }; }
}
// Après avoir repris la copie en ligne, les envois repartent de celle-ci.
export const adopted = sha => { note({ sha, signature: "", error: "", ahead: false }); sync(); };

export function startBackup() {
  const soon = () => { clearTimeout(timer); timer = setTimeout(sync, 1500); };
  addEventListener("basejump-saved", soon);
  addEventListener("online", sync);
  document.addEventListener("visibilitychange", sync);
  soon();
}
