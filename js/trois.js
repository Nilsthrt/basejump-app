// La voile et le harnais en volume, à faire tourner au doigt. WebGL 2, sans bibliothèque.
// Une « pièce » est une petite grille de points avec sa couleur, ses bords encrés et, au besoin, son image.
import { cuts, dress, ink } from "./dessins.js";
import { COLORS } from "./champs.js";

const WHITE = COLORS.blanc[1], BLUE = "#2a5fc4", RED = COLORS.rouge[1], GREY = "#6f6670", SEAM = "#3a1230";
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
const { sin, cos, PI, sqrt, abs, min, max, hypot } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = hypot(...a) || 1; return a.map(v => v / l); };

// --- Construire un objet
function builder() {
  const verts = [], index = [], lines = [];
  // Où poser les pièces suivantes, et la finesse de leurs bords.
  let put = p => p, fine = 1;
  // at(u, v) rend un point. edges : bords encrés [u0, u1, v0, v1]. back : couleur de l'envers. tex(p) : place dans l'image.
  function patch(at, nu, nv, color, { edges = [1, 1, 1, 1], back = color, tex } = {}) {
    const first = verts.length / 20, a = rgb(color), b = rgb(back), e = 0.004, spot = (u, v) => put(at(u, v)), rims = edges.map(k => k * fine);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, p = at(u, v);
      const n = unit(cross(sub(spot(min(1, u + e), v), spot(max(0, u - e), v)), sub(spot(u, min(1, v + e)), spot(u, max(0, v - e)))));
      verts.push(...put(p), ...n, u, v, ...rims, ...a, ...b, ...(tex ? tex(p) : [-1, -1]));
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const k = first + j * (nu + 1) + i;
      index.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1);
    }
  }
  // Volume rond entre deux points.
  function limb(p, q, r0, r1, color, flat = 1) {
    const axis = unit(sub(q, p)), side = unit(cross(axis, abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), other = cross(axis, side), long = hypot(...sub(q, p));
    patch((u, v) => {
      const t = mix(-r0, long + r1, v), body = min(long, max(0, t)), r = mix(r0, r1, body / long), over = t < 0 ? t / r0 : t > long ? (t - long) / r1 : 0;
      const w = r * sqrt(max(0, 1 - over * over)), a = u * 2 * PI;
      return p.map((c, i) => c + axis[i] * t + (side[i] * cos(a) * flat + other[i] * sin(a)) * w);
    }, 20, 14, color, { edges: [0, 0, 0, 0] });
  }
  // Sangle : une courbe passant par les points, avec une largeur. parts : [jusqu'où, couleur, envers].
  function strap(points, wide, width, parts) {
    const at = t => {
      const s = min(points.length - 1.0001, max(0, t * (points.length - 1))), i = Math.floor(s), f = s - i, g = k => points[min(points.length - 1, max(0, k))];
      return [0, 1, 2].map(c => { const [a, b, d, e] = [g(i - 1)[c], g(i)[c], g(i + 1)[c], g(i + 2)[c]]; return 0.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f * f * f); });
    };
    let from = 0;
    for (const [to, color, back] of parts) {
      const start = from;
      patch((u, v) => { const t = mix(start, to, u), p = at(t), w = wide(t, p), l = width(t) * (v - 0.5); return p.map((c, i) => c + w[i] * l); }, Math.ceil((to - start) * 40) + 2, 2, color, { back });
      from = to;
    }
  }
  function block(c, s, color) {
    for (const [a, b, d] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const k of [-1, 1])
      patch((u, v) => { const p = [...c]; p[a] += (u - 0.5) * s[a]; p[b] += (v - 0.5) * s[b]; p[d] += k * s[d] / 2; return p; }, 1, 1, color);
  }
  return { patch, limb, strap, block, frame(fn, edge = 1) { put = fn; fine = edge; }, line: (p, q) => lines.push([p, q]), done: more => ({ verts, index, lines, ...more }) };
}

