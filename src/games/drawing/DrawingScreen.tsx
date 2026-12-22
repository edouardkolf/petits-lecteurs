// Dessin libre (docs/specs/DESSIN.md) : une feuille, neuf couleurs, neuf tampons, une gomme, annuler, feuille neuve.
// Sans texte, sans but et sans fin. La feuille est gardée à chaque geste et retrouvée en revenant.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { useProfile } from '../../socle/app/context';
import { returnTo } from '../../socle/app/routes';
import { loadSketch, saveSketch } from '../../socle/storage/sketches';
import { Emoji } from '../../socle/ui/Emoji';
import { emojiUrl } from '../../socle/ui/emoji';
import { Icon } from '../../socle/ui/icons/Icon';
import { IconButton } from '../../socle/ui/IconButton';
import { playPour, playTap } from '../../socle/ui/sound';
import { GameBackdrop } from '../../screens/map/GameBackdrop';
import { useReviewPause } from '../pause/useReviewPause';
import { useSoftEnd } from '../useSoftEnd';
import {
  INKS, SHEET_W, STAMPS, STAMP_W, addOp, addPoint, isBlank, parseSketch, undo,
  type InkId, type LineOp, type SketchOp, type StampId,
} from './model';
import { paintLine, paintSheet, type StampImages } from './paint';
import './drawing.css';

/** Au-delà, l'œil ne voit plus la différence, et le canvas pèse. */
const MAX_DPR = 3;

