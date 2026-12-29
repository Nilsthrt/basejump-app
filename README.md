# BASE

Application BASE jump pour iPhone. Site statique, sans compilation, publié par GitHub Pages à chaque ajout sur `main`.

- `js/sections.js` : les menus de l'accueil et les quatre lettres B, A, S, E
- `js/scenes.js` : le décor de chaque lettre
- `js/store.js` : le carnet de sauts, gardé sur le téléphone
- `js/jumper.js` : le bonhomme en chute sur les pages des lettres
- `js/map.js` : la carte des spots ; fond dans `data/world.json` (Natural Earth, domaine public)
- `js/spots.js` : les spots, avec statut et source
- `js/saut.js` : la fiche d'un saut (grille du carnet), l'ajout, et la copie de sauvegarde
- `js/champs.js` : la saisie partagée (un champ, pas à pas, tout modifier)
- `js/materiel.js` : équipements, extracteurs, tenues, accessoires, et les sauts faits avec
- `js/dessins.js` et `js/trois.js` : la voile et le harnais, à plat puis en volume (WebGL 2, sans bibliothèque)
- `js/messpots.js` : les spots de Nils, avec les infos qui préremplissent un saut
- `js/communaute.js` : les spots partagés et leurs avis (version d'essai : exemples inventés, aucun serveur)
- `js/occasion.js` : le matériel d'occasion et son suivi déclaré (version d'essai : annonces inventées, aucun serveur)
- `js/curseurs.js` : le curseur des spots où Nils a sauté
- `js/sauvegarde.js` : copie automatique du carnet dans un dépôt GitHub privé
- `js/retour.js` : glisser vers la droite pour revenir en arrière
- `js/ouverture.js` : le lever du jour à l'ouverture de l'app
- `fonts/` : Carnet (tirée de Lora) pour les titres, DM Sans pour les textes, licences OFL
- `js/medias.js` : photos et vidéos d'un saut ou d'un spot, gardées sur le téléphone (IndexedDB)
- `js/detail.js` : carte détaillée de la France à l'Autriche (OpenStreetMap par OpenFreeMap, relief Terrain Tiles), dessinée aux couleurs de l'app
- `js/search.js` : les jumelles (recherche d'un saut)
- `js/app.js` : ouverture des menus et mises à jour
- `css/app.css` : apparence
- `sw.js` : fonctionnement sans réseau (changer le numéro à chaque mise en ligne)

Règle d'interface : écran fixe, aucun défilement vertical, sauf la liste des sauts sur les pages des lettres. Les menus s'ajoutent un par un avec Nils.
