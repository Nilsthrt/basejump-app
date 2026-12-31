// Earth en wingsuit : il l'enfile, zippe ses deux ailes, saute, plane devant la falaise, sort de l'écran,
// revient, fait sa ressource, ouvre et se pose à côté du dernier saut.
// D'après la pratique : on se penche et on pousse vers l'avant, bras fermés, sans se cambrer ; on pique, les ailes prennent
// l'air, on redresse. Pour ouvrir, on cabre jusqu'à perdre sa vitesse, les deux mains vont ensemble dans le dos,
// on lance l'extracteur juste avant le sommet. Voile ouverte, on dézippe un bras puis l'autre, et on prend les commandes.
import { SIZE, HUB, clamp, smooth, mix, n1, at, calm, hanging, stroke, lean3, canopy, simulate } from "./jumper.js";

const WING = "#fff8ec";
const lerp = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const span = (t, from, to) => smooth((t - from) / (to - from));

// Repère du corps, comme dans jumper.js : [côté, vers les pieds, vers l'avant], depuis les épaules.
// turn : 1 vers la gauche, 0 vers nous, -1 vers la droite. prone : 0 debout, 1 à plat ventre, au-delà il pique.
// roll : inclinaison en virage. high : hauteur de l'œil, en radians. hang : balancement sous la voile.
function eye({ turn = 0, prone = 0, roll = 0, high = 0, hang = null }) {
  const a = turn * Math.PI / 2, b = prone * Math.PI / 2;
  return ([x, y, z]) => {
    const x1 = x * Math.cos(roll) - z * Math.sin(roll), z1 = x * Math.sin(roll) + z * Math.cos(roll);
    let p = [x1, y * Math.cos(b) + z1 * Math.sin(b), z1 * Math.cos(b) - y * Math.sin(b)];
    if (hang) p = lean3(p, hang.bank + hang.trail * clamp((p[1] - 18) / 44), hang.dive, 0);
    const depth = p[0] * Math.sin(a) + p[2] * Math.cos(a);
    return [p[0] * Math.cos(a) - p[2] * Math.sin(a) + (hang?.at[0] ?? 0), p[1] * Math.cos(high) + depth * Math.sin(high) + (hang?.at[1] ?? 0), depth * Math.cos(high) - p[1] * Math.sin(high)];
  };
}

// Bras : [coude, main], pour le côté n (-1 à droite, 1 à gauche).
const ARM = {
  rest: n => [[n * 13, 14, -2], [n * 15, 28, 4]],
  spread: n => [[n * 20, 4, 0], [n * 34, 9, 0]],
  closed: n => [[n * 11, 13, -5], [n * 13, 27, -7]],
  offer: n => [[n * 17, 9, 5], [n * 25, 1, 13]],
  reach: n => [[n * 16, 11, -7], [n * 6, 25, -11]],
  ready: n => [[n * 17, 10, 3], [n * 25, 14, 11]],
  toss: n => [[n * 18, 5, -6], [n * 32, 8, -10]],
};
const armTo = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
// Bras plié pour amener la main sur un point.
function bend(n, hand, down = 1) {
  const from = [n * 7, 0, 0], d = hand.map((v, i) => v - from[i]), far = Math.hypot(...d), out = Math.sqrt(Math.max(0, 14 * 14 - far * far / 4));
  return [[from[0] + d[0] / 2 + n * out * 0.35, from[1] + d[1] / 2 + out * 0.85 * down, from[2] + d[2] / 2 + out * 0.4], hand];
}
const onArm = (n, [elbow, hand], t) => t < 0.5 ? lerp([n * 7, 0, 0], elbow, t * 2) : lerp(elbow, hand, t * 2 - 1);

