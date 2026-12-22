// La feuille de l'enfant en miniature, pendue au fil du jardin (docs/specs/DESSIN.md §2). Cadrée sur ce qui est dessiné :
// un petit bonhomme dans un coin se voit aussi bien qu'une feuille pleine. Feuille vierge : un dessin d'exemple.
import { useEffect, useRef } from 'preact/hooks';
import { sketchBounds, type SketchOp } from './model';
import { loadStamps, paintSheet } from './paint';

/** En dessous, un simple point remplirait la feuille. */
const MIN_FRAME = 500;
const MARGIN = 40;

const SAMPLE: readonly SketchOp[] = [
  { k: 'stamp', stamp: 'sun', x: 210, y: 180 },
  { k: 'line', ink: 'purple', pts: [120, 560, 200, 440, 300, 400, 390, 460, 450, 560, 540, 600, 640, 540, 700, 430, 760, 360] },
];

export function SketchPreview({ ops, width, height }: { ops: readonly SketchOp[]; width: number; height: number }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    let alive = true;
    void loadStamps().then((images) => {
      const canvas = ref.current;
      const ctx = canvas?.getContext('2d');
      if (!alive || !canvas || !ctx) return;
      const drawn = sketchBounds(ops);
      const [x, y, w, h] = drawn ?? (sketchBounds(SAMPLE) as [number, number, number, number]);
      const density = 2 * Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
      const scale = Math.min(canvas.width / Math.max(MIN_FRAME, w + 2 * MARGIN), canvas.height / Math.max(MIN_FRAME, h + 2 * MARGIN));
      ctx.setTransform(scale, 0, 0, scale, canvas.width / 2 - (x + w / 2) * scale, canvas.height / 2 - (y + h / 2) * scale);
      paintSheet(ctx, drawn ? ops : SAMPLE, images);
    });
    return () => {
      alive = false;
    };
  }, [ops, width, height]);
  return <canvas ref={ref} style={{ width: '100%', height: '100%', display: 'block' }} data-testid="sketch-preview" />;
}
