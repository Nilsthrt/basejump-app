// Un fichier .zip sans compression : les photos et vidéos le sont déjà. Lu et écrit par morceaux, sans tout charger.
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
async function crc(blob) {
  let c = 0xffffffff;
  for (let at = 0; at < blob.size; at += 4e6) for (const b of new Uint8Array(await blob.slice(at, at + 4e6).arrayBuffer())) c = TABLE[(c ^ b) & 255] ^ c >>> 8;
  return (c ^ 0xffffffff) >>> 0;
}
const head = (...parts) => { const size = parts.reduce((n, [bytes]) => n + bytes, 0), v = new DataView(new ArrayBuffer(size)); let at = 0; for (const [bytes, value] of parts) { bytes === 4 ? v.setUint32(at, value, true) : v.setUint16(at, value, true); at += bytes; } return v.buffer; };

// `files` : [nom, blob]. `step` : appelé après chaque fichier.
export async function zip(files, step) {
  const out = [], central = [];
  let at = 0, count = 0;
  for (const [name, blob] of files) {
    const title = new TextEncoder().encode(name), sum = await crc(blob), same = [[2, 0x800], [2, 0], [2, 0], [2, 0x21], [4, sum], [4, blob.size], [4, blob.size], [2, title.length], [2, 0]];
    out.push(head([4, 0x04034b50], [2, 20], ...same), title, blob);
    central.push(head([4, 0x02014b50], [2, 20], [2, 20], ...same, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]), title);
    at += 30 + title.length + blob.size;
    if (at > 4e9) throw new Error("trop lourd");
    step?.(++count);
  }
  const size = central.reduce((n, p) => n + p.byteLength, 0);
  return new Blob([...out, ...central, head([4, 0x06054b50], [2, 0], [2, 0], [2, count], [2, count], [4, size], [4, at], [2, 0])], { type: "application/zip" });
}
// Rend une table : nom → morceau du fichier.
export async function unzip(file) {
  const from = Math.max(0, file.size - 66000), tail = new DataView(await file.slice(from).arrayBuffer());
  let e = tail.byteLength - 22;
  while (e >= 0 && tail.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error("illisible");
  const count = tail.getUint16(e + 10, true), start = tail.getUint32(e + 16, true), list = new DataView(await file.slice(start, start + tail.getUint32(e + 12, true)).arrayBuffer()), out = new Map();
  for (let i = 0, p = 0; i < count; i++) {
    const long = list.getUint16(p + 28, true), name = new TextDecoder().decode(new Uint8Array(list.buffer, p + 46, long)), size = list.getUint32(p + 20, true), at = list.getUint32(p + 42, true);
    if (list.getUint32(p, true) !== 0x02014b50 || list.getUint16(p + 10, true)) throw new Error("illisible");
    const local = new DataView(await file.slice(at, at + 30).arrayBuffer()), body = at + 30 + local.getUint16(26, true) + local.getUint16(28, true);
    if (body + size > file.size) throw new Error("incomplet");
    out.set(name, file.slice(body, body + size));
    p += 46 + long + list.getUint16(p + 30, true) + list.getUint16(p + 32, true);
  }
  return out;
}
