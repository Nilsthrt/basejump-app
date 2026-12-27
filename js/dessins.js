// Dessins du matériel, en aplats. Ceux de Nils reprennent les plans de sa voile et de son harnais.
import { COLORS } from "./champs.js";

const n1 = n => Math.round(n * 10) / 10;
export const ink = "#241a24", white = COLORS.blanc[1], blue = "#2a5fc4", red = COLORS.rouge[1], grey = "#6f6670";
const fill = (d, color) => `<path style="fill:${color}" d="${d}"/>`;
// Demi-voile donnée de l'extérieur vers le milieu, puis complétée par symétrie.
const whole = half => [...half, ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
const bow = (a, b, up) => `Q${n1((a[0] + b[0]) / 2)} ${n1((a[1] + b[1]) / 2 - up)} ${b}`;
// Une bande de tissu entre deux coutures : une case par caisson.
const band = (top, low, upTop, upLow, color) => top.slice(1).map((_, i) => fill(`M${top[i]}${bow(top[i], top[i + 1], upTop)}L${low[i + 1]}${bow(low[i + 1], low[i], upLow)}z`, color(i))).join("");

const pilotMan = (x, y, s) => `<g class="solid" transform="translate(${x} ${y}) scale(${s})"><circle cy="-6" r="5.5"/><path d="M-5 0h10l2 14-2 16h-4l-1-13-1 13h-4l-2-16zM-5 2l-5-12 3-1 6 11zM5 2l5-12-3-1-6 11z"/></g>`;

// La voile vue de dessous, en vol.
function under() {
  const lip = whole([[-534, 26], [-466, -20], [-400, -62], [-322, -94], [-240, -120], [-160, -134], [-80, -138], [0, -136]]);
  const edge = whole([[-505, 32], [-462, 2], [-388, -40], [-312, -74], [-234, -104], [-158, -122], [-80, -122], [0, -120]]);
  const seam = whole([[-487, 72], [-430, 28], [-365, -10], [-282, -42], [-232, -62], [-157, -74], [-79, -78], [0, -76]]);
  const tail = whole([[-504, 296], [-442, 249], [-381, 214], [-308, 184], [-234, 165], [-158, 150], [-79, 146], [0, 146]]);
  const high = whole([[-381, 214], [-308, 143], [-234, 80], [-158, 28], [-79, -18], [0, -12]]), low = whole([[-381, 214], [-308, 184], [-234, 163], [-158, 115], [-79, 75], [0, 38]]);
  const lines = seam.filter((_, i) => i % 2 === 0 || i === 7).map(([x, y]) => `M${x} ${y + 60}L${x < 0 ? -14 : 14} 560`).join("");
  return `<g class="cells">${fill(`M${lip[0]}Q-552 60 -545 110L${tail[0]}L${tail[1]}L-487 72z`, white)}${fill(`M${lip[14]}Q552 60 545 110L504 296L442 249L487 72z`, white)}
    ${band(seam, tail, 0, 4, () => white)}${band(high, low, 14, 10, () => red)}${fill("M-487 72L-442 249L-504 285z", red)}${fill("M487 72L442 249L504 285z", red)}
    ${band(edge, seam, 14, -8, () => white)}${band(lip, edge, 18, 14, i => i === 6 || i === 7 ? red : blue)}</g>
    <path class="seams" d="${tail.slice(1, 14).map((p, i) => `M${seam[i + 1]}L${p}`).join("")}"/><path class="lines" d="${lines}"/>${pilotMan(0, 574, 5)}`;
}
// La voile vue de dessus, à plat.
function over() {
  const tail = whole([[-499, -190], [-441, -220], [-376, -248], [-306, -268], [-231, -282], [-154, -290], [-75, -293], [0, -294]]);
  const seam = whole([[-540, 96], [-478, 66], [-407, 36], [-331, 13], [-249, -3], [-164, -13], [-82, -14], [0, -12]]);
  const nose = whole([[-505, 196], [-447, 164], [-382, 138], [-312, 116], [-238, 101], [-161, 94], [-81, 93], [0, 95]]);
  const middle = i => i === 6 || i === 7;
  return `<g class="cells">${band(tail, seam, 2, 14, i => middle(i) ? red : white)}${band(seam, nose, 14, -5, i => middle(i) ? red : blue)}<path class="solid" d="M-34 -288Q0 -298 34 -288L36 -262H-36z"/></g>`;
}

// Une griffure : quatre lames dentelées, dans le sens du rabat gauche.
const claw = [[495, 386, 438, 482], [532, 384, 466, 489], [552, 387, 498, 501], [562, 402, 524, 511]].map(([x, y, u, v]) => {
  const dx = u - x, dy = v - y, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, left = [], right = [];
  // Des accrocs irréguliers, plus marqués d'un côté que de l'autre.
  const point = (t, w) => `${n1(x + dx * t + nx * w)} ${n1(y + dy * t + ny * w)}`;
  for (const [t, w] of [[.12, 2], [.24, 5], [.27, 9], [.31, 6], [.46, 7], [.5, 12], [.54, 7], [.7, 6], [.74, 9], [.78, 4], [.9, 2]]) left.push(point(t, w));
  for (const [t, w] of [[.1, 2], [.22, 4], [.36, 6], [.4, 11], [.44, 6], [.6, 6], [.64, 10], [.68, 5], [.86, 2]]) right.unshift(point(t, -w));
  return `M${x} ${y}L${left.join("L")}L${u} ${v}L${right.join("L")}z`;
}).join("");
const flap = "M421 110H468L495 182 498 220 558 318Q570 345 570 400V480L566 557Q552 585 533 605L531 628 478 657Q444 680 443 704H430Q421 690 421 640z";
const mirror = html => `<g transform="translate(1189) scale(-1 1)">${html}</g>`;
// Cuissarde : le tour de cuisse, sa partie basse, la partie intérieure et la boucle.
const leg = (outer, base, inner) => `<path class="web" d="M445 704 420 722M478 704Q466 724 444 738M548 776V826M568 776L564 834"/>
  ${fill("M413 718 447 733 410 772Q330 815 324 882 305 868 299 850 288 792 350 747 380 725 413 718z", outer)}${fill("M538 822 572 834Q580 880 555 910 535 932 490 940 522 905 524 852z", inner)}
  ${fill("M299 850Q322 900 372 923 420 946 526 934 470 980 415 982 316 974 299 850z", base)}${fill("M532 712H574L566 762H544z", grey)}<rect style="fill:${grey}" x="534" y="762" width="42" height="21" rx="4"/>`;
const shell = "M421 110H480Q500 148 595 150 690 148 709 110H768V640Q766 690 760 705H429Q421 690 421 640z";

// Le harnais fermé, côté rabats. `a` à gauche, `b` à droite.
function pack(a, b, claws) {
  const strip = "M421 205Q434 420 432 704 421 690 421 640z";
  return `<g class="cells">${leg(ink, b, ink)}${mirror(leg(ink, b, ink))}${fill(shell, white)}${fill("M476 656H713V705H476z", ink)}${fill(flap, a)}${fill(strip, b)}${mirror(fill(flap, b) + fill(strip, a))}</g>
    <path class="seams" d="M495 182 595 315 693 182M595 315 580 331V578L595 590 531 628M595 590 658 628"/>${claws ? `<path class="claws" d="${claw}"/>${mirror(`<path class="claws" d="${claw}"/>`)}` : ""}`;
}
// Le harnais côté dos : les bretelles sont inversées, comme quand on le retourne.
function straps(a, b) {
  const quilt = [170, 222, 274, 334, 416].map((y, i) => `M514 ${y + 14 + i * 12}L595 ${y}L676 ${y + 14 + i * 12}`).join("");
  const side = (c, d) => `${fill("M421 110H480L511 145V236L478 460 460 300z", white)}${fill("M423 110H463L511 236V430L476 460Q463 250 423 110z", c)}${fill("M478 460 511 430Q524 540 524 625L516 704H484L498 640z", white)}${fill("M421 180Q437 420 434 704 421 690 421 640z", d)}`;
  const cross = `${fill("M446 596 558 702 566 745H542L533 716 440 625z", grey)}`;
  return `<g class="cells">${leg(b, ink, b)}${mirror(leg(b, ink, b))}${fill(shell, ink)}<path class="quilt" d="${quilt}"/>${fill("M438 623H751V667H438z", a)}${side(b, a)}${mirror(side(a, b))}${cross}${mirror(cross)}
    ${fill("M508 438H545V456H508z", grey)}${fill("M644 438H681V456H644z", grey)}<rect style="fill:${grey}" x="612" y="430" width="38" height="34" rx="9"/><rect style="fill:${grey}" x="540" y="434" width="22" height="26" rx="3"/></g>`;
}

const frame = (box, art) => ({ box, art });
export const cuts = { shell, flap, claw };
export const dress = colors => { const [a = "gris", b = a] = colors ?? []; return [COLORS[a][1], COLORS[b][1]]; };

// Les vues d'un équipement. `art` : dessin fait pour lui, sinon ses couleurs choisies.
export function views(item, simple) {
  if (item.art === "allt") return [["Voile", frame("-560 -170 1120 890", under())], ["Dessus", frame("-560 -310 1120 520", over())], ["Harnais", frame("285 95 620 900", pack(blue, red, true))], ["Dos", frame("285 95 620 900", straps(blue, red))]];
  const [a, b] = dress(item.colors);
  return [["Voile", frame("0 0 200 170", simple)], ["Harnais", frame("285 95 620 900", pack(a, b))], ["Dos", frame("285 95 620 900", straps(a, b))]];
}
export const miniArt = item => item.art === "allt" ? frame("-560 -170 1120 890", under()) : null;
