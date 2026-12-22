# Direction artistique : « pâte à modeler »

La même que Petits Malins. Le guide complet (matière, lumière, classes `.relief`, `.creux`, `.plateau`, `.plaque`, états) est dans
le dépôt educative-app : `docs/specs/DIRECTION-ARTISTIQUE.md`. Ici, les classes vivent dans `src/styles/relief.css`.

- **Les dessins en relief se fabriquent là-bas** (`art/icones/tout.sh`, à partir de SVG à plat), puis se copient ici :
  `public/emoji/*.webp`, `src/socle/ui/icons/relief/*.webp`, `src/games/reading/art/*.webp`.
- **Nouvel émoji** : l'ajouter à `scripts/fetch-emoji.mjs` d'educative-app, y lancer le script puis `art/icones/tout.sh`, copier le `.webp`.
- Propres à cette app et habillés ici : portes de difficulté (`PresetPreview`), pause de révision, démonstration du premier lancement.
- **Fêtes de fin de niveau** (`src/games/reading/celebration`) : les scènes SVG de `scenes/` restent la source (dessin et animation).
  `sh art/fetes/tout.sh <educative-app>` les met en relief : chaque morceau rigide devient une image, le squelette animé ne change pas
  (`relief/*.svg.txt` + `*.webp`). Décors et feuillages 3D : `relief/decor-*.webp`, rendus par `art/carte/fetes.py` d'educative-app.
  Après toute retouche d'une scène, relancer le script, sinon l'app continue d'afficher l'ancienne version.