// --- La voile en vol : 7 caissons, donc 14 demi-caissons
function canopy(item, day) {
  const b = builder(), R = 1.36, wide = 47 * PI / 180, chord = 0.86, own = item.art === "allt", [one, two] = dress(item.colors);
  const thick = q => 0.8 * (0.2969 * sqrt(q) - 0.126 * q - 0.3516 * q * q + 0.2843 * q ** 3 - 0.1036 * q ** 4);
  // s : place dans l'envergure (0 à 14), q : du bord d'attaque (0) au bord de fuite (1).
  const place = (s, q, r) => { const a = (s / 7 - 1) * wide; return [r * sin(a), r * cos(a), chord * (0.42 - q)]; };
  const puff = s => 0.024 * abs(sin(PI * s));
  const top = (s, q) => place(s, q, R + thick(q) * 1.3 + puff(s) * min(1, q * 9 + 0.25) * (1 - 0.75 * q)), low = (s, q) => place(s, q, R - thick(q) * 0.34 - puff(s) * min(1, q * 9) * (1 - 0.6 * q));
  // Le chevron rouge de l'intrados : début et fin sur chaque couture, du milieu vers le bout.
  const from = [0.42, 0.41, 0.56, 0.7, 0.86, 1, 1, 1], to = [0.6, 0.74, 0.87, 0.99, 1, 1, 1, 1];
  const rib = (list, s) => { const d = abs(s - 7), i = min(6, Math.floor(d)); return mix(list[i], list[i + 1], d - i); };
  for (let i = 0; i < 14; i++) {
    const middle = i === 6 || i === 7, plain = i % 4 < 2 ? one : two, S = u => i + u, sides = [1, 1, 0, 0];
    const roof = own ? middle ? RED : WHITE : plain, nose = own ? middle ? RED : BLUE : plain, floor = own ? WHITE : plain;
    b.patch((u, v) => top(S(u), mix(1, 0.27, v)), 6, 14, roof, { edges: [1, 1, 1, 1] });
    b.patch((u, v) => top(S(u), 0.27 * (1 - v) ** 2), 6, 12, nose, { edges: sides });
    b.patch((u, v) => low(S(u), 0.05 * v * v), 6, 4, nose, { edges: [1, 1, 0, 1] });
    if (own) {
      const cut = (f, g) => (u, v) => low(S(u), mix(f(S(u)), g(S(u)), v));
      b.patch(cut(() => 0.05, () => 0.25), 6, 4, floor, { edges: [1, 1, 0, 1] });
      b.patch(cut(() => 0.25, s => rib(from, s)), 6, 8, floor, { edges: sides });
      if (rib(to, i + 0.5) - rib(from, i + 0.5) > 0.01) b.patch(cut(s => rib(from, s), s => rib(to, s)), 6, 8, RED);
      if (rib(to, i + 0.5) < 0.995) b.patch(cut(s => rib(to, s), () => 1), 6, 6, floor, { edges: [1, 1, 0, 1] });
    } else b.patch((u, v) => low(S(u), mix(0.05, 1, v)), 6, 16, floor, { edges: [1, 1, 0, 1] });
    // Prises d'air, une par caisson.
    if (i % 2 === (i < 7 ? 0 : 1)) b.patch((u, v) => { const p = low(i + 0.28 + 0.44 * u, 0.075 + 0.1 * v); return [p[0] * 0.996, p[1] * 0.996, p[2]]; }, 4, 3, GREY);
  }
  for (const end of [0, 14]) {
    // Bouts d'aile, puis stabilisateurs qui pendent sous eux.
    b.patch((u, v) => { const p = low(end, u), q = top(end, u); return p.map((c, k) => mix(c, q[k], v)); }, 14, 2, own ? WHITE : end ? two : one);
    const drop = (q, w) => { const a = place(end, q, R - thick(q) * 0.34), h = mix(0.25, 0.1, q) * w; return [a[0] * (1 - h * 0.45), a[1] - h * 1.0, a[2]]; };
    b.patch((u, v) => drop(u, u * v), 14, 4, own ? RED : two, { edges: [0, 1, 1, 1] });
    b.patch((u, v) => drop(u, mix(u, 1, v)), 14, 4, own ? WHITE : one, { edges: [1, 0, 0, 1] });
  }
  for (const s of [0, 2, 4, 6, 8, 10, 12, 14]) for (const q of [0.08, 0.36, 0.64, 0.9]) {
    const side = s < 7 ? -1 : 1, hook = s === 0 || s === 14 ? place(s, q, R - 0.02) : low(s, q);
    b.line(hook, [side * 0.065, 0.282, 0.031]);
  }
  // Le sauteur porte le vrai harnais : même modèle, réduit, retourné pour être dans son dos.
  const man = day ? SEAM : "#ffd9a0", L = b.limb, small = 0.125;
  b.frame(([x, y, z]) => [-x * small, y * small + 0.02, -z * small], 0.5);
  wear(b, item, true);
  L([0, 0.72, -0.29], [0, -0.42, -0.28], 0.4, 0.34, man, 0.5);
  L([0, 1.5, -0.27], [0, 1.56, -0.27], 0.27, 0.27, man);
  b.patch((u, v) => { const a = mix(-1.05, 1.05, u), h = mix(-0.32, 0.3, v); return [0.285 * sin(a) * cos(h), 1.55 + 0.285 * sin(h), -0.27 - 0.285 * cos(a) * cos(h)]; }, 12, 5, day ? "#f4633a" : SEAM);
  for (const k of [-1, 1]) {
    L([k * 0.42, 0.86, -0.29], [k * 0.74, 1.16, -0.44], 0.17, 0.13, man); L([k * 0.74, 1.16, -0.44], [k * 0.52, 1.92, -0.3], 0.13, 0.11, man);
    L([k * 0.2, -0.62, -0.27], [k * 0.42, -1.72, -0.5], 0.26, 0.18, man); L([k * 0.42, -1.72, -0.5], [k * 0.44, -2.78, -0.22], 0.18, 0.13, man);
    L([k * 0.44, -2.86, -0.2], [k * 0.46, -2.9, -0.48], 0.12, 0.1, man);
    b.strap([[k * 0.42, 1.2, -0.12], [k * 0.46, 1.65, -0.2], [k * 0.52, 2.1, -0.25]], () => [1, 0, 0], () => 0.09, [[1, WHITE]]);
  }
  b.frame(p => p);
  return b.done({ middle: [0, 0.62, 0], size: 1.24, edge: SEAM, thread: man, image: images(item), near: [0, 0.05, 0], turn: [0.42, -0.5] });
}

