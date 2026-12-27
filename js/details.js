// Fiches précises, rangées par nom de spot (voir js/spots.js).
// exits : name, wall = paroi en mètres (avant le premier relief), time = secondes de chute, land = mètres jusqu'au posé, warn = alerte.
// Un départ peut avoir ses propres dangers, règles, montée (walk), départ (start) et posé (landing).
// from et url : la source, affichée en petit ; sans url, celle de js/spots.js.
// On n'écrit que ce qu'une source donne ; un champ absent s'affiche « Non renseigné ».
const SBA = "Swiss BASE Association, décembre 2026";
const TOPO = "BASE Topo, décembre 2026";
const HELI = "Hélicoptères : ne sauter que si l'air est libre.";
const AIR = "Hélicoptères et parapentes : ne sauter que si l'air est libre.";
const APP = "Autorisation avant chaque saut : app baseapp.ch. En panne, Air-Glaciers : +41 33 8 560 560.";
const GUIDE = "Longue et difficile, en haute montagne. Guide fortement recommandé.";
const NOSE = { dangers: [AIR], rules: [APP, "Ne pas voler ni ouvrir au-dessus des maisons.", "Pas de saut de nuit, ni au-dessus du stand les jours de tir."] };
const MURREN = { dangers: [AIR], rules: ["Aucun saut de 8 h 30 à 14 h, du 1er mars au 31 octobre."] };

