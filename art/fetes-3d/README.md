# Fêtes de fin de niveau en 3D : l'atelier

Le code joué par l'app est dans `src/games/reading/celebration/` : `scene3d/` (moteur, animaux, une histoire par fichier),
`corps/*.json` (animaux sculptés) et `decor/*.webp` (décors). Ici : ce qui fabrique ces fichiers.

- `sculpt.py` : sculpture en volumes fondus (maillage, couleurs, ombres propres, os, pelage). `lapin.py` et `betes.py [nom…]` écrivent `<animal>.json`.
- `decor.py <monde> [--devant]` : décors rendus avec Blender (`bpy`), avec les objets de `art/carte` d'educative-app ; `pose_decor.py <monde>`
  ajoute la lumière et écrit les `.webp`. `plein.sh <mondes…>` enchaîne le tout.
- `lettres.py` : contours des capitales (Fredoka) pour les lettres en volume.
- `sc.sh`, `photos.sh`, `vue.mjs` : planches-contact d'une scène. `revue.mjs` : page de revue des 12 fêtes.

Pour travailler, réunir dans un même dossier ces scripts, `scene3d/` sous le nom `src/`, et le contenu de `corps/` et `decor/`,
puis `npm install`. Chaque image d'une scène ne dépend que de l'instant `t` : une photo à `t` est toujours la même.
