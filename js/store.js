// Carnet gardé sur le téléphone. Le préfixe sépare ces données de celles de HÉRITAGE,
// servies depuis le même domaine github.io.
const KEY = "basejump:carnet";

// L'équipement de Nils, d'après les plans qu'il a donnés. `art` : son dessin dans js/dessins.js.
const gear = () => [{ id: "mat-1", type: "rig", number: 1, canopy: "ALL-T", container: "Alien UL", art: "allt" }];

// Premiers sauts donnés par Nils : 8 sauts de pont, détails à compléter.
const first = () => ({
  version: 1,
  items: gear(),
  jumps: Array.from({ length: 8 }, (_, i) => ({ id: `saut-${i + 1}`, number: i + 1, object: "span" })),
});

export function load() {
  const raw = localStorage.getItem(KEY);
  // Une donnée illisible lève une erreur : ne jamais l'écraser.
  if (raw) {
    const data = JSON.parse(raw);
    if (!data.items) { data.items = gear(); save(data); }
    return data;
  }
  const data = first();
  save(data);
  return data;
}

export function save(data) {
  localStorage.setItem(KEY, JSON.stringify(data));
}
