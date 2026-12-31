// Trace GPS d'un vol en wingsuit : GPX d'une montre, ou CSV d'un FlySight 1 ou 2.
// On n'en garde que les chiffres et un profil allégé, assez petit pour rester dans le carnet et sa sauvegarde.
import { fr } from "./champs.js";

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
  const { start, end } = best, exit = line[start], open = line[end], profile = [[0, 0]];
  let distance = 0, speed = 0, arc = null, under = false;
  for (let i = start + 1; i <= end; i++) {
    const p = line[i], q = line[i - 1], down = exit.alt - p.alt, away = Math.hypot(p.x - exit.x, p.y - exit.y);
    distance += Math.hypot(p.x - q.x, p.y - q.y); speed = Math.max(speed, p.speed);
    // L'arc de départ : hauteur perdue quand il repasse au-dessus de la ligne à 45° tirée du départ.
    if (arc === null && down > away) under = true; else if (arc === null && under && down > 10) arc = down;
    profile.push([distance, down]);
  }
  // Le sol : la première fois qu'il ne bouge plus. Sans ça, pas de hauteur d'ouverture.
  let ground = null, still = null;
  for (let i = end; i < line.length && ground === null; i++) if (line[i].speed < 2) { still ??= i; if (line[i].t - line[still].t >= 3) ground = line[still].alt; } else still = null;
  const step = distance / 70 || 1, path = profile.filter((p, i) => i === 0 || i === profile.length - 1), light = [profile[0]];
  for (const p of profile) if (Math.hypot(p[0] - light.at(-1)[0], p[1] - light.at(-1)[1]) >= step) light.push(p);
  if (light.at(-1) !== path.at(-1)) light.push(path.at(-1));
  return {
    track: { path: light.map(([d, h]) => [Math.round(d), Math.round(h)]), ...(arc !== null && { arc: Math.round(arc) }) },
    air: Math.round(open.t - exit.t), distance: Math.round(distance), drop: Math.round(best.drop), speed: Math.round(speed * 3.6),
    openAt: ground !== null && open.alt - ground > 20 ? Math.round(open.alt - ground) : undefined,
    date: new Date(exit.t * 1000),
  };
}

// Relit une trace gardée dans une copie de sauvegarde. Rend null si elle est abîmée.
export function tidyTrack(track) {
  const path = Array.isArray(track?.path) && track.path.length > 1 && track.path.length < 400 && track.path.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)) ? track.path : null;
  return path && { path, ...(Number.isFinite(track.arc) && { arc: track.arc }) };
}

// Le vol vu de côté, à la même échelle en largeur et en hauteur.
export function drawTrack({ path, arc }) {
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
