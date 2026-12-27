// Le bonhomme des pages de lettres : debout au point de saut, en chute quand on fait défiler,
// puis sous voile, et enfin posé en courant à côté du dernier saut.
const poses = {
  stand: `<path d="M55 55 60 76 63 95H57" fill="none" stroke="currentColor" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M54 30 61 43 57 54" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><rect x="56" y="24" width="13" height="27" rx="5" fill="var(--suit)"/><path d="M51 30 53 52" fill="none" stroke="currentColor" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/><path d="M52 55 46 76 49 95H43" fill="none" stroke="currentColor" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M49 30 43 44 45 57" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="48" cy="12" r="10" fill="currentColor"/><path d="M38.5 11.5H47V16H39.5z" fill="var(--visor)"/>`,
  fall: `<path d="M8 8V-14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M30 -4V-42" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M53 4V-22" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M75 2V-52" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M98 6V-18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M40 32 48 17 38 7" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M72 36 88 32 99 15" fill="none" stroke="currentColor" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/><rect x="43" y="17" width="27" height="13" rx="5" fill="var(--suit)" transform="rotate(6 56 24)"/><path d="M40 33Q56 42 72 36" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><path d="M72 37 87 46 103 34" fill="none" stroke="currentColor" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M39 35 29 49 14 44" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="27" r="10" fill="currentColor"/><path d="M14.800 27.500 22 31 24 26.500 15.500 23.500z" fill="var(--visor)"/>`,
};

const SIZE = 0.377;
const TOP = 232;       // haut du dessin dans ses propres unités
const OPEN = 0.5;      // la voile s'ouvre
const TOUCH = 0.985;   // il touche le sol
const RUN = 70;        // distance courue
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = v => Math.min(1, Math.max(0, v));
const smooth = v => { v = clamp(v); return v * v * (3 - 2 * v); };
const mix = (a, b, t) => a + (b - a) * t;
const n1 = v => v.toFixed(1);

const sway = (angle, seconds, x, y) => calm.matches ? "" :
  `<animateTransform attributeName="transform" type="rotate" values="${-angle} ${x} ${y};${angle} ${x} ${y};${-angle} ${x} ${y}" keyTimes="0;.5;1" calcMode="spline" keySplines=".4 0 .6 1;.4 0 .6 1" dur="${seconds}s" repeatCount="indefinite"/>`;

const at = p => `${n1(p[0])} ${n1(p[1])}`;

// Voile de profil : une aile, bord d'attaque à gauche (sens de la marche), bord de fuite à droite.
// `down` va de 0 (en vol) à 1 (affalée derrière lui).
const THICK = [9, 20, 24, 22.5, 18, 11, 2.5];
const TAIL = [0, 0, 0, 0, 1, 4, 10]; // bord de fuite abaissé au freinage
const HEAP = [9, 24, 15, 27, 16, 22, 7];
function profile(down, ground, brake) {
  const fall = smooth(down / 0.62), heap = smooth((down - 0.42) / 0.58);
  const angle = (-6 + 10 * brake + 82 * fall) * Math.PI / 180, cos = Math.cos(angle), sin = Math.sin(angle);
  const turn = ([x, y]) => [x * cos - y * sin, Math.min(ground, x * sin + y * cos)];
  const top = [], low = [];
  for (let i = 0; i < 7; i++) {
    const s = i / 6, x = mix(-52, 46, s), y = -112 - 5 * Math.sin(Math.PI * s) + brake * TAIL[i], gx = mix(146, 58, s);
    const a = turn([x + (i ? 0 : 1), y - THICK[i]]), b = turn([x + (i ? 0 : 7), y + (i ? 0 : 1)]);
    top.push([mix(a[0], gx + 3, heap), mix(a[1], ground - HEAP[i], heap)]);
    low.push([mix(b[0], gx, heap), mix(b[1], ground, heap)]);
  }
  // Courbe souple passant par tous les points.
  const curve = pts => pts.slice(1).map((q, i) => {
    const o = pts[i - 1] ?? pts[i], p = pts[i], r = pts[i + 2] ?? q;
    return `C${at([p[0] + (q[0] - o[0]) / 6, p[1] + (q[1] - o[1]) / 6])} ${at([q[0] - (r[0] - p[0]) / 6, q[1] - (r[1] - p[1]) / 6])} ${at(q)}`;
  }).join("");
  const band = (k0, k1) => {
    const pick = k => low.map((p, i) => [mix(p[0], top[i][0], k), mix(p[1], top[i][1], k)]);
    return `M${at(pick(k1)[0])}${curve(pick(k1))}L${at(pick(k0)[6])}${curve(pick(k0).reverse())}z`;
  };
  let out = `<path d="${[1, 2, 4, 5].map(i => `M${at(low[i])}L3 0`).join("")}M${at(low[6])}L3 0" fill="none" stroke="currentColor" stroke-width="1.6"/>`;
  out += `<path d="${band(0, 1)}" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>`;
  out += `<path d="${band(0.3, 0.62)}" fill="var(--suit)" opacity="${n1(1 - heap)}"/>`;
  // Au sol, le tissu en tas laisse voir les autres caissons.
  if (heap > 0.05) for (const i of [1, 3, 5])
    out += `<path d="M${at(low[i])}L${at(top[i])}L${at(top[i + 1] ?? top[i])}L${at(low[i + 1] ?? low[i])}z" fill="var(--suit)" opacity="${n1(heap)}"/>`;
  return out;
}

