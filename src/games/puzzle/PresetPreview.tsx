// Illustration d'une difficulté pour un jeu (écran de choix) : SVG décoratif, déduit des vrais paramètres.
import type { PuzzlePreset } from '../../socle/storage/puzzles';
import type { HubPuzzleId } from './presets';
import chestUrl from '../../socle/ui/icons/relief/robot-coffre.webp?url';
import robotUrl from '../../socle/ui/icons/relief/robot-perso.webp?url';
import rockUrl from '../../socle/ui/icons/relief/robot-rocher.webp?url';
import { mazePreview, memoryPreview, orderPreview, robotPreview } from './previewGeometry';

const STAR_PATH = 'M0 -9l2.6 5.6 6 .7-4.5 4 1.3 6-5.4-3.2-5.4 3.2 1.3-6-4.5-4 6-.7z';
const BAR_COLORS = ['#5aaeee', '#ffc93c', '#f0565f', '#6cc763'];
const BAR_EDGES = ['#2f78b5', '#c98d10', '#a8303b', '#3c8a38'];

/** Un bloc de pâte à plat : tranche foncée dessous, reflet en haut. */
function Clay({ x, y, w, h, r, fill, edge, d = 4 }: { x: number; y: number; w: number; h: number; r: number; fill: string; edge: string; d?: number }) {
  return (
    <>
      <rect x={x} y={y + d} width={w} height={h - d} rx={r} fill={edge} />
      <rect x={x} y={y} width={w} height={h - d} rx={r} fill={fill} />
      <rect x={x + r * 0.55} y={y + 2} width={w - r * 1.1} height={Math.min(5, h * 0.12)} rx="2.5" fill="#fff" opacity="0.45" />
    </>
  );
}

/** Plateau de bois et son fond, commun au labyrinthe et au robot. */
function Board({ total, floor }: { total: number; floor: string }) {
  return (
    <>
      <rect x="-9" y="-5" width={total + 18} height={total + 18} rx="14" fill="#8f5c2b" />
      <rect x="-9" y="-9" width={total + 18} height={total + 18} rx="14" fill="#c98d54" />
      <rect width={total} height={total} rx="7" fill={floor} />
    </>
  );
}

export function PresetPreview({ game, preset }: { game: HubPuzzleId; preset: PuzzlePreset }) {
  if (game === 'memory') return <MemoryDrawing preset={preset} />;
  if (game === 'order') return <OrderDrawing preset={preset} />;
  if (game === 'maze') return <MazeDrawing preset={preset} />;
  return <RobotDrawing preset={preset} />;
}

function MemoryDrawing({ preset }: { preset: PuzzlePreset }) {
  const { cols, rows, count } = memoryPreview(preset);
  const w = 30;
  const h = 42;
  const gap = 8;
  const width = cols * w + (cols - 1) * gap;
  const height = rows * h + (rows - 1) * gap;
  return (
    <svg class="puzzle-preview" viewBox={`0 0 ${width} ${height}`} aria-hidden="true" focusable="false">
      {Array.from({ length: count }, (_, i) => {
        const x = (i % cols) * (w + gap);
        const y = Math.floor(i / cols) * (h + gap);
        return (
          <g key={i}>
            <Clay x={x} y={y} w={w} h={h} r={7} fill="#b9a4f2" edge="#8068c4" />
            <path transform={`translate(${x + w / 2} ${y + h / 2})`} d={STAR_PATH} fill="#c98d10" />
            <path transform={`translate(${x + w / 2} ${y + h / 2 - 2})`} d={STAR_PATH} fill="#ffd34d" />
          </g>
        );
      })}
    </svg>
  );
}

function OrderDrawing({ preset }: { preset: PuzzlePreset }) {
  const { heights } = orderPreview(preset);
  const w = 26;
  const gap = 10;
  const max = 100;
  const width = heights.length * w + (heights.length - 1) * gap;
  return (
    <svg class="puzzle-preview" viewBox={`0 0 ${width} ${max}`} aria-hidden="true" focusable="false">
      {heights.map((hf, i) => {
        const h = Math.round(max * (0.25 + 0.75 * hf));
        return (
          <Clay
            key={i}
            x={i * (w + gap)}
            y={max - h}
            w={w}
            h={h}
            r={8}
            fill={BAR_COLORS[i % BAR_COLORS.length]!}
            edge={BAR_EDGES[i % BAR_EDGES.length]!}
          />
        );
      })}
    </svg>
  );
}

function MazeDrawing({ preset }: { preset: PuzzlePreset }) {
  const { size, path } = mazePreview(preset);
  const u = 28;
  const total = size * u;
  const pts = path.map((c) => `${c.col * u + u / 2},${c.row * u + u / 2}`).join(' ');
  const first = path[0];
  const last = path[path.length - 1];
  return (
    <svg class="puzzle-preview" viewBox={`-9 -9 ${total + 18} ${total + 22}`} aria-hidden="true" focusable="false">
      <Board total={total} floor="#f7e0ad" />
      {Array.from({ length: size - 1 }, (_, i) => (
        <g key={i} stroke="#e2c386" stroke-width="1.5">
          <line x1={(i + 1) * u} y1="0" x2={(i + 1) * u} y2={total} />
          <line x1="0" y1={(i + 1) * u} x2={total} y2={(i + 1) * u} />
        </g>
      ))}
      <polyline points={pts} transform="translate(0 3)" fill="none" stroke="#b85f14" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" />
      <polyline points={pts} fill="none" stroke="#ff9d3c" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" />
      <polyline points={pts} transform="translate(-1.5 -2)" fill="none" stroke="#ffd0a0" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
      {first && <circle cx={first.col * u + u / 2} cy={first.row * u + u / 2} r="8" fill="#e63946" />}
      {last && <circle cx={last.col * u + u / 2} cy={last.row * u + u / 2} r="8" fill="#1f78d1" />}
    </svg>
  );
}

function RobotDrawing({ preset }: { preset: PuzzlePreset }) {
  const { size, robot, target, obstacles } = robotPreview(preset);
  const u = 28;
  const total = size * u;
  return (
    <svg class="puzzle-preview" viewBox={`-9 -9 ${total + 18} ${total + 22}`} aria-hidden="true" focusable="false">
      <Board total={total} floor="#84c94f" />
      {Array.from({ length: size - 1 }, (_, i) => (
        <g key={i} stroke="#67aa38" stroke-width="1.5">
          <line x1={(i + 1) * u} y1="0" x2={(i + 1) * u} y2={total} />
          <line x1="0" y1={(i + 1) * u} x2={total} y2={(i + 1) * u} />
        </g>
      ))}
      {obstacles.map((o, i) => (
        <image key={i} href={rockUrl} x={o.col * u + 2} y={o.row * u + 2} width={u - 4} height={u - 4} />
      ))}
      <image href={chestUrl} x={target.col * u + 1} y={target.row * u + 1} width={u - 2} height={u - 2} />
      <image href={robotUrl} x={robot.col * u} y={robot.row * u} width={u} height={u} />
    </svg>
  );
}
