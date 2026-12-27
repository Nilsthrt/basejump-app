// Carnet gardé sur le téléphone. Le préfixe sépare ces données de celles de HÉRITAGE,
// servies depuis le même domaine github.io.
const KEY = "basejump:carnet";

// Le matériel donné par Nils. `art` : son dessin dans js/dessins.js. `kit` : ce qui a déjà été ajouté à ce carnet,
// pour ne jamais remettre un matériel qu'il a supprimé.
const KIT = 4, PACK = "PACK HYBRID & ALL T 🇫🇷";
const SNATCH = /^(?:snatch|pitch|extracteur)\s*(\d+(?:[.,]\d+)?)?\s*(?:pouces|")?$/i;
const rigs = () => [{ id: "mat-1", type: "rig", number: 1, name: PACK, canopy: "ALL-T", container: "Alien UL", art: "allt" }];
const pitches = () => [[36, "rouge"], [38, "blanc"], [44, "bleu"], [48, "noir"]].map(([size, color]) => ({ id: `pitch-${size}`, type: "pilot", size, colors: [color] }));
function stock(data) {
  if (data.kit >= KIT) return false;
  data.items ??= rigs();
  if (!(data.kit >= 2)) for (const p of pitches()) if (!data.items.some(i => i.type === "pilot" && i.size === p.size || i.id === p.id)) data.items.push(p);
  // Le snatch, c'est le pitch : il quitte les accessoires. Sa taille passe dans la case Pitch si elle est vide.
  data.items = data.items.filter(i => !(i.type === "other" && SNATCH.test(i.name ?? "")));
  for (const j of [...data.jumps, ...(data.spots ?? [])]) {
    if (!j.extras) continue;
    const left = j.extras.split(",").map(t => t.trim()).filter(t => {
      const found = SNATCH.exec(t);
      if (!found) return Boolean(t);
      const size = Number(found[1]?.replace(",", ".")), own = size && data.items.find(i => i.type === "pilot" && i.size === size);
      if (size) j.pitch ??= `${own?.name || "Pitch"} ${size.toLocaleString("fr-FR")}`;
      // Sans taille et sans pitch noté, on garde le mot plutôt que de perdre l'info.
      return !j.pitch;
    });
    if (left.length) j.extras = left.join(", "); else delete j.extras;
  }
  // L'équipement porte un nom au lieu de « #1 », y compris dans les sauts et les spots déjà notés.
  const pack = data.items.find(i => i.art === "allt");
  if (pack) {
    pack.name ??= PACK;
    for (const j of [...data.jumps, ...(data.spots ?? [])]) if (j.gear?.trim() === `#${pack.number}`) j.gear = pack.name;
  }
  data.kit = KIT;
  return true;
}

// Premiers sauts donnés par Nils : 8 sauts de pont, détails à compléter.
const first = () => ({
  version: 1,
  jumps: Array.from({ length: 8 }, (_, i) => ({ id: `saut-${i + 1}`, number: i + 1, object: "span" })),
});

export function load() {
  const raw = localStorage.getItem(KEY);
  // Une donnée illisible lève une erreur : ne jamais l'écraser.
  if (raw) {
    const data = JSON.parse(raw);
    if (stock(data)) save(data);
    return data;
  }
  const data = first();
  stock(data);
  save(data);
  return data;
}

export function save(data) {
  localStorage.setItem(KEY, JSON.stringify(data));
  dispatchEvent(new Event("basejump-saved")); // la sauvegarde automatique écoute
}
