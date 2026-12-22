# Direction artistique : « pâte à modeler »

La même que Petits Malins. Le guide complet (matière, lumière, classes `.relief`, `.creux`, `.plateau`, `.plaque`, états) est dans
le dépôt educative-app : `docs/specs/DIRECTION-ARTISTIQUE.md`. Ici, les classes vivent dans `src/styles/relief.css`.

- **Les dessins en relief se fabriquent là-bas** (`art/icones/tout.sh`, à partir de SVG à plat), puis se copient ici :
  `public/emoji/*.webp`, `src/socle/ui/icons/relief/*.webp`, `src/games/reading/art/*.webp`.
- **Nouvel émoji** : l'ajouter à `scripts/fetch-emoji.mjs` d'educative-app, y lancer le script puis `art/icones/tout.sh`, copier le `.webp`.
- Propres à cette app et habillés ici : portes de difficulté (`PresetPreview`), pause de révision, démonstration du premier lancement.
- **Fêtes de fin de niveau** (`src/games/reading/celebration`) : 12 petites histoires en 3D temps réel (three.js), trois animaux par monde.
  La lettre du niveau (ou une étoile) tombe du ciel, l'animal l'attrape et danse. Animaux sculptés et décors : atelier `art/fetes-3d`.
  Le nombre de poils et la finesse d'image s'adaptent au téléphone (mesurés avant le lever de rideau, puis en cours de route) ;
  sans 3D matérielle, une fête simple (décor et lettre) prend le relais ; mouvement réduit = pose finale fixe.
