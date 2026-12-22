import 'fake-indexeddb/auto';
import { deleteDB } from 'idb';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { currentSheet, keepSheet, readSheet, sheetIds, blankSheet } from './gallery';
import type { SketchOp } from './model';
import { DB_NAME, __resetForTests } from '../../socle/storage/db';
import { deleteProfile, saveProfile } from '../../socle/storage/profiles';
import { listSketchIds, putSketch } from '../../socle/storage/sketches';

let store: Map<string, string>;
beforeEach(async () => {
  await __resetForTests();
  await deleteDB(DB_NAME);
  store = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const star: SketchOp = { k: 'stamp', stamp: 'star', x: 500, y: 500 };
const sketch = (id: string, profileId: string, updatedAt: number) => ({ id, profileId, createdAt: 1, updatedAt, height: 1400, ops: [star] });

it('la galerie d’un enfant, du plus récent au plus ancien ; supprimer l’enfant efface la sienne seulement', async () => {
  const { id } = await saveProfile({ name: 'A', avatar: '🦊', trackId: 'ms', limits: { sessionMinutes: null, dailyMinutes: null } });
  await putSketch(sketch('ancien', id, 10));
  await putSketch(sketch('recent', id, 20));
  await putSketch(sketch('autre', 'p2', 30));
  store.set(`petits-lecteurs:sketch:${id}`, '[]');
  expect(await listSketchIds(id)).toEqual(['recent', 'ancien']);
  await deleteProfile(id);
  expect(await listSketchIds(id)).toEqual([]);
  expect(await listSketchIds('p2')).toEqual(['autre']);
  expect(store.size).toBe(0);
});

it('une feuille vierge n’entre pas dans la galerie, et en sort si tout est annulé', async () => {
  const sheet = blankSheet();
  await keepSheet('p1', sheet);
  expect(await currentSheet('p1')).toBeNull();
  await keepSheet('p1', { ...sheet, height: 1400, ops: [star] });
  expect((await currentSheet('p1'))?.ops).toEqual([star]);
  await keepSheet('p1', sheet);
  expect(await sheetIds('p1')).toEqual([]);
});

it('la feuille d’avant la galerie y entre une seule fois, la dernière en tête', async () => {
  store.set('petits-lecteurs:sketch:p1', JSON.stringify([star, { k: 'clear' }, star, star]));
  const ids = await sheetIds('p1');
  expect(ids).toHaveLength(2);
  expect((await readSheet(ids[0] as string))?.ops).toHaveLength(2);
  expect(store.size).toBe(0);
  expect(await sheetIds('p1')).toEqual(ids);
});
