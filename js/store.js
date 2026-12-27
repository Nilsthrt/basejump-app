// Données gardées sur le téléphone. Le préfixe les sépare de celles de HÉRITAGE,
// servies depuis le même domaine github.io.
const KEY = "basejump:data";
const VERSION = 1;
const blank = () => ({ version: VERSION, spots: [], sauts: [], materiel: [] });

export function load() {
  const raw = localStorage.getItem(KEY);
  if (!raw) return blank();
  // Une donnée illisible lève une erreur : ne jamais l'écraser par du vide.
  return { ...blank(), ...JSON.parse(raw) };
}

export function save(data) {
  localStorage.setItem(KEY, JSON.stringify({ ...data, version: VERSION }));
}
