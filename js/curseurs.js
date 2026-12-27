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
// La voile ALL-T de Nils qui se pose sur le spot (choix de Nils).
function canopy(g, x, y, c) {
  shade(g, x, y, c);
  const cy = y - 14, at = (t, r) => { const a = (t - 0.5) * 2.1; return [x + r * 1.12 * Math.sin(a), cy - r * Math.cos(a) + 2]; };
  g.strokeStyle = c.ink; g.lineWidth = 0.9; g.beginPath();
  for (const t of [0.02, 0.28, 0.5, 0.72, 0.98]) { g.moveTo(...at(t, 21)); g.lineTo(x, y - 12); } g.stroke();
  for (let i = 0; i < 7; i++) { const a = i / 7, b = (i + 1) / 7; poly(g, [at(a, 20), at(a, 30), at((a + b) / 2, 31.5), at(b, 30), at(b, 20)], i === 3 ? RED : i % 2 ? WHITE : BLUE, c.ink, 1.3); }
  g.save(); g.translate(x, y); g.scale(0.72, 0.72); man(g, 0, 0, c.ink); g.restore();
}
export function mark(g, x, y, c) {
  canopy(g, x, y, c);
  if (!c.count) return;
  // Le nombre de sauts faits là.
  const text = String(c.count), cx = x + 17, cy = y - 37, r = text.length > 2 ? 12 : 9.5;
  disc(g, cx, cy, r, c.ink, c.sky, 2);
  g.fillStyle = c.sky; g.font = `800 12px ${c.family}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, cx, cy + 0.5);
}
