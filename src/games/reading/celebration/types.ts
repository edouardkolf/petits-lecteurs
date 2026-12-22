// Types communs de la fête de fin de niveau.

/** Monde d'une scène (et `data-world`). */
export type CelebrationWorld = 'foret' | 'mer' | 'montagne' | 'nuages';

/** Une fête prête à jouer sur un canvas : l'image de l'instant t (en secondes) ne dépend que de t. */
export interface Fete3D {
  /** Instant où l'animal attrape la lettre ; la danse tourne ensuite sans fin. */
  capture: number;
  /** Décor chargé. */
  pret: Promise<unknown>;
  taille: (largeur: number, hauteur: number, densite: number) => void;
  /** Nombre de couches de pelage dessinées : 1 toutes, 0,5 deux tiers, 0 la moitié. */
  qualite: (q: number) => void;
  aller: (t: number) => void;
  /** Attend que la puce graphique ait vraiment fini l'image demandée. */
  sync: () => void;
  /** Rend le contexte graphique au téléphone. */
  fini: () => void;
}

export interface MatierePremiere {
  J: unknown;
  POLICE: unknown;
  fond: string;
  devant: string;
}

export interface SceneModule {
  scene: (canvas: HTMLCanvasElement, texte: string, matiere: MatierePremiere) => Fete3D;
}
