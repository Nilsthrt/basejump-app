// Trace GPS d'un vol en wingsuit : GPX d'une montre, ou CSV d'un FlySight 1 ou 2.
// On n'en garde que les chiffres et un profil allégé, assez petit pour rester dans le carnet et sa sauvegarde.
import { fr } from "./champs.js";
import { detailMap, palette, px, py } from "./detail.js";

const RAD = Math.PI / 180, EARTH = 6371000;
const refuse = text => { throw new Error(text); };
const NOTHING = "Aucun vol trouvé dans ce fichier. Choisis le GPX de ta montre ou le CSV de ton FlySight.";

// Points bruts : { t en secondes, lat, lon, alt, et si l'appareil les donne vn, ve, vd en m/s }.
function points(text) {
  text = text.replace(/^\ufeff/, "").trimStart();
  if (text.startsWith("<")) {
    const xml = new DOMParser().parseFromString(text, "application/xml"), child = (el, name) => el.getElementsByTagNameNS("*", name)[0]?.textContent;
    return [...xml.getElementsByTagNameNS("*", "trkpt")].map(p => ({ t: Date.parse(child(p, "time")) / 1000, lat: parseFloat(p.getAttribute("lat")), lon: parseFloat(p.getAttribute("lon")), alt: parseFloat(child(p, "ele")) }));
  }
  let columns = null;
  const out = [];
  for (const line of text.split(/\r?\n/)) {
    const cells = line.split(",");
    if (cells[0] === "$COL" && cells[1] === "GNSS") { columns = cells.slice(1); columns[0] = "$"; continue; }
    if (!columns && cells.includes("hMSL")) { columns = cells; continue; }
    if (!columns || (columns[0] === "$" && cells[0] !== "$GNSS")) continue;
    const at = name => cells[columns.indexOf(name)], t = Date.parse(at("time")) / 1000;
    // Au démarrage, l'appareil cherche encore : positions inutilisables.
    if (!(parseFloat(at("hAcc")) > 50)) out.push({ t, lat: parseFloat(at("lat")), lon: parseFloat(at("lon")), alt: parseFloat(at("hMSL")), vn: parseFloat(at("velN")), ve: parseFloat(at("velE")), vd: parseFloat(at("velD")) });
  }
  return out;
}

// Chaque point en mètres depuis le premier, avec ses vitesses. Jusqu'à dix par seconde suffisent.
function flightLine(text) {
  const raw = points(text).filter(p => [p.t, p.lat, p.lon, p.alt].every(Number.isFinite)).sort((a, b) => a.t - b.t), line = [];
  for (const p of raw) if (!line.length || p.t - line.at(-1).t >= 0.099) line.push(p);
  if (line.length < 10) refuse(NOTHING);
  const k = Math.cos(line[0].lat * RAD);
  for (const p of line) { p.x = (p.lon - line[0].lon) * RAD * EARTH * k; p.y = (p.lat - line[0].lat) * RAD * EARTH; }
  line.forEach((p, i) => {
    if (![p.vn, p.ve, p.vd].every(Number.isFinite)) {
      // Sans vitesse mesurée, on la tire du point d'avant et de celui d'après, à une seconde près.
      let a = i, b = i;
      while (a > 0 && p.t - line[a].t < 0.9) a--;
      while (b < line.length - 1 && line[b].t - p.t < 0.9) b++;
      const dt = line[b].t - line[a].t || 1;
      p.fall = (line[a].alt - line[b].alt) / dt; p.flat = Math.hypot(line[b].x - line[a].x, line[b].y - line[a].y) / dt;
    } else { p.fall = p.vd; p.flat = Math.hypot(p.vn, p.ve); }
    p.speed = Math.hypot(p.fall, p.flat);
  });
  return line;
}

