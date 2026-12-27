// Les curseurs de « Mes spots » sur la carte. La pointe est toujours au point (x, y).
const BLUE = "#2a5fc4", RED = "#c22f2a", WHITE = "#fbf6ec";
const disc = (g, x, y, r, fill, line, w = 2) => { g.beginPath(); g.arc(x, y, r, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = w; g.stroke(); } };
const poly = (g, pts, fill, line, w = 1.5) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = w; g.stroke(); } };
const shade = (g, x, y, c) => { g.globalAlpha = 0.28; g.beginPath(); g.ellipse(x, y, 9, 3.5, 0, 0, 7); g.fillStyle = c.ink; g.fill(); g.globalAlpha = 1; };
const man = (g, x, y, color) => {
  g.strokeStyle = g.fillStyle = color; g.lineCap = g.lineJoin = "round"; disc(g, x, y - 17, 3.4, color);
  g.lineWidth = 6; g.beginPath(); g.moveTo(x, y - 11); g.lineTo(x, y - 6.5); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.moveTo(x - 1.5, y - 5); g.lineTo(x - 2.5, y - 0.5); g.moveTo(x + 1.5, y - 5); g.lineTo(x + 2.5, y - 0.5); g.stroke(); g.lineCap = "butt";
};
export const MARKS = {
  // Ta voile ALL-T qui se pose sur le spot.
  voile(g, x, y, c) {
    shade(g, x, y, c);
    const cy = y - 14, at = (t, r) => { const a = (t - 0.5) * 2.1; return [x + r * 1.12 * Math.sin(a), cy - r * Math.cos(a) + 2]; };
    g.strokeStyle = c.ink; g.lineWidth = 0.9; g.beginPath();
    for (const t of [0.02, 0.28, 0.5, 0.72, 0.98]) { g.moveTo(...at(t, 21)); g.lineTo(x, y - 12); } g.stroke();
    for (let i = 0; i < 7; i++) { const a = i / 7, b = (i + 1) / 7; poly(g, [at(a, 20), at(a, 30), at((a + b) / 2, 31.5), at(b, 30), at(b, 20)], i === 3 ? RED : i % 2 ? WHITE : BLUE, c.ink, 1.3); }
    g.save(); g.translate(x, y); g.scale(0.72, 0.72); man(g, 0, 0, c.ink); g.restore();
  },
  // Une goutte orange, avec la lettre.
  goutte(g, x, y, c) {
    shade(g, x, y, c);
    g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - 5, y - 11, x - 16, y - 16, x - 16, y - 27); g.arc(x, y - 27, 16, Math.PI, 0); g.bezierCurveTo(x + 16, y - 16, x + 5, y - 11, x, y);
    g.fillStyle = c.signal; g.fill(); g.strokeStyle = c.ink; g.lineWidth = 2.2; g.stroke();
    g.fillStyle = c.dark; g.font = `800 17px ${c.family}`; g.fillText(c.letter, x, y - 26.5);
  },
  // Ton bonhomme debout sur son départ.
  bonhomme(g, x, y, c) {
    disc(g, x, y - 20, 19, c.signal, c.ink, 2.2);
    g.save(); g.beginPath(); g.arc(x, y - 20, 18, 0, 7); g.clip(); poly(g, [[x + 20, y + 4], [x + 20, y - 15], [x - 6, y - 11.5], [x - 1, y + 4]], c.dark); g.restore();
    disc(g, x, y - 20, 19, "", c.ink, 2.2);
    g.save(); g.translate(x + 0.5, y - 12); g.scale(0.95, 0.95); man(g, 0, 0, c.dark); disc(g, 1.8, -17.5, 1.3, WHITE); g.restore();
    poly(g, [[x - 5, y - 1.5], [x + 5, y - 1.5], [x, y + 5]], c.ink);
  },
  // La cible de posé.
  cible(g, x, y, c) {
    disc(g, x, y, 18, c.signal, c.ink, 2.2); disc(g, x, y, 12, WHITE); disc(g, x, y, 7.5, c.signal); disc(g, x, y, 3, c.dark);
  },
};
export const cursor = { name: "voile" };
export function mark(g, x, y, c) {
  MARKS[cursor.name](g, x, y, c);
  if (!c.count) return;
  // Le nombre de sauts faits là.
  const flat = cursor.name === "cible", text = String(c.count), cx = x + 17, cy = y - (flat ? 15 : 37), r = text.length > 2 ? 12 : 9.5;
  disc(g, cx, cy, r, c.ink, c.sky, 2);
  g.fillStyle = c.sky; g.font = `800 12px ${c.family}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, cx, cy + 0.5);
}
