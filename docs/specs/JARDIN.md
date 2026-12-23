# Spec — Le jardin (hub)

Décision du PM (22/12/2026) : le hub n'est plus une grille de cases, c'est un lieu qui garde la trace de ce que l'enfant a fait.
Remplace les tuiles de [HUB.md](HUB.md) §2.1 ; le reste de HUB.md tient. Même jardin que Petits Malins.

- **La cabane et son grand livre** mènent à l'aventure de lecture (la carte). Le **panneau**, au départ du chemin, y mène aussi.
- **Mini-jeux**, toujours à la même place : labyrinthe de haies, chevalet (coloriage), robot, feuille pendue à un fil (dessin libre),
  nappe et cartes (memory), trois lapins (ranger). Un jeu masqué par le parent laisse un buisson ou des fleurs.
- **Potager** : une fleur par niveau de lecture gagné. Niveau en cours : une pousse, puis un bouton dès qu'il a été essayé. Une plante
  qui a grandi depuis la dernière visite pousse à l'arrivée, avec un tintement. Il a 40 trous pour 104 niveaux : une fois plein, il
  avance d'un rang de 10 (`bedStart`), donc il montre toujours au moins 30 fleurs. Le toucher ouvre la vue des jardins, comme l'arche.
- **Arche fleurie**, au bout du chemin : l'entrée des quatre jardins. Fabriquée ici (`art/jardin/arche.py`), même mise en garde que la
  feuille du dessin libre.
- **Chevalet** : le dernier coloriage terminé.
- **Fil à linge** : le dernier dessin libre, cadré sur ce qui est dessiné ; un exemple s'il n'y en a aucun.
- Règles : aucun texte ; chaque objet fait au moins 72 px et tient à l'écran en 360 × 640 ; un seul objet bouge à la fois, rien en
  mouvement réduit ; le hub n'écrit rien en base (ce que l'enfant a vu est en `localStorage`, `jardin-vu:<profil>`).
- **Images** : fabriquées dans educative-app (`art/carte/jardin.py`, voir son JARDIN.md §4), puis copiées dans
  `src/screens/hub/jardin/`. Exception : la feuille du dessin libre, propre à cette app, est modelée ici
  (`art/jardin/dessin.py`). Recopier `jardin.json` depuis educative-app efface sa place : relancer ce script après.

## Les quatre jardins (`src/screens/garden/`)

Décisions du PM (23/12/2026) : ce qui motive l'enfant, c'est de retourner voir son jardin et de le montrer. Un chemin y mène depuis le
hub, et une vue d'ensemble montre les quatre jardins d'un coup. Le potager reste au hub : elle y voit ses fleurs sans rien toucher.

- **La vue** (`#/garden`, `GardenView.tsx`) : un seul écran, sans défilement. Le chemin monte de la forêt aux nuages et longe un jardin
  par monde de la carte, 26 trous chacun, avec les vraies fleurs en miniature. Son avatar se tient devant le jardin où pousse la
  prochaine, qui luit. Un jardin pas encore ouvert est dans la brume (son décor reste visible) ; touché, la brume frémit, sans son.
- **Un jardin** (`#/garden/0` à `3`, `GardenScreen.tsx`) : ses fleurs de près. Chacune porte l'étiquette de son niveau (le dessin de la
  carte) et, touchée, **dit ce qu'elle a appris** : la lettre et un mot, deux mots qui finissent pareil, une syllabe… avec l'image en
  grand. Un autre mot à chaque toucher (`flower-talk.ts`). Ni question, ni bonne réponse, ni récompense : c'est une promenade.
- **La pousse** du niveau en cours luit ; touchée, elle fait un petit bond sans rien dire, et on reste au jardin (décision du PM,
  23/12/2026 : le jardin ne renvoie pas vers un niveau). La flèche ramène à la vue, la maison au hub.
- **Jamais** de fleur qui fane, de jour manqué ni de compteur : rien ici ne fait revenir par peur de perdre.
- Rien n'est écrit en base ; le temps passé compte avec celui du hub.
- **Images** : `art/jardin/parcelles.py` (Blender, outils d'educative-app), environ 6 min pour tout refaire. La place des trous est
  écrite deux fois : dans ce script, et dans `parcels.ts` et `view.ts`.
