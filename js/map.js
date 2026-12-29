// Carte du monde des spots, dessinée dans les couleurs de l'app et utilisable sans réseau.
// Fond : Natural Earth (domaine public), compacté dans data/world.json.
import { spots, statuses } from "./spots.js";
import { objects } from "./sections.js";
import { hasFiche, openFiche } from "./fiche.js";
import { mark } from "./curseurs.js";
import { detailMap, inZone, DEEPEST } from "./detail.js";
import { jumpedPlaces, pinPlace, openSpot, spotOwner, about } from "./messpots.js";
import { mountMedias } from "./medias.js";
import { sharedPlaces, shareSpot, shareOf, shareText, openShared, trial } from "./communaute.js";
import { openJump } from "./saut.js";
import { locate, pencil, overlay, edit, safe, day, arrow } from "./champs.js";

const CITIES = [["Chamonix", 45.92, 6.87], ["Genève", 46.2, 6.14], ["Interlaken", 46.69, 7.86], ["Zurich", 47.37, 8.54], ["Lyon", 45.76, 4.84], ["Grenoble", 45.19, 5.72], ["Gap", 44.56, 6.08], ["Marseille", 43.3, 5.37], ["Montpellier", 43.61, 3.88], ["Millau", 44.1, 3.08], ["Toulouse", 43.6, 1.44], ["Paris", 48.86, 2.35], ["Le Havre", 49.49, 0.11], ["Milan", 45.46, 9.19], ["Trente", 46.07, 11.12], ["Venise", 45.44, 12.33], ["Rome", 41.9, 12.5], ["Cagliari", 39.22, 9.12], ["Barcelone", 41.39, 2.17], ["Saragosse", 41.65, -0.89], ["Madrid", 40.42, -3.7], ["Alicante", 38.35, -0.48], ["Londres", 51.51, -0.13], ["Munich", 48.14, 11.58], ["Ljubljana", 46.06, 14.51], ["Oslo", 59.91, 10.75], ["Bergen", 60.39, 5.32], ["Stavanger", 58.97, 5.73], ["Ålesund", 62.47, 6.15], ["Narvik", 68.44, 17.43], ["Twin Falls", 42.56, -114.46], ["Salt Lake City", 40.76, -111.89], ["Moab", 38.57, -109.55], ["Denver", 39.74, -104.99], ["San Francisco", 37.77, -122.42], ["Washington", 38.91, -77.04], ["Mexico", 19.43, -99.13], ["Caracas", 10.48, -66.9], ["Le Cap", -33.92, 18.42], ["Dubaï", 25.2, 55.27], ["Moscou", 55.76, 37.62], ["Kuala Lumpur", 3.14, 101.69], ["Sibu", 2.29, 111.83], ["Guiyang", 26.65, 106.63], ["Shanghai", 31.23, 121.47], ["Osaka", 34.69, 135.5], ["Sydney", -33.87, 151.21]];
const DEG = Math.PI / 180;
const px = lon => (lon + 180) / 360;
const py = lat => (1 - Math.log(Math.tan(lat * DEG) + 1 / Math.cos(lat * DEG)) / Math.PI) / 2;
const unlat = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) / DEG;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const NORTH = py(83.5), SOUTH = py(-57);
const MAX = 300000; // il faut 285 000 pour séparer les deux sites les plus proches

let world;
async function loadWorld() {
  if (world) return world;
  const data = await (await fetch("./data/world.json")).json();
  const line = flat => {
    const out = new Float64Array(flat.length);
    for (let i = 0, x = 0, y = 0; i < flat.length; i += 2) {
      x += flat[i]; y += flat[i + 1];
      out[i] = px(x / data.q); out[i + 1] = py(clamp(y / data.q, -85, 85));
    }
    return out;
  };
  const arcs = data.arcs.map(line);
  const trace = (path, pts, back, start) => {
    for (let k = 0; k < pts.length; k += 2) {
      const i = back ? pts.length - 2 - k : k;
      if (k === 0 && start) path.moveTo(pts[i], pts[i + 1]); else if (k) path.lineTo(pts[i], pts[i + 1]);
    }
  };
  const countries = data.countries.map(([name, lon, lat, rank, rings]) => {
    const path = new Path2D(), box = [1, 1, 0, 0];
    for (const ring of rings) {
      ring.forEach((n, i) => {
        const pts = arcs[n < 0 ? ~n : n];
        trace(path, pts, n < 0, i === 0);
        for (let k = 0; k < pts.length; k += 2) {
          box[0] = Math.min(box[0], pts[k]); box[2] = Math.max(box[2], pts[k]);
          box[1] = Math.min(box[1], pts[k + 1]); box[3] = Math.max(box[3], pts[k + 1]);
        }
      });
      path.closePath();
    }
    return { name, x: px(lon), y: py(lat), rank, path, box };
  });
  const borders = new Path2D(), lakes = new Path2D();
  for (const i of data.inner) trace(borders, arcs[i], false, true);
  for (const lake of data.lakes) { trace(lakes, line(lake), false, true); lakes.closePath(); }
  return world = { countries, borders, lakes };
}