// Le vol, en volume : la voile et le bonhomme tournent ensemble sur eux-mêmes.
// `turn` : 0 de face, 1 de profil vers la gauche (sa droite). `right`, `left` : commandes, 0 bras levé, 1 bras enfoncé.
function flight({ turn, right, left, open }) {
  const a = turn * Math.PI / 2, cos = Math.cos(a), sin = Math.sin(a);
  const flat = ([x, y, z]) => [x * cos - z * sin, y];
  const brake = Math.min(right, left);
  // La voile garde l'assiette du profil une fois tournée, pour enchaîner sur la course.
  const pitch = (-6 + 10 * brake) * Math.PI / 180 * sin, pc = Math.cos(pitch), ps = Math.sin(pitch);
  const wide = 0.12 + 0.88 * open, high = 0.35 + 0.65 * open;
  const cloth = point => { const [x, y] = flat(point); return [(x * pc - y * ps) * wide, (x * ps + y * pc) * high]; };
  const radius = mix(121, 128, sin), arch = mix(40, 5, sin) * Math.PI / 180;
  const rib = i => {
    const t = arch * (2 * i / 7 - 1), pull = mix(right, left, i / 7);
    const point = (j, lift) => {
      const out = radius + 5 * Math.sin(Math.PI * j / 6) - pull * TAIL[j] + lift;
      return [out * Math.sin(t), 16 - out * Math.cos(t), 52 - 98 * j / 6];
    };
    return { t, low: THICK.map((_, j) => cloth(point(j, 0))), top: THICK.map((h, j) => cloth(point(j, h))), puff: THICK.map((h, j) => cloth(point(j, h + 6 * cos))) };
  };
  const all = Array.from({ length: 8 }, (_, i) => rib(i));
  // Chaque caisson est dessiné par son contour, du plus loin au plus proche.
  const outline = points => {
    const sorted = [...points].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const half = list => { const h = []; for (const q of list) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(q); } return h.slice(0, -1); };
    return `M${[...half(sorted), ...half(sorted.reverse())].map(at).join("L")}z`;
  };
  const back = n => [n * 6 * cos + 2 * sin, 0];
  let lines = "", cells = "";
  all.forEach((q, i) => { for (const j of i === 7 ? [1, 2, 4, 5] : [i % 2 ? 1 : 4]) lines += `M${at(q.low[j])}L${at(back(i < 4 ? -1 : 1))}`; });
  for (let i = 0; i < 7; i++) {
    const p = all[i], q = all[i + 1], middle = p.puff.map((m, j) => [(m[0] + q.puff[j][0]) / 2, (m[1] + q.puff[j][1]) / 2]);
    const quarter = side => side.top.map((m, j) => [m[0] * 0.5 + middle[j][0] * 0.5, m[1] * 0.28 + middle[j][1] * 0.72]);
    cells += `<path d="${outline([...p.low, ...p.top, ...quarter(p), ...middle, ...quarter(q), ...q.top, ...q.low])}" fill="${i % 2 ? "var(--suit)" : "currentColor"}" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>`;
  }
  // Le côté de la voile, visible à mesure qu'il tourne.
  const side = all[7], strip = (k0, k1) => { const pick = k => side.low.map((m, j) => [mix(m[0], side.top[j][0], k), mix(m[1], side.top[j][1], k)]); return `M${[...pick(k1), ...pick(k0).reverse()].map(at).join("L")}z`; };
  const seen = clamp(sin * 3);
  cells += `<path d="${strip(0, 1)}" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" opacity="${n1(seen)}"/><path d="${strip(0.3, 0.62)}" fill="var(--suit)" opacity="${n1(seen)}"/>`;

  // Le corps : mêmes articulations de face et de profil.
  const limb = (points, width) => `<path d="M${points.map(q => at(flat(q))).join("L")}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const hand = (n, pull) => [n * (14 + 5 * pull), mix(-41, 26, pull), mix(13, 19, pull)];
  const arm = (n, pull) => limb([[n * 7, 0, 0], [n * (18 + 5 * Math.sin(Math.PI * pull)), mix(-17, 15, pull), mix(15, 7, pull)], hand(n, pull)], 7);
  const leg = (n, knee, foot) => limb([[n * 5, 24, 0], [n * 7, 43, knee], [n * 7, 61, foot], [n * 8, 62, foot + 5]], 9.5);
  const toggles = [[-1, right, all[0]], [1, left, side]].map(([n, pull, q]) => `M${at(flat(hand(n, pull)))}L${at(q.low[6])}`).join("");
  const head = -4 * sin, eye = mix(13, 8.5, sin);
  return `<path d="${lines}" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="${toggles}" fill="none" stroke="currentColor" stroke-width="1.2" opacity="${n1(open)}"/>${cells}
    ${arm(-1, right)}${leg(-1, 3, 4)}
    <rect x="${n1(9.5 * sin - 6)}" y="-6" width="12" height="25" rx="5" fill="var(--suit)"/>
    <path d="M0 0L0 20" stroke="currentColor" stroke-width="${n1(mix(20, 17, sin))}" stroke-linecap="round"/>
    <path d="M${n1(-6 * cos)} -5V14H${n1(6 * cos)}V-5" fill="none" stroke="var(--suit)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity="${n1(clamp(1 - sin * 1.8))}"/>
    ${leg(1, 9, 16)}${arm(1, left)}<circle cx="${n1(head)}" cy="-19" r="10" fill="currentColor"/>
    <rect x="${n1(-9.2 * sin - eye / 2)}" y="-21" width="${n1(eye)}" height="5" rx="${n1(2.5 * cos)}" fill="var(--visor)"/>`;
}

// La course, de profil vers la gauche. `stride` avance avec la distance, `effort` retombe à l'arrêt.
function runner(stride, effort) {
  const line = (points, width) => `<path d="M${points.map(p => p.map(n1).join(" ")).join("L")}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const step = ([x, y], length, angle) => [x - length * Math.sin(angle), y + length * Math.cos(angle)];
  const leg = phase => {
    const thigh = 0.85 * Math.sin(phase) * effort + 0.12, knee = step([53, 55], 21, thigh);
    const foot = step(knee, 21, thigh - (0.25 + 1.1 * Math.max(0, Math.cos(phase))) * effort - 0.12);
    return line([[53, 55], knee, foot, [foot[0] - 5, foot[1]]], 9.5);
  };
  const arm = phase => {
    const upper = 0.9 * Math.sin(phase) * effort + 0.1, elbow = step([51, 31], 14, upper);
    return line([[51, 31], elbow, step(elbow, 13, upper + 0.2 + 1.2 * effort)], 7);
  };
  return `<g transform="rotate(${n1(-9 * effort)} 53 95)">${arm(stride)}${leg(stride + Math.PI)}
    <rect x="56" y="24" width="11" height="25" rx="5" fill="var(--suit)"/>${line([[51, 30], [53, 52]], 17)}${leg(stride)}${arm(stride + Math.PI)}
    <circle cx="48" cy="12" r="10" fill="currentColor"/><path d="M38.5 11.5H47V16H39.5z" fill="var(--visor)"/></g>`;
}

