// Le jardin du hub (docs/specs/JARDIN.md) : où se pose chaque jeu, et ce qui pousse dans le potager. Pur, sans DOM.
// Les coordonnées viennent du rendu 3D (educative-app : art/carte/jardin.py), dans un repère de 412 × 900.
import type { GameId } from '../../games';
import scene from './jardin/jardin.json';

export const SCENE_W = scene.largeur;
export const SCENE_H = scene.hauteur;
/** Tout ce qui se touche tient entre ces deux ordonnées : c'est la partie toujours visible du décor. */
export const SAFE_TOP = 92;
export const SAFE_BOTTOM = 824;

export type PlaceId = 'enseigne' | 'est' | 'ouest' | 'est2' | 'centre' | 'sudouest' | 'sudest';
export const PLACES: readonly PlaceId[] = ['enseigne', 'est', 'ouest', 'centre', 'est2', 'sudouest', 'sudest'];

/** Place attitrée de chaque jeu : un jeu ne change pas d'endroit, c'est ce qui permet de le retrouver. */
const HOME: Record<GameId, PlaceId> = {
  reading: 'enseigne',
  maze: 'est',
  coloring: 'ouest',
  drawing: 'est2',
  robot: 'centre',
  memory: 'sudouest',
  order: 'sudest',
};

/** Jeu posé à chaque place, ou null s'il y a plus de jeux que de places. */
export function assignPlaces(games: readonly GameId[]): Partial<Record<PlaceId, GameId>> | null {
  if (games.length > PLACES.length) return null;
  const out: Partial<Record<PlaceId, GameId>> = {};
  const waiting: GameId[] = [];
  for (const id of games) {
    if (out[HOME[id]]) waiting.push(id);
    else out[HOME[id]] = id;
  }
  for (const id of waiting) out[PLACES.find((p) => !out[p])!] = id;
  return out;
}

/** Du plus petit au plus grand. */
export type Plant = 'empty' | 'sprout' | 'bud' | 'bloom';
const GROWTH: readonly Plant[] = ['empty', 'sprout', 'bud', 'bloom'];
export const HOLES = scene.trous as [number, number][];

/** Trous où la plante a grandi depuis la dernière visite (`seen` : ce que l'enfant avait vu). */
export function grownSince(seen: readonly string[], now: readonly Plant[]): Set<number> {
  return new Set(now.flatMap((p, i) => (GROWTH.indexOf(p) > Math.max(0, GROWTH.indexOf(seen[i] as Plant)) ? [i] : [])));
}

/** Lecture : une fleur par niveau gagné, dans l'ordre du parcours. Niveau en cours : une pousse, puis un bouton dès qu'il a été essayé. */
export function plantsFromLevels(done: readonly boolean[], currentTried = false): Plant[] {
  const current = done.indexOf(false);
  return done.map((d, i) => (d ? 'bloom' : i === current ? (currentTried ? 'bud' : 'sprout') : 'empty'));
}

/** Image d'une plante : cinq fleurs de suite de la même sorte, huit sortes, la même au hub et au grand jardin. */
export function plantSprite(plant: Plant, index: number): string | null {
  if (plant === 'empty') return null;
  return plant === 'sprout' ? 'pousse' : `${plant === 'bloom' ? 'fleur' : 'bouton'}-${Math.floor(index / 5) % 8}`;
}

const ROW = scene.potager.cols;
/**
 * Première plante montrée dans le potager du hub. Quand il est plein, il avance d'un rang (10 trous) : au moins 30
 * fleurs restent sous les yeux de l'enfant, les plus anciennes l'attendent dans le grand jardin.
 */
export function bedStart(plants: readonly Plant[]): number {
  const last = plants.findLastIndex((p) => p !== 'empty');
  return Math.max(0, Math.ceil((last + 1 - HOLES.length) / ROW) * ROW);
}

/** Échelle et décalage du décor : il couvre l'écran d'un téléphone sans jamais couper un objet à toucher. */
export function fitScene(width: number, height: number): { k: number; left: number; top: number } {
  const k = Math.min(Math.max(width / SCENE_W, height / SCENE_H), height / (SAFE_BOTTOM - SAFE_TOP));
  const hidden = Math.max(0, SCENE_H * k - height);
  return { k, left: (width - SCENE_W * k) / 2, top: -hidden * (SAFE_TOP / (SAFE_TOP + SCENE_H - SAFE_BOTTOM)) };
}