const places = spots.map(s => ({ ...s, x: px(s.lon), y: py(s.lat) }));
const NAMES = { "base-jump.org": "BASE Topo", "swissbaseassociation.org": "Swiss BASE Association" };
const origin = url => { const host = new URL(url).hostname.replace(/^www\./, ""); return NAMES[host] ?? host; };
const badge = (status, letter = "") => `<svg class="badge" viewBox="-12 -12 24 24" aria-hidden="true"><g class="pin ${status}"><circle r="10"/>${letter ? `<text y="4.5" text-anchor="middle">${letter}</text>` : ""}${status === "no" ? '<path d="M-7 7 7-7"/>' : ""}</g></svg>`;

// « 44.08, 3.02 », ou un lien de Plans ou de Google Maps qui les contient.
function readPoint(text) {
  let t = text; try { t = decodeURIComponent(text); } catch {}
  if (t.includes(";")) t = t.replace(/(\d),(\d)/g, "$1.$2");
  const m = /(-?\d{1,2}(?:\.\d+)?)\s*[,; ]\s*(-?\d{1,3}(?:\.\d+)?)/.exec(t.replace(/^.*?(?:[?&](?:ll|q|coordinate|center)=|@)(?=-?\d)/, ""));
  const [lat, lon] = m ? [Number(m[1]), Number(m[2])] : [];
  return m && Math.abs(lat) <= 80 && Math.abs(lon) <= 180 ? [lat, lon] : null;
}