// `scroller` absent : page sans saut, il reste debout.
export function addJumper(art, spot, scroller) {
  const root = document.createElementNS("http://www.w3.org/2000/svg", "g");
  root.setAttribute("class", "jumper");
  root.style.cssText = `color:${spot.body};--suit:${spot.suit};--visor:${spot.visor}`;
  // Chaque pose est centrée sur le buste, pour passer de l'une à l'autre sans saccade.
  root.innerHTML = `<path class="floor" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0"/>
    <g class="man">
      <g data-pose="stand"><g transform="translate(-52 -55)">${poses.stand}</g></g>
      <g data-pose="fall"><g>${sway(3, 2.4, 0, 0)}<g transform="translate(-58 -32)">${poses.fall}</g></g></g>
      <g data-pose="sail"></g>
      <g data-pose="run"><g transform="translate(-2 -23)" class="drape"></g><g transform="translate(-52 -55)" class="legs"></g></g>
    </g>`;
  art.append(root);
  const $ = selector => root.querySelector(selector);
  const man = $(".man"), floor = $(".floor"), drape = $(".drape"), legs = $(".legs");
  const pose = Object.fromEntries([...man.children].map(g => [g.dataset.pose, g]));
  const flip = spot.right ? -1 : 1;
  const start = { x: spot.x, y: spot.y - 42 * SIZE };
  const last = scroller?.querySelector("li:last-child b");
  const alone = scroller?.querySelectorAll("li").length === 1;
  let opened = 0, landed = 0, frame = 0, before = 0, clock = 0, p = null;

  function draw(now) {
    frame = 0;
    const box = art.getBoundingClientRect();
    if (!box.width) return;
    const passed = before ? Math.min(40, now - before) : 16;
    before = 0;
    const range = scroller ? scroller.scrollHeight - scroller.clientHeight : 0;
    const goalP = range > 0 ? clamp(scroller.scrollTop / range) : 0;
    const keepGoing = () => { before = now; request(); };

    // Il suit le doigt, mais la voile garde son inertie : un geste brusque ne la fait pas tourner d'un coup.
    if (p === null || calm.matches) p = goalP;
    else if (landed === 0 && p !== goalP) {
      const gap = goalP - p, speed = gap < 0 ? 2.4 : p < OPEN ? 1.5 : 0.21;
      const step = Math.min(Math.abs(gap) * (1 - Math.exp(-passed / 70)), speed * passed / 1000);
      p = Math.abs(gap) < 0.001 ? goalP : p + Math.sign(gap) * step;
      keepGoing();
    }

    // La course se joue seule une fois au sol, et se rembobine si on remonte.
    const grounded = p >= TOUCH && goalP >= TOUCH;
    if (calm.matches) landed = grounded ? 1 : 0;
    else if (grounded && landed < 1) { landed = Math.min(1, landed + passed / 1900); keepGoing(); }
    else if (!grounded && landed > 0) { landed = Math.max(0, landed - passed / 450); keepGoing(); }

    let x = start.x, y = start.y, name = "stand";
    if (p >= 0.015) {
      // Arrivée : à droite du dernier numéro, les pieds sur la ligne du texte.
      const scale = Math.max(box.width / 390, box.height / 612), text = last.getBoundingClientRect();
      // Un saut unique reste collé en bas de l'écran : il est déjà à sa place.
      const toEnd = alone ? 0 : scroller.scrollTop - range;
      const goal = { x: (text.right - box.left - box.width / 2) / scale + 195 + 21, feet: (text.bottom + toEnd - box.top) / scale + TOP - 6 };
      const touch = { x: goal.x + RUN, y: goal.feet - 45 * SIZE };
      const height = start.y + (touch.y - start.y) * 0.56;
      if (landed > 0) {
        name = "run";
        const u = clamp(landed / 0.72), gone = 1 - (1 - u) ** 2;
        x = touch.x - RUN * gone;
        y = goal.feet - 45 * SIZE;
        const down = clamp((landed - 0.08) / 0.8);
        drape.innerHTML = profile(down, 68, 1);
        legs.innerHTML = runner(gone * 17, smooth(landed / 0.07) * (1 - smooth((u - 0.6) / 0.4)));
        floor.setAttribute("d", `M${n1(goal.x - 9)} ${n1(goal.feet + 1.5)}H${n1(goal.x + 72)}`);
      } else if (p < OPEN) {
        name = "fall";
        const f = p / OPEN, aside = clamp(f / 0.25);
        x = mix(start.x, spot.lane, aside * (2 - aside)) + ((spot.end ?? spot.lane) - spot.lane) * clamp((f - 0.25) / 0.75);
        y = mix(start.y, height, f);
      } else {
        name = "sail";
        const g = clamp((p - OPEN) / (TOUCH - OPEN));
        if (calm.matches) opened = 1;
        else { opened = Math.min(1, opened + passed / 700); clock += passed / 1000; keepGoing(); }
        // Bras droit enfoncé, la voile s'incline et tourne ; bras relevé en sortie de virage.
        const turn = smooth((g - 0.12) / 0.5), pull = smooth((g - 0.07) / 0.13) * (1 - smooth((g - 0.46) / 0.16));
        // Juste avant le sol, les deux bras descendent ensemble : il freine.
        const flare = smooth((g - 0.8) / 0.17);
        const roll = -15 * pull + 3 * Math.sin(clock * 1.25) * (1 - smooth((g - 0.6) / 0.2)) * smooth(opened);
        x = mix(spot.end ?? spot.lane, touch.x, smooth((g - 0.16) / 0.84));
        // La descente ralentit au freinage.
        const slow = g < 0.8 ? g * 1.12 : 0.896 + 0.104 * (1 - (1 - (g - 0.8) / 0.2) ** 2);
        y = mix(height, touch.y, slow);
        pose.sail.innerHTML = `<g transform="rotate(${n1(roll)} 0 -120) translate(-2 -23)">${flight({ turn, right: Math.max(0.85 * pull, flare), left: flare, open: 1 - (1 - opened) ** 3 })}</g>`;
      }
    }
    if (name !== "sail" && name !== "run") opened = 0;
    floor.setAttribute("opacity", n1(smooth(landed * 4)));
    for (const key in pose) pose[key].setAttribute("opacity", key === name ? 1 : 0);
    const turn = name === "stand" || name === "fall" ? flip : 1;
    man.setAttribute("transform", `translate(${n1(x)} ${n1(y)}) scale(${SIZE * turn} ${SIZE})`);
    // Devant une partie sombre du décor, ses deux couleurs s'échangent.
    const dark = spot.shade && name !== "stand" && x > spot.shade[0] && x < spot.shade[1];
    root.style.color = dark ? spot.suit : spot.body;
    root.style.setProperty("--suit", dark ? spot.body : spot.suit);
    root.style.setProperty("--visor", dark ? spot.body : spot.visor);

  }
  function request() { frame ||= requestAnimationFrame(draw); }
  scroller?.addEventListener("scroll", request, { passive: true });
  const watcher = new ResizeObserver(() => art.isConnected ? request() : watcher.disconnect());
  watcher.observe(art);
  draw(0);
}
