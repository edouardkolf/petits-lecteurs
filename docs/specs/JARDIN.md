# Spec — Le jardin (hub)

Décision du PM (22/12/2026) : le hub n'est plus une grille de cases, c'est un lieu qui garde la trace de ce que l'enfant a fait.
Remplace les tuiles de [HUB.md](HUB.md) §2.1 ; le reste de HUB.md tient. Même jardin que Petits Malins.

- **La cabane et son grand livre** mènent à l'aventure de lecture (la carte). Le **panneau**, au départ du chemin, y mène aussi.
- **Mini-jeux**, toujours à la même place : labyrinthe de haies, chevalet (coloriage), robot, feuille pendue à un fil (dessin libre),
  nappe et cartes (memory), trois lapins (ranger). Un jeu masqué par le parent laisse un buisson ou des fleurs.
- **Potager** : une fleur par niveau de lecture gagné. Niveau en cours : une pousse, puis un bouton dès qu'il a été essayé. Une plante
  qui a grandi depuis la dernière visite pousse à l'arrivée, avec un tintement. Il a 40 trous pour 104 niveaux : une fois plein, il
  avance d'un rang de 10 (`bedStart`), donc il montre toujours au moins 30 fleurs. Le toucher ouvre le **grand jardin**.
- **Chevalet** : le dernier coloriage terminé.
- **Fil à linge** : le dernier dessin libre, cadré sur ce qui est dessiné ; un exemple s'il n'y en a aucun.
- Règles : aucun texte ; chaque objet fait au moins 72 px et tient à l'écran en 360 × 640 ; un seul objet bouge à la fois, rien en
  mouvement réduit ; le hub n'écrit rien en base (ce que l'enfant a vu est en `localStorage`, `jardin-vu:<profil>`).
- **Images** : fabriquées dans educative-app (`art/carte/jardin.py`, voir son JARDIN.md §4), puis copiées dans
  `src/screens/hub/jardin/`. Exception : la feuille du dessin libre, propre à cette app, est modelée ici
  (`art/jardin/dessin.py`). Recopier `jardin.json` depuis educative-app efface sa place : relancer ce script après.

## Le grand jardin (`#/garden`, `src/screens/garden/`)

Décision du PM (23/12/2026) : ce qui motive l'enfant, c'est de retourner voir son jardin et de le montrer. Toutes ses fleurs y sont.

- **Une parcelle par monde de la carte** (forêt, mer, montagne, nuages), 26 trous chacune, de bas en haut comme le chemin. Elle
  s'ouvre quand la pousse y arrive ; la suivante se devine dans la brume. On arrive devant la dernière fleur.
- **Chaque fleur porte l'étiquette de son niveau** (le même dessin que sur la carte) et, touchée, **dit ce qu'elle a appris** : la
  lettre et un mot, deux mots qui finissent pareil, une syllabe… avec l'image en grand. Un autre mot à chaque toucher
  (`flower-talk.ts`). Ni question, ni bonne réponse, ni récompense : c'est une promenade.
- **La pousse** du niveau en cours luit et mène à la carte.
- **Jamais** de fleur qui fane, de jour manqué ni de compteur : rien ici ne fait revenir par peur de perdre.
- Rien n'est écrit en base ; le temps passé compte avec celui du hub.
- **Images** : `art/jardin/parcelles.py` (Blender, outils d'educative-app), environ 5 min pour tout refaire. La place des trous est
  écrite deux fois, dans ce script et dans `parcels.ts`.