export function spotsMap(root) {
  const page = root.closest(".page"), which = document.createElement("div");
  which.className = "which"; which.setAttribute("role", "group"); which.setAttribute("aria-label", "Spots affichés");
  which.innerHTML = '<button type="button" data-which="tous">Tous</button><button type="button" data-which="miens">Mes spots</button><button type="button" data-which="partages">Partagés</button>';
  page.querySelector(".back").after(which);
  root.innerHTML = `<div class="types" role="group" aria-label="Type de spot">${objects.map(o =>
      `<button type="button" data-letter="${o.letter}" aria-pressed="false" aria-label="${o.title}">${o.letter}</button>`).join("")}</div>
    <div class="map"><canvas role="img" aria-label="Carte du monde des spots"></canvas>
      <div class="zoom"><button type="button" data-zoom="0" aria-label="Voir le monde entier"><svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></g></svg></button><button type="button" data-zoom="2" aria-label="Zoomer">+</button><button type="button" data-zoom="0.5" aria-label="Dézoomer">−</button></div><a class="credit" hidden href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap, OpenMapTiles, OpenFreeMap. Relief : Mapzen, EU-DEM, SRTM</a></div>
    <div class="sheet" aria-live="polite"></div>`;
  const canvas = root.querySelector("canvas"), sheet = root.querySelector(".sheet"), ctx = canvas.getContext("2d");
  const css = getComputedStyle(document.documentElement), color = name => css.getPropertyValue(name).trim();
  const fingers = new Map();
  let W = 0, H = 0, view = null, letter = null, chosen = null, groups = [], frame = 0, flight = null, glide = null;
  // `own` : les lieux où Nils a sauté, ou null pour voir tous les sites. `placing` : celui qu'il est en train de placer.
  let own = null, lost = 0, placing = null, mode = "tous";
  try { const kept = localStorage.getItem("basejump:carte"); if (["miens", "partages"].includes(kept)) mode = kept; } catch {}
  let stirred = 0;
  const detail = detailMap(later => request(later)), credit = root.querySelector(".credit");
  // Couleurs de la carte détaillée. La mer garde celle du ciel, l'eau douce devient bleue pour se repérer.
  const look = night => night
    ? { key: "nuit", land: "#54203f", sea: "#3a1230", water: "#3f7f9c", wood: "#1d2f2a", woodAlpha: 0.38, ice: "#cfd9e6", ink: "#ffd9a0", edge: "#260a20", road: "#c79a80", main: "#f4633a", shade: 0.85 }
    : { key: "jour", land: "#ffb469", sea: "#ffd9a0", water: "#4f97b4", wood: "#7d8a3a", woodAlpha: 0.3, ice: "#fffaf0", ink: "#3a1230", edge: "#8a4a32", road: "#fff6e6", main: "#f4633a", shade: 0.8 };
  function refresh() {
    own = null;
    if (mode !== "tous") { const found = jumpedPlaces(); lost = found.lost; own = (mode === "miens" ? found.list : sharedPlaces(found.list)).map(q => q.lat == null ? q : { ...q, x: px(q.lon), y: py(q.lat) }); }
    for (const b of which.children) b.setAttribute("aria-pressed", b.dataset.which === mode);
  }
  const seen = () => (own ? own.filter(q => q.x != null && q !== placing && q.name !== placing?.name) : places).filter(q => !letter || q.letter === letter);
  const sauts = n => `${n} saut${n > 1 ? "s" : ""}`, total = list => list.reduce((n, q) => n + (q.notes ?? q.jumps.length), 0);

  // Très près seulement là où la carte est détaillée.
  const most = (x, y) => inZone(x, y) ? DEEPEST : MAX;
  const least = () => W; // le monde entier tient dans la largeur
  function settle(v) {
    v.k = clamp(v.k, least(), most(v.x, v.y));
    const hx = W / 2 / v.k, hy = H / 2 / v.k;
    v.x = clamp(v.x, hx, 1 - hx); v.y = hy * 2 >= SOUTH - NORTH ? (NORTH + SOUTH) / 2 : clamp(v.y, NORTH + hy, SOUTH - hy);
    return v;
  }
  const toScreen = q => [(q.x - view.x) * view.k + W / 2, (q.y - view.y) * view.k + H / 2];

  function draw(now) {
    frame = 0;
    if (!canvas.isConnected || !world || !W) return;
    if (flight) {
      const t = clamp((now - flight.start) / 520, 0, 1), e = 1 - (1 - t) ** 3;
      const k = flight.from.k * (flight.to.k / flight.from.k) ** e;
      // Le centre suit le zoom, pour viser le spot sans détour.
      const s = flight.to.k === flight.from.k ? e : (1 / flight.from.k - 1 / k) / (1 / flight.from.k - 1 / flight.to.k);
      view = settle({ k, x: flight.from.x + (flight.to.x - flight.from.x) * s, y: flight.from.y + (flight.to.y - flight.from.y) * s });
      if (t < 1) request(); else flight = null;
    } else if (glide) {
      view.x -= glide.x / view.k; view.y -= glide.y / view.k; settle(view);
      glide.x *= 0.93; glide.y *= 0.93;
      if (Math.hypot(glide.x, glide.y) > 0.3) request(); else glide = null;
    }
    const dpr = canvas.width / W, { x, y, k } = view, ink = color("--ink"), sky = color("--sky");
    const calm = !flight && !glide && !fingers.size && now - stirred > 110;
    if (!calm) request(120);
    const left = x - W / 2 / k, top = y - H / 2 / k, right = x + W / 2 / k, bottom = y + H / 2 / k;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = sky; ctx.fillRect(0, 0, canvas.width, canvas.height);
    const night = document.documentElement.dataset.mode === "nuit", fine = detail.active(view) && detail.paint(ctx, view, W, H, dpr, look(night), calm);
    if (!fine?.whole || !fine.any || !inZone(left, top) || !inZone(right, bottom)) {
    ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (W / 2 - x * k), dpr * (H / 2 - y * k));
    ctx.fillStyle = color("--hills");
    for (const c of world.countries) if (c.box[0] < right && c.box[2] > left && c.box[1] < bottom && c.box[3] > top) ctx.fill(c.path);
    ctx.fillStyle = sky; ctx.fill(world.lakes);
    ctx.strokeStyle = sky; ctx.lineWidth = clamp(k / 4000, 0.6, 1.8) / k; ctx.lineJoin = "round"; ctx.stroke(world.borders);
    if (fine?.any) detail.paint(ctx, view, W, H, dpr, look(night), calm);
    }
    credit.hidden = !fine?.any;
    // De loin, les grands lacs et les noms viennent de la carte simple.
    const far = !fine?.any || k < 512 * 2 ** 7.2;
    if (fine?.any && far) { ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (W / 2 - x * k), dpr * (H / 2 - y * k)); ctx.fillStyle = look(night).water; ctx.fill(world.lakes); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Regrouper les spots trop proches à l'écran.
    groups = [];
    for (const place of seen()) {
      const [sx, sy] = toScreen(place);
      const near = groups.find(g => Math.hypot(g.sx - sx, g.sy - sy) < (own ? 34 : 30));
      if (near) { near.list.push(place); const n = near.list.length; near.sx += (sx - near.sx) / n; near.sy += (sy - near.sy) / n; }
      else groups.push({ sx, sy, list: [place] });
    }
    // Puis fusionner les pastilles qui se touchent encore.
    const radius = g => own ? 18 : g.list.length === 1 ? 12 : clamp(12 + Math.sqrt(g.list.length) * 1.6, 14, 24);
    for (let again = true; again;) {
      again = false;
      for (let i = 0; i < groups.length && !again; i++) for (let j = i + 1; j < groups.length; j++) {
        const a = groups[i], b = groups[j];
        if (Math.hypot(a.sx - b.sx, a.sy - b.sy) >= radius(a) + radius(b) + 2) continue;
        const n = a.list.length + b.list.length, t = b.list.length / n;
        groups[i] = { sx: a.sx + (b.sx - a.sx) * t, sy: a.sy + (b.sy - a.sy) * t, list: [...a.list, ...b.list] };
        groups.splice(j, 1); again = true; break;
      }
    }
    const taken = groups.map(g => own ? [g.sx - 22, g.sy - 46, g.sx + 26, g.sy + 5] : [g.sx - 17, g.sy - 17, g.sx + 17, g.sy + 17]);
    const label = (text, lx, ly, font, alpha, halo) => {
      ctx.font = font;
      const w = ctx.measureText(text).width / 2 + 3, zone = [lx - w, ly - 9, lx + w, ly + 9];
      if (zone[0] < 2 || zone[2] > W - 2 || zone[1] < 0 || zone[3] > H) return;
      if (taken.some(t => t[0] < zone[2] && t[2] > zone[0] && t[1] < zone[3] && t[3] > zone[1])) return;
      taken.push(zone); ctx.globalAlpha = alpha; if (halo) { ctx.strokeStyle = halo; ctx.lineWidth = 3; ctx.strokeText(text, lx, ly); } ctx.fillText(text, lx, ly); ctx.globalAlpha = 1;
    };
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = ink;
    const family = getComputedStyle(document.body).fontFamily;
    for (const g of groups) if (g.list.length === 1 && k > (own ? 2500 : 5500)) label(g.list[0].name, g.sx, g.sy + (own ? 16 : 25), `700 13px ${family}`, 1);
    // Noms de la carte détaillée : villes, villages, puis sommets avec leur altitude.
    if (!far) {
      const styles = { country: [700, 14, 0.5], city: [700, 15, 1], town: [600, 14, 0.95], village: [500, 13, 0.9], peak: [600, 11.5, 0.9], lake: [500, 12, 0.8] }, zoom = Math.log2(k / 512);
      ctx.lineJoin = "round"; let count = 0;
      for (const n of fine.names) {
        if (count > 46) break;
        if (n.kind === "country" && zoom > 7 || n.kind === "village" && zoom < 9.4 || n.kind === "town" && zoom < 7.4 || n.kind === "peak" && zoom < 10 || n.kind === "lake" && zoom < 9.5 || !styles[n.kind] && zoom < 12.4) continue;
        const [cx, cy] = toScreen(n);
        if (cx < 0 || cy < 0 || cx > W || cy > H) continue;
        const [weight, size, alpha] = styles[n.kind] ?? [500, 12, 0.8], peak = n.kind === "peak", before = taken.length, halo = ctx.strokeStyle = night ? "#4a1c3c" : "#ffcb8c";
        label(n.text, cx, cy + (peak ? 11 : 0), `${weight} ${size}px ${family}`, alpha, halo);
        if (taken.length === before) continue;
        count++;
        if (peak) { ctx.beginPath(); ctx.moveTo(cx - 4, cy + 3); ctx.lineTo(cx, cy - 4); ctx.lineTo(cx + 4, cy + 3); ctx.closePath(); ctx.fill(); if (n.high && zoom > 11) label(`${n.high.toLocaleString("fr-FR")} m`, cx, cy + 30, `500 11px ${family}`, 0.8, halo); }
      }
    }
    if (far && k > 5000) for (const [name, lat, lon] of CITIES) {
      const [cx, cy] = toScreen({ x: px(lon), y: py(lat) });
      if (cx < 0 || cy < 0 || cx > W || cy > H) continue;
      const before = taken.length;
      label(name, cx, cy + 11, `500 12px ${family}`, 0.75);
      if (taken.length > before) { ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.arc(cx, cy, 2, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    }
    if (far) for (const c of world.countries) {
      if ((c.box[2] - c.box[0]) * k < c.name.length * 7 + 10 || c.rank > 2 + Math.log2(k / 500)) continue;
      const [cx, cy] = toScreen(c); label(c.name, cx, cy, `600 13px ${family}`, 0.55);
    }

    const pen = (one, count) => ({ ink, sky, signal: color("--signal"), dark: color("--dark"), family, letter: one?.letter === "Autre" ? "?" : one?.letter ?? "", count });
    if (own) {
      // Partagé sans son point exact : un cercle de 2 km de rayon.
      for (const q of seen()) if (q.show === "zone") {
        const [zx, zy] = toScreen(q), r = 2000 / (40075016 * Math.cos(q.lat * DEG)) * k;
        if (r < 14) continue;
        ctx.beginPath(); ctx.arc(zx, zy, r, 0, 7); ctx.globalAlpha = 0.18; ctx.fillStyle = color("--signal"); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke();
      }
      for (const g of [...groups].sort((a, b) => a.sy - b.sy)) {
        const same = new Set(g.list.map(q => q.letter)).size === 1;
        ctx.globalAlpha = placing ? 0.45 : 1; mark(ctx, g.sx, g.sy, pen(same ? g.list[0] : null, total(g.list))); ctx.globalAlpha = 1;
      }
      if (placing) {
        mark(ctx, W / 2, H / 2, pen(placing, 0));
        const high = detail.altitude(view.x, view.y), out = sheet.querySelector(".high");
        if (out) out.textContent = high === null ? "" : `Altitude ici : environ ${high.toLocaleString("fr-FR")} m`;
      }
      return;
    }
    for (const g of groups) {
      if (g.sx < -20 || g.sy < -20 || g.sx > W + 20 || g.sy > H + 20) continue;
      const one = g.list.length === 1 ? g.list[0] : null, r = radius(g);
      ctx.beginPath(); ctx.arc(g.sx, g.sy, r, 0, 7);
      const full = !one || one.status === "event";
      ctx.fillStyle = full ? ink : one.status === "open" ? color("--signal") : sky; ctx.fill();
      ctx.strokeStyle = full ? sky : ink; ctx.lineWidth = 2; ctx.stroke();
      if (one && one.name === chosen?.name) { ctx.beginPath(); ctx.arc(g.sx, g.sy, r + 5, 0, 7); ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.stroke(); }
      ctx.fillStyle = full ? sky : one.status === "open" ? color("--dark") : ink;
      ctx.font = `800 ${one ? 13 : 14}px ${family}`;
      ctx.fillText(one ? one.letter : g.list.length, g.sx, g.sy + 0.5);
      if (one?.status === "no") { ctx.beginPath(); ctx.moveTo(g.sx - 8.5, g.sy + 8.5); ctx.lineTo(g.sx + 8.5, g.sy - 8.5); ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke(); }
    }
  }
  // `later` : redessiner dans quelques millisecondes, quand le geste est fini ou qu'une tuile peut être redemandée.
  let wake = 0;
  function request(later) {
    if (later > 0) { clearTimeout(wake); wake = setTimeout(() => request(), later); return; }
    frame ||= requestAnimationFrame(draw);
  }
  function fly(to) {
    if (!view || !W) return; // la carte n'est pas encore mesurée
    glide = null; to = settle({ ...to });
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) view = to;
    else flight = { from: { ...view }, to, start: performance.now() };
    request();
  }

  // Cadrage qui contient tous ces spots.
  function around(list, most) {
    const xs = list.map(q => q.x), ys = list.map(q => q.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    return { k: Math.min(most, (W - 150) / Math.max(1e-9, x1 - x0), (H - 90) / Math.max(1e-9, y1 - y0)), x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
  }

  function change(next) { try { localStorage.setItem("basejump:carte", next); } catch {} mode = next; placing = null; refresh(); show(null); const list = seen(); if (own && list.length) fly(around(list, 6000)); else request(); }
  which.addEventListener("click", event => { const b = event.target.closest("button"); if (b && b.dataset.which !== mode) change(b.dataset.which); });
  const again = changed => { if (changed) { const name = chosen?.name; refresh(); show(own?.find(q => q.name === name) ?? null); request(); } };

  // Mes spots : la liste des noms, puis tout le reste en touchant un nom.
  function showOwn(q) {
    if (mode === "partages") return showShared(q);
    if (!q) {
      const rank = s => objects.findIndex(o => o.letter === s.letter), list = own.filter(s => !letter || s.letter === letter).sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, "fr"));
      sheet.innerHTML = `${list.length ? `<div class="mine-list">${list.map(s => `<button type="button" data-spot="${own.indexOf(s)}"><b>${safe(s.name)}</b><span>${s.x == null ? "à placer" : letter ? "" : s.letter}</span></button>`).join("")}</div>` : `<p class="note">${letter ? "Aucun spot dans cette catégorie." : lost ? "Note le lieu de tes sauts dans Sauts pour les voir ici." : "Aucun spot pour l'instant."}</p>`}
        <button type="button" class="infos">Ajouter un spot</button>`;
      sheet.querySelector(".infos").onclick = () => openSpot(page, null, () => again(true));
      for (const b of sheet.querySelectorAll("[data-spot]")) b.onclick = () => { const s = own[b.dataset.spot]; show(s); if (s.x != null) fly({ k: Math.max(view.k, 9000), x: s.x, y: s.y }); else request(); };
      return;
    }
    const last = q.jumps.filter(j => j.date).map(j => j.date).sort().at(-1), full = q.site && hasFiche(q.site), kind = objects.find(o => o.letter === q.letter)?.title ?? "Autre", facts = q.presets?.length === 1 ? about(q.presets[0]) : "";
    sheet.innerHTML = `<button type="button" class="pen" aria-label="Modifier ce spot">${pencil}</button><button type="button" class="close" aria-label="Fermer">×</button><h2>${safe(q.name)}</h2><p>${kind}, ${q.jumps.length ? sauts(q.jumps.length) : "aucun saut"}${last ? `, dernier le ${day(last)}` : ""}</p>${facts ? `<p class="note">${safe(facts)}</p>` : ""}
      <p class="links">${q.jumps.length ? '<button type="button" class="more">Voir mes sauts</button>' : ""}${full ? '<button type="button" class="line">Voir la fiche</button>' : `<button type="button" class="line">${q.x == null ? "Placer" : "Déplacer"}</button>`}</p><button type="button" class="infos share">${shareText(q)}</button><div data-medias></div>`;
    sheet.querySelector(".share").onclick = () => shareOf(q) ? openShared(page, () => sharedPlaces(jumpedPlaces().list).find(s => s.own?.name === q.name), () => again(true)) : shareSpot(page, q, () => again(true));
    if (q.jumps.length) sheet.querySelector(".more").onclick = () => jumpsAt(q);
    mountMedias(sheet.querySelector("[data-medias]"), spotOwner(q.name), page);
    sheet.querySelector(".pen").onclick = () => openSpot(page, q, () => again(true));
    sheet.querySelector(".line").onclick = () => full ? openFiche(q.site, page) : put(q);
    sheet.querySelector(".close").onclick = () => { show(null); request(); };
  }
  // Les spots partagés : la liste, puis un aperçu qui mène aux avis.
  function showShared(q) {
    if (!q) {
      const list = own.filter(s => !letter || s.letter === letter);
      sheet.innerHTML = `${list.length ? `<div class="mine-list">${list.map(s => `<button type="button" data-spot="${own.indexOf(s)}"><b>${safe(s.name)}</b><span>${s.own ? "à moi" : `${s.notes} avis`}</span></button>`).join("")}</div>` : '<p class="note">Aucun spot dans cette catégorie.</p>'}<p class="note">${trial}</p>`;
      for (const b of sheet.querySelectorAll("[data-spot]")) b.onclick = () => { const s = own[b.dataset.spot]; show(s); if (s.x != null) fly({ k: Math.max(view.k, 9000), x: s.x, y: s.y }); else request(); };
      return;
    }
    sheet.innerHTML = `<button type="button" class="close" aria-label="Fermer">×</button><h2>${safe(q.name)}</h2><p>${objects.find(o => o.letter === q.letter)?.title ?? "Autre"}${q.height ? `, ${q.height.toLocaleString("fr-FR")} m` : ""}, ${q.show === "zone" ? "dans une zone de 2 km" : q.show === "name" ? "position non partagée" : "point exact"}</p>
      <p class="links"><button type="button" class="more">${q.own ? "Voir ce que j'ai partagé" : `Voir les avis (${q.notes})`}</button></p><p class="note">${q.own ? "Partagé par toi." : "Spot inventé, pour l'exemple."}</p>`;
    sheet.querySelector(".more").onclick = () => openShared(page, () => sharedPlaces(jumpedPlaces().list).find(s => s.id === q.id), () => again(true));
    sheet.querySelector(".close").onclick = () => { show(null); request(); };
  }
  function jumpsAt(q) {
    const { box, end } = overlay(page, "spotlist", `<div class="top"><button type="button" class="back">${arrow}Carte</button></div><h1>${safe(q.name)}</h1><div class="rows">${q.jumps.map(j => `<button type="button" data-id="${safe(j.id)}"><b>Saut n°\u00a0${j.number}</b><span>${j.date ? day(j.date) : ""}</span></button>`).join("")}</div>`);
    box.addEventListener("click", event => {
      const b = event.target.closest("button");
      if (b?.dataset.id) openJump(b.dataset.id, page, { close: changed => { if (changed) { end(); again(true); } } });
      else if (b) end();
    });
  }
  // Placer un spot : la carte glisse sous le curseur, qui reste au milieu.
  function put(q, message = "") {
    if (placing !== q) { placing = q; chosen = null; fly(q.x != null ? { k: Math.max(view.k, 900000), x: q.x, y: q.y } : { k: 5200, x: px(2.6), y: py(46.4) }); }
    sheet.innerHTML = `<button type="button" class="close" aria-label="Annuler">×</button><h2>${safe(q.name)}</h2><p class="note">Glisse et zoome pour amener le spot sous le curseur.</p><p class="high"></p>
      <p class="links"><button type="button" class="line" data-me>Ma position</button><button type="button" class="line" data-point>Coordonnées</button></p><p class="wrong" role="alert">${message}</p><button type="button" class="keep">Placer ici</button>`;
    const go = (lat, lon) => { fly({ k: 3000000, x: px(lon), y: py(lat) }); };
    sheet.querySelector("[data-me]").onclick = () => {
      put(q, "Recherche de ta position…");
      locate().then(p => { if (placing !== q) return; if (typeof p === "string") put(q, p); else { put(q); go(p.lat, p.lon); } });
    };
    sheet.querySelector("[data-point]").onclick = () => edit({ key: "point", name: "Coordonnées", type: "text", max: 600, hint: "44.0817, 3.0226 ou lien Plans", check: text => !text || readPoint(text) ? "" : "Colle deux nombres, comme 44.0817, 3.0226." }, {}, [], page, ({ point }) => { if (point) go(...readPoint(point)); });
    sheet.querySelector(".close").onclick = () => { placing = null; show(null); request(); };
    sheet.querySelector(".keep").onclick = () => {
      const at = flight?.to ?? view, round = n => Math.round(n * 1e5) / 1e5;
      if (!pinPlace(q.name, round(unlat(at.y)), round(at.x * 360 - 180))) return put(q, "Le téléphone n'a pas pu enregistrer.");
      placing = null; refresh(); show(own.find(s => s.name === q.name)); request();
    };
    request();
  }

  function show(place) {
    chosen = place;
    if (own) return showOwn(place);
    if (!place) {
      const shown = places.filter(s => !letter || s.letter === letter);
      sheet.innerHTML = `<p><b>${shown.length} sites</b> dans ${new Set(shown.map(s => s.country)).size} pays</p><ul class="legend">${Object.entries(statuses).map(([key, text]) => `<li>${badge(key)}${text}</li>`).join("")}</ul>`;
    } else {
      const full = hasFiche(place);
      const maps = `https://maps.apple.com/?ll=${place.lat},${place.lon}&q=${encodeURIComponent(place.name)}&z=13&t=k`;
      sheet.innerHTML = `<button type="button" class="close" aria-label="Fermer">×</button>
        <h2>${place.name}</h2><p>${place.country}, ${objects.find(o => o.letter === place.letter).title}${place.height ? `, ${place.height.toLocaleString("fr-FR")} m` : ""}</p>
        <p class="status">${badge(place.status)}<b>${statuses[place.status]}</b></p>${place.note && !full ? `<p class="note">${place.note}</p>` : ""}
        <p class="links">${full ? '<button type="button" class="more">Voir la fiche</button>' : `<a href="${maps}" target="_blank" rel="noopener">Vue satellite</a>`}</p>
        ${full ? "" : `<p class="warn">Fiche à compléter, position approchée. Vérifie les règles avec l'association locale avant de sauter.</p><p class="source"><a href="${place.source}" target="_blank" rel="noopener">Source : ${origin(place.source)}</a></p>`}`;
      if (full) sheet.querySelector(".more").onclick = () => openFiche(place, root.closest(".page"), () => sheet.querySelector(".more")?.focus({ preventScroll: true }));
      sheet.querySelector(".close").onclick = () => { show(null); request(); };
    }
  }

  root.querySelector(".types").addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    letter = letter === button.dataset.letter ? null : button.dataset.letter;
    for (const b of root.querySelectorAll(".types button")) b.setAttribute("aria-pressed", b.dataset.letter === letter);
    if (placing) return request();
    show(null);
    if (letter) { if (seen().length) fly(around(seen(), 9000)); else request(); } else request();
  });
  root.querySelector(".zoom").addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    const by = Number(button.dataset.zoom);
    if (!by) { if (!placing) show(null); fly({ k: 0, x: 0.5, y: 0.5 }); }
    else fly({ ...(flight?.to ?? view), k: (flight?.to ?? view).k * by });
  });

  // Gestes : glisser, pincer, toucher, toucher deux fois.
  let moved = 0, pinched = false, lastTap = 0, speed = { x: 0, y: 0, t: 0 };
  const local = event => { const r = canvas.getBoundingClientRect(); return [event.clientX - r.left, event.clientY - r.top]; };
  const zoomAt = (sx, sy, k) => {
    const wx = view.x + (sx - W / 2) / view.k, wy = view.y + (sy - H / 2) / view.k;
    k = clamp(k, least(), most(wx, wy));
    return { k, x: wx - (sx - W / 2) / k, y: wy - (sy - H / 2) / k };
  };
  canvas.addEventListener("pointerdown", event => {
    if (!view) return;
    canvas.setPointerCapture(event.pointerId);
    if (!fingers.size) { moved = 0; pinched = false; } else { moved = 99; pinched = true; }
    fingers.set(event.pointerId, local(event)); flight = glide = null; speed = { x: 0, y: 0, t: event.timeStamp };
  });
  canvas.addEventListener("pointermove", event => {
    if (!fingers.has(event.pointerId)) return;
    const before = [...fingers.values()].map(q => [...q]), now = local(event), was = fingers.get(event.pointerId);
    fingers.set(event.pointerId, now);
    const after = [...fingers.values()], mid = list => [list.reduce((s, q) => s + q[0], 0) / list.length, list.reduce((s, q) => s + q[1], 0) / list.length];
    const a = mid(before), b = mid(after);
    moved += Math.hypot(now[0] - was[0], now[1] - was[1]);
    if (moved < 6) { fingers.set(event.pointerId, now); return; }
    stirred = performance.now();
    if (after.length > 1) {
      const gap = list => Math.hypot(list[0][0] - list[1][0], list[0][1] - list[1][1]);
      view = zoomAt(a[0], a[1], view.k * gap(after) / Math.max(1, gap(before)));
    }
    view.x -= (b[0] - a[0]) / view.k; view.y -= (b[1] - a[1]) / view.k; settle(view);
    const dt = Math.max(1, event.timeStamp - speed.t) / 16.7;
    speed = { x: speed.x * 0.4 + (b[0] - a[0]) / dt * 0.6, y: speed.y * 0.4 + (b[1] - a[1]) / dt * 0.6, t: event.timeStamp };
    request();
  });
  const lift = event => {
    if (!fingers.delete(event.pointerId) || fingers.size || event.type === "pointercancel") return;
    const [sx, sy] = local(event);
    if (moved >= 6) { if (event.timeStamp - speed.t < 60 && !pinched && Math.hypot(speed.x, speed.y) > 1.5) { glide = speed; request(); } return; }
    const hit = (placing ? [] : groups).map(g => ({ g, d: Math.hypot(g.sx - sx, g.sy - (own ? 18 : 0) - sy) })).filter(h => h.d < (own ? 32 : 26)).sort((a, b) => a.d - b.d)[0]?.g;
    if (hit?.list.length > 1) {
      const to = around(hit.list, 60000);
      const [a, b] = hit.list, pair = hit.list.length === 2 ? 60 / Math.max(1e-9, Math.hypot(a.x - b.x, a.y - b.y)) : 0;
      show(null); fly({ ...to, k: Math.max(view.k * 1.8, to.k, pair) });
    } else if (hit) { const q = hit.list[0]; show(q); fly({ k: Math.max(view.k, 9000), x: q.x, y: q.y }); }
    else if (event.timeStamp - lastTap < 320) { fly(zoomAt(sx, sy, view.k * 2.4)); lastTap = 0; }
    else { lastTap = event.timeStamp; if (chosen && !placing) { show(null); request(); } }
  };
  canvas.addEventListener("pointerup", lift);
  canvas.addEventListener("pointercancel", lift);
  canvas.addEventListener("wheel", event => { event.preventDefault(); if (view) { stirred = performance.now(); view = settle(zoomAt(...local(event), view.k * Math.exp(-event.deltaY / 300))); request(); } }, { passive: false });

  const size = new ResizeObserver(() => {
    if (!canvas.isConnected) return size.disconnect();
    const r = canvas.parentElement.getBoundingClientRect(), dpr = Math.min(3, devicePixelRatio || 1);
    if (!r.width || !r.height) return;
    W = r.width; H = r.height; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    if (!view && own && seen().length) view = settle(around(seen(), 6000));
    view = settle(view ?? { k: 0, x: px(12), y: py(38) });
    // La fiche peut recouvrir le spot choisi : on le ramène au milieu.
    if (chosen?.x != null) { const [sx, sy] = toScreen(chosen); if (sy > H - 40 || sy < 20 || sx < 20 || sx > W - 70 || flight) fly({ k: flight?.to.k ?? view.k, x: chosen.x, y: chosen.y }); }
    draw(performance.now());
  });
  refresh(); show(null);
  size.observe(canvas.parentElement);
  loadWorld().then(request, error => { console.warn(error); sheet.innerHTML = "<p>La carte n'a pas pu se charger. Rouvre cette page avec du réseau.</p>"; });
}
