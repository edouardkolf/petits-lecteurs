import { describe, expect, it } from 'vitest';
import { INKS, KEEP_BEFORE_CLEAR, STAMPS, addOp, addPoint, isBlank, parseSketch, sketchBounds, undo, type SketchOp } from './model';

const line = (ink: 'red' | null = 'red'): SketchOp => ({ k: 'line', ink, pts: [10, 10, 50, 50] });
const star: SketchOp = { k: 'stamp', stamp: 'star', x: 500, y: 500 };
const clear: SketchOp = { k: 'clear' };

describe('addOp et undo', () => {
  it('annuler retire un geste à la fois, tampon et gomme compris', () => {
    const ops = [line(), star, line(null)].reduce(addOp, [] as SketchOp[]);
    expect(ops).toHaveLength(3);
    expect(undo(ops)).toEqual([line(), star]);
    expect(undo([])).toEqual([]);
  });

  it('une feuille neuve s’annule : le dessin revient', () => {
    const ops = addOp([line(), star], clear);
    expect(isBlank(ops)).toBe(true);
    expect(undo(ops)).toEqual([line(), star]);
  });

  it('un geste sans effet n’est pas retenu (gommer ou changer une feuille vierge)', () => {
    expect(addOp([], line(null))).toEqual([]);
    expect(addOp([], clear)).toEqual([]);
    expect(addOp([line(), clear], clear)).toEqual([line(), clear]);
  });

  it('l’ancienne feuille est oubliée quand la nouvelle est bien avancée', () => {
    let ops: SketchOp[] = [line(), star, clear];
    for (let i = 1; i < KEEP_BEFORE_CLEAR; i += 1) ops = addOp(ops, line());
    expect(ops[0]).toEqual(line());
    expect(ops).toHaveLength(3 + KEEP_BEFORE_CLEAR - 1);
    ops = addOp(ops, star);
    expect(ops).toHaveLength(KEEP_BEFORE_CLEAR);
    expect(ops.some((o) => o.k === 'clear')).toBe(false);
  });
});

describe('addPoint', () => {
  it('ignore un doigt qui tremble sur place, garde un vrai déplacement', () => {
    const pts = [100, 100];
    expect(addPoint(pts, 103, 102)).toBe(false);
    expect(addPoint(pts, 120.4, 100)).toBe(true);
    expect(pts).toEqual([100, 100, 120, 100]);
  });
});

describe('sketchBounds', () => {
  it('entoure ce qui se voit, sans la gomme ni l’ancienne feuille', () => {
    expect(sketchBounds([])).toBeNull();
    expect(sketchBounds([line(), clear])).toBeNull();
    expect(sketchBounds([star])).toEqual([375, 375, 250, 250]);
    expect(sketchBounds([star, clear, line(), { k: 'line', ink: null, pts: [900, 900] }])).toEqual([-9, -9, 78, 78]);
  });
});

describe('parseSketch', () => {
  it('aller-retour', () => {
    const ops = [line(), star, line(null), clear];
    expect(parseSketch(JSON.stringify(ops))).toEqual(ops);
  });

  it('absente ou abîmée : feuille vierge ; un geste inconnu est sauté', () => {
    expect(parseSketch(null)).toEqual([]);
    expect(parseSketch('{oups')).toEqual([]);
    expect(parseSketch('{"a":1}')).toEqual([]);
    const odd = [{ k: 'line', ink: 'red', pts: [1] }, { k: 'stamp', stamp: 'dragon', x: 1, y: 1 }, null, star];
    expect(parseSketch(JSON.stringify(odd))).toEqual([star]);
  });
});

it('neuf couleurs et neuf tampons : la dixième case du plateau sert à passer des uns aux autres', () => {
  expect(INKS).toHaveLength(9);
  expect(STAMPS).toHaveLength(9);
});
