// Les jumelles : retrouver un saut. Un critère = un test ici et un champ dans l'écran.
import { objects } from "./sections.js";
import { load } from "./store.js";

export const glass = `<svg viewBox="0 0 44 40" aria-hidden="true"><path fill="currentColor" d="M9 4h8a2 2 0 0 1 2 2v5h6V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v5l5 14a9 9 0 1 1-17.5 5h-5A9 9 0 1 1 2 25L7 11V6a2 2 0 0 1 2-2z"/><circle cx="10.5" cy="28" r="4.5" fill="var(--sky)"/><circle cx="33.5" cy="28" r="4.5" fill="var(--sky)"/></svg>`;

const plain = text => String(text ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const month = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const safe = text => String(text).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

function find({ text, object, date }) {
  const words = plain(text).split(/\s+/).filter(Boolean);
  return load().jumps.filter(j => {
    const about = plain(`saut ${j.number} ${j.place ?? ""}`).split(/[\s,'-]+/);
    return (!object || j.object === object)
      && (!date || j.date?.startsWith(date))
      // Un numéro doit être exact (« 1 » ne trouve pas 12), un mot peut être incomplet.
      && words.every(w => about.some(a => /^\d+$/.test(w) ? a === w : a.startsWith(w)));
  }).sort((a, b) => a.number - b.number);
}

export function searchScreen(root) {
  root.innerHTML = `<form class="search" role="search">
    <label class="bar">${glass}<input name="text" type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" placeholder="Lieu ou numéro du saut" aria-label="Lieu ou numéro du saut"></label>
    <div class="types" role="group" aria-label="Type de saut">${objects.map(o =>
      `<button type="button" data-object="${o.id}" aria-pressed="false" aria-label="${o.title}">${o.letter}</button>`).join("")}</div>
    <label class="when"><span>Mois</span><input name="date" type="month"></label>
  </form><p class="count found" aria-live="polite"></p><ol class="list results"></ol>`;
  const form = root.querySelector("form"), count = root.querySelector(".found"), results = root.querySelector(".results");
  let object = null;

  function show() {
    const jumps = find({ text: form.text.value, object, date: form.date.value });
    count.textContent = jumps.length ? `${jumps.length} saut${jumps.length > 1 ? "s" : ""}` : "Aucun saut trouvé.";
    // L'écran ne défile pas : on montre ce qui tient, et on dit combien il en reste.
    const room = Math.max(1, Math.floor(results.clientHeight / 44));
    const shown = jumps.length > room ? jumps.slice(0, room - 1) : jumps;
    results.innerHTML = shown.map(j => {
      const details = [j.place && safe(j.place), j.date && month.format(new Date(j.date))].filter(Boolean).join(", ");
      return `<li><b>Saut ${j.number}</b><span>${details || objects.find(o => o.id === j.object).title}</span></li>`;
    }).join("") + (shown.length < jumps.length ? `<li><span>Et ${jumps.length - shown.length} autres : précise ta recherche.</span></li>` : "");
  }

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
