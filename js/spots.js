// Spots cités publiquement par des associations, des topos ou la presse.
// La position désigne le site (sommet, pont, tour), jamais le point de saut exact : elle est approchée.
// status : "open" pratique admise ; "event" accès encadré, permis ou évènement ; "ask" à vérifier sur place ; "no" interdit.
// Ligne : nom, pays, type, latitude, longitude, hauteur en mètres (0 si non sourcée), statut, note, source.
const SBA = "https://www.swissbaseassociation.org/exits";
const TOPO = "https://www.base-jump.org/topo/";
const NO = TOPO + "Cat%C3%A9gorie:Spot_Interdit";
const HARD = TOPO + "Cat%C3%A9gorie:Acc%C3%A8s_Difficile";
const CH = TOPO + "index.php?title=Cat%C3%A9gorie%3ASuisse";
const IT = TOPO + "Cat%C3%A9gorie:Italie";
const NOR = TOPO + "index.php?title=Cat%C3%A9gorie%3ANorv%C3%A8ge";
const ES = TOPO + "index.php?title=Cat%C3%A9gorie%3AEspagne";

const rows = [
  // Suisse
  ["Lauterbrunnen", "Suisse", "E", 46.560, 7.902, 0, "open", "Carte de posé et annonce de chaque saut obligatoires. Exits : High Nose, Nose 1 à 3.5, High et Low Ultimate, Yellow Ocean, La Mousse, Via Ferrata, Gimmelwald, Dumpster, Flowerbox, Perkele. Fermés : Staubbach, High La Mousse, Black Line, Salamander.", SBA],
  ["Eiger", "Suisse", "E", 46.578, 8.005, 0, "open", "Exits High Eiger, Eiger South et Mushroom.", SBA],
  ["Walenstadt", "Suisse", "E", 47.147, 9.307, 0, "open", "Exits Sputnik, High Trench et Fatal Attraction. Lire la fiche de l'association avant d'y aller.", SBA],
  ["Meiringen", "Suisse", "E", 46.727, 8.187, 0, "ask", "", SBA],
  ["Bussalp", "Suisse", "E", 46.655, 8.005, 0, "ask", "", SBA],
  ["Titlis", "Suisse", "E", 46.772, 8.437, 0, "ask", "", SBA],
  ["Gitschen", "Suisse", "E", 46.870, 8.570, 0, "ask", "", SBA],
  ["Scex Rouge", "Suisse", "E", 46.327, 7.205, 0, "ask", "Exit Géraldine Fasnacht.", SBA],
  ["Jungfrau", "Suisse", "E", 46.537, 7.963, 0, "ask", "", CH],
  ["Cervin", "Suisse", "E", 45.976, 7.659, 0, "ask", "Haute montagne.", CH],
  ["Stockhorn", "Suisse", "E", 46.694, 7.537, 0, "ask", "", CH],
  ["Creux du Van", "Suisse", "E", 46.932, 6.725, 0, "no", "Classé interdit par le topo français.", NO],
  // France
  ["Aiguille du Midi", "France", "E", 45.879, 6.887, 0, "no", "Le « Pas dans le vide » est classé interdit.", NO],
  ["Brévent", "France", "E", 45.934, 6.838, 0, "no", "", NO],
  ["Les Fiz", "France", "E", 45.985, 6.700, 0, "ask", "Berceau du saut de falaise en France, de 280 à 1 500 m. Plusieurs exits du secteur sont interdits.", TOPO + "index.php?title=Cat%C3%A9gorie:Les_Fiz_et_le_Fer_%C3%A0_Cheval"],
  ["Pic de Tenneverge", "France", "E", 46.093, 6.877, 0, "no", "", NO],
  ["Aiguille Verte", "France", "E", 45.935, 6.970, 0, "ask", "Haute montagne, accès difficile.", HARD],
  ["Dent du Géant", "France", "E", 45.862, 6.952, 0, "ask", "Haute montagne, accès difficile.", HARD],
  ["Mont Pelvoux", "France", "E", 44.898, 6.396, 0, "ask", "Haute montagne, accès difficile.", HARD],
  ["Ailefroide", "France", "E", 44.885, 6.360, 0, "ask", "Haute montagne, accès difficile.", HARD],
  ["La Meije", "France", "E", 45.005, 6.309, 0, "ask", "Haute montagne, accès difficile.", HARD],
  ["Dent de Crolles", "France", "E", 45.308, 5.855, 0, "ask", "", "https://www.sportevasion.net/sports-activites/sports-extremes/base-jump-ultime-frisson-de-la-chute-libre-extreme/"],
  ["Mont Aiguille", "France", "E", 44.842, 5.552, 0, "no", "", NO],
  ["Grand Veymont", "France", "E", 44.870, 5.526, 0, "no", "", NO],
  ["Falaise des Dauphins", "France", "E", 44.680, 6.250, 80, "ask", "Champsaur.", TOPO + "Falaise_des_Dauphins"],
  ["Gorges du Verdon", "France", "E", 43.750, 6.370, 0, "ask", "", "https://www.sportevasion.net/sports-activites/sports-extremes/base-jump-ultime-frisson-de-la-chute-libre-extreme/"],
  ["Falaise du Boffi", "France", "E", 44.080, 3.130, 75, "ask", "Exit Paradis Ultime, près de Millau.", TOPO + "index.php?title=Paradis_Ultime"],
  ["Viaduc de Millau", "France", "S", 44.078, 3.023, 270, "no", "", "https://thefoxclick.com/the-ultimate-base-jumping-locations-cheatsheet-world-class-exits-for-every-experience-level/"],
  ["Falaises de l'Escalette", "France", "E", 43.800, 3.350, 55, "ask", "Exit Radar des Tunnels, au-dessus de l'autoroute.", TOPO + "Radar_des_Tunnels"],
  ["L'Hortus", "France", "E", 43.800, 3.840, 0, "no", "", NO],
  ["Vallon-Pont-d'Arc", "France", "E", 44.382, 4.416, 0, "no", "", NO],
  ["Cirque de Gavarnie", "France", "E", 42.695, -0.010, 0, "no", "Cascade de Gavarnie et Marboré.", NO],
  ["Vignemale", "France", "E", 42.774, -0.147, 0, "no", "", NO],
  ["Étretat", "France", "E", 49.707, 0.194, 0, "no", "La Manneporte.", NO],
  // Italie
  ["Monte Brento", "Italie", "E", 45.987, 10.913, 1000, "open", "Un des exits les plus sautés au monde, Becco dell'Aquila et Happy Birthday. Navette et inscription gérées sur place.", "https://gardatrentino.it/en/info/brento-base-transfer_33535"],
  ["Corno Medale", "Italie", "E", 45.868, 9.405, 0, "ask", "", IT],
  ["Monte Altissimo", "Italie", "E", 44.050, 10.230, 0, "ask", "", IT],
  ["Val di San Lucano", "Italie", "E", 46.300, 11.950, 0, "ask", "Dolomites.", IT],
  ["Cala Mariolu", "Italie", "E", 40.125, 9.675, 0, "ask", "Sardaigne.", IT],
  // Espagne
  ["Riglos", "Espagne", "E", 42.348, -0.727, 0, "no", "Les Mallos sont classés interdits.", NO],
  ["Tozal del Mallo", "Espagne", "E", 42.661, -0.068, 0, "no", "Ordesa.", NO],
  ["Montserrat", "Espagne", "E", 41.605, 1.811, 0, "ask", "Cavall Bernat et Sant Jeroni.", ES],
  ["Penyal d'Ifac", "Espagne", "E", 38.634, 0.077, 0, "ask", "", ES],
  ["Peña Telera", "Espagne", "E", 42.646, -0.400, 0, "ask", "", ES],
  ["Montrebei", "Espagne", "E", 42.080, 0.690, 0, "ask", "", ES],
  // Slovénie, Allemagne
  ["Mangart", "Slovénie", "E", 46.440, 13.654, 0, "no", "", NO],
  ["Jalovec", "Slovénie", "E", 46.421, 13.680, 0, "no", "", NO],
  ["Krn", "Slovénie", "E", 46.266, 13.658, 0, "no", "", NO],
  ["Debela peč", "Slovénie", "E", 46.388, 13.998, 0, "no", "", NO],
  ["Schaufelsen", "Allemagne", "E", 48.095, 9.025, 0, "no", "", NO],
  // Norvège
  ["Kjerag", "Norvège", "E", 59.034, 6.593, 984, "event", "Inscription et contrôle auprès du club de Stavanger, à Lysebotn.", "https://www.visitnorway.com/listings/sbk-base-in-lysebotn/501781/"],
  ["Trollveggen", "Norvège", "E", 62.485, 7.727, 0, "no", "Interdit depuis 1986.", "https://www.alpine-rescue.org/system/production/article/documents/file/001/890/515b678c9c58a46ed585e2d2e58a4bbc27074a6aa65b21d82165a96f3ea0ac7c/20171019-1400-Basejumping-Norway.pdf"],
  ["Loen, Hoven", "Norvège", "E", 61.876, 6.860, 0, "event", "Règles et zone de posé fixées par le téléphérique.", "https://en.loenskylift.no/airsports"],
  ["Gudvangen", "Norvège", "E", 60.878, 6.842, 0, "ask", "Site de l'Ekstremsportveko.", "https://www.newsinenglish.no/2014/01/13/mayor-seeks-base-jumping-ban/"],
  ["Innfjorden", "Norvège", "E", 62.500, 7.550, 0, "event", "A accueilli la World BASE Race.", "https://www.nerverush.com/base-jumping-locations-plan-jump/"],
  ["Romsdalshornet", "Norvège", "E", 62.490, 7.801, 0, "ask", "", NOR],
  ["Bispen", "Norvège", "E", 62.447, 7.660, 0, "ask", "", NOR],
  ["Slogen", "Norvège", "E", 62.207, 6.633, 0, "ask", "", NOR],
  ["Hornelen", "Norvège", "E", 61.855, 5.250, 0, "ask", "", NOR],
  ["Stetinden", "Norvège", "E", 68.164, 16.592, 0, "ask", "", NOR],
  // Amériques
  ["Perrine Bridge", "États-Unis", "S", 42.601, -114.454, 148, "open", "Twin Falls, Idaho. Autorisé toute l'année, sans permis.", "https://www.nerverush.com/base-jumping-locations-plan-jump/"],
  ["New River Gorge Bridge", "États-Unis", "S", 38.069, -81.083, 267, "event", "Un seul jour par an : le Bridge Day, troisième samedi d'octobre.", "https://www.nps.gov/neri/planyourvisit/bridgeday.htm"],
  ["Royal Gorge Bridge", "États-Unis", "S", 38.462, -105.325, 291, "event", "Seulement lors d'évènements passés, à voir avec le pont.", "https://www.nerverush.com/base-jumping-locations-plan-jump/"],
  ["Tombstone, Moab", "États-Unis", "E", 38.530, -109.600, 150, "open", "Terres publiques du BLM. Ne jamais se poser sur les routes.", "https://moab.baseaccess.org/guidelines"],
  ["Mineral Canyon, Moab", "États-Unis", "E", 38.525, -109.990, 120, "open", "Terres publiques du BLM, autour de Mineral Bottom.", "https://moab.baseaccess.org/guidelines"],
  ["El Capitan", "États-Unis", "E", 37.734, -119.638, 0, "no", "Là où tout a commencé en 1978. Interdit, comme dans tous les parcs nationaux américains.", "https://www.nationalparkstraveler.org/node/28573"],
  ["Mont Thor", "Canada", "E", 66.533, -65.317, 0, "ask", "Île de Baffin, expédition.", "https://www.explore.com/content/world-s-most-insane-base-jumping-destinations"],
  ["Sótano de las Golondrinas", "Mexique", "E", 21.600, -99.099, 0, "ask", "Gouffre. A accueilli des évènements.", "https://www.basejumpingdisplays.com/"],
  ["Salto Ángel", "Venezuela", "E", 5.968, -62.536, 975, "event", "Permis nécessaire.", "https://www.nerverush.com/base-jumping-locations-plan-jump/"],
  // Asie, Moyen-Orient, Afrique, Russie
  ["Pont de Balinghe", "Chine", "S", 25.960, 105.630, 370, "event", "Compétition sur invitation.", "https://english.news.cn/20261024/339ec98c9d344f2d8cfd4b4211f03453/c.html"],
  ["Pont du canyon de Huajiang", "Chine", "S", 25.700, 105.700, 0, "event", "Le plus haut pont du monde. Rencontre sur invitation en octobre 2026.", "https://english.news.cn/20261024/339ec98c9d344f2d8cfd4b4211f03453/c.html"],
  ["Pont d'Aizhai", "Chine", "S", 28.331, 109.598, 0, "event", "A accueilli des évènements.", "https://www.basejumpingdisplays.com/"],
  ["Mont Tianmen", "Chine", "E", 29.050, 110.480, 0, "event", "Courses de wingsuit sur invitation.", "https://www.kuhl.com/borninthemountains/far-out-in-the-far-east"],
  ["KL Tower", "Malaisie", "A", 3.153, 101.704, 0, "event", "Rencontre internationale annuelle, 55 sauteurs en 2026.", "https://www.dailymotion.com/video/xbh3vl2"],
  ["Wisma Sanyan, Sibu", "Malaisie", "B", 2.288, 111.831, 0, "event", "Rencontre organisée par la ville.", "https://en.wikipedia.org/wiki/Wisma_Sanyan"],
  ["Batu Caves", "Malaisie", "E", 3.240, 101.684, 0, "event", "A accueilli des évènements, à Gua Damai.", "https://www.basejumpingdisplays.com/"],
  ["Burj Khalifa", "Émirats arabes unis", "B", 25.197, 55.274, 828, "event", "Sur autorisation exceptionnelle seulement.", "https://www.explore.com/adventure/world-s-most-insane-base-jumping-destinations/"],
  ["Pont Akashi Kaikyō", "Japon", "S", 34.617, 135.022, 297, "no", "", "https://thefoxclick.com/the-ultimate-base-jumping-locations-cheatsheet-world-class-exits-for-every-experience-level/"],
  ["Tour Ostankino", "Russie", "A", 55.820, 37.612, 0, "event", "A accueilli un évènement en 2004.", "https://www.basejumpingdisplays.com/"],
  ["Table Mountain", "Afrique du Sud", "E", -33.958, 18.403, 0, "no", "Strictement interdit par le parc national, qui l'a rappelé en 2026.", "https://www.sanparks.org/news/south-african-national-parks-is-saddened-by-the-demise-of-a-base-jumper-in-table-mountain-national-park"],
];

export const spots = rows.map(([name, country, letter, lat, lon, height, status, note, source]) =>
  ({ name, country, letter, lat, lon, height, status, note, source }));

export const statuses = {
  open: "Pratique admise",
  event: "Encadré ou sur évènement",
  ask: "Statut à vérifier",
  no: "Interdit",
};
