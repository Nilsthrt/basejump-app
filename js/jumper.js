// Le bonhomme des pages de lettres : debout au point de saut, en chute quand on fait défiler,
// puis sous voile, et enfin posé en courant à côté du dernier saut.
const poses = {
  stand: `<path d="M55 55 60 76 63 95H57" fill="none" stroke="currentColor" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M54 30 61 43 57 54" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><rect x="56" y="24" width="13" height="27" rx="5" fill="var(--suit)"/><path d="M51 30 53 52" fill="none" stroke="currentColor" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/><path d="M52 55 46 76 49 95H43" fill="none" stroke="currentColor" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M49 30 43 44 45 57" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="48" cy="12" r="10" fill="currentColor"/><path d="M38.5 11.5H47V16H39.5z" fill="var(--visor)"/>`,
};

export const SIZE = 0.377;
const TOP = 232;       // haut du dessin dans ses propres unités
const OPEN = 0.5;      // il ouvre sa voile
const TOUCH = 0.985;   // il touche le sol
// Le saut, en temps réel : l'élan le lance vers l'avant, sans remonter, puis la gravité le prend
// et l'air le retient de plus en plus.
const DRAG = 0.9;      // secondes pour approcher sa vitesse maximale
const KICK = 0.08;     // force de l'impulsion vers le haut, en part de cette vitesse
const FALL = 1.4;      // secondes entre l'impulsion et la main à l'extracteur
const DEPLOY = 1700;   // millisecondes, de la main à l'extracteur jusqu'à la voile ouverte
const PUSH = 430;      // millisecondes pour fléchir et pousser
const HEIGHT = 0.64;   // part de la descente faite quand la voile vole
const GLIDE = 0.5;     // vitesse sous voile, en part de la vitesse maximale de chute
const speedAt = t => 1 - (1 + KICK) * Math.exp(-t / DRAG);
const fallen = t => t - DRAG * (1 + KICK) * (1 - Math.exp(-t / DRAG));
const DROP = fallen(FALL);
// Vitesse pendant l'ouverture : il tombe toujours tant que la voile n'est pas gonflée, puis elle le freine.
const slowing = o => { const k = Math.min(1, Math.max(0, (o - 0.6) / 0.34)); return speedAt(FALL + o * DEPLOY / 1000) * (1 - k * k * (3 - 2 * k)) + GLIDE * k * k * (3 - 2 * k); };
const BRAKED = [0];
for (let i = 0; i < 100; i++) BRAKED.push(BRAKED[i] + slowing((i + 0.5) / 100) * DEPLOY / 1e5);
const braked = o => { const i = Math.min(99, Math.floor(o * 100)); return BRAKED[i] + (BRAKED[i + 1] - BRAKED[i]) * (o * 100 - i); };
const PULL = HEIGHT * DROP / (DROP + BRAKED[100]);
const RUN = 70;        // distance courue
export const calm = matchMedia("(prefers-reduced-motion: reduce)");
export const clamp = v => Math.min(1, Math.max(0, v));
export const smooth = v => { v = clamp(v); return v * v * (3 - 2 * v); };
export const mix = (a, b, t) => a + (b - a) * t;
export const n1 = v => v.toFixed(1);