// --- Le harnais. Repère des plans : x de 421 à 768, y de 110 à 705.
const X = x => (x - 594.5) / 315, Y = y => (480 - y) / 315;
function images(item) {
  const k = 3, c = document.createElement("canvas"), g = c.getContext("2d"), own = item.art === "allt", [a, b] = own ? [BLUE, RED] : dress(item.colors);
  c.width = 2 * 348 * k; c.height = 596 * k;
  g.lineJoin = "round";
  const draw = (d, fill, line = 3) => { const p = new Path2D(d); if (fill) { g.fillStyle = fill; g.fill(p); } if (line) { g.strokeStyle = SEAM; g.lineWidth = line; g.stroke(p); } };
  const page = (n, mirror) => g.setTransform(mirror ? -k : k, 0, 0, k, (n * 348 + (mirror ? 768.5 : -420.5)) * k, -109.5 * k);
  // Rabats.
  page(0); g.fillStyle = WHITE; g.fillRect(400, 100, 368, 620);
  draw("M476 656H713V720H476z", ink); draw(cuts.flap, a);
  if (own) draw(cuts.claw, ink, 0);
  g.globalAlpha = 0.5; draw("M495 182 595 315 693 182M595 315 580 331V578L595 590 531 628M595 590 658 628", "", 2); g.globalAlpha = 1;
  g.setTransform(-k, 0, 0, k, 1189 * k - 420.5 * k, -109.5 * k); draw(cuts.flap, b); if (own) draw(cuts.claw, ink, 0);
  // Dos matelassé et ceinture.
  g.setTransform(k, 0, 0, k, (348 - 420.5) * k, -109.5 * k); g.fillStyle = ink; g.fillRect(420.5, 100, 368, 620);
  g.strokeStyle = GREY; g.lineWidth = 2;
  for (let i = 0; i < 6; i++) for (const m of [0, 1]) { const y = 170 + i * 72; g.beginPath(); g.moveTo(594.5, y); g.lineTo(m ? 768 : 421, y + 60 + i * 9); g.stroke(); }
  draw("M421 623H768V667H421z", a);
  return c;
}
function harness(item, day) {
  const b = builder();
  wear(b, item);
  return b.done({ middle: [0, -0.17, -0.08], size: 1.6, edge: day ? SEAM : "#ffd9a0", image: images(item), turn: [0.5, 0.16] });
}
// `worn` : porté, les cuissardes se resserrent autour des jambes.
function wear(b, item, worn) {
  const own = item.art === "allt", [left, right] = own ? [BLUE, RED] : dress(item.colors);
  const neck = u => 110 + 42 * max(0, 1 - ((u - 0.5) / 0.34) ** 4) ** 0.6, base = 705;
  const round = u => sqrt(1 - abs(2 * u - 1) ** 2.6);
  const deep = v => 0.12 + 0.3 * sin(PI * (0.06 + 0.86 * v ** 0.75)) ** 0.55;
  const spot = (u, v) => [X(mix(421, 768, u)), Y(mix(neck(u), base, v))];
  const front = (u, v) => [...spot(u, v), mix(0.1, deep(v), round(u))], rear = (u, v) => [...spot(u, v), -0.05 - 0.05 * round(u) * sin(PI * v) ** 0.5];
  const tex = n => p => [(n + (p[0] * 315 + 594.5 - 420.5) / 348) / 2, (480 - p[1] * 315 - 109.5) / 596];
  b.patch((u, v) => front(u, v), 28, 30, WHITE, { tex: tex(0) });
  b.patch((u, v) => rear(1 - u, v), 28, 24, ink, { tex: tex(1) });
  const join = (f, g) => (u, v) => { const p = f(u), q = g(u); return p.map((c, i) => mix(c, q[i], v)); };
  b.patch(join(v => rear(0, v), v => front(0, v)), 24, 2, right);
  b.patch(join(v => front(1, v), v => rear(1, v)), 24, 2, left);
  b.patch(join(u => rear(u, 0), u => front(u, 0)), 28, 2, WHITE);
  b.patch(join(u => front(u, 1), u => rear(u, 1)), 28, 2, ink);
  for (const k of [-1, 1]) {
    const color = k < 0 ? left : right, flip = p => [k * p[0], p[1], p[2]], across = () => [1, 0, 0];
    // Bretelles, qui passent par-dessus l'épaule.
    b.strap([[0.42, 1.15, 0.02], [0.42, 1.24, -0.14], [0.39, 1.06, -0.4], [0.35, 0.62, -0.53], [0.31, 0.15, -0.5], [0.31, -0.25, -0.33], [0.36, -0.52, -0.1]].map(flip), across, t => mix(0.25, 0.13, min(1, max(0, t - 0.35) * 3)), [[0.68, ink, color], [1, WHITE, WHITE]]);
    b.strap([[0.52, -0.36, -0.09], [0.4, -0.52, -0.2], [0.22, -0.74, -0.2], [0.13, -0.92, -0.12]].map(flip), () => unit([k * 0.6, 0.8, 0]), () => 0.1, [[1, GREY, GREY]]);
    if (worn) {
      // Porté : la cuissarde fait le tour de la cuisse, plus haute côté hanche.
      const axis = unit([k * 0.22, -1.1, -0.23]), c = [k * 0.262, -0.93, -0.335], out = unit(cross(cross(axis, [k, 0, 0]), axis)), ahead = cross(axis, out);
      const ring = Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 2 * PI; return c.map((v, n) => v + out[n] * 0.29 * cos(a) + ahead[n] * 0.29 * sin(a) - axis[n] * 0.13 * cos(a)); });
      b.strap(ring, () => axis, () => 0.2, [[0.16, ink], [0.84, right], [1, ink]]);
      b.strap([[0.47, -0.7, 0.02], [0.53, -0.76, -0.16], [0.545, -0.82, -0.3]].map(flip), () => [0, 0.5, 0.87], () => 0.1, [[1, WHITE]]);
      continue;
    }
    // Cuissardes : noires puis colorées, l'inverse à l'intérieur.
    const loop = [[0.47, -0.7, 0.04], [0.62, -0.82, 0.08], [0.86, -1.02, 0.04], [0.94, -1.28, -0.12], [0.78, -1.47, -0.34], [0.5, -1.5, -0.42], [0.24, -1.38, -0.34], [0.12, -1.16, -0.2], [0.13, -0.92, -0.1]].map(flip);
    b.strap(loop, (t, p) => unit([(p[0] - k * 0.52) * 0.75, (p[1] + 1.12) * 0.75, 0.42 - 0.2 * sin(PI * t)]), t => 0.09 + 0.12 * min(1, max(0, t - 0.07) * 9) * min(1, max(0, 0.95 - t) * 7),
      [[0.09, WHITE], [0.4, ink, right], [0.7, right, ink], [0.93, ink, right], [1, WHITE]].map(([to, out, inside = out]) => k > 0 ? [to, out, inside] : [to, inside, out]));
    b.block([k * 0.13, -0.93, -0.11], [0.15, 0.09, 0.06], GREY);
  }
  b.strap([[-0.32, 0.12, -0.5], [0, 0.11, -0.54], [0.32, 0.12, -0.5]], () => [0, 1, 0], () => 0.055, [[1, GREY, GREY]]);
  b.block([0.03, 0.11, -0.55], [0.13, 0.1, 0.05], GREY);
}

