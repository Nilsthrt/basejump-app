// Carte détaillée de la zone où Nils saute : France, Pyrénées, Suisse, nord de l'Italie, Autriche.
// Données OpenStreetMap servies par OpenFreeMap (tuiles vectorielles) et relief ouvert « Terrain Tiles » (AWS),
// redessinés ici dans les couleurs de l'app. Ce qui a été vu une fois reste lisible sans réseau.
const { PI, round, floor, ceil, min, max, log2, hypot } = Math;
export const px = lon => (lon + 180) / 360;
export const py = lat => { const a = lat * PI / 180; return (1 - Math.log(Math.tan(a) + 1 / Math.cos(a)) / PI) / 2; };
const ZONE = { x0: px(-5.4), x1: px(17.3), y0: py(51.25), y1: py(41.2) };
export const START = 512 * 2 ** 5; // la carte simple suffit au-dessus
export const DEEPEST = 2 ** 25; // environ un mètre par point
export const inZone = (x, y) => x > ZONE.x0 && x < ZONE.x1 && y > ZONE.y0 && y < ZONE.y1;

// --- Lire une tuile vectorielle (format MVT)
function reader(bytes) {
  let p = 0;
  const varint = () => { let r = 0, s = 1, b; do { b = bytes[p++]; r += (b & 127) * s; s *= 128; } while (b > 127); return r; };
  return { more: end => p < end, at: () => p, varint, skip(type) { if (type === 0) varint(); else if (type === 1) p += 8; else if (type === 2) { const n = varint(); p += n; } else p += 4; }, sub() { const n = varint(); const a = p; p += n; return [a, p]; }, to(n) { p = n; }, end: bytes.length,
    float() { const v = new DataView(bytes.buffer, bytes.byteOffset + p, 4).getFloat32(0, true); p += 4; return v; }, double() { const v = new DataView(bytes.buffer, bytes.byteOffset + p, 8).getFloat64(0, true); p += 8; return v; } };
}
const text = new TextDecoder();
function* features(bytes, wanted) {
  const r = reader(bytes);
  while (r.more(r.end)) {
    const tag = r.varint(); if (tag !== 26) { r.skip(tag & 7); continue; }
    const [from, to] = r.sub(); r.to(from);
    let name = "", extent = 4096; const keys = [], values = [], found = [];
    while (r.more(to)) {
      const t = r.varint();
      if (t === 10) { const [a, b] = r.sub(); name = text.decode(bytes.subarray(a, b)); if (!wanted.has(name)) { r.to(to); break; } }
      else if (t === 18) found.push(r.sub());
      else if (t === 26) { const [a, b] = r.sub(); keys.push(text.decode(bytes.subarray(a, b))); }
      else if (t === 34) {
        const [a, b] = r.sub(); r.to(a); let v = null;
        while (r.more(b)) { const k = r.varint(), f = k >> 3; if (f === 1) { const [c, d] = r.sub(); v = text.decode(bytes.subarray(c, d)); } else if (f === 2) v = r.float(); else if (f === 3) v = r.double(); else if (f === 6) { const n = r.varint(); v = n % 2 ? -(n + 1) / 2 : n / 2; } else v = r.varint(); }
        values.push(v);
      } else if (t === 40) extent = r.varint(); else r.skip(t & 7);
    }
    if (!wanted.has(name)) continue;
    for (const [a, b] of found) {
      r.to(a); const props = {}; let type = 0; const lines = [];
      while (r.more(b)) {
        const t = r.varint();
        if (t === 18) { const [c, e] = r.sub(); r.to(c); while (r.more(e)) { const k = r.varint(), v = r.varint(); props[keys[k]] = values[v]; } }
        else if (t === 24) type = r.varint();
        else if (t === 34) { const [c, e] = r.sub(); r.to(c); let x = 0, y = 0, line = null; const z = () => { const n = r.varint(); return n % 2 ? -(n + 1) / 2 : n / 2; };
          while (r.more(e)) { const cmd = r.varint(), n = cmd >> 3, id = cmd & 7; if (id === 7) { line?.push(line[0], line[1]); continue; } for (let i = 0; i < n; i++) { x += z(); y += z(); if (id === 1) lines.push(line = []); line.push(x, y); } } }
        else r.skip(t & 7);
      }
      yield { layer: name, type, lines, props, extent };
    }
  }
}

