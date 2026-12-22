# Spec — Dessin libre

Statut : **implémenté** (22/12/2026). Cadre : [README.md](README.md), [HUB.md](HUB.md).

## 1. Demande du PM

« Ma petite de maternelle me demande un jeu de dessin où elle va dessiner avec les doigts. Il me faudrait un genre de
paint avec des couleurs basiques et puis j'aimerais un bouton undo, une gomme et des tampons. »

Ni but, ni réussite, ni fin : aucun score, aucune étoile, aucune statistique autre que le temps de jeu.

## 2. Entrée et écran

Dans le jardin du hub, une feuille pendue à un fil, avec un pot de crayons (place `est2`, [JARDIN.md](JARDIN.md)). Elle
montre le vrai dessin de l'enfant ; sur une feuille vierge, un soleil et un trait d'exemple.

L'écran (`#/drawing`, `src/games/drawing/DrawingScreen.tsx`) :

- **Barre** : maison à gauche ; feuille neuve, gomme, annuler à droite (56 px).
- **Feuille** : toute la place restante.
- **Plateau de bois**, 5 × 2 cases : neuf couleurs (les six de l'app, plus rose, marron et noir) et une case qui
  retourne le plateau vers les neuf tampons ; la même case, au même endroit, ramène aux couleurs.
- Aucun texte. Cases d'au moins 54 px de haut, sous les 72 px du cadre §3.7 : les dix restent visibles d'un coup, la
  feuille reste grande, et se tromper de couleur ne coûte qu'un tap.
- Une seule épaisseur de trait ; une gomme trois fois plus large.

## 3. Règles

1. Tracer suit le doigt. Un simple toucher fait un point.
2. Plusieurs doigts tracent en même temps : une paume posée fait une tache mais ne bloque jamais le dessin.
3. Un tampon apparaît sous le doigt, le suit, et se pose quand il se lève. Un seul à la fois.
4. Choisir une couleur, un tampon ou retourner le plateau quitte la gomme. Retaper la gomme la quitte aussi.
5. **Annuler** retire le dernier geste (trait, coup de gomme, tampon ou feuille neuve), jusqu'au début de la feuille.
6. **Feuille neuve** agit sans confirmation parce qu'elle s'annule. L'ancienne feuille est oubliée après 20 gestes sur
   la nouvelle (`KEEP_BEFORE_CLEAR`).
7. Un geste qui ne se verrait pas (gommer une feuille vierge) n'est pas retenu : annuler a toujours un effet visible.

## 4. Données

- Une feuille = la liste de ses gestes (`SketchOp[]`, `model.ts`), en unités de feuille (largeur 1000). Annuler
  redessine tout sans le dernier geste.
- **Une feuille en cours par enfant**, gardée à chaque geste en `localStorage` (`src/socle/storage/sketches.ts`) et
  retrouvée en revenant, y compris après l'écran de fin. Pas de store IndexedDB : ce n'est ni une partie ni une
  statistique, et une montée de version de la base ne se défait pas.
- Conséquences : la feuille n'est **pas dans l'export**, et il n'y a pas de galerie. Une galerie demanderait un store
  (base v6, export v6).

## 5. Temps de jeu et pauses

- Le temps compte comme celui des autres mini-jeux (activité `drawing`). Fin douce : l'unité en cours est le geste.
- Pause de révision : comme les autres mini-jeux, quand le doigt se lève.

## 6. Visibilité

Visible par défaut (`defaultTracks: ['ms']`). Un enfant dont le parent a déjà choisi les jeux à la main garde sa liste :
le jeu s'active dans la fiche enfant, « Jeux libres ».
