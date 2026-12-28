// Glisser vers la droite fait ce que fait « Retour » : depuis un menu, on revient à l'accueil.
// Sauf sur la carte, sur la 3D et dans un saut, où glisser sert déjà à autre chose : là, c'est le bouton Retour.

export function swipeBack(home, page) {
  // Ce qui est affiché devant, si on peut le quitter sans rien perdre. Une saisie en cours ne se quitte pas d'un geste.
  function front() {
    const top = [...document.querySelectorAll(".fiche")].filter(el => !el.closest("[inert]")).at(-1);
    if (top) return top.matches(".edit,.modif,.ask,.visionneuse") || top.querySelector("[data-save]") ? null : top;
    return page.hidden || page.classList.contains("picking") ? null : page;
  }
  const backOf = el => [...el.querySelectorAll(".back")].find(b => !b.closest("[inert]"));
  let from = null, settle = null, slid = false, frame = 0;

  // L'accueil attend derrière, dans ses couleurs à lui et non celles de la page.
  function reveal(el) {
    el.classList.add("leaving");
    if (el !== page || backOf(page).textContent.trim() !== "Accueil") return;
    const root = document.documentElement.style, names = ["--sky", "--ink", "--soft"], mine = names.map(n => root.getPropertyValue(n));
    for (const n of names) root.removeProperty(n);
    const base = getComputedStyle(document.documentElement), values = names.map(n => base.getPropertyValue(n).trim());
    names.forEach((n, i) => { if (mine[i]) root.setProperty(n, mine[i]); home.style.setProperty(n, values[i]); });
    home.style.color = "var(--ink)";
    home.hidden = false; home.inert = true; home.classList.add("behind");
  }
  function hide(el, gone) {
    el.classList.remove("leaving"); el.style.transform = el.style.transition = "";
    if (!home.classList.contains("behind")) return;
    home.classList.remove("behind"); home.inert = false; home.removeAttribute("style");
    if (!gone) home.hidden = true;
  }
  const move = (el, x, time = 0) => {
    const ease = time ? `transform ${time}ms cubic-bezier(.22,.8,.3,1)` : "none";
    el.style.transition = ease; el.style.transform = `translate3d(${x}px,0,0)`;
    if (home.classList.contains("behind")) { home.style.transition = ease; home.style.transform = `translate3d(${(x / innerWidth - 1) * 22}%,0,0)`; }
  };

  document.addEventListener("pointerdown", event => {
    slid = false; settle?.();
    if (!event.isPrimary || event.button) return;
    const el = front(), t = event.target;
    if (!el || !el.contains(t) || !backOf(el) || t.closest("input,textarea,select,video,canvas,.saut")) return;
    from = { el, x: event.clientX, y: event.clientY, last: event.clientX, t: event.timeStamp, speed: 0, on: false, dx: 0 };
  }, true);
  document.addEventListener("pointermove", event => {
    if (!from || !event.isPrimary) return;
    const x = event.clientX - from.x, y = event.clientY - from.y;
    if (!from.on) {
      if (x < -8 || Math.abs(y) > 10 && Math.abs(y) > Math.abs(x)) { from = null; return; }
      if (x < 10 || x < Math.abs(y) * 1.2) return;
      from.on = slid = true; from.x = from.last = event.clientX; from.t = event.timeStamp;
      from.el.setPointerCapture(event.pointerId);
      reveal(from.el); move(from.el, 0);
      return;
    }
    const dt = event.timeStamp - from.t;
    if (dt > 0) { from.speed = from.speed * 0.4 + (event.clientX - from.last) / dt * 0.6; from.last = event.clientX; from.t = event.timeStamp; }
    from.dx = Math.max(0, x);
    frame ||= requestAnimationFrame(() => { frame = 0; if (from?.on) move(from.el, from.dx); });
  }, true);
  const lift = event => {
    if (!from || !event.isPrimary) return;
    const { el, on, dx, speed, t } = from, v = event.timeStamp - t > 80 ? 0 : speed;
    from = null;
    if (!on) return;
    cancelAnimationFrame(frame); frame = 0;
    const width = innerWidth, go = event.type === "pointerup" && dx > 0 && (Math.abs(v) > 0.3 ? v > 0 : dx > width * 0.35);
    const time = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : Math.round(Math.max(130, Math.min(300, (go ? width - dx : dx) / Math.max(1.1, Math.abs(v)))));
    let wait = 0;
    settle = () => {
      clearTimeout(wait); settle = null;
      if (go) { const quiet = slid; slid = false; backOf(el)?.click(); slid = quiet; }
      hide(el, go);
    };
    if (!time) return settle();
    move(el, go ? width : 0, time);
    wait = setTimeout(() => settle?.(), time + 20);
  };
  document.addEventListener("pointerup", lift, true);
  document.addEventListener("pointercancel", lift, true);
  // Un glissement qui finit sur un bouton ne l'actionne pas.
  document.addEventListener("click", event => { if (slid && event.isTrusted) { slid = false; event.stopImmediatePropagation(); event.preventDefault(); } }, true);
}