// --- Le pitch : un dôme de tissu, un filet dessous, la poignée au sommet et la drisse qui pend.
function pitch(item, day) {
  const b = builder(), [one, two] = dress(item.colors?.length ? item.colors : ["bleu"]), size = min(52, max(26, item.size ?? 36)), N = 8;
  const swell = a => 1 + 0.035 * abs(sin(N * a / 2));
  const dome = (a, t) => { const r = 0.94 * sin(t * PI / 2) ** 0.82 * mix(1, swell(a), t), y = 0.6 * cos(t * PI / 2) ** 0.9; return [r * sin(a), y, r * cos(a)]; };
  const net = (a, t) => { const r = 0.94 * swell(a) * (1 - t) ** 0.72 * (1 + 0.22 * t); return [r * sin(a), -0.86 * t, r * cos(a)]; };
  const at = i => (i + 0.5) / N * 2 * PI, thread = day ? SEAM : "#ffd9a0";
  // Sa taille est imprimée sur le fuseau de devant.
  const c = document.createElement("canvas"), g = c.getContext("2d"), K = 1024, map = v => (v / 2.1 + 0.5) * K;
  c.width = c.height = K;
  for (let i = 0; i < N; i++) { g.fillStyle = i % 2 ? one : two; g.beginPath(); g.moveTo(K / 2, K / 2); for (let k = 0; k <= 8; k++) { const a = at(i - 1 + k / 8); g.lineTo(map(1.6 * sin(a)), map(1.6 * cos(a))); } g.fill(); }
  if (item.size) {
    const under = rgb(two), bright = under[0] * 0.3 + under[1] * 0.59 + under[2] * 0.11 > 0.6;
    g.fillStyle = bright ? SEAM : WHITE; g.font = `800 ${item.size % 1 ? 105 : 150}px -apple-system,"Helvetica Neue",Arial,sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(item.size.toLocaleString("fr-FR"), K / 2, map(0.6));
  }
  for (let i = 0; i < N; i++) {
    const A = u => at(i - 1 + u);
    b.patch((u, v) => dome(A(u), 0.03 + 0.97 * v), 10, 14, i % 2 ? one : two, { edges: [1, 1, 0, 1], tex: p => [p[0] / 2.1 + 0.5, p[2] / 2.1 + 0.5] });
    b.patch((u, v) => { const p = net(A(u), 0), q = net(A(u), 0.07); return p.map((k, n) => mix(k, q[n], v)); }, 10, 1, SEAM, { edges: [0, 0, 0, 0] });
    b.strap([0, 0.25, 0.5, 0.75, 0.97].map(t => net(A(0), t)), () => [cos(A(0)), 0, -sin(A(0))], () => 0.045, [[1, i % 2 ? WHITE : GREY]]);
    for (let k = 0; k < 5; k++) for (let t = 0; t < 8; t++) if (k) b.line(net(A(k / 5), 0.07 + t * 0.116), net(A(k / 5), 0.07 + (t + 1) * 0.116));
    for (let t = 1; t < 8; t++) for (let k = 0; k < 4; k++) b.line(net(A(k / 4), 0.07 + t * 0.116), net(A((k + 1) / 4), 0.07 + t * 0.116));
  }
  b.limb([-0.1, 0.665, 0], [0.1, 0.665, 0], 0.055, 0.055, WHITE);
  b.limb([0, -0.84, 0], [0, -0.9, 0], 0.05, 0.05, GREY);
  b.strap([[0, -0.9, 0], [0.03, -1.05, 0.02], [0.12, -1.22, 0.06], [-0.05, -1.4, 0], [-0.13, -1.58, -0.06], [0.03, -1.76, 0]], t => unit([cos(t * 5), 0, sin(t * 5)]), () => 0.085, [[1, WHITE]]);
  // Un grand pitch se voit plus grand qu'un petit.
  return b.done({ middle: [0, -0.42, 0], size: 1.5 * (42 / size) ** 0.55, edge: SEAM, thread, image: c, turn: [0.12, 0.62] });
}

// --- Afficher
const VERT = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 uv; layout(location=3) in vec4 e; layout(location=4) in vec3 a; layout(location=5) in vec3 b; layout(location=6) in vec2 t;
uniform mat3 R; uniform vec4 V; uniform vec3 M; out vec3 N, P; out vec2 UV, T; flat out vec4 E; flat out vec3 A, B;
void main(){ vec3 q = R*(p-M); N = R*n; P = q; UV = uv; T = t; E = e; A = a; B = b; float z = V.z - q.z; gl_Position = vec4(q.xy*V.xy*V.z, (z-V.w)*z/(V.z+4.0), z); }`;
const FRAG = `#version 300 es
precision highp float; in vec3 N, P; in vec2 UV, T; flat in vec4 E; flat in vec3 A, B; uniform vec3 C; uniform float W, D; uniform sampler2D S; out vec4 o;
void main(){ vec3 n = normalize(N), eye = normalize(vec3(0,0,D)-P); bool face = dot(n,eye) > 0.0; if(!face) n = -n;
 vec3 c = face ? A : B; if(T.x >= 0.0) c = texture(S,T).rgb;
 float l = dot(n, normalize(vec3(-0.45,0.75,0.6))), f = max(fwidth(l),0.001); c *= mix(vec3(0.9,0.84,0.85),vec3(1),smoothstep(0.12-f,0.12+f,l)) * mix(vec3(0.9,0.84,0.86),vec3(1),smoothstep(-0.45-f,-0.45+f,l));
 vec2 w = max(fwidth(UV),1e-5), lo = UV/w, hi = (1.0-UV)/w; float d = 1e3; if(E.x>0.0) d=min(d,lo.x/E.x); if(E.y>0.0) d=min(d,hi.x/E.y); if(E.z>0.0) d=min(d,lo.y/E.z); if(E.w>0.0) d=min(d,hi.y/E.w);
 o = vec4(mix(C,c,smoothstep(W-0.6,W+0.6,d)),1.0); }`;
const LINE_V = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 q; layout(location=2) in float k; uniform mat3 R; uniform vec4 V; uniform vec3 M; uniform vec3 H;
vec4 at(vec3 v){ vec3 r = R*(v-M); float z = V.z-r.z; return vec4(r.xy*V.xy*V.z,(z-V.w)*z/(V.z+4.0),z); }
void main(){ vec4 a = at(p), b = at(q); vec2 d = normalize((b.xy/b.w-a.xy/a.w)*H.xy+1e-6); a.xy += vec2(-d.y,d.x)*k*H.z/H.xy*a.w; gl_Position = a; }`;
const LINE_F = `#version 300 es
precision mediump float; uniform vec3 C; out vec4 o; void main(){ o = vec4(C,1.0); }`;

export function stage(label) {
  const canvas = document.createElement("canvas");
  canvas.className = "solid3d"; canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", label);
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;
  const program = (v, f) => {
    const p = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(p, s); }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(p)); return null; }
    return { p, at: name => gl.getUniformLocation(p, name) };
  };
  const solid = program(VERT, FRAG), thread = program(LINE_V, LINE_F);
  if (!solid || !thread) return null;
  const buffers = [], buffer = (target, data) => { const b = gl.createBuffer(); buffers.push(b); gl.bindBuffer(target, b); gl.bufferData(target, data, gl.STATIC_DRAW); };
  const layout = (sizes, stride) => sizes.reduce((o, n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, o * 4); return o + n; }, 0);
  const bodyVao = gl.createVertexArray(), lineVao = gl.createVertexArray(), texture = gl.createTexture();
  let model = null, spin = [1, 0, 0, 0, 1, 0, 0, 0, 1], zoom = 1, speed = [0, 0], touched = false, frame = 0, before = 0, key = "";
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  const times = (a, b) => Array.from({ length: 9 }, (_, i) => { const r = i % 3, c = Math.floor(i / 3) * 3; return a[r] * b[c] + a[r + 3] * b[c + 1] + a[r + 6] * b[c + 2]; });
  const aboutY = t => [cos(t), 0, -sin(t), 0, 1, 0, sin(t), 0, cos(t)], aboutX = t => [1, 0, 0, 0, cos(t), sin(t), 0, -sin(t), cos(t)];
  // Autour des axes de l'écran : le doigt pousse l'objet dans tous les sens. Remis d'équerre à chaque pas.
  function push(dx, dy) {
    spin = times(aboutX(dy), times(aboutY(dx), spin));
    const x = unit(spin.slice(0, 3)), z = unit(cross(x, spin.slice(3, 6)));
    spin = [...x, ...cross(z, x), ...z];
  }
  const rest = () => { spin = times(aboutX(model.turn[1]), aboutY(model.turn[0])); zoom = 1; speed = [0, 0]; };

  function show(kind, item) {
    const day = document.documentElement.dataset.mode !== "nuit", next = JSON.stringify([kind, item.art, item.colors, day, kind === "pitch" && item.size]);
    if (next === key) return request();
    const same = key && JSON.parse(key)[0] === kind;
    key = next; model = { voile: canopy, harnais: harness, pitch }[kind](item, day);
    for (const b of buffers.splice(0)) gl.deleteBuffer(b);
    gl.bindVertexArray(bodyVao); buffer(gl.ARRAY_BUFFER, new Float32Array(model.verts)); layout([3, 3, 2, 4, 3, 3, 2], 20); buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(model.index));
    const quads = model.lines.flatMap(([p, q]) => [[p, q, 1], [p, q, -1], [q, p, 1], [p, q, 1], [q, p, 1], [q, p, -1]].flat(2));
    gl.bindVertexArray(lineVao); buffer(gl.ARRAY_BUFFER, new Float32Array(quads)); layout([3, 3, 1], 7); gl.bindVertexArray(null);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    if (model.image) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, model.image); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); model.image = null; }
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    if (!same) rest();
    request();
  }
  function draw(now) {
    frame = 0;
    if (!canvas.isConnected || !model || gl.isContextLost()) { before = 0; return; }
    const dt = before ? min(0.05, (now - before) / 1000) : 0; before = now;
    const free = !fingers.size;
    if (free && hypot(...speed) > 0.02) { push(speed[0] * dt, speed[1] * dt); speed = speed.map(v => v * Math.exp(-2.6 * dt)); }
    else if (free) speed = [0, 0];
    // Tant qu'on n'y a pas touché, il tourne doucement pour montrer qu'il est en volume.
    if (!touched && !still.matches) spin = times(spin, aboutY(0.35 * dt));
    const dpr = min(3, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    // En zoomant sur la voile, on descend vers le sauteur et son harnais.
    const close = model.near ? min(1, max(0, (zoom - 1.2) / 1.3)) : 0, aim = model.middle.map((c, i) => mix(c, model.near?.[i] ?? 0, close));
    const far = 6.5, fit = zoom * min(w, h * 1.12) / model.size, view = [fit / w, fit / h, far, 2.5];
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.enable(gl.DEPTH_TEST); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    for (const s of [solid, thread]) { gl.useProgram(s.p); gl.uniformMatrix3fv(s.at("R"), false, spin); gl.uniform4fv(s.at("V"), view); gl.uniform3fv(s.at("M"), aim); }
    gl.uniform3f(thread.at("H"), w, h, 0.55 * dpr); gl.uniform3fv(thread.at("C"), rgb(model.thread ?? SEAM));
    if (model.lines.length) { gl.bindVertexArray(lineVao); gl.drawArrays(gl.TRIANGLES, 0, model.lines.length * 6); }
    gl.useProgram(solid.p); gl.uniform3fv(solid.at("C"), rgb(model.edge)); gl.uniform1f(solid.at("W"), 0.75 * dpr); gl.uniform1f(solid.at("D"), far);
    gl.bindVertexArray(bodyVao); gl.drawElements(gl.TRIANGLES, model.index.length, gl.UNSIGNED_INT, 0); gl.bindVertexArray(null);
    if ((!touched && !still.matches) || hypot(...speed) > 0.02) request(); else before = 0;
  }
  function request() { frame ||= requestAnimationFrame(draw); }

  const fingers = new Map(); let last = 0, tap = 0, moved = 0;
  canvas.addEventListener("pointerdown", event => {
    canvas.setPointerCapture(event.pointerId); fingers.set(event.pointerId, [event.clientX, event.clientY]);
    if (!touched) { touched = true; canvas.dispatchEvent(new Event("touched", { bubbles: true })); }
    speed = [0, 0]; last = event.timeStamp; if (fingers.size === 1) moved = 0; request();
  });
  canvas.addEventListener("pointermove", event => {
    const was = fingers.get(event.pointerId); if (!was) return;
    const gap = () => { const [a, b] = [...fingers.values()]; return hypot(a[0] - b[0], a[1] - b[1]); }, wide = fingers.size === 2 ? gap() : 0;
    const dx = event.clientX - was[0], dy = event.clientY - was[1], dt = max(8, event.timeStamp - last) / 1000;
    fingers.set(event.pointerId, [event.clientX, event.clientY]); last = event.timeStamp; moved += abs(dx) + abs(dy);
    if (wide) zoom = min(model.near ? 4.5 : 2.4, max(0.7, zoom * gap() / max(20, wide)));
    else if (fingers.size === 1) { const k = 3.4 / min(canvas.clientWidth, 380); push(dx * k, dy * k); speed = [mix(speed[0], dx * k / dt, 0.5), mix(speed[1], dy * k / dt, 0.5)].map(v => max(-9, min(9, v))); }
    request();
  });
  const lift = event => {
    if (!fingers.delete(event.pointerId)) return;
    if (event.timeStamp - last > 70 || fingers.size) speed = [0, 0];
    // Deux touches rapides : retour à la vue de départ.
    if (moved < 6) { if (event.timeStamp - tap < 320) rest(); tap = event.timeStamp; }
    request();
  };
  for (const name of ["pointerup", "pointercancel"]) canvas.addEventListener(name, lift);
  const watch = new ResizeObserver(request); watch.observe(canvas);
  canvas.addEventListener("webglcontextlost", event => event.preventDefault());
  return { canvas, show, turn: (a, b, near = zoom) => { touched = true; zoom = near; spin = times(aboutX(b), aboutY(a)); request(); }, end() { watch.disconnect(); cancelAnimationFrame(frame); gl.getExtension("WEBGL_lose_context")?.loseContext(); } };
}
