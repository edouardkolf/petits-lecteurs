import { describe, expect, it } from 'vitest';
import { LEVELS } from '../../games/reading/levels';
import { getPicture } from '../../games/reading/pictures';
import { HOLES, bedStart, plantsFromLevels, type Plant } from '../hub/garden-layout';
import { LEVELS_PER_WORLD } from '../map/layout';
import { flowerTalk } from './flower-talk';
import { focusPlant, holeAt, openParcels, PARCEL_W } from './parcels';

const won = (n: number): Plant[] => plantsFromLevels(LEVELS.map((_, i) => i < n));

describe('grand jardin', () => {
  it('a une place pour chaque niveau du parcours, assez grande pour un doigt', () => {
    expect(plantsFromLevels(LEVELS.map(() => true))).toHaveLength(LEVELS.length);
    const holes = Array.from({ length: LEVELS_PER_WORLD }, (_, i) => holeAt(i));
    for (const [x, y] of holes) {
      expect(x).toBeGreaterThan(70);
      expect(x).toBeLessThan(PARCEL_W - 70);
      expect(y).toBeGreaterThan(200);
      // 84 × 90 px dans le repère, soit au moins 73 px sur un écran de 360.
      for (const [x2, y2] of holes) expect(x === x2 && y === y2 ? 99 : Math.max(Math.abs(x - x2) / 84, Math.abs(y - y2) / 90)).toBeGreaterThanOrEqual(1);
    }
    expect(holeAt(24)[0] + holeAt(25)[0]).toBe(PARCEL_W);
  });
  it('ouvre une parcelle à chaque nouveau monde', () => {
    expect(openParcels(won(0))).toBe(1);
    expect(openParcels(won(25))).toBe(1);
    expect(openParcels(won(26))).toBe(2); // la pousse est déjà à la mer
    expect(openParcels(won(104))).toBe(4);
  });
  it('s’ouvre sur la dernière fleur, ou sur la pousse au tout début', () => {
    expect(focusPlant(won(0))).toBe(0);
    expect(focusPlant(won(12))).toBe(11);
  });
});

describe('potager du hub', () => {
  it('avance d’un rang quand il est plein, sans jamais se vider', () => {
    expect(bedStart(won(0))).toBe(0);
    expect(bedStart(won(39))).toBe(0);
    for (let n = 40; n <= 104; n += 1) {
      const first = bedStart(won(n));
      const bed = won(n).slice(first, first + HOLES.length);
      expect(first % 10).toBe(0);
      expect(bed.filter((p) => p === 'bloom').length).toBeGreaterThanOrEqual(30);
      if (n < 104) expect(bed).toContain('sprout');
    }
  });
});

describe('ce que dit une fleur', () => {
  it.each(LEVELS.map((l) => [l.id, l] as const))('%s : parle, montre quelque chose, et change de mot', (_, level) => {
    const talks = [0, 1, 2].map((n) => flowerTalk(level, n));
    for (const t of talks) {
      expect(t.steps.length).toBeGreaterThan(0);
      expect(t.glyph || t.pictures.length).toBeTruthy();
      for (const id of t.pictures) expect(getPicture(id)).toBeDefined();
    }
    // U, OU et Y n'ont qu'un seul mot dans le catalogue d'images.
    const single = /^sound-(u|ou|y)$/.test(level.id);
    if (talks[0]!.pictures.length && !single) expect(talks[1]!.pictures.join()).not.toBe(talks[0]!.pictures.join());
  });
  it('dit la lettre du niveau, puis des mots qui commencent par elle', () => {
    const a = LEVELS.find((l) => l.id === 'sound-a')!;
    expect(flowerTalk(a, 0)).toMatchObject({ glyph: 'A', pictures: ['avion'] });
    expect(getPicture(flowerTalk(a, 1).pictures[0]!)?.firstSound).toBe('a');
  });
  it('ne lit que des syllabes de lettres déjà apprises', () => {
    for (const l of LEVELS.filter((x) => x.game === 'syllable-machine'))
      for (let n = 0; n < 12; n += 1) for (const c of flowerTalk(l, n).glyph!.toLowerCase().replace('ch', '').replace('ou', '')) expect(l.known).toContain(c);
  });
});
