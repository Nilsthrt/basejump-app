// Le bonhomme : debout au point de saut, en chute quand on fait défiler, sous voile au dernier saut.
const poses = {
  stand: `<path d="M55 55 60 76 63 95H57" fill="none" stroke="currentColor" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M54 30 61 43 57 54" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><rect x="56" y="24" width="13" height="27" rx="5" fill="var(--suit)"/><path d="M51 30 53 52" fill="none" stroke="currentColor" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/><path d="M52 55 46 76 49 95H43" fill="none" stroke="currentColor" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M49 30 43 44 45 57" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="48" cy="12" r="10" fill="currentColor"/><path d="M38.5 11.5H47V16H39.5z" fill="var(--visor)"/>`,
  fall: `<path d="M8 8V-14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M30 -4V-42" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M53 4V-22" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M75 2V-52" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M98 6V-18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M40 32 48 17 38 7" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M72 36 88 32 99 15" fill="none" stroke="currentColor" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/><rect x="43" y="17" width="27" height="13" rx="5" fill="var(--suit)" transform="rotate(6 56 24)"/><path d="M40 33Q56 42 72 36" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><path d="M72 37 87 46 103 34" fill="none" stroke="currentColor" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M39 35 29 49 14 44" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="27" r="10" fill="currentColor"/><path d="M14.800 27.500 22 31 24 26.500 15.500 23.500z" fill="var(--visor)"/>`,
  wing: `<path d="M-77.8 57.3L-6 134" stroke="currentColor" stroke-width="1.6"/><path d="M-57.9 43.7L-6 134" stroke="currentColor" stroke-width="1.6"/><path d="M-35.7 34.4L-6 134" stroke="currentColor" stroke-width="1.6"/><path d="M-12.0 29.6L-6 134" stroke="currentColor" stroke-width="1.6"/><path d="M12.0 29.6L6 134" stroke="currentColor" stroke-width="1.6"/><path d="M35.7 34.4L6 134" stroke="currentColor" stroke-width="1.6"/><path d="M57.9 43.7L6 134" stroke="currentColor" stroke-width="1.6"/><path d="M77.8 57.3L6 134" stroke="currentColor" stroke-width="1.6"/><path d="M-77.8 57.3L-94.5 37.4Q-89.6 18.6 -70.3 20.9L-57.9 43.7Q-71.0 45.9 -77.8 57.3z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M-57.9 43.7L-70.3 20.9Q-61.8 3.5 -43.3 9.5L-35.7 34.4Q-48.9 33.9 -57.9 43.7z" fill="var(--suit)" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M-35.7 34.4L-43.3 9.5Q-31.5 -5.8 -14.6 3.7L-12.0 29.6Q-25.0 26.5 -35.7 34.4z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M-12.0 29.6L-14.6 3.7Q0.0 -9.0 14.6 3.7L12.0 29.6Q0.0 24.0 -12.0 29.6z" fill="var(--suit)" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M12.0 29.6L14.6 3.7Q31.5 -5.8 43.3 9.5L35.7 34.4Q25.0 26.5 12.0 29.6z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M35.7 34.4L43.3 9.5Q61.8 3.5 70.3 20.9L57.9 43.7Q48.9 33.9 35.7 34.4z" fill="var(--suit)" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M57.9 43.7L70.3 20.9Q89.6 18.6 94.5 37.4L77.8 57.3Q71.0 45.9 57.9 43.7z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>`,
  body: `<path d="M-7 134-18 124-13 109" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 134 18 124 13 109" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M-5 160-8 181-7 199" fill="none" stroke="currentColor" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 160 8 181 9 199" fill="none" stroke="currentColor" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/><rect x="-10" y="127" width="20" height="35" rx="8" fill="currentColor"/><path d="M-6 130-5 150M6 130 5 150M-6 150H6" fill="none" stroke="var(--suit)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="0" cy="116" r="10" fill="currentColor"/><rect x="-6.500" y="113.500" width="13" height="5" rx="2.500" fill="var(--visor)"/>`,
};

