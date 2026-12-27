// Carnet gardé sur le téléphone. Le préfixe sépare ces données de celles de HÉRITAGE,
// servies depuis le même domaine github.io.
const KEY = "basejump:carnet";

// Le matériel donné par Nils. `art` : son dessin dans js/dessins.js. `kit` : ce qui a déjà été ajouté à ce carnet,
// pour ne jamais remettre un matériel qu'il a supprimé.
const KIT = 2;
const rigs = () => [{ id: "mat-1", type: "rig", number: 1, canopy: "ALL-T", container: "Alien UL", art: "allt" }];
const pitches = () => [[36, "rouge"], [38, "blanc"], [44, "bleu"], [48, "noir"]].map(([size, color]) => ({ id: `pitch-${size}`, type: "pilot", size, colors: [color] }));
function stock(data) {
  if (data.kit >= KIT) return false;
  data.items ??= rigs();
  for (const p of pitches()) if (!data.items.some(i => i.type === "pilot" && i.size === p.size || i.id === p.id)) data.items.push(p);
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
}
