// Les feuilles d'un enfant (docs/specs/DESSIN.md §4) : le pont entre le jeu et le stockage.
import {
  clearLegacySketch, getSketch, listSketchIds, putSketch, readLegacySketch, removeSketch, type SketchRecord,
} from '../../socle/storage/sketches';
import { cleanOps, splitLegacy, type SketchOp } from './model';

export interface Sheet {
  id: string;
  createdAt: number;
  height: number;
  ops: SketchOp[];
}

export function blankSheet(): Sheet {
  return { id: crypto.randomUUID(), createdAt: Date.now(), height: 0, ops: [] };
}

const toSheet = ({ id, createdAt, height, ops }: SketchRecord): Sheet => ({ id, createdAt, height, ops: cleanOps(ops) });

/** Range dans la galerie la feuille d'avant la galerie. Ids fixes : interrompu puis relancé, rien n'est en double. */
async function migrate(profileId: string): Promise<void> {
  const raw = readLegacySketch(profileId);
  if (raw === null) return;
  const sheets = splitLegacy(raw);
  const now = Date.now();
  for (const [i, sheet] of sheets.entries()) {
    const at = now - sheets.length + i;
    await putSketch({ id: `avant-galerie-${i}-${profileId}`, profileId, createdAt: at, updatedAt: at, ...sheet });
  }
  clearLegacySketch(profileId);
}

/** Du plus récent au plus ancien. */
export async function sheetIds(profileId: string): Promise<string[]> {
  await migrate(profileId);
  return listSketchIds(profileId);
}

export async function readSheet(id: string): Promise<Sheet | null> {
  const record = await getSketch(id);
  return record ? toSheet(record) : null;
}

/** La dernière feuille touchée, à retrouver en revenant ; null si l'enfant n'a encore rien dessiné. */
export async function currentSheet(profileId: string): Promise<Sheet | null> {
  const [id] = await sheetIds(profileId);
  return id === undefined ? null : readSheet(id);
}

/** Garde la feuille telle qu'elle est. Une feuille vierge n'entre pas dans la galerie. */
export async function keepSheet(profileId: string, sheet: Sheet): Promise<void> {
  if (sheet.ops.length === 0) await removeSketch(sheet.id);
  else await putSketch({ ...sheet, profileId, updatedAt: Date.now() });
}