// Le bonhomme et sa combinaison.
// suit : de 0 à 1, enfilée depuis les pieds. zip : [droite, gauche], de l'aisselle au poignet. legs : écart des jambes.
// dip : il fléchit. step : [droite, gauche], [avant, levé] de chaque pied quand il marche. knee : jambes repliées.
function flyer({ arms, zip = [0, 0], suit = 1, legs = 6, dip = 0, step = null, knee = 0, flap = 0, look = 0, ...view }) {
  const see = eye(view), parts = [];
  const add = (points, bias, art) => parts.push({ depth: points.reduce((sum, p) => sum + see(p)[2], 0) / points.length + bias, art });
  const line = (points, width) => stroke(points.map(see), width);
  const ankle = n => { const i = n < 0 ? 0 : 1, [ahead, lift] = step?.[i] ?? [0, 0]; return [n * legs, 61 - 18 * dip - lift - 9 * knee, ahead - 13 * knee]; };
  const cloth = (d, fill = "var(--wing)", width = 1.8) => `<path d="${d}" fill="${fill}" stroke="currentColor" stroke-width="${width}" stroke-linejoin="round"/>`;
  const curve = (a, b, pull) => { const m = lerp(a, b, 0.5); return `Q${at(see([m[0] * (1 - pull), m[1] - 5 * pull, m[2] - 2 * flap]))} ${at(see(b))}`; };

  for (const n of [-1, 1]) {
    const i = n < 0 ? 0 : 1, arm = arms[i], foot = ankle(n);
    const z = foot[2], crook = Math.sqrt(Math.max(0, 19 * 19 - ((foot[1] - 25) ** 2 + z * z + (foot[0] - n * 5) ** 2) / 4));
    const bent = [mix(n * 5, foot[0], 0.5) + n * crook * 0.7 * dip, mix(25, foot[1], 0.5), z / 2 + crook * (1 - 0.35 * dip)];
    const toe = view.prone > 0.5 ? [foot[0], foot[1] + 5, foot[2] - 2] : [foot[0] + n * 1.5, foot[1] + 1, foot[2] + 5];
    add([[n * 6, 40, 0]], 2, line([[n * 5, 25, 0], bent, foot, toe], 9));
    add([arm[0], arm[1]], 3, line([[n * 7, 0, 0], ...arm], 7));
    if (suit <= 0.02) continue;
    // L'aile : tenue le long du bras jusqu'au curseur, son coin pend tant qu'elle n'est pas zippée.
    const t = zip[i], hold = onArm(n, arm, t), [elbow, hand] = arm;
    const way = lerp(hand, elbow, -0.35), hip = [n * 6, 24, -1], calf = lerp([n * 5, 25, 0], foot, 0.72);
    const open = clamp(Math.hypot(hand[0] - n * 7, hand[2]) / 27);
    const tip = [way[0] + n * 1.5 * open, way[1] + mix(3, 11, open), way[2]];
    const loose = [n * mix(9, 15 + 2 * flap, suit), mix(56 - 18 * dip, 40 + 2 * flap, suit), -4 - 3 * flap];
    const corner = lerp(loose, tip, smooth(t)), arms3 = [[n * 7, mix(50, 1, suit), 0]];
    if (t > 0.5) arms3.push(elbow);
    if (t > 0.04) arms3.push(hold);
    const edge = `M${arms3.map(p => at(see(p))).join("L")}L${at(see(corner))}${curve(corner, calf, 0.12 + 0.12 * open)}L${at(see(hip))}z`;
    // Une bande orange et les nervures suivent la forme de l'aile.
    const under = (u, v) => lerp(lerp([n * 7, 3, 0], t > 0.5 ? lerp(elbow, hold, 0.7) : hold, u), lerp(calf, corner, u), v);
    const strip = [[0.52, 0.06], [0.8, 0.08], [0.8, 0.88], [0.52, 0.86]].map(([u, v]) => at(see(under(u, v)))).join("L");
    const wide = smooth((t - 0.75) * 4) * open;
    add([lerp(hip, corner, 0.5)], 0, cloth(edge) + (wide > 0.05 ? `<path d="M${strip}z" fill="var(--suit)" opacity="${n1(wide)}"/><path d="M${at(see(under(0.28, 0.1)))}L${at(see(under(0.28, 0.85)))}" stroke="currentColor" stroke-width="1" opacity="${n1(0.55 * wide)}"/>` : ""));
    if (t > 0.02 && t < 0.995) {
      const track = [[n * 7, 2, 1], ...(t > 0.5 ? [elbow] : []), hold].map(see), [cx, cy] = see(hold);
      add([hold], 12, `<path d="M${track.map(at).join("L")}" fill="none" stroke="var(--suit)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${n1(cx)}" cy="${n1(cy)}" r="3" fill="var(--suit)" stroke="currentColor" stroke-width="1.2"/>`);
    }
  }
  if (suit > 0.02) {
    const [r, l] = [ankle(-1), ankle(1)], top = [0, mix(56 - 18 * dip, 27, suit), 0], tail = p => [p[0] * 1.12, p[1] + 5, p[2]];
    add([[0, 44, 0]], 0, cloth(`M${at(see(top))}L${at(see(r))}L${at(see(tail(r)))}${curve(tail(r), tail(l), 0.35)}L${at(see(l))}z`));
    if (legs > 9) add([[0, 44, 0]], 0.1, `<path d="M${at(see(lerp(top, r, 0.55)))}L${at(see(lerp(top, l, 0.55)))}L${at(see(lerp(top, l, 0.8)))}L${at(see(lerp(top, r, 0.8)))}z" fill="var(--suit)"/>`);
  }
  add([[0, 14, 0]], 4, `<path d="M${at(see([0, 1, 0]))}L${at(see([0, 14, 1]))}L${at(see([0, 26, 0]))}" fill="none" stroke="currentColor" stroke-width="17.5" stroke-linecap="round" stroke-linejoin="round"/>`);
  const strap = [[-6, -4, 6], [-6, 14, 7], [6, 14, 7], [6, -4, 6]];
  add([[0, 6, 0]], 4.5, see([0, 0, 1])[2] > see([0, 0, 0])[2] + 0.45 ? `<path d="M${strap.map(see).map(at).join("L")}" fill="none" stroke="var(--suit)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` : "");
  // Le sac, sur le dos.
  const u = see([0, -2, -9]), d = see([0, 21, -9]), long = Math.hypot(d[0] - u[0], d[1] - u[1]), wide = mix(13, 12, Math.abs(Math.sin((view.turn ?? 0) * Math.PI / 2)));
  add([[0, 10, -11]], 4, `<rect x="${n1(-wide / 2)}" y="${n1(-Math.max(long, 12) / 2 - 1)}" width="${n1(wide)}" height="${n1(Math.max(long, 12) + 2)}" rx="5" fill="var(--suit)" transform="translate(${at([(u[0] + d[0]) / 2, (u[1] + d[1]) / 2])}) rotate(${n1(Math.atan2(u[0] - d[0], d[1] - u[1]) * 180 / Math.PI)})"/>`);
  const flat = clamp(view.prone ?? 0), skull = [0, -18, mix(3 + 5 * look, 5, flat)], head = see(skull);
  const gaze = [0, mix(0.55 * look, -0.8, flat), mix(1, 0.6, flat)], g = see(skull.map((v, i) => v + 5.5 * gaze[i])), facing = (g[2] - head[2]) / 5.5;
  const right = see([1, -18, skull[2]]), tilt = Math.atan2(right[1] - head[1], Math.abs(right[0] - head[0]) + 0.35) * 180 / Math.PI;
  add([[0, -18, 3]], 7, `<circle cx="${n1(head[0])}" cy="${n1(head[1])}" r="10" fill="currentColor"/><rect x="${n1(-mix(4, 6.5, clamp(facing)))}" y="-2.5" width="${n1(2 * mix(4, 6.5, clamp(facing)))}" height="5" rx="2" fill="var(--visor)" opacity="${n1(clamp((facing + 0.35) * 4))}" transform="translate(${at(g)}) rotate(${n1(tilt)})"/>`);
  return parts.sort((a, b) => a.depth - b.depth).map(p => p.art).join("");
}