// Le vol : du moment où il quitte la falaise à celui où la voile l'a freiné.
const FAST = 18, SLOW = 15; // m/s : au-dessus il vole, en dessous il est sous voile
export function readTrace(text) {
  const line = flightLine(text);
  let best = null;
  for (let i = 0; i < line.length; i++) {
    if (line[i].fall < 10 || line[i].speed < 10) continue;
    let start = i, end = i;
    while (start > 0 && line[start - 1].fall > 0.6 && line[start - 1].fall <= line[start].fall + 0.8 && line[start].t - line[start - 1].t < 3) start--;
    // La fin : la vitesse tombe et reste basse. Une ressource, plus courte, ne compte pas.
    let low = null;
    for (let j = i; j < line.length; j++) {
      if (line[j].t - line[Math.max(i, j - 1)].t > 5) break;
      if (line[j].speed > FAST) { end = j; low = null; } else if (line[j].speed < SLOW) { low ??= j; if (line[j].t - line[low].t > 4 && line[j].t - line[i].t > 6) break; }
    }
    const drop = line[start].alt - line[end].alt;
    if (line[end].t - line[start].t > 4 && drop > 40 && (!best || drop > best.drop)) best = { start, end, drop };
    i = Math.max(i, end);
  }
  if (!best) refuse(NOTHING);
  const { start, end } = best, exit = line[start], open = line[end], profile = [[0, 0, 0, 0]];
  let distance = 0, speed = 0, arc = null, under = false;
  for (let i = start + 1; i <= end; i++) {
    const p = line[i], q = line[i - 1], down = exit.alt - p.alt, away = Math.hypot(p.x - exit.x, p.y - exit.y);
    distance += Math.hypot(p.x - q.x, p.y - q.y); speed = Math.max(speed, p.speed);
    // L'arc de départ : hauteur perdue quand il repasse au-dessus de la ligne à 45° tirée du départ.
    if (arc === null && down > away) under = true; else if (arc === null && under && down > 10) arc = down;
    profile.push([distance, down, p.x - exit.x, p.y - exit.y]);
  }
  // Le sol : la première fois qu'il ne bouge plus. Sans ça, pas de hauteur d'ouverture.
  let ground = null, still = null;
  for (let i = end; i < line.length && ground === null; i++) if (line[i].speed < 2) { still ??= i; if (line[i].t - line[still].t >= 3) ground = line[still].alt; } else still = null;
  const step = distance / 70 || 1, light = [profile[0]];
  for (const p of profile) if (Math.hypot(p[0] - light.at(-1)[0], p[1] - light.at(-1)[1]) >= step) light.push(p);
  if (light.at(-1) !== profile.at(-1)) light.push(profile.at(-1));
  return {
    // `path` : distance et hauteur perdue. `plan` : mètres vers l'est et le nord depuis `from`, le départ.
    track: { path: light.map(([d, h]) => [Math.round(d), Math.round(h)]), plan: light.map(([, , x, y]) => [Math.round(x), Math.round(y)]), from: [exit.lat, exit.lon].map(v => Math.round(v * 1e5) / 1e5), ...(arc !== null && { arc: Math.round(arc) }) },
    air: Math.round(open.t - exit.t), distance: Math.round(distance), drop: Math.round(best.drop), speed: Math.round(speed * 3.6),
    openAt: ground !== null && open.alt - ground > 20 ? Math.round(open.alt - ground) : undefined,
    date: new Date(exit.t * 1000),
  };
}

// Relit une trace gardée dans une copie de sauvegarde. Rend null si elle est abîmée.
const pairs = list => Array.isArray(list) && list.length > 1 && list.length < 400 && list.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite));
export function tidyTrack(track) {
  if (!pairs(track?.path)) return null;
  const { path, plan, from, arc } = track, placed = pairs(plan) && plan.length === path.length && Array.isArray(from) && from.length === 2 && Math.abs(from[0]) < 85 && Math.abs(from[1]) <= 180;
  return { path, ...(placed && { plan, from }), ...(Number.isFinite(arc) && { arc }) };
}