export const at = p => `${n1(p[0])} ${n1(p[1])}`;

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
// En vol, la voile et lui s'inclinent chacun à son rythme. `bank` : angle en radians, positif vers sa gauche.
// `dive` : la voile pique du nez et passe devant lui ; négatif, il passe devant elle, comme au freinage.
export const HUB = -62; // point autour duquel l'ensemble bascule, entre la voile et lui
export function lean3([x, y, z], bank, dive, hub) {
  const up = y - hub, z1 = z * Math.cos(dive) - up * Math.sin(dive), y1 = z * Math.sin(dive) + up * Math.cos(dive);
  return [x * Math.cos(bank) - y1 * Math.sin(bank), x * Math.sin(bank) + y1 * Math.cos(bank) + hub, z1];
}
const LEVEL = { bank: 0, dive: 0 };
const ARMS = { // [coude, main]
  right: { box: [[-12, 8, -16], [-16, -2, -26]], grab: [[-16, 15, -21], [-8, 33, -14]], throw: [[-14, 5, -20], [-18, 4, -37]] },
  left: { box: [[12, -11, 16], [16, -26, 11]], reach: [[9, -20, 7], [6, -42, 5]] },
};
export const hanging = (n, pull) => [[n * (18 + 5 * Math.sin(Math.PI * pull)), mix(-17, 15, pull), mix(15, 7, pull)], [n * (14 + 5 * pull), mix(-41, 26, pull), mix(13, 19, pull)]];
export const stroke = (points, width) => `<path d="M${points.map(at).join("L")}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

function body({ turn, prone, arms, firm = 0, tilt: hang = null }) {
  const a = turn * Math.PI / 2, cos = Math.cos(a), sin = Math.sin(a), side = Math.abs(sin);
  const b = prone * Math.PI / 2, cb = Math.cos(b), sb = Math.sin(b), k = clamp(prone);
  const flat = point => spotOn(point, turn, prone, hang);
  const joints = (list, width) => stroke(list.map(flat), width);
  const arm = n => joints([[n * 7, 0, 0], ...arms[n < 0 ? 0 : 1]], 7);
  const leg = n => {
    const hang = n < 0 ? [[-7, 43, 3], [-7, 61, 4], [-8, 62, 9]] : [[7, 43, 9], [7, 61, 16], [8, 62, 21]];
    const lying = n < 0 ? [[-9, 48, -1], [-11, 59, -18], [-11, 60, -19]] : [[9, 47, 13], [11, 63, 1], [11, 64, 0]];
    return joints([[n * 5, mix(24, 32, k), mix(0, 3, k)], ...poseAt(poseAt(hang, lying, k), [[n * 6, 44, 0], [n * 6, 63, -3], [n * 6, 65, 2]], firm)], 9.5);
  };
  const far = sin < 0 ? 1 : -1;
  const pack = flat([0, mix(6.5, 16.5, k), -9.5]), up = flat([0, 0, -9.5]), down = flat([0, 20, -9.5]);
  const long = mix(25, 27, k) * (hang ? Math.max(0.6, Math.hypot(down[0] - up[0], down[1] - up[1]) / 20) : 1), tilt = Math.atan2(up[0] - down[0], down[1] - up[1]) * 180 / Math.PI;
  const wide = mix(13, 12, side);
  const hip = flat([0, mix(20, 30, k), mix(0, 2, k)]), belly = flat([0, mix(10, 16, k), mix(0, 8, k)]);
  const head = flat([0, mix(-19, -16, k), mix(4, -6, k)]), eye = mix(13, 8.5, side);
  const strap = [[-6, -5, 0], [-6, 14, 0], [6, 14, 0], [6, -5, 0]].map(flat).map(at).join("L");
  // De dos, le sac passe devant lui et la visière disparaît.
  const behind = cos < -0.3 && k < 0.5;
  const bag = `<rect x="${n1(-wide / 2)}" y="${n1(-long / 2)}" width="${n1(wide)}" height="${n1(long)}" rx="5" fill="var(--suit)" transform="translate(${at(pack)}) rotate(${n1(tilt)})"/>`;
  return `${arm(far)}${leg(far)}${behind ? "" : bag}
    <path d="M${at(flat([0, 0, 0]))}Q${at(belly)} ${at(hip)}" fill="none" stroke="currentColor" stroke-width="${n1(mix(20, 16.5, Math.max(side, k)))}" stroke-linecap="round"/>
    <path d="M${strap}" fill="none" stroke="var(--suit)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity="${n1(cos < 0 ? 0 : clamp(1 - side * 1.8) * (1 - k))}"/>
    ${behind ? bag : ""}${leg(-far)}${arm(-far)}<circle cx="${n1(head[0])}" cy="${n1(head[1])}" r="10" fill="currentColor"/>
    <rect x="${n1(head[0] - 5.2 * sin - eye / 2)}" y="${n1(head[1] - 2)}" width="${n1(eye)}" height="5" rx="${n1(2.5 * Math.abs(cos))}" fill="var(--visor)" opacity="${n1(clamp((cos + 0.75) * 3))}" transform="rotate(${n1((hang?.bank ?? 0) * cos * 180 / Math.PI)} ${at(head)})"/>`;
}
// Position à l'écran d'un point du corps.
// `tilt` : inclinaison du corps sous voile, et place de ses épaules. Ses jambes, plus loin, traînent un peu plus.
function spotOn([x, y, z], turn, prone, tilt = null) {
  const a = turn * Math.PI / 2, b = prone * Math.PI / 2;
  let spot = [x, y * Math.cos(b) + z * Math.sin(b), z * Math.cos(b) - y * Math.sin(b)];
  if (tilt) spot = lean3(spot, tilt.bank + tilt.trail * clamp((spot[1] - 18) / 44), tilt.dive, 0);
  const [dx, dy] = tilt?.at ?? [0, 0];
  return [spot[0] * Math.cos(a) - spot[2] * Math.sin(a) + dx, spot[1] + dy];
}

// `spread` : largeur dépliée. `stretch` : longueur de suspentes sortie du sac.
export function canopy({ turn, right, left, spread, stretch, hands, tilt = LEVEL }) {
  const a = turn * Math.PI / 2, cos = Math.cos(a), sin = Math.sin(a), side = Math.abs(sin), near = sin < 0 ? 0 : 7;
  const brake = Math.min(right, left);
  // La voile garde l'assiette du profil une fois tournée, pour enchaîner sur la course.
  const pitch = (-6 + 10 * brake) * Math.PI / 180 * sin, pc = Math.cos(pitch), ps = Math.sin(pitch);
  const cloth = ([side0, down, z]) => { const [x0, y, z0] = lean3([side0, down, z], tilt.bank, tilt.dive, HUB), x = x0 * cos - z0 * sin; return [(x * pc - y * ps) * spread, (x * ps + y * pc) * stretch]; };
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
  const back = n => { const [x, y, z] = lean3([n * 6, 0, -2], tilt.bank, tilt.dive, HUB); return [x * cos - z * sin, y]; };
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

// `sail` : cap et inclinaison de la voile ; `load` : ceux du corps, qui a toujours un temps de retard.
function flight({ sail, load, right, left }) {
  const arms = [hanging(-1, right), hanging(1, left)], a = sail.turn * Math.PI / 2, [x, y, z] = lean3([0, 0, 0], sail.bank, sail.dive, HUB);
  const tilt = { bank: load.bank, dive: sail.dive, trail: load.trail, at: [x * Math.cos(a) - z * Math.sin(a), y] };
  return canopy({ turn: sail.turn, tilt: sail, right, left, spread: 1, stretch: 1, hands: arms.map(m => spotOn(m[1], load.turn, 0, tilt)) }) + body({ turn: load.turn, prone: 0, arms, tilt });
}

// Chute puis ouverture. `t` : 0 en chute, 1 sous voile. `facing` : sens de la chute (1 vers la gauche).
const SPEED = [[8, 8, -14], [30, -4, -42], [53, 4, -22], [75, 2, -52], [98, 6, -18]];
function opening(t, facing, moment = 1) {
  const during = (from, to) => smooth((t - from) / (to - from));
  // Il quitte le bord penché, jambes tendues et bras lancés, puis l'air le couche peu à peu à plat ventre.
  const off = 1 - smooth((moment - 0.2) / 0.5), lying = mix(0.46, 1, smooth((moment - 0.06) / 0.6)), firm = 1 - smooth((moment - 0.12) / 0.45);
  // 1. bras gauche devant, main droite à l'extracteur ; 2. lancer ; 3. retour ; 4. bras levés sous voile.
  let left = poseAt(ARMS.left.box, ARMS.left.reach, during(0, 0.15) * (1 - during(0.42, 0.56)));
  let right = poseAt(ARMS.right.box, ARMS.right.grab, during(0, 0.15));
  right = poseAt(poseAt(right, ARMS.right.throw, during(0.21, 0.3)), ARMS.right.box, during(0.36, 0.5));
  left = poseAt(left, [[12, -13, 12], [13, -29, 19]], off);
  right = poseAt(right, [[-12, -12, 9], [-13, -28, 14]], off);
  const up = during(0.68, 0.93);
  left = poseAt(left, hanging(1, 0), up);
  right = poseAt(right, hanging(-1, 0), up);

  // Les suspentes tendues le redressent : les jambes passent sous lui avec un léger élan.
  const prone = lying - during(0.6, 0.86) - 0.13 * Math.sin(Math.PI * clamp((t - 0.78) / 0.22));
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
  const wind = (1 - during(0.58, 0.72)) * smooth((speedAt(moment * FALL) - 0.12) / 0.5);
  const speed = wind > 0.02 ? `<path d="${SPEED.map(([x, y1, y2]) => `M${(x - 58) * facing} ${y1 - 32}V${y2 - 32}`).join("")}" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity="${n1(wind)}"/>` : "";
  return `${speed}<g transform="${from}">${art}${body({ turn, prone, firm, arms: [right, left] })}${held}</g>`;
}

// L'élan, de profil vers la gauche, les pieds au bord : il fléchit, bras en arrière, puis se penche et pousse.
function takeoff(u) {
  // La poussée est de plus en plus vive : il quitte le sol à pleine vitesse, sur la pointe des pieds.
  const kick = Math.max(0, (u - 0.56) / 0.44) ** 2, bent = smooth(u / 0.48) * (1 - kick), over = 0.7 * mix(smooth((u - 0.25) / 0.6), 1, kick);
  const reach = 41 - 15 * bent, lean = over - 0.2 * bent, back = over + 0.6 * bent + 0.05 * (1 - u), sole = 95 - 6 * kick;
  const hip = [51 - reach * Math.sin(lean), sole - reach * Math.cos(lean)];
  const chest = [hip[0] - 25 * Math.sin(back), hip[1] - 25 * Math.cos(back)];
  const leg = ankle => {
    const dx = ankle - hip[0], dy = sole - hip[1], far = Math.min(41.9, Math.hypot(dx, dy)), out = Math.sqrt(21 * 21 - far * far / 4);
    return stroke([hip, [hip[0] + dx / 2 - out * dy / far, hip[1] + dy / 2 + out * dx / far], [ankle, sole], [ankle - 6, 95]], 9.5);
  };
  const swing = mix(0.15 + 1.1 * bent, -2.6, smooth((u - 0.46) / 0.48));
  const arm = shift => { const a = swing + shift, elbow = [chest[0] + 14 * Math.sin(a), chest[1] + 14 * Math.cos(a)]; return stroke([chest, elbow, [elbow[0] + 13 * Math.sin(a - 0.35), elbow[1] + 13 * Math.cos(a - 0.35)]], 7); };
  const middle = [(hip[0] + chest[0]) / 2 + 11 * Math.cos(back), (hip[1] + chest[1]) / 2 - 11 * Math.sin(back)], nod = back * 0.65;
  const head = [chest[0] - 19 * Math.sin(nod) - 1, chest[1] - 18 * Math.cos(nod)];
  return `${arm(0.18)}${leg(55)}<rect x="-6.5" y="-13.5" width="13" height="27" rx="5" fill="var(--suit)" transform="translate(${at(middle)}) rotate(${n1(-back * 180 / Math.PI)})"/>
    ${stroke([chest, hip], 17)}${leg(49)}${arm(0)}<circle cx="${n1(head[0])}" cy="${n1(head[1])}" r="10" fill="currentColor"/><rect x="${n1(head[0] - 9.5)}" y="${n1(head[1] - 1)}" width="8.5" height="5" rx="1" fill="var(--visor)"/>`;
}

// La course, de profil vers la gauche. `stride` avance avec la distance, `effort` retombe à l'arrêt.
// `suit` : wingsuit dézippée qui flotte derrière lui, de 1 à 0 quand il la range.
function runner(stride, effort, walking = false, suit = 0) {
  const [swing, bendy, reach, crook, tip] = walking ? [0.5, 0.55, 0.45, 0.3, -1] : [0.85, 1.1, 0.9, 1.2, -9];
  const line = (points, width) => `<path d="M${points.map(p => p.map(n1).join(" ")).join("L")}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const step = ([x, y], length, angle) => [x - length * Math.sin(angle), y + length * Math.cos(angle)];
  const leg = phase => {
    const thigh = swing * Math.sin(phase) * effort + 0.12, knee = step([53, 55], 21, thigh);
    const foot = step(knee, 21, thigh - (0.25 + bendy * Math.max(0, Math.cos(phase))) * effort - 0.12);
    return line([[53, 55], knee, foot, [foot[0] - 5, foot[1]]], 9.5);
  };
  const arm = phase => {
    const upper = reach * Math.sin(phase) * effort + 0.1, elbow = step([51, 31], 14, upper);
    return line([[51, 31], elbow, step(elbow, 13, upper + 0.2 + crook * effort)], 7);
  };
  const wave = 4 * Math.sin(stride * 1.6) * effort, blow = 1 + 0.5 * effort;
  const cloth = suit > 0.02 ? `<path d="M52 32Q${n1(60 + 16 * suit * blow)} ${n1(40 + wave * 0.6)} ${n1(56 + 20 * suit * blow)} ${n1(34 + 34 * suit + wave)}Q${n1(56 + 7 * suit)} ${n1(36 + 26 * suit)} 55 ${n1(36 + 42 * suit)}L50 52z" fill="#fff8ec" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>` : "";
  return `<g transform="rotate(${n1(tip * effort)} 53 95)">${arm(stride)}${leg(stride + Math.PI)}${cloth}
    <rect x="56" y="24" width="11" height="25" rx="5" fill="var(--suit)"/>${line([[51, 30], [53, 52]], 17)}${leg(stride)}${arm(stride + Math.PI)}
    <circle cx="48" cy="12" r="10" fill="currentColor"/><path d="M38.5 11.5H47V16H39.5z" fill="var(--visor)"/></g>`;
}