// Trajectoire : [seconde, x, y, vers nous]. Il passe souplement par chaque point.
function route(keys) {
  const slope = (i, k) => { const a = keys[Math.max(0, i - 1)], b = keys[Math.min(keys.length - 1, i + 1)]; return (b[k] - a[k]) / (b[0] - a[0]); };
  const pos = t => {
    let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
    const a = keys[i], b = keys[i + 1], h = b[0] - a[0], u = clamp((t - a[0]) / h), u2 = u * u, u3 = u2 * u;
    return [1, 2, 3].map(k => (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * h * slope(i, k) + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * h * slope(i + 1, k));
  };
  const end = keys.at(-1)[0];
  const speed = t => { const a = Math.max(0, t - 0.09), b = Math.min(end, t + 0.09), p = pos(a), q = pos(b); return q.map((v, i) => (v - p[i]) / (b - a)); };
  const cap = t => { const [vx, , vz] = speed(t); return Math.atan2(-vx, Math.max(vz, -20)); };
  return { pos, end, at(t) {
    const [x, y, near] = pos(t), v = speed(t), rate = (cap(Math.min(end, t + 0.16)) - cap(Math.max(0, t - 0.16))) / 0.32;
    // Tourner vers sa gauche fait baisser l'aile gauche.
    return { x, y, near, turn: cap(t) / (Math.PI / 2), fall: Math.atan2(v[1], Math.hypot(v[0], v[2])) / (Math.PI / 2), roll: Math.max(-1, Math.min(1, rate * 0.42)) };
  } };
}

const EDGE = [198, 339], DRESS = 238;      // le bord de la falaise, et l'endroit où il s'habille
const ground = x => x < 266 ? mix(342, 316, (x - 190) / 76) : mix(316, 304, (x - 266) / 124);
const OUT = [[0, 175, 326, 0], [0.3, 156, 329, 0], [0.65, 138, 343, 2], [1.1, 120, 374, 9], [1.5, 108, 411, 24], [1.9, 101, 446, 45], [2.35, 101, 474, 70], [2.8, 119, 491, 92], [3.25, 163, 500, 106], [3.7, 229, 505, 114], [4.15, 305, 510, 118], [4.7, 415, 518, 120]];
const BACK = [[0, 415, 640, 110], [0.4, 348, 655, 104], [0.8, 291, 659, 98], [1.15, 255, 643, 92], [1.5, 231, 614, 86], [1.9, 217, 592, 80]];
const near = z => 1 + z / 100;            // plus il s'approche, plus il est grand
const PUSH = 0.62, CHUTE = 1.7, SAIL = 3, FREE = 1.9, NEAR = 1.5; // élan, ouverture et vol sous voile, en secondes
const T = {}; let clock = 0;
for (const [name, length] of [["dress", 4.7], ["walk", 0.72], ["push", PUSH], ["out", 4.62], ["gone", 0.45], ["back", 1.72], ["open", CHUTE], ["free", FREE], ["sail", SAIL]]) { T[name] = clock; clock += length; }
const END = clock;

const CLIFF = "M430 300 266 316 190 342 246 384 266 456 322 502 306 596 358 650 336 750 280 844H430z";
const ROCK = "M190 342 246 384 266 456 322 502 306 596 358 650 336 750 280 844H352L392 752 406 640 360 580 374 490 326 440 308 366z";

export const wingIcon = '<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M24 11 5 9 1 14Q8 22 18 27L16 38Q24 34 32 38L30 27Q40 22 47 14L43 9z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/><path d="M24 12V26M24 26 17 36M24 26 31 36M24 13 6 10.5M24 13 42 10.5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="24" cy="6" r="4.6" fill="currentColor"/></svg>';

// `jumper` : le bonhomme de la page, mis en pause le temps du vol. Renvoie de quoi lancer ou arrêter.
export function addWingsuit(art, jumper, scroller) {
  const root = document.createElementNS("http://www.w3.org/2000/svg", "g");
  const full = art.getAttribute("viewBox");
  root.setAttribute("class", "wingsuit");
  root.innerHTML = `<defs><clipPath id="wing-dark"><path clip-rule="evenodd" d="${CLIFF}${ROCK}"/></clipPath><clipPath id="wing-cliff"><path d="${CLIFF}"/></clipPath></defs>
    <g class="shade" clip-path="url(#wing-cliff)" opacity=".28" style="color:#3a1230;--suit:#3a1230;--visor:#3a1230;--wing:#3a1230"></g>
    <g style="color:#3a1230;--suit:#f4633a;--visor:#ffd9a0;--wing:${WING}"><g id="wing-all"></g></g>
    <g class="light" clip-path="url(#wing-dark)" style="color:#ffd9a0;--suit:#f4633a;--visor:#3a1230;--wing:${WING}"><use href="#wing-all"/></g>`;
  const man = root.querySelector("#wing-all"), shade = root.querySelector(".shade"), light = root.querySelector(".light");
  let time = -1, before = 0, frame = 0, sail = null, touch = null, lift = 0;

  // Cadrage : il se rapproche pour l'habillage, sans jamais sortir du décor.
  function camera(zoom, x, y) {
    const box = art.getBoundingClientRect(), scale = Math.max(box.width / 390, box.height / 612), w = box.width / scale, h = box.height / scale;
    const cx = Math.min(195 + w / 2 * (1 - 1 / zoom), Math.max(195 - w / 2 * (1 - 1 / zoom), x)), top = Math.min(232 + h * (1 - 1 / zoom), Math.max(232, y));
    art.setAttribute("viewBox", `${(cx - 195 / zoom).toFixed(2)} ${top.toFixed(2)} ${(390 / zoom).toFixed(2)} ${(612 / zoom).toFixed(2)}`);
  }
  const place = (x, y, size, inside) => `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${(SIZE * size).toFixed(4)})">${inside}</g>`;
  // Debout : les pieds commandent la position des épaules.
  const stand = (x, y, dip, inside) => place(x, y - (65 - 18 * dip) * SIZE, 1, inside);

  // 1. Il arrive, remonte la combinaison, zippe une aile puis l'autre, et les déploie.
  function dressing(t) {
    const x = mix(302, DRESS, clamp(t / 0.85)), turn = 1 - span(t, 0.8, 1.05) + span(t, 4.4, 4.7);
    const stop = smooth((0.92 - t) / 0.14), swing = t * 9.5, dip = span(t, 1, 1.24) * (1 - span(t, 1.3, 1.72)), suit = span(t, 1.24, 1.74);
    const zip = [span(t, 2.78, 3.42), span(t, 1.96, 2.62)], wide = span(t, 3.56, 3.86) * (1 - span(t, 4.22, 4.5));
    const walk = [Math.sin(swing) * 11 * stop, 0], other = [-walk[0], 0];
    const pull = [-1, 1].map(n => bend(n, [n * 11, mix(41, 22, suit), 9], 1));
    const arms = [-1, 1].map(n => {
      let arm = ARM.rest(n);
      if (stop > 0) arm = armTo(arm, [[n * 12, 14, -n * walk[0] * 0.6], [n * 12, 26, -n * walk[0] * 1.1 + 4]], stop);
      arm = armTo(arm, pull[n < 0 ? 0 : 1], span(t, 0.98, 1.2) * (1 - span(t, 1.72, 1.94)));
      return arm;
    });
    // La main opposée saisit le curseur à la taille et le suit jusqu'au poignet.
    for (const [n, i, from, to] of [[1, 1, 1.72, 2.62], [-1, 0, 2.58, 3.42]]) {
      const show = span(t, from, from + 0.22) * (1 - span(t, to + 0.02, to + 0.26)), j = 1 - i;
      arms[i] = armTo(arms[i], ARM.offer(n), show);
      const grip = onArm(n, ARM.offer(n), Math.max(0.06, zip[i])), hand = [grip[0], grip[1] + 1, grip[2] + 3];
      arms[j] = armTo(arms[j], bend(-n, hand, 0.8), show);
    }
    for (const n of [-1, 1]) { const i = n < 0 ? 0 : 1; arms[i] = armTo(armTo(arms[i], ARM.spread(n), wide), ARM.closed(n), span(t, 4.24, 4.6)); }
    const nod = span(t, 1, 1.2) * (1 - span(t, 3.4, 3.6));
    return stand(x, ground(x), dip, flyer({ turn: turn - 0.16 * span(t, 1.76, 1.96) * (1 - span(t, 2.56, 2.8)) + 0.16 * span(t, 2.6, 2.84) * (1 - span(t, 3.36, 3.56)), arms, zip, suit, dip, legs: 6 + 8 * wide, look: nod, step: [walk, other], flap: Math.sin(t * 5) * 0.5 + 2 * wide * Math.sin(t * 16) * (1 - span(t, 3.86, 4.1)) }));
  }
  // 2. Il s'avance jusqu'au bord, bras le long du corps.
  function walking(t, length) {
    const u = clamp(t / length), x = mix(DRESS, EDGE[0], u * (2 - u) * 0.35 + u * 0.65), stride = u * Math.PI * 2.5, k = 1 - smooth((u - 0.78) / 0.22);
    const leg = s => [Math.sin(s) * 12 * k, Math.max(0, Math.cos(s)) * 4 * k];
    return stand(x, ground(x), 0, flyer({ turn: 1, arms: [ARM.closed(-1), ARM.closed(1)], zip: [1, 1], legs: 5, step: [leg(stride), leg(stride + Math.PI)] }));
  }
  // 3. L'impulsion : il fléchit, se penche vers le vide et pousse fort vers l'avant, bras en arrière.
  function pushing(u) {
    const kick = Math.max(0, (u - 0.6) / 0.4) ** 1.8, dip = 0.95 * smooth(u / 0.56) * (1 - kick), prone = 0.2 * smooth(u / 0.5) + 0.18 * smooth((u - 0.38) / 0.3) + 0.3 * kick;
    const arms = [-1, 1].map(n => armTo(ARM.closed(n), [[n * 11, 10, -10], [n * 13, 20, -20]], smooth(u / 0.5) * (1 - 0.8 * kick)));
    // Les pieds restent au bord : ce sont eux qui placent le corps.
    const foot = eye({ turn: 1, prone })([0, 65 - 18 * dip, 0]), lift = 2.4 * kick;
    return place(EDGE[0] - foot[0] * SIZE, EDGE[1] - lift - foot[1] * SIZE, 1, flyer({ turn: 1, prone, arms, zip: [1, 1], legs: 5, dip }));
  }
  // 4. Le vol. Les ailes s'ouvrent une fois loin de la paroi, celle des jambes en dernier.
  const out = route(OUT), home = route(BACK);
  function gliding(path, t, first) {
    const now = path.at(t), size = near(now.near), wind = Math.sin(t * 21) * 0.5 + Math.sin(t * 13) * 0.4;
    const wings = first ? span(t, 0.22, 0.95) : 1, tail = first ? span(t, 0.5, 1.15) : 1, settle = first ? span(t, 0, 0.75) : 1;
    // En ressource, il cabre de plus en plus jusqu'à être presque debout sur l'air.
    const flare = first ? 0 : span(t, 0.78, 1.72), pitch = 1 + Math.max(-0.35, Math.min(0.5, now.fall)) * 0.86 - 0.1 * settle - 0.34 * flare;
    const pose = { turn: now.turn, prone: mix(0.68, pitch, settle), roll: now.roll * settle, high: first ? 0.78 * span(t, 0.35, 1.7) : mix(0.62, 0.3, flare), arms: [-1, 1].map(n => armTo(ARM.closed(n), ARM.spread(n), wings)), zip: [1, 1], legs: mix(4, 15, tail), flap: wind };
    const see = eye(pose), tips = [-1, 1].map(n => { const [x, y] = see([n * 37, 19, 0]); return [now.x + x * SIZE * size, now.y + y * SIZE * size]; });
    return { now, size, pose, tips, art: flyer(pose) };
  }
  // Deux filets d'air derrière les ailes.
  function trails(path, t, first, strength) {
    if (strength < 0.03) return "";
    let art = "";
    const list = Array.from({ length: 9 }, (_, i) => t - i * 0.034).filter(s => s >= 0).map(s => gliding(path, s, first).tips);
    for (const side of [0, 1]) for (let i = 1; i < list.length - 1; i++) art += `<path d="M${at(list[i][side])}L${at(list[i + 1][side])}" stroke="${WING}" stroke-width="${n1(1.7 - i * 0.14)}" stroke-linecap="round" opacity="${(strength * (1 - i / 9)).toFixed(2)}"/>`;
    return art;
  }
  // 5. L'ouverture : les deux mains au sac, l'extracteur lancé, la voile se tend derrière lui, puis il bascule dessous.
  const last = home.at(1.72), lane = 207;
  function opening(o) {
    const s = o * CHUTE, slow = 1 - Math.exp(-s / 0.7), size = mix(near(last.near), NEAR, span(o, 0.05, 1));
    const x = mix(last.x, lane, slow / (1 - Math.exp(-CHUTE / 0.7))), y = last.y - 26 * s + 40 * s * s - 7.5 * s ** 3;
    const during = (a, b) => span(o, a, b), under = during(0.5, 0.82), up = during(0.76, 0.98);
    const swing = -0.2 * Math.sin(Math.PI * clamp((o - 0.72) / 0.28));
    const prone = mix(mix(last0.prone, 0.6, during(0.1, 0.45)), 0, under) + swing * 0.5, turn = mix(last0.turn, 0, during(0.66, 1));
    const high = 0.3 * (1 - during(0.2, 0.6));
    const arms = [-1, 1].map(n => {
      let arm = armTo(ARM.spread(n), ARM.reach(n), during(0, 0.13));
      arm = armTo(arm, ARM.toss(n), n < 0 ? during(0.15, 0.22) : during(0.17, 0.27));
      arm = armTo(arm, ARM.spread(n), during(0.28, 0.42) * 0.8);
      return armTo(arm, ARM.ready(n), up);
    });
    const pose = { turn, prone, high, arms, zip: [1, 1], legs: mix(15, 8, during(0.55, 0.85)), knee: 0.5 * during(0.04, 0.2) * (1 - during(0.6, 0.85)), flap: Math.sin(s * 15) };
    const see = eye(pose), hand = see(arms[0][1]), sack = see([0, 14, -12]);
    const stretch = mix(0.1, 1, during(0.36, 0.56)), fill = clamp((o - 0.57) / 0.34), spread = 0.09 + 0.1 * during(0.5, 0.64) + 0.81 * smooth(fill) + 0.07 * Math.sin(Math.PI * clamp((o - 0.86) / 0.14));
    // Tout part dans le vent relatif, derrière lui, puis se redresse à mesure qu'il passe sous la voile.
    const lean = mix(66, 0, during(0.4, 0.84)) - 7 * Math.sin(Math.PI * clamp((o - 0.74) / 0.26)), a = lean * Math.PI / 180, behind = d => [Math.sin(a) * d, -Math.cos(a) * d];
    let rig = "", held = "";
    const free = clamp((o - 0.2) / 0.17), rise = 1 - (1 - free) ** 2, cloth = o > 0.36, gone = 1 - during(0.86, 1);
    if (cloth) { const c = Math.cos(-a), sn = Math.sin(-a), hands = arms.map(m => { const [hx, hy] = see(m[1]); return [hx * c - hy * sn, hx * sn + hy * c]; }); rig = `<g transform="rotate(${n1(lean)})">${canopy({ turn: mix(1, 0, during(0.66, 1)), right: 0, left: 0, spread, stretch, hands })}</g>`; }
    if (o > 0.12 && gone > 0) {
      const far = behind(cloth ? 128 * stretch + mix(80, 52, during(0.6, 1)) : 112), base = cloth ? behind(128 * stretch) : sack, tip = free ? lerp(hand, far, cloth ? 1 : rise) : hand, big = smooth(free * 2), w = mix(5, 13, big), h = mix(5, 11, big);
      const bag = `<g transform="translate(${at(tip)}) rotate(${n1(lean * big)})" opacity="${n1(gone)}"><path d="M${n1(-w)} 0C${n1(-w)} ${n1(-h * 1.35)} ${n1(w)} ${n1(-h * 1.35)} ${n1(w)} 0Q0 ${n1(mix(6, 3, big))} ${n1(-w)} 0zM${n1(-w)} 0L0 ${n1(9 * big)}L${n1(w)} 0" fill="var(--suit)" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></g>`;
      if (free) rig = `<path d="M${at(base)}Q${at([(base[0] + tip[0]) / 2, (base[1] + tip[1]) / 2 + 22 * (1 - rise)])} ${at(tip)}" fill="none" stroke="currentColor" stroke-width="1.8" opacity="${n1(gone)}"/>${bag}${rig}`; else held = bag;
    }
    return { x, y, size, art: rig + flyer(pose) + held };
  }
  const last0 = gliding(home, 1.72, false).pose;
  const high0 = opening(1).y, sink = 40, UNZIP = [[1, 0.12, 0.8], [-1, 0.84, 1.5]]; // [côté, début, fin]
  // 6. La voile vole seule, bien droite. Il dézippe une aile du poignet à l'épaule, puis l'autre, et monte aux commandes.
  function freeing(t) {
    const drift = Math.sin(t * 2.4) * 0.035 * smooth(t / 0.4) * (1 - smooth((t - 1.4) / 0.5)), zip = [1, 1], up = span(t, 1.46, FREE);
    const arms = [-1, 1].map(n => ARM.ready(n));
    for (const [n, from, to] of UNZIP) {
      const i = n < 0 ? 0 : 1, show = span(t, from - 0.12, from + 0.16) * (1 - span(t, to - 0.06, to + 0.16)), pull = span(t, from + 0.17, to - 0.05);
      zip[i] = 1 - pull;
      arms[i] = armTo(arms[i], ARM.offer(n), show);
      const grip = onArm(n, ARM.offer(n), Math.max(0.08, zip[i]));
      arms[1 - i] = armTo(arms[1 - i], bend(-n, [grip[0], grip[1] + 1, grip[2] + 3], 0.8), show);
    }
    const hands = [-1, 1].map((n, i) => armTo(arms[i], hanging(n, 0), up)), sway = { turn: 0, bank: drift, dive: 0 };
    const [x, y] = lean3([0, 0, 0], drift, 0, HUB), hang = { bank: drift * 1.3, dive: 0, trail: 0, at: [x, y] };
    const pose = { turn: 0, prone: 0, hang, arms: hands, zip, legs: 8, look: 0.8 * span(t, 0, 0.2) * (1 - span(t, 1.4, 1.6)), flap: Math.sin(t * 9), step: [[3 + 2 * Math.sin(t * 3), 0], [6 - 2 * Math.sin(t * 3), 1]] }, see = eye(pose);
    // Les commandes restent accrochées aux élévateurs tant qu'il ne les a pas prises.
    const held = hands.map((m, i) => { const rest = see([(i ? 1 : -1) * 13, -36, 4]), hand = see(m[1]); return up > 0.9 ? lerp(rest, hand, (up - 0.9) * 10) : rest; });
    return { x: lane, y: high0 + sink * t, size: NEAR, art: canopy({ turn: 0, tilt: sway, right: 0, left: 0, spread: 1, stretch: 1, hands: held }) + flyer(pose) };
  }
  // 7. Sous voile, les bras dézippés, la combinaison flotte. Un quart de tour, puis il freine.
  function sailing(g) {
    const now = sail(g), flare = smooth((g - 0.84) / 0.13), inside = 0.9 * now.pull, a = now.sail.turn * Math.PI / 2, [x, y, z] = lean3([0, 0, 0], now.sail.bank, now.sail.dive, HUB);
    const hang = { bank: now.load.bank, dive: now.sail.dive, trail: now.load.trail, at: [x * Math.cos(a) - z * Math.sin(a), y] };
    const right = flare, left = Math.max(inside, flare), arms = [hanging(-1, right), hanging(1, left)], pose = { turn: now.load.turn, prone: 0, hang, arms, zip: [0, 0], legs: 7, flap: Math.sin(g * 19), step: [[3 + 7 * flare, 0], [8 + 9 * flare, 2]] }, see = eye(pose);
    return { x: now.x, y: mix(high0 + sink * FREE, touch.y - 23 * SIZE - lift, now.y), size: mix(NEAR, 1, smooth(g / 0.85)), art: canopy({ turn: now.sail.turn, tilt: now.sail, right, left, spread: 1, stretch: 1, hands: arms.map(m => see(m[1])) }) + flyer(pose) };
  }

  function draw(now) {
    frame = 0;
    if (time < 0 || !art.isConnected) return;
    time += before ? Math.min(40, now - before) / 1000 : 0; before = now;
    let shadow = "", art1 = "";
    if (time < T.walk) { art1 = dressing(time); }
    else if (time < T.push) art1 = walking(time - T.walk, T.push - T.walk);
    else if (time < T.out) art1 = pushing((time - T.push) / PUSH);
    else if (time < T.gone) {
      const t = time - T.out, f = gliding(out, t, true);
      art1 = trails(out, t, true, 0.9 * span(t, 1.1, 1.8)) + place(f.now.x, f.now.y, f.size, f.art);
      // Son ombre court sur la paroi, plus basse et plus petite.
      if (t > 2.5) shadow = place(f.now.x + 26, f.now.y + 34, f.size * 0.72, f.art);
    } else if (time < T.back) art1 = "";
    else if (time < T.open) {
      const t = time - T.back, f = gliding(home, t, false);
      art1 = trails(home, t, false, 0.9 * (1 - span(t, 1.3, 1.7))) + place(f.now.x, f.now.y, f.size, f.art);
      shadow = place(f.now.x + 30, f.now.y + 30, f.size * 0.72, f.art);
    } else if (time < T.free) { const f = opening((time - T.open) / CHUTE); art1 = place(f.x, f.y, f.size, f.art); }
    else if (time < T.sail) { const f = freeing(time - T.free); art1 = place(f.x, f.y, f.size, f.art); }
    else if (time < END) { const f = sailing((time - T.sail) / SAIL); art1 = place(f.x, f.y, f.size, f.art); }
    else return stop(true);
    // Sur la falaise, il reste sombre : seul le vol passe devant la roche.
    light.style.display = time < T.out + 0.6 ? "none" : "";
    const up = time < T.back ? "" : `translate(0 ${lift.toFixed(2)})`;
    man.innerHTML = `<g transform="${up}">${art1}</g>`; shade.innerHTML = `<g transform="${up}">${shadow}</g>`;

    // Le regard : près de lui quand il s'habille, le décor entier pendant le vol, puis de nouveau près pour le voir dézipper ses bras.
    const intro = span(time, 0, 0.95) * (1 - span(time, T.push + 0.25, T.out + 1.25));
    const close = span(time, T.free - 0.95, T.free + 0.05) * (1 - span(time, T.sail - 0.25, T.sail + 0.75));
    if (close > 0) {
      const low = lift + (time < T.free ? opening((time - T.open) / CHUTE).y : time < T.sail ? high0 + sink * (time - T.free) : sailing((time - T.sail) / SAIL).y);
      camera(1 + 1.35 * close, mix(195, lane, close), mix(232, low - 98, close));
    } else camera(1 + 1.9 * intro, 214, mix(232, 272, intro));
    // De près, la falaise se fond en haut au lieu d'être coupée net.
    art.style.webkitMaskImage = art.style.maskImage = close > 0 ? `linear-gradient(rgba(0,0,0,${(1 - close).toFixed(2)}), #000 56px)` : "";
    if (scroller) { const seen = 1 - span(time, 0, 0.5) + span(time, T.sail + 0.15, T.sail + 0.95); scroller.style.opacity = seen.toFixed(2); }
    frame = requestAnimationFrame(draw);
  }
  function stop(run = false) {
    cancelAnimationFrame(frame); time = -1; before = 0; frame = 0;
    art.setAttribute("viewBox", full); art.style.webkitMaskImage = art.style.maskImage = ""; root.remove();
    if (scroller) { scroller.style.opacity = scroller.style.pointerEvents = scroller.style.overflowY = ""; }
    jumper.resume(run);
    button?.setAttribute("aria-pressed", "false");
  }
  let button = null;
  return control => {
    button = control;
    if (time >= 0) return stop();
    if (calm.matches) return;
    if (scroller) { scroller.scrollTop = scroller.scrollHeight; scroller.style.pointerEvents = "none"; scroller.style.overflowY = "hidden"; }
    touch = jumper.touch() ?? { x: 176, y: 780 };
    // Plus l'écran est court, plus il revient haut : il garde toujours la même hauteur sous voile.
    lift = touch.y - 23 * SIZE - 132 - (high0 + sink * FREE);
    sail = simulate(lane, touch.x, 1, SAIL);
    jumper.pause(); art.append(root);
    time = 0; before = 0; button.setAttribute("aria-pressed", "true");
    frame = requestAnimationFrame(draw);
  };
}