export function DrawingScreen() {
  const { profile } = useProfile();
  const profileId = profile?.id ?? '';
  const [ops, setOps] = useState<SketchOp[]>(() => parseSketch(loadSketch(profileId)));
  const [ink, setInk] = useState<InkId>('blue');
  const [stamp, setStamp] = useState<StampId>('star');
  const [tray, setTray] = useState<'inks' | 'stamps'>('inks');
  const [erasing, setErasing] = useState(false);
  const [sheetKey, setSheetKey] = useState(0);
  const [touching, setTouching] = useState(false);
  /** Tampon sous le doigt, pas encore posé. */
  const [held, setHeld] = useState<{ stamp: StampId; x: number; y: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const opsRef = useRef(ops);
  const imagesRef = useRef<StampImages>({});
  /** Gestes en cours, un par doigt : une main posée sur l'écran n'empêche pas un doigt de dessiner. */
  const activeRef = useRef(new Map<number, SketchOp>());

  const pause = useReviewPause();
  const softEnd = useSoftEnd({ busy: touching || pause.open, onTimeUp: async () => commitAll() });

  function context(): CanvasRenderingContext2D | null {
    return canvasRef.current?.getContext('2d') ?? null;
  }

  function repaint() {
    const ctx = context();
    if (!ctx) return;
    paintSheet(ctx, opsRef.current, imagesRef.current);
    for (const op of activeRef.current.values()) if (op.k === 'line') paintLine(ctx, op, 0, false);
  }

  /** Change la feuille : mémoire, téléphone, écran. */
  function update(next: SketchOp[]) {
    opsRef.current = next;
    setOps(next);
    saveSketch(profileId, JSON.stringify(next));
  }

  // Taille du canvas = celle de la feuille à l'écran ; tout est redessiné si elle change.
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const resize = () => {
      const { clientWidth, clientHeight } = canvas;
      if (!clientWidth || !clientHeight) return;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      canvas.width = Math.round(clientWidth * dpr);
      canvas.height = Math.round(clientHeight * dpr);
      const scale = canvas.width / SHEET_W;
      context()?.setTransform(scale, 0, 0, scale, 0, 0);
      repaint();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  // Images des tampons, puis un nouveau passage pour ceux d'une feuille retrouvée.
  useEffect(() => {
    let alive = true;
    void Promise.allSettled(
      STAMPS.map(async ({ id, char }) => {
        const img = new Image();
        img.src = emojiUrl(char);
        await img.decode();
        imagesRef.current[id] = img;
      }),
    ).then(() => {
      if (alive) repaint();
    });
    return () => {
      alive = false;
    };
  }, []);

  // Sortie pendant un geste (retour Android) : ce qui est tracé est gardé.
  useEffect(() => () => commitAll(), []);

  function toSheet(ev: PointerEvent): { x: number; y: number } {
    const rect = (canvasRef.current as HTMLCanvasElement).getBoundingClientRect();
    const unit = SHEET_W / rect.width;
    return { x: Math.round((ev.clientX - rect.left) * unit), y: Math.round((ev.clientY - rect.top) * unit) };
  }

  function onPointerDown(ev: PointerEvent) {
    if (pause.open || softEnd.endedRef.current || ev.button > 0) return;
    ev.preventDefault();
    canvasRef.current?.setPointerCapture(ev.pointerId);
    const { x, y } = toSheet(ev);
    setTouching(true);
    if (tray === 'stamps' && !erasing) {
      // Un seul tampon à la fois : une paume ne doit pas en semer.
      if (activeRef.current.size > 0) return;
      activeRef.current.set(ev.pointerId, { k: 'stamp', stamp, x, y });
      setHeld({ stamp, x, y });
      return;
    }
    const line: LineOp = { k: 'line', ink: erasing ? null : ink, pts: [x, y] };
    activeRef.current.set(ev.pointerId, line);
    const ctx = context();
    if (ctx) paintLine(ctx, line, 0, false);
  }

  function onPointerMove(ev: PointerEvent) {
    const op = activeRef.current.get(ev.pointerId);
    if (!op || op.k === 'clear') return;
    const { x, y } = toSheet(ev);
    if (op.k === 'stamp') {
      op.x = x;
      op.y = y;
      setHeld({ stamp: op.stamp, x, y });
      return;
    }
    const from = op.pts.length / 2;
    const ctx = context();
    if (addPoint(op.pts, x, y) && ctx) paintLine(ctx, op, from, false);
  }

  function commit(pointerId: number) {
    const op = activeRef.current.get(pointerId);
    if (!op) return;
    activeRef.current.delete(pointerId);
    update(addOp(opsRef.current, op));
    const ctx = context();
    if (op.k === 'line') {
      if (ctx) paintLine(ctx, op, op.pts.length / 2);
    } else {
      setHeld(null);
      repaint();
    }
  }

  function commitAll() {
    for (const id of [...activeRef.current.keys()]) commit(id);
  }

  function onPointerEnd(ev: PointerEvent) {
    if (activeRef.current.get(ev.pointerId)?.k === 'stamp') playPour();
    commit(ev.pointerId);
    if (activeRef.current.size > 0) return;
    setTouching(false);
    pause.checkpoint(() => {});
  }

  function onUndo() {
    playTap();
    update(undo(opsRef.current));
    repaint();
  }

  function onNewSheet() {
    playTap();
    commitAll();
    update(addOp(opsRef.current, { k: 'clear' }));
    setSheetKey((k) => k + 1);
    repaint();
  }

  if (!profile) return null;

  const blank = isBlank(ops);
  const showStamps = tray === 'stamps';

  return (
    <div class="screen drw-screen" data-testid="drawing" data-ops={ops.length}>
      <GameBackdrop />
      {pause.overlay}
      <div class="drw-bar">
        <IconButton size={56} onClick={() => returnTo('hub')} aria-label="Retour à l'accueil" data-testid="to-hub">
          <Icon name="home" size={36} />
        </IconButton>
        <div class="drw-tools">
          <IconButton size={56} onClick={onNewSheet} disabled={blank} aria-label="Feuille neuve" data-testid="draw-new">
            <Icon name="sheet" size={36} />
          </IconButton>
          <button
            type="button"
            class="relief drw-eraser"
            aria-label="Gomme"
            aria-pressed={erasing}
            data-testid="draw-eraser"
            onClick={() => {
              playTap();
              setErasing(!erasing);
            }}
          >
            <Icon name="eraser" size={38} />
          </button>
          <IconButton size={56} onClick={onUndo} disabled={ops.length === 0} aria-label="Annuler" data-testid="draw-undo">
            <Icon name="undo" size={36} />
          </IconButton>
        </div>
      </div>

      <div class="drw-sheet" data-fresh={sheetKey > 0 ? sheetKey % 2 : undefined}>
        <canvas
          ref={canvasRef}
          class="drw-canvas"
          data-testid="draw-canvas"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
        />
        {held && (
          <img
            class="drw-held"
            src={emojiUrl(STAMPS.find((s) => s.id === held.stamp)?.char ?? '')}
            alt=""
            style={{
              width: `${(STAMP_W / SHEET_W) * 100}%`,
              left: `${(held.x / SHEET_W) * 100}%`,
              top: `${(held.y / SHEET_W) * (canvasRef.current?.clientWidth ?? 0)}px`,
            }}
          />
        )}
      </div>

      <div class="plateau drw-tray">
        {showStamps
          ? STAMPS.map((s) => (
              <button
                key={s.id}
                type="button"
                class="relief drw-cell"
                aria-label={s.label}
                aria-pressed={!erasing && stamp === s.id}
                data-testid={`stamp-${s.id}`}
                onClick={() => {
                  playTap();
                  setStamp(s.id);
                  setErasing(false);
                }}
              >
                <Emoji char={s.char} />
              </button>
            ))
          : INKS.map((i) => (
              <button
                key={i.id}
                type="button"
                class="relief drw-cell drw-cell--ink"
                style={{ '--c': i.hex }}
                aria-label={i.label}
                aria-pressed={!erasing && ink === i.id}
                data-testid={`ink-${i.id}`}
                onClick={() => {
                  playTap();
                  setInk(i.id);
                  setErasing(false);
                }}
              />
            ))}
        <button
          key="flip"
          type="button"
          class="relief drw-cell drw-cell--flip"
          aria-label={showStamps ? 'Couleurs' : 'Tampons'}
          data-testid="draw-flip"
          onClick={() => {
            playTap();
            setTray(showStamps ? 'inks' : 'stamps');
            setErasing(false);
          }}
        >
          <Icon name={showStamps ? 'edit' : 'stamp'} size={42} />
        </button>
      </div>
    </div>
  );
}
