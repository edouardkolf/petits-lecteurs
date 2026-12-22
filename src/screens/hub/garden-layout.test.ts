import { describe, expect, it } from 'vitest';
import { hubGameIds } from '../../games';
import { HOLES, SAFE_BOTTOM, SAFE_TOP, SCENE_H, SCENE_W, assignPlaces, fitScene, grownSince, plantsFromLevels } from './garden-layout';

describe('jardin du hub', () => {
  it('pose tous les mini-jeux et garde la cabane pour la lecture', () => {
    const ids = hubGameIds({ trackId: 'ms' });
    const places = assignPlaces(ids)!;
    expect(places.enseigne).toBeUndefined();
    expect(Object.values(places).sort()).toEqual([...ids].sort());
  });
  it('fait pousser une fleur par niveau gagné ; le niveau en cours passe de pousse à bouton', () => {
    expect(HOLES).toHaveLength(40);
    expect(plantsFromLevels([true, true, false, false]).slice(0, 4)).toEqual(['bloom', 'bloom', 'sprout', 'empty']);
    expect(plantsFromLevels([true, false, false], true).slice(0, 3)).toEqual(['bloom', 'bud', 'empty']);
  });
  it('repère ce qui a grandi depuis la dernière visite', () => {
    expect([...grownSince(['bloom', 'sprout'], ['bloom', 'bloom', 'sprout'])]).toEqual([1, 2]);
  });
  it.each([[360, 640], [360, 800], [412, 915], [390, 844], [800, 1200], [1000, 600]])('garde tous les objets à l’écran en %i × %i', (w, h) => {
    const { k, left, top } = fitScene(w, h);
    expect(top + SAFE_TOP * k).toBeGreaterThanOrEqual(-0.5);
    expect(top + SAFE_BOTTOM * k).toBeLessThanOrEqual(h + 0.5);
    expect(left + 12 * k).toBeGreaterThanOrEqual(-0.5);
    expect(left + (SCENE_W - 12) * k).toBeLessThanOrEqual(w + 0.5);
    expect(top + SCENE_H * k).toBeGreaterThanOrEqual(h - 0.5);
  });
});
