// À l'ouverture : la falaise sort de la brume, le soleil se lève, puis l'accueil apparaît.
// Chaque plan est une couche à part, que le téléphone déplace sans la redessiner.
const root = document.documentElement, SLOW = "cubic-bezier(.37,0,.25,1)", SOFT = "cubic-bezier(.45,0,.55,1)";

export function opening(home) {
  const end = () => root.classList.remove("opening");
  if (!root.classList.contains("opening")) return;
  const view = home.querySelector(".view"), { width: W, height: H } = home.getBoundingClientRect();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !view.animate || !W) return end();

  const night = root.dataset.mode === "nuit", k = Math.max(W / 390, H / 844), y = v => v * k; // du dessin à l'écran
  const shape = name => view.querySelector(`.${name}`).getAttribute("d");
  const sheet = (name, inner) => `<svg class="${name}" viewBox="0 0 390 844" preserveAspectRatio="xMaxYMin slice" aria-hidden="true">${inner}</svg>`;
  const mist = (name, top, high) => `<i class="mist ${name}" style="top:${y(top)}px;height:${y(high)}px"></i>`;
  const stage = document.createElement("div");
  stage.className = "dawn"; stage.setAttribute("aria-hidden", "true");
  // Du plus loin au plus proche.
  stage.innerHTML = `<i class="glow"></i>
    ${sheet("night", `<g class="stars">${view.querySelector(".stars").innerHTML}</g>`)}
    <i class="halo" style="left:${W - y(390 - 236)}px;top:${y(346)}px;width:${y(420)}px;height:${y(420)}px"></i>
    ${sheet("sun", '<circle class="disc" cx="236" cy="346" r="50"/>')}
    ${sheet("far", '<path d="M-60 742 -8 700 40 722 96 668 138 700 190 654 246 706 300 676 352 712 450 664V960H-60z"/>')}
    ${mist("m1", 610, 190)}
    ${sheet("near", `<path class="hills" d="${shape("hills").replace(/V960H0z/, "L400 778V960H0z")}"/>`)}
    ${mist("m2", 690, 200)}
    ${sheet("cliff", `<path class="rock" d="${shape("rock")}"/><path class="lit" d="${shape("lit")}"/>`)}
    ${mist("m3", 560, 230)}${mist("m4", 300, 150)}`;
  home.prepend(stage);

  const all = [], play = (el, frames, from, to, easing = SLOW) => all.push(el.animate(frames, { delay: from, duration: to - from, easing, fill: "both" }));
  const $ = name => stage.querySelector(`.${name}`), up = (a, b) => [{ transform: `translate3d(0,${y(a)}px,0)` }, { transform: `translate3d(0,${y(b)}px,0)` }], show = [{ opacity: 0 }, { opacity: 1 }];
  play($("glow"), [{ opacity: 0 }, { opacity: 1, offset: 0.42 }, { opacity: 0 }], 0, 3300, SOFT);
  play($("night"), show, 200, 2200, SOFT);
  play($("sun"), up(640, 0), 300, 3100);
  play($("halo"), up(640, 0), 300, 3100);
  play($("halo"), [{ opacity: 0 }, { opacity: 1, offset: 0.4 }, { opacity: 0.9, offset: 0.65 }, { opacity: 0 }], 250, 3500, SOFT);
  play($("far"), [{ opacity: 0, transform: `translate3d(0,${y(26)}px,0)` }, { opacity: 1, offset: 0.35 }, { opacity: 0.9, offset: 0.6 }, { opacity: 0, transform: "none" }], 0, 3300, SOFT);
  play($("near"), [{ opacity: 0, transform: `translate3d(0,${y(34)}px,0)` }, { opacity: 1, transform: "none" }], 0, 1500);
  play($("cliff"), [{ opacity: 0, transform: `translate3d(${y(18)}px,0,0)` }, { opacity: 1, transform: "none" }], 150, 1900);
  // La brume glisse, monte un peu et se dissipe.
  const drift = (name, a, b, rise, most, from, to) => play($(name), [
    { opacity: 0, transform: `translate3d(${a}%,0,0)` }, { opacity: most, offset: 0.3 }, { opacity: most * 0.85, offset: 0.55 },
    { opacity: 0, transform: `translate3d(${b}%,${-y(rise)}px,0)` }], from, to, "linear");
  drift("m1", -14, 8, 34, 1, 0, 3300); drift("m2", 10, -12, 26, 1, 100, 3500); drift("m3", 14, -8, 44, 0.8, 0, 3100); drift("m4", -10, 10, 30, 0.45, 300, 3000);

  // Le menu vient en dernier, en fondu. (La classe part avant, pour lire la vraie opacité de chacun.)
  end(); home.classList.add("dawning");
  const parts = [...home.querySelectorAll("#letters button"), home.querySelector("#glass"), ...home.querySelectorAll("#menu li"), home.querySelector("#mode"), home.querySelector("#gear")];
  parts.forEach((el, i) => { const last = getComputedStyle(el).opacity; play(el, [{ opacity: 0 }, { opacity: last }], 2300 + i * 45, 3100 + i * 45, SOFT); });

  let done = false;
  const finish = () => { if (done) return; done = true; home.classList.remove("dawning"); stage.remove(); for (const a of all) a.cancel(); };
  Promise.all(all.map(a => a.finished)).then(finish, () => {});
  // Toucher l'écran passe la suite, en douceur.
  stage.addEventListener("pointerdown", () => { for (const a of all) a.updatePlaybackRate(6); }, { once: true });
  return { all, finish };
}
