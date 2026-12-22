# Spec — Le jardin (hub)

Décision du PM (22/12/2026) : le hub n'est plus une grille de cases, c'est un lieu qui garde la trace de ce que l'enfant a fait.
Remplace les tuiles de [HUB.md](HUB.md) §2.1 ; le reste de HUB.md tient. Même jardin que Petits Malins.

- **La cabane et son grand livre** mènent à l'aventure de lecture (la carte). Le **panneau**, au départ du chemin, y mène aussi.
- **Mini-jeux**, toujours à la même place : labyrinthe de haies, chevalet (coloriage), robot, feuille pendue à un fil (dessin libre),
  nappe et cartes (memory), trois lapins (ranger). Un jeu masqué par le parent laisse un buisson ou des fleurs.
- **Potager** : une fleur par niveau de lecture gagné (les 40 premiers). Niveau en cours : une pousse, puis un bouton dès qu'il a été
  essayé. Une plante qui a grandi depuis la dernière visite pousse à l'arrivée, avec un tintement.
- **Chevalet** : le dernier coloriage terminé.
- **Fil à linge** : la feuille de dessin libre en cours, cadrée sur ce qui est dessiné ; un exemple si elle est vierge.
- Règles : aucun texte ; chaque objet fait au moins 72 px et tient à l'écran en 360 × 640 ; un seul objet bouge à la fois, rien en
  mouvement réduit ; le hub n'écrit rien en base (ce que l'enfant a vu est en `localStorage`, `jardin-vu:<profil>`).
- **Images** : fabriquées dans educative-app (`art/carte/jardin.py`, voir son JARDIN.md §4), puis copiées dans
  `src/screens/hub/jardin/`. Exception : la feuille du dessin libre, propre à cette app, est modelée ici
  (`art/jardin/dessin.py`). Recopier `jardin.json` depuis educative-app efface sa place : relancer ce script après.