// De dos, il grimpe : mains et pieds avancent en croix.
function climber(phase) {
  const w = Math.sin(phase);
  const arm = n => stroke([[n * 7, 0], [n * 17, -9 - 7 * n * w], [n * 10, -25 - 10 * n * w]], 7);
  const leg = n => stroke([[n * 5, 24], [n * 14, 36 + 7 * n * w], [n * 8, 54 + 9 * n * w]], 9.5);
  return `<g transform="translate(0 -23)">${leg(-1)}${leg(1)}${arm(-1)}${arm(1)}<path d="M0 0V20" stroke="currentColor" stroke-width="20" stroke-linecap="round"/>
    <rect x="-7.5" y="-5" width="15" height="25" rx="5" fill="var(--suit)"/><circle cx="0" cy="-19" r="10" fill="currentColor"/></g>`;
}

// Le vol sous voile, simulé une fois de `from` à `to`, d'après un vrai virage à la commande :
// 1. il tire une commande, la voile pivote d'abord à plat ; 2. elle s'incline et pique du nez, lui continue tout droit
// et se retrouve éjecté à l'extérieur ; 3. la vitesse monte, la descente double ; 4. il relâche, la voile se redresse
// la première, il revient dessous en balancier, puis il freine.
// `spin` : quarts de tour, positif vers sa droite. Il avance toujours dans le sens où regarde la voile.
export function simulate(from, to, spin, seconds) {
  const N = 240, dt = seconds / N, full = Math.abs(spin) > 1, side = -Math.sign(spin), steep = full ? 0.9 : 0.62;
  const gate = (g, a, b, soft) => smooth((g - a) / soft) * (1 - smooth((g - b + soft) / soft));
  const follow = (list, seconds) => { let v = 0; return list.map(t => v += (t - v) * Math.min(1, dt / seconds)); };
  const time = Array.from({ length: N }, (_, i) => (i + 0.5) / N), settle = time.map(g => 1 - smooth((g - 0.88) / 0.1));
  // Un essai de virage : fini à `end`, avec une pause de `wait` quand il s'éloigne vers la droite.
  const attempt = (end, wait) => {
    const first = (end - wait) / 3, pull = time.map(g => gate(g, 0, end, 0.1) * (1 - 0.75 * (wait ? gate(g, first, first + wait + 0.08, 0.1) : 0)));
    const rate = follow(pull, 0.12), sum = rate.reduce((n, v) => n + v, 0);
    let turn = 0; const heading = rate.map(v => turn += spin * v / sum);
    // Avancée nécessaire pour finir au bon endroit ; la plus naturelle est de 125 pour tout le vol.
    const pace = (to - from) / heading.reduce((n, h) => n - Math.sin(h * Math.PI / 2) / N, 0);
    return { pull, rate, heading, first, wait, odd: (pace > 0 ? Math.abs(pace - 125) : 999) + 90 * wait + 200 * Math.max(0, end - 0.78) };
  };
  const tries = [];
  if (full) for (let end = 0.5; end < 0.85; end += 0.03) for (let wait = 0; wait < 0.36; wait += 0.04) tries.push(attempt(end, wait));
  else tries.push(attempt(0.42, 0));
  const { pull, rate, heading, first, wait } = tries.reduce((a, b) => b.odd < a.odd ? b : a), most = Math.max(...rate);
  // Près des numéros, l'entrée est plus douce : il ne passe pas dessus.
  const roll = follow(rate.map((v, i) => v / most * (wait ? mix(0.5, 1, smooth((time[i] - first) / 0.2)) : 1)), 0.2);
  // Le corps est un pendule : il part après la voile, la dépasse un peu, puis se cale dessous.
  let swing = 0, push = 0;
  const load = roll.map(v => { push += ((v - swing) * 30 - push * 5.4) * dt; return swing += push * dt; });
  const facing = follow(heading, 0.09), nose = follow(roll, 0.15);
  const x = [0], y = [0], depth = [0];
  heading.forEach((h, i) => {
    const g = time[i], a = h * Math.PI / 2, brake = 1 - 0.6 * smooth((g - 0.86) / 0.14), pace = (1 + 0.4 * nose[i]) * brake;
    x.push(x[i] - Math.sin(a) * pace);
    depth.push(depth[i] + Math.cos(a) * pace);
    y.push(y[i] + (1 + nose[i] + (full ? 1 : 0.35) * (1 - smooth(g / 0.15))) * brake);
  });
  const read = (list, g) => { const at = clamp(g) * (list.length - 1), i = Math.min(list.length - 2, Math.floor(at)); return mix(list[i], list[i + 1], at - i); };
  const run = (to - from) / x[N];
  return g => {
    const flare = smooth((g - 0.84) / 0.08) * (1 - smooth((g - 0.93) / 0.07)), calm = read(settle, g), bank = side * steep * read(roll, g) * calm, hang = side * steep * read(load, g) * calm;
    return {
      sail: { turn: read(heading, g), bank, dive: 0.32 * read(nose, g) * calm - 0.2 * flare },
      load: { turn: read(facing, g), bank: hang * 1.12, trail: (hang - bank) * 0.8 + hang * 0.16 },
      pull: read(pull, g), x: from + run * read(x, g), y: read(y, g) / y[N],
      // Il passe un peu plus près, puis un peu plus loin.
      size: 1 + Math.abs(run) * (read(depth, g) - g * depth[N]) * 0.0022,
    };
  };
}

