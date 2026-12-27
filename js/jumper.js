// Le bonhomme des pages de lettres : debout au point de saut, en chute quand on fait défiler,
// puis sous voile, et enfin posé en courant à côté du dernier saut.
const poses = {
  stand: `<path d="M55 55 60 76 63 95H57" fill="none" stroke="currentColor" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M54 30 61 43 57 54" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><rect x="56" y="24" width="13" height="27" rx="5" fill="var(--suit)"/><path d="M51 30 53 52" fill="none" stroke="currentColor" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/><path d="M52 55 46 76 49 95H43" fill="none" stroke="currentColor" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M49 30 43 44 45 57" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="48" cy="12" r="10" fill="currentColor"/><path d="M38.5 11.5H47V16H39.5z" fill="var(--visor)"/>`,
};

const SIZE = 0.377;
const TOP = 232;       // haut du dessin dans ses propres unités
const OPEN = 0.5;      // il ouvre sa voile
const TOUCH = 0.985;   // il touche le sol
const RUN = 70;        // distance courue
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = v => Math.min(1, Math.max(0, v));
const smooth = v => { v = clamp(v); return v * v * (3 - 2 * v); };
const mix = (a, b, t) => a + (b - a) * t;
const n1 = v => v.toFixed(1);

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

// Le bonhomme et sa voile en volume, de la chute au vol. Repère du corps : [côté, vers les pieds, vers l'avant],
// depuis les épaules ; le côté négatif est sa droite.
// `turn` : -1 de profil vers la droite, 0 de face, 1 de profil vers la gauche. `prone` : 1 à plat ventre, 0 debout.
const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const poseAt = (from, to, t) => from.map((joint, i) => blend(joint, to[i], t));
const ARMS = { // [coude, main]
  right: { box: [[-12, 8, -16], [-16, -2, -26]], grab: [[-16, 15, -21], [-8, 33, -14]], throw: [[-14, 5, -20], [-18, 4, -37]] },
  left: { box: [[12, -11, 16], [16, -26, 11]], reach: [[9, -20, 7], [6, -42, 5]] },
};
const hanging = (n, pull) => [[n * (18 + 5 * Math.sin(Math.PI * pull)), mix(-17, 15, pull), mix(15, 7, pull)], [n * (14 + 5 * pull), mix(-41, 26, pull), mix(13, 19, pull)]];
const stroke = (points, width) => `<path d="M${points.map(at).join("L")}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

function body({ turn, prone, arms }) {
  const a = turn * Math.PI / 2, cos = Math.cos(a), sin = Math.sin(a), side = Math.abs(sin);
  const b = prone * Math.PI / 2, cb = Math.cos(b), sb = Math.sin(b), k = clamp(prone);
  const flat = ([x, y, z]) => [x * cos - (z * cb - y * sb) * sin, y * cb + z * sb];
  const joints = (list, width) => stroke(list.map(flat), width);
  const arm = n => joints([[n * 7, 0, 0], ...arms[n < 0 ? 0 : 1]], 7);
  const leg = n => {
    const hang = n < 0 ? [[-7, 43, 3], [-7, 61, 4], [-8, 62, 9]] : [[7, 43, 9], [7, 61, 16], [8, 62, 21]];
    const lying = n < 0 ? [[-9, 48, -1], [-11, 59, -18], [-11, 60, -19]] : [[9, 47, 13], [11, 63, 1], [11, 64, 0]];
    return joints([[n * 5, mix(24, 32, k), mix(0, 3, k)], ...poseAt(hang, lying, k)], 9.5);
  };
  const far = turn < 0 ? 1 : -1;
  const pack = flat([0, mix(6.5, 16.5, k), -9.5]), long = mix(25, 27, k), tilt = Math.atan2(sb * -sin, cb) * 180 / Math.PI;
  const wide = mix(13, 12, side);
  const hip = flat([0, mix(20, 30, k), mix(0, 2, k)]), belly = flat([0, mix(10, 16, k), mix(0, 8, k)]);
  const head = flat([0, mix(-19, -16, k), mix(4, -6, k)]), eye = mix(13, 8.5, side);
  const strap = [[-6, -5, 0], [-6, 14, 0], [6, 14, 0], [6, -5, 0]].map(flat).map(at).join("L");
  return `${arm(far)}${leg(far)}
    <rect x="${n1(-wide / 2)}" y="${n1(-long / 2)}" width="${n1(wide)}" height="${n1(long)}" rx="5" fill="var(--suit)" transform="translate(${at(pack)}) rotate(${n1(tilt)})"/>
    <path d="M0 0Q${at(belly)} ${at(hip)}" fill="none" stroke="currentColor" stroke-width="${n1(mix(20, 16.5, Math.max(side, k)))}" stroke-linecap="round"/>
    <path d="M${strap}" fill="none" stroke="var(--suit)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity="${n1(clamp(1 - side * 1.8) * (1 - k))}"/>
    ${leg(-far)}${arm(-far)}<circle cx="${n1(head[0])}" cy="${n1(head[1])}" r="10" fill="currentColor"/>
    <rect x="${n1(head[0] - 5.2 * sin - eye / 2)}" y="${n1(head[1] - 2)}" width="${n1(eye)}" height="5" rx="${n1(2.5 * Math.abs(cos))}" fill="var(--visor)"/>`;
}
// Position à l'écran d'un point du corps.
function spotOn(point, turn, prone) {
  const a = turn * Math.PI / 2, b = prone * Math.PI / 2, [x, y, z] = point;
  return [x * Math.cos(a) - (z * Math.cos(b) - y * Math.sin(b)) * Math.sin(a), y * Math.cos(b) + z * Math.sin(b)];
}

// `spread` : largeur dépliée. `stretch` : longueur de suspentes sortie du sac.
function canopy({ turn, right, left, spread, stretch, hands }) {
  const a = turn * Math.PI / 2, cos = Math.cos(a), sin = Math.sin(a), side = Math.abs(sin), near = sin < 0 ? 0 : 7;
  const brake = Math.min(right, left);
  // La voile garde l'assiette du profil une fois tournée, pour enchaîner sur la course.
  const pitch = (-6 + 10 * brake) * Math.PI / 180 * sin, pc = Math.cos(pitch), ps = Math.sin(pitch);
  const cloth = ([x0, y, z]) => { const x = x0 * cos - z * sin; return [(x * pc - y * ps) * spread, (x * ps + y * pc) * stretch]; };
  const radius = mix(121, 128, side), arch = mix(40, 5, side) * Math.PI / 180;
  const rib = i => {
    const t = arch * (2 * i / 7 - 1), pull = mix(right, left, i / 7);
    const point = (j, lift) => {
      const out = radius + 5 * Math.sin(Math.PI * j / 6) - pull * TAIL[j] + lift;
      return [out * Math.sin(t), 16 - out * Math.cos(t), 52 - 98 * j / 6];
    };
    return { low: THICK.map((_, j) => cloth(point(j, 0))), top: THICK.map((h, j) => cloth(point(j, h))), puff: THICK.map((h, j) => cloth(point(j, h + 6 * Math.abs(cos)))) };
  };
  const all = Array.from({ length: 8 }, (_, i) => rib(i));
  // Chaque caisson est dessiné par son contour, du plus loin au plus proche.
  const outline = points => {
    const sorted = [...points].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const half = list => { const h = []; for (const q of list) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(q); } return h.slice(0, -1); };
    return `M${[...half(sorted), ...half(sorted.reverse())].map(at).join("L")}z`;
  };
  const back = n => [n * 6 * cos + 2 * sin, 0];
  let lines = "";
  const cells = [];
  all.forEach((q, i) => { for (const j of i === near ? [1, 2, 4, 5] : [i % 2 ? 1 : 4]) lines += `M${at(q.low[j])}L${at(back(i < 4 ? -1 : 1))}`; });
  for (let i = 0; i < 7; i++) {
    const p = all[i], q = all[i + 1], middle = p.puff.map((m, j) => [(m[0] + q.puff[j][0]) / 2, (m[1] + q.puff[j][1]) / 2]);
    const quarter = rim => rim.top.map((m, j) => [m[0] * 0.5 + middle[j][0] * 0.5, m[1] * 0.28 + middle[j][1] * 0.72]);
    cells.push(`<path d="${outline([...p.low, ...p.top, ...quarter(p), ...middle, ...quarter(q), ...q.top, ...q.low])}" fill="${i % 2 ? "var(--suit)" : "currentColor"}" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>`);
  }
  if (near === 0) cells.reverse();
  // Le côté de la voile, visible à mesure qu'il tourne.
  const edge = all[near], strip = (k0, k1) => { const pick = k => edge.low.map((m, j) => [mix(m[0], edge.top[j][0], k), mix(m[1], edge.top[j][1], k)]); return `M${[...pick(k1), ...pick(k0).reverse()].map(at).join("L")}z`; };
  const seen = clamp(side * 3);
  const toggles = hands.map((hand, i) => `M${at(hand)}L${at(all[i ? 7 : 0].low[6])}`).join("");
  return `<path d="${lines}" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="${toggles}" fill="none" stroke="currentColor" stroke-width="1.2" opacity="${n1(clamp(spread * 4 - 3))}"/>${cells.join("")}
    <path d="${strip(0, 1)}" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" opacity="${n1(seen)}"/><path d="${strip(0.3, 0.62)}" fill="var(--suit)" opacity="${n1(seen)}"/>`;
}

