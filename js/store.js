// Carnet gardé sur le téléphone. Le préfixe sépare ces données de celles de HÉRITAGE,
// servies depuis le même domaine github.io.
const KEY = "basejump:carnet";

// Premiers sauts donnés par Nils : 8 sauts de pont, détails à compléter.
const first = () => ({
  version: 1,
  jumps: Array.from({ length: 8 }, (_, i) => ({ id: `saut-${i + 1}`, number: i + 1, object: "span" })),
});

export function load() {
  const raw = localStorage.getItem(KEY);
  // Une donnée illisible lève une erreur : ne jamais l'écraser.
  if (raw) return JSON.parse(raw);
  const data = first();
  save(data);
  return data;
}

export function save(data) {
  localStorage.setItem(KEY, JSON.stringify(data));
}
