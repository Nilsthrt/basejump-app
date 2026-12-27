// Les jumelles : retrouver un saut. Un critère = un test ici et un champ dans l'écran.
import { objects, kinds } from "./sections.js";
import { load } from "./store.js";
import { openJump } from "./saut.js";
import { safe, plain, day } from "./champs.js";

export const glass = `<svg viewBox="0 0 44 40" aria-hidden="true"><path fill="currentColor" d="M9 4h8a2 2 0 0 1 2 2v5h6V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v5l5 14a9 9 0 1 1-17.5 5h-5A9 9 0 1 1 2 25L7 11V6a2 2 0 0 1 2-2z"/><circle cx="10.5" cy="28" r="4.5" fill="var(--sky)"/><circle cx="33.5" cy="28" r="4.5" fill="var(--sky)"/></svg>`;

// Ce que Nils peut taper pour une catégorie, en plus de son nom anglais.
const ALSO = { building: "immeuble batiment tour", antenna: "antenne pylone", span: "pont viaduc", earth: "falaise montagne" };
const SMALL = new Set(["a", "au", "aux", "avec", "d", "de", "des", "du", "en", "et", "l", "la", "le", "les", "n", "no", "numero"]);
const cut = text => plain(text).split(/[\s,;:.!?'’"()°/-]+/).filter(Boolean);
// Un nombre doit être exact (« 1 » ne trouve pas 12), un mot peut être incomplet.
const has = (list, w) => list.some(a => /^\d+$/.test(w) ? a === w : a.startsWith(w));

function find({ text, object, date, incident }) {
  const typed = cut(text), kept = typed.filter(w => !SMALL.has(w)), words = kept.length ? kept : typed;
  const all = load().jumps.filter(j => (!object || j.object === object) && (!incident || j.incident) && (!date || j.date?.startsWith(date))).sort((a, b) => a.number - b.number);
  // Un nombre seul : d'abord le numéro du saut. S'il n'existe pas, on cherche ce nombre dans le texte.
  const bare = words.filter(w => w !== "saut");
  const exact = bare.length === 1 && /^\d+$/.test(bare[0]) && all.filter(j => j.number === Number(bare[0]));
  if (exact?.length) return exact.map(j => ({ j }));
  return all.flatMap(j => {
    const title = plain(kinds.find(k => k.id === j.object).title), main = ["saut", String(j.number), title, ...cut(ALSO[j.object]), ...cut(j.place)], friends = cut(j.friends), notes = cut(j.notes), trouble = j.incident ? ["incidents", ...cut(j.incident)] : [];
    if (!words.every(w => has(main, w) || has(friends, w) || has(trouble, w) || has(notes, w))) return [];
    // Dire pourquoi ce saut sort, quand ça ne se voit pas dans son lieu.
    const other = words.find(w => !has(main, w));
    return [{ j, why: !other ? incident ? around(j.incident) : "" : has(trouble, other) ? around(j.incident, other) : has(friends, other) ? `avec ${j.friends.split(",").map(t => t.trim()).find(t => has(cut(t), other)) ?? j.friends}` : around(j.notes, other) }];
  });
}
// Quelques mots de la description autour de celui trouvé.
function around(notes, word) {
  const list = notes.trim().split(/\s+/), at = Math.max(0, word ? list.findIndex(t => has(cut(t), word)) : 0), from = Math.max(0, at - 1), to = at + 7;
  return `« ${from ? "… " : ""}${list.slice(from, to).join(" ")}${to < list.length ? " …" : ""} »`;
}

export function searchScreen(root) {
  root.innerHTML = `<form class="search" role="search">
    <label class="bar">${glass}<input name="text" type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" placeholder="Lieu, ami, note, numéro" aria-label="Lieu, ami, mot de la description, type ou numéro du saut"></label>
    <div class="types" role="group" aria-label="Type de saut">${objects.map(o =>
      `<button type="button" data-object="${o.id}" aria-pressed="false" aria-label="${o.title}">${o.letter}</button>`).join("")}</div>
    <div class="when"><button type="button" class="tick" data-incident aria-pressed="false"><i></i>Incidents</button><label><span>Mois</span><input name="date" type="month"></label></div>
  </form><p class="count found" aria-live="polite"></p><ol class="list results"></ol>`;
  const form = root.querySelector("form"), count = root.querySelector(".found"), results = root.querySelector(".results");
  let object = null, incident = false;

  function show() {
    const jumps = find({ text: form.text.value, object, date: form.date.value, incident });
    count.textContent = jumps.length ? `${jumps.length} saut${jumps.length > 1 ? "s" : ""}` : "Aucun saut trouvé.";
    // L'écran ne défile pas : on montre ce qui tient, et on dit combien il en reste.
    const room = Math.max(1, Math.floor(results.clientHeight / 44));
    const shown = jumps.length > room ? jumps.slice(0, room - 1) : jumps;
    results.innerHTML = shown.map(({ j, why }) => {
      const details = (why ? [safe(why)] : [j.place && safe(j.place), j.date && day(j.date)]).filter(Boolean).join(", ");
      return `<li><button type="button" data-jump="${safe(j.id)}"><b>Saut n°\u00a0${j.number}</b><span>${details || kinds.find(k => k.id === j.object).title}</span></button></li>`;
    }).join("") + (shown.length < jumps.length ? `<li><span>Et ${jumps.length - shown.length} autres : précise ta recherche.</span></li>` : "");
  }

  results.addEventListener("click", event => {
    const id = event.target.closest("[data-jump]")?.dataset.jump;
    if (id) openJump(id, root.closest(".page"), { close: changed => changed && show() });
  });
  form.querySelector("[data-incident]").onclick = event => { incident = !incident; event.currentTarget.setAttribute("aria-pressed", incident); show(); };
  form.addEventListener("input", show);
  form.addEventListener("submit", event => { event.preventDefault(); document.activeElement.blur(); });
  form.querySelector(".types").addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    object = object === button.dataset.object ? null : button.dataset.object;
    for (const b of form.querySelectorAll(".types button")) b.setAttribute("aria-pressed", b.dataset.object === object);
    show();
  });
  show();
}
