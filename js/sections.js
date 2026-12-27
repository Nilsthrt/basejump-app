// Les menus de l'accueil, de haut en bas. Leur contenu reste à définir avec Nils.
export const sections = [
  { id: "sauts", title: "Sauts", hint: "Le carnet", empty: "Aucun saut pour l'instant." },
  { id: "spots", title: "Spots", hint: "D'où l'on saute", empty: "Aucun spot pour l'instant." },
  { id: "materiel", title: "Matériel", hint: "Ce que l'on porte", empty: "Aucun matériel pour l'instant." },
];

// Les quatre lettres du titre : un saut appartient toujours à l'une d'elles.
export const objects = [
  { id: "building", letter: "B", word: "Building", title: "Immeubles", empty: "Aucun saut depuis un immeuble pour l'instant." },
  { id: "antenna", letter: "A", word: "Antenna", title: "Antennes", empty: "Aucun saut depuis une antenne pour l'instant." },
  { id: "span", letter: "S", word: "Span", title: "Ponts", empty: "Aucun saut depuis un pont pour l'instant." },
  { id: "earth", letter: "E", word: "Earth", title: "Falaises", empty: "Aucun saut depuis une falaise pour l'instant." },
];
