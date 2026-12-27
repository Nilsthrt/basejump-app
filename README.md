# BASE

Application BASE jump pour iPhone. Site statique, sans compilation, publié par GitHub Pages à chaque ajout sur `main`.

- `js/sections.js` : les rubriques
- `js/app.js` : écrans et navigation
- `js/store.js` : données gardées sur le téléphone
- `css/app.css` : apparence
- `sw.js` : fonctionnement sans réseau (changer le numéro à chaque mise en ligne)

Règle d'interface : aucun défilement vertical. Chaque écran tient dans la hauteur du téléphone ; on navigue en touchant ou en glissant à gauche/droite. Un contenu trop long se découpe en écrans.
