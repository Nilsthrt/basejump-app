// Les menus de l'accueil, de haut en bas. Leur contenu reste à définir avec Nils.
export const sections = [
  { id: "sauts", title: "Sauts", hint: "Le carnet", empty: "Aucun saut pour l'instant." },
  { id: "spots", title: "Spots", hint: "D'où l'on saute", empty: "Aucun spot pour l'instant." },
  { id: "materiel", title: "Matériel", hint: "Ce que l'on porte", empty: "Aucun matériel pour l'instant." },
];

// Les quatre lettres du titre : un saut appartient toujours à l'une d'elles.
export const objects = [
  { id: "building", letter: "B", title: "Building", empty: "Aucun saut pour l'instant." },
  { id: "antenna", letter: "A", title: "Antenna", empty: "Aucun saut pour l'instant." },
  { id: "span", letter: "S", title: "Span", empty: "Aucun saut pour l'instant." },
  { id: "earth", letter: "E", title: "Earth", empty: "Aucun saut pour l'instant." },
];

// « Autre » n'est plus proposé : gardé seulement pour lire un ancien saut noté ainsi.
export const kinds = [...objects, { id: "autre", letter: "Autre", title: "Autre" }];