const STEP = 28; // distance parcourue pour deux pas
const PACK = 0.6; // secondes pour ranger la voile
// Point à la distance `d` le long d'une ligne brisée.
function along(points, d) {
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]], length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d <= length || i === points.length - 1) { const t = Math.min(1, d / length); return { x: mix(a[0], b[0], t), y: mix(a[1], b[1], t), end: d >= length, right: b[0] > a[0] }; }
    d -= length;
  }
}

// `scroller` absent : page sans saut, il reste debout.
// `hold` : temps passé debout, au bord, avant de sauter.
export function addJumper(art, spot, scroller, hold = 0) {
  const root = document.createElementNS("http://www.w3.org/2000/svg", "g");
  root.setAttribute("class", "jumper");
  const colors = (body, suit, visor) => `color:${body};--suit:${suit};--visor:${visor}`;
  // Chaque pose est centrée sur le buste, pour passer de l'une à l'autre sans saccade.
  // Devant les parties sombres du décor (spot.dark), le même dessin est repris en clair.
  root.innerHTML = `<defs><clipPath id="jumper-dark"><path clip-rule="evenodd" d="${spot.dark ?? ""}"/></clipPath><clipPath id="jumper-sill"><path/></clipPath></defs>
    <g style="${colors(spot.body, spot.suit, spot.visor)}"><g id="jumper-all"><g class="hide">
      <path class="floor" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0"/>
      <g class="man">
        <g data-pose="stand"><g transform="translate(-52 -55)">${poses.stand}</g></g>
        <g data-pose="push"><g transform="translate(-52 -55)"></g></g>
        <g data-pose="air"></g>
        <g data-pose="sail"></g>
        <g data-pose="run"><g transform="translate(-2 -23)" class="drape"></g><g transform="translate(-52 -55)" class="legs"></g></g>
        <g data-pose="climb"></g>
      </g></g></g></g>
    ${spot.dark ? `<g clip-path="url(#jumper-dark)" style="${colors(spot.suit, "#f4633a", spot.body)}"><use href="#jumper-all"/></g>` : ""}`;
  art.append(root);
  const $ = selector => root.querySelector(selector);
  const man = $(".man"), floor = $(".floor"), drape = $(".drape"), legs = $(".legs"), hide = $(".hide"), sill = $("#jumper-sill path");
  const pose = Object.fromEntries([...man.children].map(g => [g.dataset.pose, g]));
  const flip = spot.right ? -1 : 1;
  const start = { x: spot.x, y: spot.y - 42 * SIZE };
  const last = scroller?.querySelector("li:last-child b");
  // Étapes : jump (saut), sink (il sort par le bas), leave (il repart), away (absent), arrive (il revient en haut).
  let mode = "jump", time = 0, climbed = 0, peak = 0, low = 1;
  let opened = 0, landed = 0, frame = 0, before = 0, clock = 0, p = 0;
  let route = null; // le 360 du moment
  let ghost = null; // sans aucun saut, l'endroit où il se pose après la wingsuit
  let paused = false, suit = 0; // la wingsuit prend la main, puis il finit au sol avec elle
  let ready = 0, speed = 0, pace = 1; // élan au bord, vitesse de chute (1 au maximum), reprise après un arrêt du doigt
  const go = next => { mode = next; time = 0; };
  const reset = () => { go("jump"); p = opened = landed = climbed = ready = speed = 0; peak = 0; ghost = null; };

  function draw(now) {
    frame = 0;
    if (paused) return;
    const box = art.getBoundingClientRect();
    if (!box.width) return;
    const passed = before ? Math.min(40, now - before) : 16, dt = passed / 1000;
    before = 0;
    const keepGoing = () => { before = now; request(); };
    const range = scroller ? scroller.scrollHeight - scroller.clientHeight : 0;
    // Il reste en chute libre jusqu'aux derniers sauts, quel que soit leur nombre : l'ouverture, le vol
    // et le posé occupent toujours la même distance, tout en bas de la liste.
    // Si tout tient à l'écran, il saute jusqu'au bout. Les tout derniers points de défilement ne le dérangent pas.
    const way = range - 24, final = Math.min(way / 2, 300), scrolled = scroller ? Math.min(way, Math.max(0, scroller.scrollTop)) : 0;
    const wanted = !scroller ? 0 : way <= 0 ? 1 : scrolled <= way - final ? OPEN * scrolled / (way - final) : mix(OPEN, 1, 1 - (way - scrolled) / final);
    const waiting = hold > 0 && !calm.matches;
    if (waiting) { hold -= passed; keepGoing(); }
    const goalP = waiting ? 0 : wanted;
    const scale = Math.max(box.width / 390, box.height / 612);
    const edge = box.width / 2 / scale, leftEdge = 195 - edge, rightEdge = 195 + edge, bottom = TOP + box.height / scale;

    let x = start.x, y = start.y, name = "stand", facing = flip, clip = "", ground = 0, line = "";
    // Arrivée : à droite du dernier numéro, les pieds sur la ligne du texte. Un saut unique y est déjà.
    let goal = null, touch = null;
    if (last) {
      const text = last.getBoundingClientRect(), toEnd = scroller.scrollTop - range;
      goal = { x: (text.right - box.left - box.width / 2) / scale + 195 + 21, feet: (text.bottom + toEnd - box.top) / scale + TOP - 6 };
      touch = { x: goal.x + (spot.run ?? RUN), y: goal.feet - 45 * SIZE };
    } else if (ghost) { touch = ghost; goal = { x: ghost.x - (spot.run ?? RUN), feet: ghost.y + 45 * SIZE }; }

    if (calm.matches) { mode = "jump"; p = goalP; opened = p >= OPEN ? 1 : 0; landed = p >= TOUCH ? 1 : 0; }
    else if (mode === "jump" || mode === "sink") {
      peak = Math.max(peak, goalP);
      const back = goalP < peak - 0.05 || goalP < 0.01;
      if (mode === "sink") { time += dt; if (opened > 0) opened = Math.min(1, opened + passed / DEPLOY); keepGoing(); }
      else if (landed > 0 || p >= TOUCH) {
        // La course se joue seule une fois au sol ; s'il doit repartir, il la termine d'abord.
        if (landed < 1) { landed = Math.min(1, landed + passed / (back && !ghost ? 1200 : 1900)); keepGoing(); }
        else if (back) { go("leave"); keepGoing(); }
      } else if (back && p > 0.015 && p < TOUCH - 0.1) { go("sink"); keepGoing(); }
      else if (p < 0.015 && back) { p = ready = speed = 0; peak = goalP; }
      else {
        // Il suit le doigt, mais la voile garde son inertie. L'ouverture se joue seule dès qu'il arrive à sa hauteur.
        const aim = Math.min(back ? 1 : Math.max(goalP, p), opened < 1 ? OPEN : 1);
        if (p === 0 && ready < 1) { ready = Math.min(1, ready + passed / PUSH); keepGoing(); }
        else if (p < Math.min(aim, OPEN)) {
          // Une fois parti, il finit son impulsion ; ensuite il attend le doigt s'il le faut, en ralentissant à sa hauteur.
          const to = Math.max(aim, 0.42 * OPEN);
          speed = p === 0 ? 1 : Math.min(1, speed + dt * 3);
          if (to < OPEN) speed = Math.min(speed, 0.02 + 5 * (to - p) / OPEN * FALL);
          const next = p + speed * dt / FALL * OPEN;
          p = Math.min(to, next);
          // Le geste d'ouverture s'enchaîne dans la même image, sans à-coup.
          if (p === OPEN) opened = (next - OPEN) / OPEN * FALL * 1000 / DEPLOY;
          pace = speed;
          keepGoing();
        } else if (p < aim) {
          const gap = aim - p, step = Math.min(gap, Math.max(gap * (1 - Math.exp(-passed / 70)), passed / 4000), (spot.loop ? 0.162 : 0.185) * dt);
          p = gap < 0.001 ? aim : p + step;
          keepGoing();
        } else if (p === OPEN && opened < 1) { pace = Math.min(1, pace + dt * 2); opened = Math.min(1, opened + passed / DEPLOY * pace); keepGoing(); }
      }
    } else if (mode === "away") {
      low = Math.min(low, goalP);
      // Il revient quand on arrive en haut, ou dès qu'on redescend vers les derniers sauts.
      if (goalP < 0.22 || goalP > low + 0.04 || goalP >= TOUCH) { go("arrive"); keepGoing(); }
    } else {
      // S'il est attendu en bas, il presse le pas.
      time += dt * (mode === "arrive" && goalP > 0.3 ? 1.7 : 1);
      keepGoing();
    }

    if (mode === "jump" && p === 0 && ready > 0) { name = "push"; pose.push.firstChild.innerHTML = takeoff(ready); }
    if ((mode === "jump" || mode === "sink") && p > (calm.matches ? 0.015 : 0)) {
      const pull = start.y + (touch.y - start.y) * PULL, height = start.y + (touch.y - start.y) * HEIGHT;
      facing = 1;
      if (landed > 0) {
        name = "run";
        const u = clamp(landed / 0.72), gone = 1 - (1 - u) ** 2;
        x = touch.x - (spot.run ?? RUN) * gone;
        y = touch.y;
        drape.innerHTML = profile(clamp((landed - 0.08) / 0.8), 68, 1);
        drape.setAttribute("transform", "translate(-2 -23)");
        legs.innerHTML = runner(gone * 17 * (spot.run ?? RUN) / RUN, smooth(landed / 0.07) * (1 - smooth((u - 0.6) / 0.4)), false, suit * (1 - smooth((landed - 0.72) / 0.24)));
        if (landed >= 1) suit = 0;
        ground = smooth(landed * 4);
        line = `M${n1(goal.x - 9)} ${n1(goal.feet + 1.5)}H${n1(goal.x + 72)}`;
      } else if (opened < 1) {
        name = "air";
        const moment = clamp(p / OPEN), edge = start.x - 12.6 * flip;
        // L'élan l'éloigne du bord, de moins en moins vite.
        x = mix(edge, spot.lane, 1 - (1 - moment) ** 3) + ((spot.end ?? spot.lane) - spot.lane) * moment ** 2;
        y = start.y - 1.5 * (1 - moment) + (pull - start.y) * fallen(moment * FALL) / DROP + (height - pull) * braked(opened) / BRAKED[100];
        if (!calm.matches) { clock += dt; keepGoing(); }
        const wobble = calm.matches ? 0 : 3 * Math.sin(clock * 2.6) * (1 - smooth(opened * 4)) * smooth((moment - 0.3) / 0.5);
        pose.air.innerHTML = `<g transform="rotate(${n1(wobble)})">${opening(opened, flip, moment)}</g>`;
      } else {
        name = "sail";
        const g = clamp((p - OPEN) / (TOUCH - OPEN));
        if (!calm.matches) { clock += dt; keepGoing(); }
        // Commande tirée du côté du virage, puis les deux ensemble juste avant le sol : il freine.
        const from = spot.end ?? spot.lane;
        if (route?.from !== from || route.to !== touch.x) route = { from, to: touch.x, at: simulate(from, touch.x, spot.loop ? -3 : 1, (TOUCH - OPEN) / (spot.loop ? 0.162 : 0.185)) };
        const now = route.at(g), flare = smooth((g - 0.84) / 0.13), inside = 0.9 * now.pull;
        x = now.x;
        y = mix(height, touch.y, now.y);
        const sway = 2.5 * Math.sin(clock * 1.25) * smooth(g / 0.06) * (1 - smooth((g - 0.6) / 0.2)) * (1 - clamp(Math.abs(now.sail.bank) * 3));
        pose.sail.innerHTML = `<g transform="rotate(${n1(sway)} 0 -120) scale(${now.size.toFixed(3)}) translate(-2 -23)">${flight({ sail: now.sail, load: now.load, right: Math.max(spot.loop ? 0 : inside, flare), left: Math.max(spot.loop ? inside : 0, flare) })}</g>`;
      }
      if (mode === "sink") {
        y += 110 * time + 360 * time * time;
        if (y > bottom + 70) { go("away"); low = goalP; keepGoing(); }
      }
    }

    // Marcher ou courir, d'une foulée réglée sur la distance.
    const foot = (d, right, walking, effort = 1) => { name = "run"; facing = right ? -1 : 1; drape.innerHTML = ""; legs.innerHTML = runner(d / STEP * Math.PI * 2, effort, walking); };
    const behindSill = (window, feet) => {
      // Caché sous l'appui de la fenêtre, visible au-dessus.
      sill.setAttribute("d", `M${window.x0} ${window.left}L${window.x1} ${window.right}V0H${window.x0}z`);
      clip = "url(#jumper-sill)";
      name = "climb"; facing = 1;
      x = (window.x0 + window.x1) / 2;
      y = feet - 42 * SIZE;
    };

    if (mode === "leave") {
      const t = time - PACK;
      x = goal.x; y = touch.y; facing = 1; name = "run";
      line = `M${n1(goal.x - 9)} ${n1(goal.feet + 1.5)}H${n1(goal.x + 72)}`; ground = 1;
      if (t < 0) {
        // La voile rentre dans le sac.
        const k = 1 - smooth(time / PACK);
        drape.innerHTML = k > 0.03 ? profile(1, 68, 1) : "";
        drape.setAttribute("transform", `translate(${n1(mix(8, -2, k))} ${n1(mix(-10, -23, k))}) scale(${k.toFixed(3)})`);
        legs.innerHTML = runner(0, 0);
      } else if (spot.windows) {
        // Building : il court jusqu'à la fenêtre voisine et entre.
        const window = spot.windows.filter(w => w.left < goal.feet - 3).at(-1) ?? spot.windows[0];
        const mid = (window.x0 + window.x1) / 2, sillY = (window.left + window.right) / 2, before = mid - 17 - goal.x;
        const run = Math.max(0.12, before / 105), hop = clamp((t - run) / 0.3), sink = clamp((t - run - 0.3) / 0.35);
        if (sink > 0) { behindSill(window, sillY + 48 * smooth(sink)); pose.climb.innerHTML = climber(sink * 5); }
        else {
          x = mix(goal.x + before * clamp(t / run), mid, hop);
          y = mix(touch.y, sillY - 42 * SIZE, hop) - 12 * Math.sin(Math.PI * hop);
          foot(before * clamp(t / run) + 9 * hop, true, false, smooth(t / 0.15));
        }
        ground = 1 - hop;
        if (sink >= 1) { go("away"); low = goalP; }
      } else if (spot.ladder) {
        // Antenna : il court au pied du pylône, puis grimpe.
        const length = spot.ladder.x - goal.x, d = Math.min(length, 125 * t * Math.min(1, t / 0.2));
        x = goal.x + d;
        foot(d, true, false, smooth(t / 0.15));
        line = `M${n1(goal.x - 9)} ${n1(goal.feet + 1.5)}H${n1(spot.ladder.x + 14)}`;
        if (d >= length) { go("arrive"); climbed = 0; }
      } else {
        // Span et Earth : il court vers la gauche, derrière le numéro, et sort de l'écran.
        const d = 135 * t * Math.min(1, t / 0.25);
        x = goal.x - d;
        foot(d, false, false, smooth(t / 0.15));
        line = `M${n1(Math.min(goal.x, x) - 9)} ${n1(goal.feet + 1.5)}H${n1(mix(goal.x + 72, x + 12, smooth(d / 90)))}`;
        if (x < leftEdge - 16) { go("away"); low = goalP; ground = 0; }
      }
    } else if (mode === "arrive") {
      if (spot.windows) {
        // Il ressort par la plus haute fenêtre, se hisse sur le toit et marche jusqu'au bord.
        const window = spot.top, sillY = (window.left + window.right) / 2, roof = spot.path[0];
        const rise = clamp(time / 0.4), up = clamp((time - 0.4) / 0.75), t = time - 1.15;
        if (t < 0) {
          behindSill(window, mix(sillY + 48, sillY, smooth(rise)) + (roof[1] - sillY) * up);
          if (up > 0) x = mix(x, roof[0], up);
          pose.climb.innerHTML = climber(time * 11);
        } else walk(t, 80);
      } else if (spot.ladder) {
        // Il grimpe à mesure que la liste remonte, plus vite s'il est attendu en bas.
        const from = Math.min(goal.feet, bottom + 40), reach = goalP > low + 0.04 ? 1 : clamp((0.96 - goalP) / 0.9);
        low = Math.min(low, goalP);
        climbed = Math.min(Math.max(reach, climbed), climbed + dt * 0.62);
        const feet = mix(from, spot.path[0][1], climbed);
        if (climbed < 1) { time = 0; name = "climb"; facing = 1; x = spot.ladder.x; y = feet - 42 * SIZE; pose.climb.innerHTML = climber((from - feet) / 9); }
        else walk(time, 62);
      } else walk(time, spot.pace ?? 66);
    }
    function walk(t, pace) {
      const way = spot.windows || spot.ladder ? spot.path : [[rightEdge + 14, spot.path[0][1]], ...spot.path.slice(1)];
      const total = way.slice(1).reduce((sum, q, i) => sum + Math.hypot(q[0] - way[i][0], q[1] - way[i][1]), 0);
      const d = Math.min(total, pace * t), at = along(way, d);
      x = at.x; y = at.y - 42 * SIZE;
      foot(d, at.right, true, smooth((total - d) / 10) * smooth(t / 0.12));
      if (d >= total) reset();
    }

    floor.setAttribute("opacity", ground.toFixed(2));
    if (line) floor.setAttribute("d", line);
    for (const key in pose) pose[key].setAttribute("opacity", key === name && mode !== "away" ? 1 : 0);
    if (clip) hide.setAttribute("clip-path", clip); else hide.removeAttribute("clip-path");
    man.setAttribute("transform", `translate(${n1(x)} ${n1(y)}) scale(${SIZE * facing} ${SIZE})`);
  }
  function request() { frame ||= requestAnimationFrame(draw); }
  scroller?.addEventListener("scroll", request, { passive: true });
  const watcher = new ResizeObserver(() => art.isConnected ? request() : watcher.disconnect());
  watcher.observe(art);
  draw(0);
  // Pour la wingsuit : il s'efface, puis reprend au moment où il touche le sol.
  return {
    pause() { paused = true; root.style.display = "none"; },
    touch() {
      const box = art.getBoundingClientRect(), scale = Math.max(box.width / 390, box.height / 612);
      // Aucun saut : il se pose en bas de l'écran, puis remonte à pied sur la falaise.
      if (!last) return { x: 176, y: TOP + box.height / scale - 50 - 45 * SIZE };
      const text = last.getBoundingClientRect();
      return { x: (text.right - box.left - box.width / 2) / scale + 195 + 21 + (spot.run ?? RUN), y: (text.bottom - box.top) / scale + TOP - 6 - 45 * SIZE };
    },
    resume(run) {
      ghost = run && !last ? this.touch() : null;
      paused = false; before = 0; hold = 0; root.style.display = "";
      if (last || ghost) { go("jump"); p = TOUCH; opened = peak = low = 1; landed = run ? 0.001 : 1; suit = run ? 1 : 0; } else reset();
      request();
    },
  };
}
