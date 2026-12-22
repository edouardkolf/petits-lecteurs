import 'fake-indexeddb/auto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { __resetForTests, setSandboxFlag } from './db';
import { deleteProfile, saveProfile } from './profiles';
import { deleteSandboxSketches, loadSketch, saveSketch } from './sketches';

beforeEach(async () => {
  await __resetForTests();
  // Comme le vrai localStorage : les clés sont des propriétés énumérables, pas les méthodes.
  const storage: Record<string, string> = {};
  Object.defineProperties(storage, {
    getItem: { value: (k: string) => storage[k] ?? null },
    setItem: { value: (k: string, v: string) => { storage[k] = String(v); } },
    removeItem: { value: (k: string) => { delete storage[k]; } },
  });
  vi.stubGlobal('localStorage', storage);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

it('une feuille par enfant ; supprimer un enfant efface la sienne seulement', async () => {
  const profile = await saveProfile({ name: 'A', avatar: '🦊', trackId: 'ms', limits: { sessionMinutes: null, dailyMinutes: null } });
  saveSketch(profile.id, '[1]');
  saveSketch('autre', '[2]');
  expect(loadSketch(profile.id)).toBe('[1]');
  await deleteProfile(profile.id);
  expect(loadSketch(profile.id)).toBeNull();
  expect(loadSketch('autre')).toBe('[2]');
});

it('le mode test a ses propres feuilles, et n’efface que les siennes', () => {
  saveSketch('p1', 'vraie');
  setSandboxFlag(true);
  expect(loadSketch('p1')).toBeNull();
  saveSketch('p1', 'essai');
  deleteSandboxSketches();
  expect(loadSketch('p1')).toBeNull();
  setSandboxFlag(false);
  expect(loadSketch('p1')).toBe('vraie');
});

it('stockage plein ou bloqué : aucune exception', () => {
  const boom = () => {
    throw new Error('QuotaExceededError');
  };
  vi.stubGlobal('localStorage', { getItem: boom, setItem: boom, removeItem: boom });
  expect(() => saveSketch('p1', 'x')).not.toThrow();
  expect(loadSketch('p1')).toBeNull();
});
