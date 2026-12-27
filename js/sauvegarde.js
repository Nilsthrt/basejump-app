// Sauvegarde automatique du carnet dans un dépôt GitHub privé, comme dans HÉRITAGE.
// La clé reste sur ce téléphone : elle n'est ni dans le carnet, ni dans les copies.
import { load } from "./store.js";
import { plain, today } from "./champs.js";

export const REPO = "Nilsthrt/basejump-sauvegardes";
const KEY = "basejump:github", FILE = "basejump-carnet.json";
export const state = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const note = patch => { const s = state(); if (s) try { localStorage.setItem(KEY, JSON.stringify({ ...s, ...patch })); } catch {} };
export const disconnect = () => localStorage.removeItem(KEY);

async function api(token, path, { missing, ...options } = {}) {
  const r = await fetch(`https://api.github.com/repos/${REPO}${path}`, { ...options, cache: "no-store", headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" } });
  if (missing && r.status === 404) return null;
  if (!r.ok) throw Object.assign(new Error(`GitHub ${r.status}`), { status: r.status });
  return r.json();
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