export const details = {
  "Lauterbrunnen": {
    exits: [
      { name: "Nose 1", wall: 390, time: 11, land: 455, ...NOSE },
      { name: "Nose 2", wall: 330, time: 10, land: 475, ...NOSE },
      { name: "Nose 3", wall: 280, time: 9, land: 510, ...NOSE },
      { name: "Nose 3.5", wall: 75, time: 4, land: 525, ...NOSE },
      { name: "High Nose", wall: 190, time: 7, land: 585, warn: "Saut lisse déconseillé par l'association.", ...NOSE },
      { name: "Yellow Ocean", wall: 350, time: 10, land: 425, start: "En surplomb jusqu'au pied de la paroi.", dangers: [HELI], rules: [APP] },
      { name: "La Mousse", wall: 230, time: 7.5, land: 530, dangers: [HELI], rules: [APP] },
      { name: "Dumpster", wall: 280, time: 9, land: 530, dangers: ["Des parapentes passent sous le départ pour prendre les thermiques."], rules: [APP] },
      { name: "High Ultimate", wall: 330, time: 10, land: 720, warn: "Extrêmement dangereux : relief 15 m sous le départ, nombreux impacts, souvent mortels.", ...MURREN },
      { name: "Low Ultimate", wall: 330, time: 10, land: 700, ...MURREN },
      { name: "Flower Box", wall: 330, time: 10, land: 625, start: "Descente en rappel sur une vire herbeuse, glissante quand c'est humide.", ...MURREN },
      { name: "Perkele", wall: 280, time: 9, land: 625, ...MURREN },
      { name: "Via Ferrata", wall: 280, time: 9, land: 610, start: "Extrêmement glissant en conditions d'hiver.", ...MURREN },
      { name: "Gimmelwald", wall: 190, time: 7, land: 310, landing: "Ne pas se poser sur le camping.", dangers: [HELI] },
    ],
    landing: "Dans les champs prévus seulement.",
    rules: ["Carte de posé annuelle, 40 CHF.", "Fermés : Staubbach, High La Mousse, Black Line, Salamander."],
    from: SBA,
  },
  "Jungfrau": {
    url: "https://www.swissbaseassociation.org/melchstuhl",
    exits: [{ name: "Melchstuhl", wall: 190, time: 7, land: 1354 }],
    dangers: ["Haute montagne.", "La ligne de proximité en wingsuit traverse une zone de vol des parapentes."],
    start: "Départ à 2 310 m d'altitude. Sauter avant 14 h.",
    landing: "Stechelberg.",
    rules: ["Appeler Air-Glaciers avant de sauter : +41 33 8 560 560."],
    from: SBA,
  },
  "Eiger": {
    exits: [
      { name: "Mushroom", wall: 440, time: 12, land: 1620, walk: "Marche exigeante.", start: "Départ à 3 220 m d'altitude.", landing: "Alpiglen.", dangers: ["Pluie verglaçante : redescendre à pied devient très dangereux."] },
      { name: "High Eiger", wall: 190, time: 7, land: 2660, walk: GUIDE, start: "Départ à 3 700 m d'altitude.", landing: "Grindelwald.", dangers: ["La météo pèse encore plus qu'au Mushroom."] },
      { name: "Eiger South", wall: 190, time: 7, land: 2870, walk: GUIDE, start: "Départ à 3 810 m d'altitude.", landing: "Grindelwald.", dangers: [HELI], rules: ["Appeler BEO Helicopter avant de sauter : +41 33 855 14 14."] },
    ],
    dangers: ["Haute montagne : la météo tourne très vite."],
    from: SBA,
  },
  "Bussalp": {
    url: "https://www.swissbaseassociation.org/bussalp",
    exits: [{ name: "Bussalp", wall: 140, time: 5.5, land: 1300 }],
    dangers: ["Câble du côté droit en vol."],
    walk: "Bus 126 depuis Grindelwald. La route est privée : ne pas monter en voiture.", start: "Départ à 2 200 m d'altitude.",
    landing: "Choisir son champ avant, avec la photo et la vidéo de l'association.",
    from: SBA,
  },
  "Meiringen": {
    url: "https://www.swissbaseassociation.org/meiringen",
    exits: [{ name: "Meiringen", wall: 230, time: 7.5, land: 530, warn: "Espace aérien militaire : sauter seulement s'il est inactif ou avec l'accord de la tour." }],
    dangers: ["Vent parfois très fort, surtout par foehn."],
    rules: ["Savoir si l'espace est actif : +41 800 496 347.", "Demander l'accord de la tour : +41 58 461 67 06.", "Sauter sans accord : plus de 100 000 CHF d'amende possible."],
    from: SBA,
  },
  "Walenstadt": {
    exits: [
      { name: "Sputnik", wall: 225, time: 7.5, land: 1595, start: "Départ à 2 170 m d'altitude.", rules: ["Ne pas voler la Barn Line, à cause du bétail.", "Ne pas voler le Crack de 12 h à 16 h."] },
      { name: "High Trench", wall: 145, time: 6, land: 1560, start: "Départ à 2 110 m d'altitude.", warn: "Relief 16 m sous le départ. Deux accidents mortels cités par l'association, prudence si c'est mouillé.", dangers: ["Un câble peut traverser l'entrée du couloir.", "Sauteurs venant des autres départs."] },
      { name: "Fatal Attraction", wall: 140, time: 5.5, land: 1605, start: "Départ à 2 130 m d'altitude.", dangers: ["Ne quitter le couloir qu'une fois en plein vol."] },
    ],
    dangers: ["Parapentes."],
    landing: "Uniquement le grand champ sous le Crack.",
    rules: ["Ne pas survoler la ville.", "Carte de posé annuelle, 40 CHF."],
    from: SBA,
  },
  "Scex Rouge": {
    url: "https://www.swissbaseassociation.org/scexrouge",
    exits: [{ name: "Scex Rouge", wall: 190, time: 7, land: 1600 }],
    dangers: ["Un câble traverse la zone de posé.", "Parapentes, dont certains invisibles depuis le départ. Ne pas les frôler."],
    walk: "En cabine. Billet simple 60 CHF, journée 85 CHF, saison 300 CHF.", start: "Départ à 2 850 m d'altitude. Pas de petite combinaison.",
    landing: "Dans le champ marqué par une manche à air.",
    rules: ["Taxe de posé : 5 CHF par jour, par TWINT."],
    from: SBA,
  },
  "Gitschen": {
    url: "https://www.swissbaseassociation.org/gitschen",
    exits: [{ name: "Gitschen", wall: 140, time: 5.5, land: 2015 }],
    dangers: ["Ne pas sauter par foehn.", "Câbles."],
    start: "Départ à 2 460 m d'altitude.",
    rules: ["Du 1er juin au 30 septembre : passer la zone marquée à plus de 100 m de hauteur."],
    from: SBA,
  },
  "Titlis": {
    url: "https://www.swissbaseassociation.org/titlis",
    exits: [{ name: "Titlis", wall: 195, time: 7, land: 1730 }],
    dangers: ["Câbles et parapentes.", "Autres sauteurs, surtout ceux qui partent de Fürenalp."],
    walk: "En cabine, billet simple 69 CHF, à prendre au guichet.", start: "Départ à 2 900 m d'altitude.",
    landing: "Pas sur le golf. Ne pas raser le refuge.",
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