// --- Préparer une tuile : des tracés rangés par style, et des noms
const LAYERS = new Set(["water", "waterway", "landcover", "building", "transportation", "boundary", "place", "mountain_peak", "water_name"]);
const ROADS = { motorway: 6, trunk: 5, primary: 5, secondary: 4, tertiary: 3, minor: 2, service: 1, track: 0.5, path: 0.2, raceway: 1, busway: 2 };
function prepare(bytes, z, tx, ty) {
  const shapes = new Map(), names = [], n = 2 ** z;
  const path = key => { let q = shapes.get(key); if (!q) shapes.set(key, q = new Path2D()); return q; };
  for (const f of features(bytes, LAYERS)) {
    const { layer, props: a, lines, extent } = f, u = 4096 / extent;
    let key = "";
    if (layer === "water") key = a.class === "ocean" ? "sea" : a.brunnel === "tunnel" ? "" : "lake";
    else if (layer === "waterway") key = a.brunnel === "tunnel" ? "" : a.class === "river" ? "river" : a.class === "canal" ? "canal" : "stream";
    else if (layer === "landcover") key = { wood: "wood", ice: "ice", rock: "rock", sand: "rock" }[a.class] ?? "";
    else if (layer === "building") key = "house";
    else if (layer === "boundary") key = a.maritime ? "" : a.admin_level === 2 ? "border" : a.admin_level <= 4 && z >= 7 ? "region" : "";
    else if (layer === "transportation") {
      const c = a.class;
      if (/rail|transit/.test(c)) key = a.service ? "" : "rail";
      else if (c === "aerialway" || /cable_car|gondola|chair_lift/.test(a.subclass ?? "")) key = "cable";
      else if (c in ROADS) key = `road-${ROADS[c]}${a.brunnel === "tunnel" ? "-t" : a.brunnel === "bridge" && ROADS[c] >= 1 ? "-b" : ""}`;
    }
    else {
      const name = a["name:fr"] ?? a["name:latin"] ?? a.name;
      if (!name || !lines[0]) continue;
      const x = (tx + lines[0][0] * u / 4096) / n, y = (ty + lines[0][1] * u / 4096) / n, rank = a.rank ?? 20;
      if (lines[0][0] < 0 || lines[0][1] < 0 || lines[0][0] >= extent || lines[0][1] >= extent) continue;
      if (layer === "mountain_peak") names.push({ kind: "peak", x, y, text: name, high: a.ele, order: 60 + rank });
      else if (layer === "water_name") { if (f.type === 1 && a.class === "lake") names.push({ kind: "lake", x, y, text: name, order: 70 + rank }); }
      else { const o = { country: 0, city: 10, town: 30, village: 50, hamlet: 80, suburb: 85, isolated_dwelling: 95, locality: 95 }[a.class]; if (o !== undefined) names.push({ kind: a.class, x, y, text: name, order: o + min(15, rank) * (o < 40 ? 1 : 0.6) }); }
      continue;
    }
    if (!key || f.type < 2) continue;
    const q = path(key);
    for (const l of lines) { if (l.length < 4) continue; q.moveTo(l[0] * u, l[1] * u); for (let i = 2; i < l.length; i += 2) q.lineTo(l[i] * u, l[i + 1] * u); if (f.type === 3) q.closePath(); }
  }
  return { shapes, names };
}

// --- Relief : altitude lue dans les couleurs de l'image, puis ombrée
async function relief(blob, z, ty) {
  const image = await createImageBitmap(blob, { colorSpaceConversion: "none", premultiplyAlpha: "none" }), S = 256, c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(image, 0, 0); image.close?.();
  const d = g.getImageData(0, 0, S, S), v = d.data, high = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) high[i] = v[i * 4] * 256 + v[i * 4 + 1] + v[i * 4 + 2] / 256 - 32768;
  const lat = Math.atan(Math.sinh(PI * (1 - 2 * (ty + 0.5) / 2 ** z))), metre = 40075016 * Math.cos(lat) / 2 ** z / S, force = min(3.2, 1.25 + max(0, 11 - z) * 0.35);
  const lx = -0.57, ly = -0.57, lz = 0.59; // lumière venue du nord-ouest
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, l = x ? i - 1 : i, r = x < S - 1 ? i + 1 : i, t = y ? i - S : i, b = y < S - 1 ? i + S : i;
    const dx = -(high[r] - high[l]) / ((r - l) * metre) * force, dy = -(high[b] - high[t]) / ((b - t) / S * metre) * force, k = (dx * lx + dy * ly + lz) / hypot(dx, dy, 1), s = k - lz;
    // Sombre à l'ombre, clair à la lumière, transparent sur le plat.
    const dark = s < 0; v[i * 4] = dark ? 58 : 255; v[i * 4 + 1] = dark ? 18 : 246; v[i * 4 + 2] = dark ? 48 : 230; v[i * 4 + 3] = min(dark ? 175 : 120, Math.abs(s) * (dark ? 215 : 260));
  }
  g.putImageData(d, 0, 0);
  return { image: c, high };
}