function flight({ turn, right, left }) {
  const arms = [hanging(-1, right), hanging(1, left)];
  return canopy({ turn, right, left, spread: 1, stretch: 1, hands: arms.map(m => spotOn(m[1], turn, 0)) }) + body({ turn, prone: 0, arms });
}

// Chute puis ouverture. `t` : 0 en chute, 1 sous voile. `facing` : sens de la chute (1 vers la gauche).
const SPEED = [[8, 8, -14], [30, -4, -42], [53, 4, -22], [75, 2, -52], [98, 6, -18]];
function opening(t, facing) {
  const during = (from, to) => smooth((t - from) / (to - from));
  // 1. bras gauche devant, main droite à l'extracteur ; 2. lancer ; 3. retour ; 4. bras levés sous voile.
  let left = poseAt(ARMS.left.box, ARMS.left.reach, during(0, 0.15) * (1 - during(0.42, 0.56)));
  let right = poseAt(ARMS.right.box, ARMS.right.grab, during(0, 0.15));
  right = poseAt(poseAt(right, ARMS.right.throw, during(0.21, 0.3)), ARMS.right.box, during(0.36, 0.5));
  const up = during(0.68, 0.93);
  left = poseAt(left, hanging(1, 0), up);
  right = poseAt(right, hanging(-1, 0), up);

  // Les suspentes tendues le redressent : les jambes passent sous lui avec un léger élan.
  const prone = 1 - during(0.6, 0.86) - 0.13 * Math.sin(Math.PI * clamp((t - 0.78) / 0.22));
  const turn = facing * (1 - during(0.7, 1));
  const k = clamp(prone);
  const from = `translate(${n1(mix(-2, -18 * facing, k))} ${n1(mix(-23, 1, k))})`;

  const pack = spotOn([0, 18, -14], turn, prone), hand = spotOn(right[1], turn, prone);
  const stretch = mix(0.12, 1, during(0.47, 0.64));
  const fill = clamp((t - 0.64) / 0.3);
  const spread = 0.09 + 0.1 * during(0.6, 0.72) + 0.81 * smooth(fill) + 0.07 * Math.sin(Math.PI * clamp((t - 0.86) / 0.14));
  // Tant qu'il est à plat ventre, tout part du sac ; debout, des épaules.
  const shift = [pack[0] * 0.85 * k, pack[1] * 0.6 * k];
  let art = "", held = "";
  const out = t > 0.47;
  if (out) art += `<g transform="translate(${at(shift)})">${canopy({ turn, right: 0, left: 0, spread, stretch, hands: [right, left].map(m => { const q = spotOn(m[1], turn, prone); return [q[0] - shift[0], q[1] - shift[1]]; }) })}</g>`;

  // L'extracteur : dans la main, puis lancé, il monte et tend la ligne d'extraction.
  if (t > 0.13 && t < 1) {
    const free = clamp((t - 0.28) / 0.2), rise = 1 - (1 - free) ** 2;
    const root = out ? [shift[0], shift[1] - 128 * stretch] : pack;
    const top = [shift[0] + 4 * facing, out ? root[1] - mix(88, 52, during(0.64, 1)) : mix(hand[1], -104, rise)];
    const chute = free === 0 ? hand : out ? top : [mix(hand[0], top[0], rise), top[1]];
    const slack = (1 - rise) * 26 * facing, gone = 1 - during(0.86, 1), size = smooth(free * 2);
    if (free > 0) art = `<path d="M${at(root)}Q${n1((root[0] + chute[0]) / 2 + slack)} ${n1((root[1] + chute[1]) / 2)} ${at([chute[0], chute[1] + 10 * size])}" fill="none" stroke="currentColor" stroke-width="1.8" opacity="${n1(gone)}"/>` + art;
    const w = mix(6.5, 14, size), h = mix(6.5, 12, size), [cx, cy] = chute;
    const cap = `<path d="M${n1(cx - w)} ${n1(cy)}C${n1(cx - w)} ${n1(cy - h * 1.35)} ${n1(cx + w)} ${n1(cy - h * 1.35)} ${n1(cx + w)} ${n1(cy)}Q${n1(cx)} ${n1(cy + mix(6, 3, size))} ${n1(cx - w)} ${n1(cy)}zM${n1(cx - w)} ${n1(cy)}L${n1(cx)} ${n1(cy + 10 * size)}L${n1(cx + w)} ${n1(cy)}" fill="var(--suit)" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" opacity="${n1(gone)}"/>`;
    if (free === 0) held = cap; else art += cap;
  }
  const wind = 1 - during(0.58, 0.72);
  const speed = wind > 0.02 ? `<path d="${SPEED.map(([x, y1, y2]) => `M${(x - 58) * facing} ${y1 - 32}V${y2 - 32}`).join("")}" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity="${n1(wind)}"/>` : "";
  return `${speed}<g transform="${from}">${art}${body({ turn, prone, arms: [right, left] })}${held}</g>`;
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
      <g data-pose="air"></g>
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
    // L'ouverture, elle, se joue seule dès qu'il arrive à sa hauteur, et se rembobine si on remonte.
    if (p === null) p = goalP;
    if (calm.matches) { p = goalP; opened = p >= OPEN ? 1 : 0; }
    else if (landed === 0) {
      const aim = Math.min(Math.max(goalP, opened > 0 ? OPEN : 0), opened < 1 ? OPEN : 1);
      if (p !== aim) {
        const gap = aim - p, speed = gap < 0 ? 2.4 : p < OPEN ? 1.5 : 0.31;
        const step = Math.min(Math.abs(gap), Math.max(Math.abs(gap) * (1 - Math.exp(-passed / 70)), passed / 4000), speed * passed / 1000);
        p = Math.abs(gap) < 0.001 ? aim : p + Math.sign(gap) * step;
        keepGoing();
      } else if (p === OPEN && goalP >= OPEN && opened < 1) { opened = Math.min(1, opened + passed / 2100); keepGoing(); }
      else if (p === OPEN && goalP < OPEN && opened > 0) { opened = Math.max(0, opened - passed / 900); keepGoing(); }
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
      const pull = start.y + (touch.y - start.y) * 0.38, height = start.y + (touch.y - start.y) * 0.64;
      if (landed > 0) {
        name = "run";
        const u = clamp(landed / 0.72), gone = 1 - (1 - u) ** 2;
        x = touch.x - RUN * gone;
        y = goal.feet - 45 * SIZE;
        const down = clamp((landed - 0.08) / 0.8);
        drape.innerHTML = profile(down, 68, 1);
        legs.innerHTML = runner(gone * 17, smooth(landed / 0.07) * (1 - smooth((u - 0.6) / 0.4)));
        floor.setAttribute("d", `M${n1(goal.x - 9)} ${n1(goal.feet + 1.5)}H${n1(goal.x + 72)}`);
      } else if (opened < 1) {
        name = "air";
        const f = clamp(p / OPEN), aside = clamp(f / 0.25);
        x = mix(start.x, spot.lane, aside * (2 - aside)) + ((spot.end ?? spot.lane) - spot.lane) * clamp((f - 0.25) / 0.75);
        // La voile le freine sans jamais l'arrêter : la descente continue jusqu'au virage.
        y = mix(start.y, pull, f) + (height - pull) * (1 - (1 - opened) ** 1.12);
        if (!calm.matches) { clock += passed / 1000; keepGoing(); }
        const wobble = calm.matches ? 0 : 3 * Math.sin(clock * 2.6) * (1 - smooth(opened * 4));
        pose.air.innerHTML = `<g transform="rotate(${n1(wobble)})">${opening(opened, flip)}</g>`;
      } else {
        name = "sail";
        const g = clamp((p - OPEN) / (TOUCH - OPEN));
        if (!calm.matches) { clock += passed / 1000; keepGoing(); }
        // Bras droit enfoncé, la voile s'incline et tourne ; bras relevé en sortie de virage.
        const turn = smooth((g - 0.03) / 0.55), pull = smooth(g / 0.12) * (1 - smooth((g - 0.46) / 0.16));
        // Juste avant le sol, les deux bras descendent ensemble : il freine.
        const flare = smooth((g - 0.8) / 0.17);
        const roll = -15 * pull + 3 * Math.sin(clock * 1.25) * (1 - smooth((g - 0.6) / 0.2)) * smooth(g / 0.06);
        x = mix(spot.end ?? spot.lane, touch.x, smooth((g - 0.06) / 0.94));
        // La descente ralentit au freinage.
        const slow = g < 0.8 ? g * 1.12 : 0.896 + 0.104 * (1 - (1 - (g - 0.8) / 0.2) ** 2);
        y = mix(height, touch.y, slow);
        pose.sail.innerHTML = `<g transform="rotate(${n1(roll)} 0 -120) translate(-2 -23)">${flight({ turn, right: Math.max(0.85 * pull, flare), left: flare })}</g>`;
      }
    }
    floor.setAttribute("opacity", n1(smooth(landed * 4)));
    for (const key in pose) pose[key].setAttribute("opacity", key === name ? 1 : 0);
    const turn = name === "stand" ? flip : 1;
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
