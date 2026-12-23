// Le grand jardin : une parcelle par monde de la carte, 26 trous chacune (docs/specs/JARDIN.md). Pur, sans DOM.
// Les images viennent de art/jardin/parcelles.py, dans un repère de 412 × 860 : garder ces nombres d'accord avec lui.
import { LEVELS_PER_WORLD, worldIndexForLevel } from '../map/layout';
import type { Plant } from '../hub/garden-layout';

export const PARCEL_W = 412;
export const PARCEL_H = 860;
/** Deux parcelles voisines se recouvrent un peu : leurs bords se fondent. */
export const OVERLAP = 34;
const COLS = 4;
const X0 = 36;
const COL_W = 85;
export const ROW_H = 90;
const FIRST_ROW_Y = 782;

/** Place du trou `slot` (0 à 25) : rangs de 4, le premier en bas, comme le chemin de la carte ; les deux derniers au milieu. */
export function holeAt(slot: number): [number, number] {
  const row = Math.floor(slot / COLS);
  const shift = row * COLS + COLS > LEVELS_PER_WORLD ? (row * COLS + COLS - LEVELS_PER_WORLD) / 2 : 0;
  return [X0 + COL_W * ((slot % COLS) + 0.5 + shift), FIRST_ROW_Y - ROW_H * row];
}

/** Parcelles ouvertes : jusqu'au monde de la plante la plus avancée (toujours au moins la première). */
export function openParcels(plants: readonly Plant[]): number {
  return worldIndexForLevel(Math.max(0, plants.findLastIndex((p) => p !== 'empty'))) + 1;
}

/** Plante sur laquelle s'ouvre l'écran : la dernière fleur, sinon la pousse. */
export function focusPlant(plants: readonly Plant[]): number {
  const bloom = plants.findLastIndex((p) => p === 'bloom');
  return bloom >= 0 ? bloom : Math.max(0, plants.findIndex((p) => p !== 'empty'));
}
