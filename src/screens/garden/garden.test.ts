import { describe, expect, it } from 'vitest';
import { LEVELS } from '../../games/reading/levels';
import { getPicture } from '../../games/reading/pictures';
import { HOLES, bedStart, fitScene, plantsFromLevels, SAFE_BOTTOM, SAFE_TOP, type Plant } from '../hub/garden-layout';
import { LEVELS_PER_WORLD } from '../map/layout';
import { flowerTalk } from './flower-talk';
import { focusPlant, holeAt, openParcels, PARCEL_H, PARCEL_W, parcelScale } from './parcels';
import { BED_H, BED_W, BEDS, GARDEN_COUNT, viewHole, viewZone } from './view';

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
  it('arrive devant la dernière fleur du jardin, ou devant la pousse', () => {
    expect(focusPlant(won(0), 0)).toBe(0);
    expect(focusPlant(won(12), 0)).toBe(11);
    expect(focusPlant(won(30), 0)).toBe(25);
    expect(focusPlant(won(30), 1)).toBe(29);
    expect(focusPlant(won(26), 1)).toBe(26);
  });
  it.each([[360, 640], [360, 800], [412, 915], [390, 844], [412, 960], [800, 1200]])('en %i × %i, un jardin remplit la largeur sans couper le bac', (w, h) => {
    const k = parcelScale(w, h);
    if (w < 600) expect(PARCEL_W * k).toBeGreaterThanOrEqual(w - 0.5);
    expect((PARCEL_W * k - w) / 2).toBeLessThanOrEqual(24 * k);
    if (h / w > 2.1 && w < 600) expect(PARCEL_H * k).toBeGreaterThanOrEqual(h - 0.5);
    expect(84 * k).toBeGreaterThanOrEqual(72);
  });
});

describe('vue des quatre jardins', () => {
  it('montre un jardin par monde, sans qu’une zone à toucher en couvre une autre', () => {
    expect(BEDS).toHaveLength(GARDEN_COUNT);
    const zones = BEDS.map((_, w) => viewZone(w));
    zones.forEach((a, i) => zones.slice(i + 1).forEach((b) => expect(a.top >= b.top + b.height || b.top >= a.top + a.height).toBe(true)));
  });
  it('garde les quatre jardins à l’écran, assez grands pour un doigt', () => {
    for (const [w, h] of [[360, 640], [360, 800], [412, 915], [800, 1200]] as const) {
      const { k, top } = fitScene(w, h);
      for (let i = 0; i < GARDEN_COUNT; i += 1) {
        const z = viewZone(i);
        expect(z.height * k).toBeGreaterThanOrEqual(72);
        expect(top + BEDS[i]![1] * k).toBeGreaterThanOrEqual(0);
        expect(top + (BEDS[i]![1] + BED_H) * k).toBeLessThanOrEqual(h + 0.5);
      }
    }
    expect(BEDS[3]![1]).toBeGreaterThan(SAFE_TOP);
    expect(BEDS[0]![1] + BED_H).toBeLessThanOrEqual(SAFE_BOTTOM);
  });
  it('plante les 26 fleurs dans leur bac', () => {
    for (let w = 0; w < GARDEN_COUNT; w += 1)
      for (let i = 0; i < LEVELS_PER_WORLD; i += 1) {
        const [x, y] = viewHole(w, i);
        expect(x - BEDS[w]![0]).toBeGreaterThan(8);
        expect(BEDS[w]![0] + BED_W - x).toBeGreaterThan(8);
        expect(y - BEDS[w]![1]).toBeGreaterThan(10);
        expect(BEDS[w]![1] + BED_H - y).toBeGreaterThan(8);
      }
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
