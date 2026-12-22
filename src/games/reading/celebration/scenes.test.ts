import { describe, expect, it } from 'vitest';
import { GRAPHEMES } from '../curriculum';
import lettres from './corps/lettres.json';
import { SCENE_ANIMALS, sceneFiles, sceneTitle } from './scenes';

describe('fêtes en 3D', () => {
  const keys = Object.entries(SCENE_ANIMALS).flatMap(([world, animals]) => animals.map((a) => `${world}-${a}`));

  it('compte douze fêtes, chacune avec son histoire, son animal, son décor et son titre', () => {
    expect(keys).toHaveLength(12);
    for (const key of keys) {
      expect(sceneFiles(key), key).toEqual({ story: true, body: true, backdrop: true, front: true });
      expect(sceneTitle(key), key).not.toBe('');
    }
  });

  it('sait dessiner en volume toutes les capitales des niveaux de lettres', () => {
    for (const g of GRAPHEMES) for (const c of g.upper) expect(Object.keys(lettres), g.upper).toContain(c);
  });
});