const SIZE = 0.377;
const TOP = 232; // haut du dessin dans ses propres unités
const calm = matchMedia("(prefers-reduced-motion: reduce)");

const sway = (angle, seconds, x, y) => calm.matches ? "" :
  `<animateTransform attributeName="transform" type="rotate" values="${-angle} ${x} ${y};${angle} ${x} ${y};${-angle} ${x} ${y}" keyTimes="0;.5;1" calcMode="spline" keySplines=".4 0 .6 1;.4 0 .6 1" dur="${seconds}s" repeatCount="indefinite"/>`;

// `scroller` absent : page sans saut, il reste debout.
export function addJumper(art, spot, scroller) {
  const root = document.createElementNS("http://www.w3.org/2000/svg", "g");
  root.setAttribute("class", "jumper");
  root.style.cssText = `color:${spot.body};--suit:${spot.suit};--visor:${spot.visor}`;
  // Chaque pose est centrée sur le buste, pour passer de l'une à l'autre sans saccade.
  root.innerHTML = `<g data-pose="stand"><g transform="translate(-52 -55)">${poses.stand}</g></g>
    <g data-pose="fall"><g>${sway(3, 2.4, 0, 0)}<g transform="translate(-58 -32)">${poses.fall}</g></g></g>
    <g data-pose="sail"><g>${sway(3.5, 5, 0, -140)}<g transform="translate(0 -150)"><g class="wing">${poses.wing}</g>${poses.body}</g></g></g>`;
  art.append(root);
  const pose = Object.fromEntries([...root.children].map(g => [g.dataset.pose, g]));
  const wing = root.querySelector(".wing");
  const flip = spot.right ? -1 : 1;
  const start = { x: spot.x, y: spot.y - 42 * SIZE };
  let open = 0, target = 0, frame = 0, before = 0;

  function draw(now) {
    frame = 0;
    const box = art.getBoundingClientRect();
    if (!box.width) return;
    const scale = Math.max(box.width / 390, box.height / 612);
    const end = Math.min(TOP + box.height / scale - 62, 716);
    const range = scroller ? scroller.scrollHeight - scroller.clientHeight : 0;
    const p = range > 0 ? Math.min(1, Math.max(0, scroller.scrollTop / range)) : 0;

    const name = p < 0.015 ? "stand" : p > 0.95 ? "sail" : "fall";
    for (const key in pose) pose[key].setAttribute("opacity", key === name ? 1 : 0);

    // Il s'écarte du bord au début de la chute, puis descend au rythme du doigt.
    const aside = Math.min(1, p / 0.22), ease = aside * (2 - aside);
    const drift = spot.end === undefined ? 0 : (spot.end - spot.lane) * Math.max(0, (p - 0.22) / 0.78);
    const x = start.x + (spot.lane - start.x) * ease + drift;
    const y = start.y + (end - start.y) * p;
    const turn = name === "sail" ? 1 : flip;
    root.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${SIZE * turn} ${SIZE})`);

    // Ouverture douce de la voile.
    target = name === "sail" ? 1 : 0;
    if (!target) open = 0;
    else if (calm.matches) open = 1;
    else if (open < 1) {
      open = Math.min(1, open + Math.min(40, before ? now - before : 16) / 550);
      request();
    }
    before = open > 0 && open < 1 ? now : 0;
    const e = 1 - (1 - open) ** 3;
    wing.setAttribute("transform", `translate(0 134) scale(${(0.12 + 0.88 * e).toFixed(3)} ${(0.35 + 0.65 * e).toFixed(3)}) translate(0 -134)`);
  }
  function request() { frame ||= requestAnimationFrame(draw); }
  scroller?.addEventListener("scroll", request, { passive: true });
  const watcher = new ResizeObserver(() => art.isConnected ? request() : watcher.disconnect());
  watcher.observe(art);
  draw(0);
}