// --- Réseau et mémoire
const STORE = "basejump-tuiles", KEEP = 2600;
const shelf = () => caches.open(STORE).catch(() => null);
let source;
const vectorUrl = () => source ??= fetch("https://tiles.openfreemap.org/planet").then(r => r.ok ? r.json() : Promise.reject(r.status)).then(t => t.tiles[0]).catch(error => { source = null; throw error; });
async function grab(kind, z, x, y) {
  const key = new URL(`./tuiles/${kind}/${z}/${x}/${y}`, location.href).href, box = "caches" in self ? await shelf() : null, hit = await box?.match(key);
  if (hit) return hit;
  const url = kind === "plan" ? (await vectorUrl()).replace("{z}", z).replace("{x}", x).replace("{y}", y) : `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
  const answer = await fetch(url);
  if (answer.status === 204 || answer.status === 404) return new Response(new Uint8Array());
  if (!answer.ok) throw new Error(answer.status);
  // Une copie simple, sans en-têtes de compression.
  const body = await answer.arrayBuffer(), copy = () => new Response(body.slice(0));
  box?.put(key, copy()).catch(() => {});
  return copy();
}
async function tidy() {
  try { const box = await shelf(), keys = await box?.keys(); if (keys?.length > KEEP) for (const k of keys.slice(0, keys.length - KEEP + 300)) await box.delete(k); } catch {}
}

// Couleurs de la carte. La mer garde celle du ciel, l'eau douce devient bleue pour se repérer.
export const palette = night => night
  ? { key: "nuit", land: "#54203f", sea: "#3a1230", water: "#3f7f9c", wood: "#1d2f2a", woodAlpha: 0.38, ice: "#cfd9e6", ink: "#ffd9a0", edge: "#260a20", road: "#c79a80", main: "#f4633a", shade: 0.85 }
  : { key: "jour", land: "#ffb469", sea: "#ffd9a0", water: "#4f97b4", wood: "#7d8a3a", woodAlpha: 0.3, ice: "#fffaf0", ink: "#3a1230", edge: "#8a4a32", road: "#fff6e6", main: "#f4633a", shade: 0.8 };

// `zone` : la partie du monde à détailler, la nôtre par défaut.
export function detailMap(request, zone = ZONE) {
  const plan = new Map(), hills = new Map(), board = document.createElement("canvas"), g = board.getContext("2d");
  let made = null, dirty = true, timer = 0, failed = 0, loading = 0;
  if ("caches" in self) setTimeout(tidy, 4000);

  const wants = (k, top) => max(0, min(top, floor(log2(k / 512) + 0.35)));
  function get(store, kind, z, x, y) {
    const id = `${z}/${x}/${y}`, old = store.get(id);
    if (old) { store.delete(id); store.set(id, old); if (!old.wait || Date.now() < old.wait) return old.data; }
    else if (loading > 14) { request(120); return null; }
    const one = { data: null }; store.set(id, one); loading++;
    grab(kind, z, x, y).then(async r => kind === "plan" ? prepare(new Uint8Array(await r.arrayBuffer()), z, x, y) : (r => r.size ? relief(r, z, y) : { image: null })(await r.blob()))
      .then(data => { one.data = data; failed = 0; dirty = true; request(); }, () => { one.wait = Date.now() + 8000; failed++; request(8100); }).finally(() => loading--);
    const most = kind === "plan" ? 60 : 90;
    for (const key of store.keys()) { if (store.size <= most) break; store.delete(key); }
    return null;
  }
  // Une tuile, ou à défaut la plus proche de ses parentes déjà là, avec la part à montrer.
  function best(store, kind, z, x, y) {
    let data = get(store, kind, z, x, y);
    for (let up = 0; !data && up < 5 && z - up > 4; ) { up++; const one = store.get(`${z - up}/${x >> up}/${y >> up}`); if (one?.data) return { data: one.data, z: z - up, x: x >> up, y: y >> up }; }
    return data && { data, z, x, y };
  }
  function* cells(z, a) { const n = 2 ** z; for (let y = floor(a.y0 * n); y <= floor(a.y1 * n); y++) for (let x = floor(a.x0 * n); x <= floor(a.x1 * n); x++) if ((x + 1) / n > zone.x0 && x / n < zone.x1 && (y + 1) / n > zone.y0 && y / n < zone.y1) yield [x, y]; }

  // Dessine le fond pour cette vue, un peu plus large que l'écran, afin de glisser dessus sans tout refaire.
  function make(view, W, H, dpr, color) {
    const M = 1.3, w = W * M, h = H * M, { x, y, k } = view, area = { x0: x - w / 2 / k, x1: x + w / 2 / k, y0: y - h / 2 / k, y1: y + h / 2 / k };
    if (board.width !== ceil(w * dpr) || board.height !== ceil(h * dpr)) { board.width = ceil(w * dpr); board.height = ceil(h * dpr); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, board.width, board.height);
    const z = wants(k, 14), zoom = log2(k / 512), found = [], names = [];
    let whole = true;
    for (const [tx, ty] of cells(z, area)) { const t = best(plan, "plan", z, tx, ty); if (t) found.push([tx, ty, t]); else whole = false; }
    const spot = (tz, tx, ty) => [(tx / 2 ** tz - area.x0) * k * dpr, (ty / 2 ** tz - area.y0) * k * dpr, k / 2 ** tz * dpr];
    const clip = (tx, ty) => { const [a, b, s] = spot(z, tx, ty); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.rect(round(a), round(b), round(a + s) - round(a), round(b + s) - round(b)); g.clip(); };
    const each = run => { for (const [tx, ty, t] of found) { g.save(); clip(tx, ty); const [a, b, s] = spot(t.z, t.x, t.y); g.setTransform(s / 4096, 0, 0, s / 4096, a, b); run(t.data.shapes, dpr * 4096 / s); g.restore(); } };
    const fill = (shapes, key, paint, alpha = 1) => { const q = shapes.get(key); if (q) { g.globalAlpha = alpha; g.fillStyle = paint; g.fill(q, "evenodd"); g.globalAlpha = 1; } };
    const line = (shapes, key, paint, wide, one, dash, alpha = 1) => { const q = shapes.get(key); if (q && wide > 0) { g.globalAlpha = alpha; g.strokeStyle = paint; g.lineWidth = wide * one; g.setLineDash(dash ? dash.map(n => n * one) : []); g.stroke(q); g.globalAlpha = 1; } };
    g.lineJoin = g.lineCap = "round";
    each(s => { g.fillStyle = color.land; g.fillRect(-64, -64, 4224, 4224); fill(s, "wood", color.wood, color.woodAlpha); fill(s, "rock", color.ink, 0.07); fill(s, "ice", color.ice, 0.9); });
    // Le relief, sur la terre seulement : l'eau passe par-dessus.
    const tz = max(5, min(12, floor(log2(k / 256) + 0.4)));
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
    if (found.length) for (const [tx, ty] of cells(tz, area)) {
      const t = best(hills, "relief", tz, tx, ty);
      if (!t?.data.image) continue;
      const up = tz - t.z, part = 256 / 2 ** up, [a, b, s] = spot(tz, tx, ty);
      g.globalAlpha = color.shade; g.drawImage(t.data.image, (tx - (t.x << up)) * part, (ty - (t.y << up)) * part, part, part, round(a), round(b), round(a + s) - round(a), round(b + s) - round(b)); g.globalAlpha = 1;
    }
    const grow = (a, b, from, to) => a + (b - a) * min(1, max(0, (zoom - from) / (to - from)));
    each((s, one) => {
      fill(s, "sea", color.sea); fill(s, "lake", color.water);
      line(s, "stream", color.water, zoom > 11.5 ? grow(0.8, 2.6, 11.5, 16) : 0, one); line(s, "canal", color.water, grow(0.8, 4, 9, 15), one); line(s, "river", color.water, grow(0.9, 6, 6, 15), one);
      fill(s, "house", color.ink, grow(0.12, 0.34, 13, 16));
      line(s, "region", color.ink, 0.8, one, [4, 4], 0.35);
      line(s, "path", color.ink, 0, one);
    });
    each((s, one) => {
      const road = (n, wide, paint) => { for (const end of ["-t", "", "-b"]) { const key = `road-${n}${end}`; line(s, key, end === "-b" ? color.ink : color.edge, wide > 1.6 ? wide + (end === "-b" ? 2.6 : 1.4) : 0, one, null, end === "-t" ? 0.25 : end === "-b" ? 0.9 : 0.45); } for (const end of ["-t", "", "-b"]) line(s, `road-${n}${end}`, paint, wide, one, null, end === "-t" ? 0.35 : 1); };
      if (zoom > 12.2) line(s, "road-0.2", color.ink, grow(0.9, 1.7, 12, 16), one, [3, 3], 0.75);
      if (zoom > 11.6) line(s, "road-0.5", color.ink, grow(0.8, 2, 11.5, 16), one, [7, 3], 0.6);
      if (zoom > 12.5) road(1, grow(0.8, 6, 12.5, 17), color.road);
      if (zoom > 10.8) road(2, grow(0.7, 9, 10.8, 17), color.road);
      if (zoom > 9) road(3, grow(0.6, 11, 9, 17), color.road);
      if (zoom > 7.6) road(4, grow(0.7, 13, 7.6, 17), color.road);
      road(5, grow(0.7, 15, 5.5, 17), color.road); road(6, grow(1.1, 17, 5, 17), color.main);
      if (zoom > 8.5) { line(s, "rail", color.ink, grow(0.7, 2.4, 8.5, 16), one, null, 0.7); }
      if (zoom > 10.5) line(s, "cable", color.main, grow(1, 2.4, 10.5, 15), one, [8, 3]);
      line(s, "border", color.sea, grow(2.6, 5, 5, 14), one); line(s, "border", color.ink, grow(1, 2, 5, 14), one, [9, 4], 0.8);
    });
    g.setTransform(1, 0, 0, 1, 0, 0);
    const seen = new Set(), use = new Set();
    for (const [, , t] of found) { const id = `${t.z}/${t.x}/${t.y}`; if (use.has(id)) continue; use.add(id); for (const n of t.data.names) { const same = `${n.kind}${n.text}${floor(n.x * 4096)}`; if (!seen.has(same)) { seen.add(same); names.push(n); } } }
    names.sort((a, b) => a.order - b.order);
    made = { x, y, k, w, h, whole, any: found.length > 0, names, look: color.key }; dirty = false;
  }

  return {
    active: view => view.k >= START && view.x + 0.02 > ZONE.x0 && view.x - 0.02 < ZONE.x1 && view.y + 0.02 > ZONE.y0 && view.y - 0.02 < ZONE.y1,
    // `calm` : plus rien ne bouge, on peut redessiner net. Sinon on étire le dernier dessin.
    paint(ctx, view, W, H, dpr, color, calm) {
      const out = !made || made.look !== color.key || Math.abs(view.x - made.x) * view.k > made.w / 2 * view.k / made.k - W / 2 || Math.abs(view.y - made.y) * view.k > made.h / 2 * view.k / made.k - H / 2;
      const off = made && Math.abs(log2(view.k / made.k)), moved = made && (off > 0.004 || hypot(view.x - made.x, view.y - made.y) * view.k > 0.5);
      if (!made || (calm && (dirty || moved || out)) || out && !calm && performance.now() - timer > 260 || off > 1.2) { make(view, W, H, dpr, color); timer = performance.now(); }
      if (!made.any) return made;
      const s = view.k / made.k;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true;
      ctx.drawImage(board, (W / 2 + (made.x - view.x) * view.k - made.w / 2 * s) * dpr, (H / 2 + (made.y - view.y) * view.k - made.h / 2 * s) * dpr, board.width * s, board.height * s);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return made;
    },
    offline: () => failed > 3,
    // Altitude sous un point, si le relief est chargé.
    altitude(x, y) {
      for (let z = 12; z >= 9; z--) { const n = 2 ** z, one = hills.get(`${z}/${floor(x * n)}/${floor(y * n)}`)?.data; if (one?.high) return Math.round(one.high[min(255, floor((y * n % 1) * 256)) * 256 + min(255, floor((x * n % 1) * 256))]); }
      return null;
    },
  };
}