// La carte vue du dessus, puis le vol vu de côté. `mountTrack` dessine la carte une fois la page en place.
export const planHtml = '<div class="plan"><canvas role="img" aria-label="Le vol sur la carte"></canvas><small hidden>© OpenStreetMap, OpenMapTiles, OpenFreeMap. Relief : Mapzen, EU-DEM, SRTM</small></div>';
export const drawTrack = track => `${track.plan ? planHtml : ""}${side(track)}`;
// `other` : un second vol, en orange, pour comparer.
export function mountTrack(root, track, other) {
  const canvas = root.querySelector(".plan canvas");
  if (!canvas || !track?.plan) return;
  const ctx = canvas.getContext("2d"), credit = root.querySelector(".plan small"), color = palette(false);
  const place = ({ from, plan }) => { const k = Math.cos(from[0] * RAD) * 40075016; return plan.map(([x, y]) => [px(from[1]) + x / k, py(from[0]) - y / k]); };
  const way = place(track), second = other ? place(other) : [], xs = [...way, ...second].map(p => p[0]), ys = [...way, ...second].map(p => p[1]), box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  let timer = 0, W = 0, H = 0, dpr = 1;
  // Le monde entier ici : on vole aussi hors de la zone de Spots.
  const map = detailMap((wait = 30) => { if (!timer) timer = setTimeout(() => { timer = 0; draw(); }, wait); }, { x0: 0, x1: 1, y0: 0, y1: 1 });
  function draw() {
    if (!canvas.isConnected || !W) return;
    const view = { x: (box[0] + box[2]) / 2, y: (box[1] + box[3]) / 2, k: Math.min((W - 72) / (box[2] - box[0] || 1e-9), (H - 72) / (box[3] - box[1] || 1e-9), 2 ** 24) };
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = color.land; ctx.fillRect(0, 0, canvas.width, canvas.height);
    const made = map.paint(ctx, view, W, H, dpr, color, true);
    credit.hidden = !made.any;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.lineJoin = ctx.lineCap = "round";
    const at = p => [(p[0] - view.x) * view.k + W / 2, (p[1] - view.y) * view.k + H / 2], line = way.map(at), line2 = second.map(at);
    // Quelques sommets et villages, jamais sur le vol.
    const taken = [[0, H - 16, W, H]], family = getComputedStyle(document.body).fontFamily;
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.strokeStyle = "#ffcb8c"; ctx.lineWidth = 3;
    let count = 0;
    for (const n of made.names ?? []) {
      if (count > 5 || !["peak", "village", "town", "city"].includes(n.kind)) continue;
      const [x, y] = at([n.x, n.y]), peak = n.kind === "peak", ty = y + (peak ? 11 : 0);
      ctx.font = `600 12px ${family}`;
      const w = ctx.measureText(n.text).width / 2 + 4;
      if (x - w < 0 || x + w > W || y < 8 || ty + 9 > H || taken.some(t => t[0] < x + w && t[2] > x - w && t[1] < ty + 9 && t[3] > y - 9) || [...line, ...line2].some(p => p[0] > x - w - 6 && p[0] < x + w + 6 && p[1] > y - 14 && p[1] < ty + 14)) continue;
      taken.push([x - w, y - 9, x + w, ty + 9]); count++;
      ctx.fillStyle = color.ink; ctx.strokeText(n.text, x, ty); ctx.fillText(n.text, x, ty);
      if (peak) { ctx.beginPath(); ctx.moveTo(x - 4, y + 3); ctx.lineTo(x, y - 4); ctx.lineTo(x + 4, y + 3); ctx.closePath(); ctx.fill(); }
    }
    const trail = (paint, wide, line) => { ctx.strokeStyle = paint; ctx.lineWidth = wide; ctx.beginPath(); line.forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p)); ctx.stroke(); };
    trail("#fff6e6", 8, line); if (other) { trail("#fff6e6", 8, line2); trail(color.main, 4, line2); } trail(color.ink, 4, line);
    const dot = ([x, y], paint, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = paint; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#fff6e6"; ctx.stroke(); };
    if (other) { dot(line2[0], color.main, 6); dot(line2.at(-1), color.main, 6); dot(line[0], color.ink, 6); return dot(line.at(-1), color.ink, 6); }
    dot(line[0], color.ink, 6);
    const bend = track.arc ? track.path.findIndex((p, i) => i && p[1] >= track.arc) : -1;
    if (bend > 0) dot(line[bend], color.main, 6);
    const [ex, ey] = line.at(-1);
    ctx.beginPath(); ctx.moveTo(ex - 12, ey + 4); ctx.bezierCurveTo(ex - 12, ey - 11, ex + 12, ey - 11, ex + 12, ey + 4); ctx.quadraticCurveTo(ex, ey, ex - 12, ey + 4); ctx.closePath();
    ctx.lineWidth = 3.5; ctx.strokeStyle = "#fff6e6"; ctx.stroke(); ctx.fillStyle = color.main; ctx.fill();
  }
  const size = new ResizeObserver(() => {
    if (!canvas.isConnected) return size.disconnect();
    const r = canvas.getBoundingClientRect(); dpr = Math.min(3, devicePixelRatio || 1);
    if (!r.width || r.width === W && r.height === H) return;
    W = r.width; H = r.height; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); draw();
  });
  size.observe(canvas);
}

// Le vol vu de côté, à la même échelle en largeur et en hauteur.
function side({ path, arc }) {
  const long = Math.max(...path.map(p => p[0]), 1), top = Math.min(...path.map(p => p[1])), deep = Math.max(...path.map(p => p[1]), 1) - top;
  const k = Math.min(300 / long, 190 / deep), left = 16 + (300 - long * k) / 2, at = ([d, h]) => `${(left + d * k).toFixed(1)} ${(16 + (h - top) * k).toFixed(1)}`;
  const reach = Math.min(long, deep + top), high = Math.round(deep * k + 34), bend = arc && path.find((p, i) => i && p[1] >= arc), [ex, ey] = at(path.at(-1)).split(" ").map(Number);
  return `<svg class="vue" viewBox="0 0 332 ${high}" role="img" aria-label="Vol vu de côté : ${fr(path.at(-1)[0])} mètres parcourus pour ${fr(path.at(-1)[1])} mètres de dénivelé">
    <path d="M${at([0, 0])}L${at([reach, reach])}" fill="none" stroke="var(--soft)" stroke-width="1.5" stroke-dasharray="2 6" stroke-linecap="round"/>
    <path d="M${path.map(at).join("L")}" fill="none" stroke="var(--ink)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${at([0, 0]).split(" ")[0]}" cy="${at([0, 0]).split(" ")[1]}" r="5" fill="var(--ink)"/>
    ${bend ? `<circle cx="${at(bend).split(" ")[0]}" cy="${at(bend).split(" ")[1]}" r="5.5" fill="var(--signal)"/>` : ""}
    <path d="M${ex - 11} ${ey}C${ex - 11} ${ey - 13} ${ex + 11} ${ey - 13} ${ex + 11} ${ey}Q${ex} ${ey - 4} ${ex - 11} ${ey}z" fill="var(--signal)"/></svg>`;
}
