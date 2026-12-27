// Fiches précises, rangées par nom de spot (voir js/spots.js).
// exits : name, wall = paroi en mètres (avant le premier relief), time = secondes de chute, land = mètres jusqu'au posé, warn = danger propre à ce départ.
// from et url : la source, affichée en petit ; sans url, celle de js/spots.js.
// On n'écrit que ce qu'une source donne ; un champ absent s'affiche « Non renseigné ».
const SBA = "Swiss BASE Association, décembre 2026";
const TOPO = "BASE Topo, décembre 2026";
const VALLEY = ["Hélicoptères et parapentes dans la vallée : ne sauter que si l'air est libre."];

export const details = {
  "Lauterbrunnen": {
    exits: [
      { name: "Nose 1", wall: 390, time: 11, land: 455 },
      { name: "Yellow Ocean", wall: 350, time: 10, land: 425 },
      { name: "High Nose", wall: 190, time: 7, land: 585, warn: "Saut lisse déconseillé par l'association." },
      { name: "High Ultimate", wall: 330, time: 10, land: 720, warn: "Extrêmement dangereux : relief 15 m sous le départ, nombreux impacts, souvent mortels.", rule: "Aucun saut de 8 h 30 à 14 h, du 1er mars au 31 octobre." },
    ],
    dangers: VALLEY,
    landing: "Dans les champs prévus seulement, jamais au-dessus des maisons.",
    rules: ["Autorisation avant chaque saut dans l'app baseapp.ch. En panne : Air-Glaciers, +41 33 8 560 560.", "Carte de posé annuelle, 40 CHF.", "Pas de saut de nuit. Ne pas survoler le stand de tir les jours de tir.", "Fermés : Staubbach, High La Mousse, Black Line, Salamander."],
    from: SBA,
  },
  "Walenstadt": {
    exits: [{ name: "Sputnik", wall: 225, time: 7.5, land: 1595 }],
    dangers: ["Parapentes."],
    start: "Départ à 2 170 m d'altitude.",
    landing: "Uniquement le grand champ sous le Crack.",
    rules: ["Ne pas voler la Barn Line, à cause du bétail.", "Ne pas voler le Crack de 12 h à 16 h.", "Ne pas survoler la ville.", "Carte de posé annuelle, 40 CHF."],
    from: SBA,
  },
  "Eiger": {
    exits: [{ name: "Mushroom", wall: 440, time: 12, land: 1620 }],
    dangers: ["Haute montagne : la météo tourne très vite.", "Pluie verglaçante : redescendre à pied devient très dangereux."],
    walk: "Marche exigeante", start: "Départ à 3 220 m d'altitude.",
    landing: "Alpiglen.",
    from: SBA,
  },
  "Dent de Crolles": {
    url: "https://www.base-jump.org/topo/index.php?title=Dent_de_Crolles_(Impulsator)",
    exits: [{ name: "Impulsator", wall: 350, land: 1800 }],
    dangers: ["Grande vire environ 60 m sous le sommet.", "Parapentes nombreux, surtout de 11 h à 16 h.", "En lisse, la trajectoire se referme à gauche à hauteur d'ouverture.", "Réservé aux sauteurs expérimentés."],
    walk: "1 h", start: "Du sommet, sans matériel. Un point d'ancrage en place.",
    landing: "Facile, dans des champs.",
    rules: ["Zone sensible : espace protégé, survol non réglementé selon le topo."],
    from: TOPO,
  },
  "Cirque de Bournillon": {
    url: "https://www.base-jump.org/topo/index.php?title=Bournillon",
    exits: [{ name: "Bournillon", wall: 400, land: 700 }],
    dangers: ["Lignes électriques près du posé."],
    walk: "10 min", start: "Départ en courant. Terrain privé : les propriétaires acceptent les sauteurs qui respectent le lieu.",
    landing: "Champ à côté de la centrale, ou route fermée au pied.",
    rules: ["Zone sensible."],
    from: TOPO,
  },
  "Saint-Eynard": {
    url: "https://www.base-jump.org/topo/index.php?title=Saint_Eynard",
    exits: [{ name: "Saint-Eynard", wall: 145, land: 1000 }],
    dangers: ["Départ très bas en wingsuit : aucun droit à l'erreur, réservé aux confirmés.", "Forêt très plate juste après la paroi."],
    walk: "1 min", start: "Près du fort, où l'on se gare.",
    landing: "Plusieurs grands champs.",
    from: TOPO,
  },
  "Falaise des Dauphins": {
    exits: [{ name: "Falaise des Dauphins", wall: 80 }],
    dangers: ["Saut bas : ouverture assistée ou sans glisseur."],
    walk: "40 min", start: "Sur une dalle, à l'est de la falaise.",
    landing: "Évident, selon le topo.",
    from: TOPO,
  },
  "Falaise du Boffi": {
    exits: [{ name: "Paradis Ultime", wall: 75 }],
    dangers: ["Lignes électriques et téléphoniques, difficiles à voir en vol."],
    walk: "45 min, ou 20 min avec navette", start: "Au bord du plateau. Départ en surplomb.",
    landing: "Dans l'axe du saut. Pas dans les plantations de chênes truffiers.",
    rules: ["Interdit du 15 mars au 15 juin : nidification, secteur de la via ferrata.", "Zone sensible."],
    from: TOPO,
  },
  "Falaises de l'Escalette": {
    exits: [{ name: "Radar des Tunnels", wall: 55, land: 110 }],
    dangers: ["Le vol passe au-dessus de l'autoroute A75.", "Rocher friable par endroits.", "Saut bas : ouverture assistée."],
    walk: "25 min", start: "Falaise en surplomb.",
    landing: "Facile, dans un champ de l'autre côté de l'autoroute.",
    rules: ["Zone sensible."],
    from: TOPO,
  },
  "Monte Brento": {
    exits: [{ name: "Becco dell'Aquila", wall: 1000 }],
    dangers: ["Accidents mortels réguliers.", "Météo : les locaux conseillent de redescendre à pied au moindre doute."],
    walk: "Navette toute l'année, de 5 h à 18 h", start: "Paroi en surplomb sur les 400 premiers mètres.",
    landing: "Grande zone de posé.",
    rules: ["Inscription avant de monter. La navette peut refuser un sauteur jugé dangereux."],
    from: "Garda Trentino, AFP et L'Adige, décembre 2026",
  },
  "Perrine Bridge": {
    url: "https://visitsouthidaho.com/adventure/base-jumping/",
    exits: [{ name: "Perrine Bridge", wall: 148, land: 148 }],
    dangers: ["Environ 3 s de chute avant d'ouvrir : très peu de marge."],
    walk: "Parking au bout sud du pont", start: "La plupart des sauts se font côté est.",
    landing: "Sur la berge de la Snake River.",
    rules: ["Autorisé toute l'année, sans permis."],
    from: "Visit Southern Idaho et presse, décembre 2026",
  },
  "Kjerag": {
    url: "https://theculturetrip.com/europe/norway/articles/adrenaline-junkies-jump-off-the-iconic-kjerag-norway",
    exits: [{ name: "Kjerag", wall: 984 }],
    dangers: ["Vent et vagues : le bateau peut ne pas sortir."],
    walk: "Bus du club depuis Lysebotn, puis marche", start: "Saison de juin à septembre. La route ferme en octobre ou novembre.",
    landing: "Rive étroite ou eau froide du fjord.",
    rules: ["Inscription au club SBK, à Lysebotn.", "Minimum 250 sauts d'avion et 15 sauts de BASE. En dessous, le club propose une journée de formation.", "Vérifier que le bateau de secours est en service."],
    from: "Visit Norway et Culture Trip, décembre 2026",
  },
};
