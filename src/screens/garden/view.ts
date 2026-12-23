// La vue des quatre jardins : place de chaque bac et de ses trous dans le paysage (docs/specs/JARDIN.md). Pur, sans DOM.
// Même repère que le décor du hub (412 × 900, `fitScene`) ; image et nombres viennent de art/jardin/parcelles.py (« vue »).
import { LEVELS_PER_WORLD, WORLD_ORDER } from '../map/layout';

export const BED_W = 244;
export const BED_H = 84;
/** Coin haut gauche de chaque bac, dans l'ordre des mondes : forêt en bas, nuages en haut. */
export const BEDS: readonly (readonly [number, number])[] = [
  [24, 730],
  [144, 547],
  [24, 364],
  [144, 181],
];
/** Où se tient l'avatar de l'enfant, sur le chemin, devant le jardin où pousse sa prochaine fleur. */
export const STOPS: readonly (readonly [number, number])[] = [
  [338, 762],
  [76, 574],
  [340, 404],
  [84, 246],
];
const PER_ROW = 9;
const ROW_H = 25;

/** Trou `slot` du jardin `world` : trois rangs de 9, 9 et 8, le premier en bas. */
export function viewHole(world: number, slot: number): [number, number] {
  const [x, y] = BEDS[world]!;
  const row = Math.floor(slot / PER_ROW);
  const inRow = Math.min(PER_ROW, LEVELS_PER_WORLD - row * PER_ROW);
  return [x + (BED_W * ((slot % PER_ROW) + 0.5 + (PER_ROW - inRow) / 2)) / PER_ROW, y + BED_H - 14 - ROW_H * row];
}

/** Zone à toucher d'un jardin : son bac, et le décor posé juste derrière. */
export function viewZone(world: number): { left: number; top: number; width: number; height: number } {
  const [x, y] = BEDS[world]!;
  return { left: x - 12, top: y - 44, width: BED_W + 24, height: BED_H + 56 };
}

export const GARDEN_COUNT = WORLD_ORDER.length;
