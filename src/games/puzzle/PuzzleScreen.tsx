// Écran générique des jeux libres du hub (docs/specs/JEUX-LOGIQUE.md §4, JEUX-MATERNELLE.md) : memory, ranger, labyrinthe,
// robot. Phase `choose` (« trois portes » : un tap sur la difficulté 1, 2 ou 3 étoiles lance la partie), puis `play` : une manche = une
// partie, jouée par la vue de la mécanique avec le même contrat à plusieurs coups que les anciens niveaux de compétences.
// La partie est créée au premier tap de l'enfant (A9), jamais à l'affichage.
import { useEffect, useRef, useState } from 'preact/hooks';
import { returnTo } from '../../socle/app/routes';
import { useProfile } from '../../socle/app/context';
import { createRng } from '../../engine/rng';
import { MISS, type ChoiceId, type Round } from '../../engine/types';
import { getMechanic } from '../../mechanics';
import {
  abandonPuzzle,
  completePuzzle,
  listPuzzles,
  PUZZLE_PRESETS,
  recordPuzzleMiss,
  startPuzzle,
  type PuzzlePreset,
} from '../../socle/storage/puzzles';
import type { GameEndReason } from '../../socle/storage/types';
import { Emoji } from '../../socle/ui/Emoji';
import { GameBackdrop } from '../../screens/map/GameBackdrop';
import { GameIcon } from '../../socle/ui/icons/GameIcon';
import { Icon } from '../../socle/ui/icons/Icon';
import { IconButton } from '../../socle/ui/IconButton';
import { playError, playSuccess, playTap } from '../../socle/ui/sound';
import { useActiveClock } from '../useActiveClock';
import { useReviewPause } from '../pause/useReviewPause';
import { useSoftEnd } from '../useSoftEnd';
import { PresetPreview } from './PresetPreview';
import { PUZZLE_PRESET_PARAMS, type HubPuzzleId } from './presets';
import { lastPresetPlayed } from './previewGeometry';
import './puzzle.css';

export interface PuzzleScreenProps {
  game: HubPuzzleId;
}

const DEFAULT_SOLVED_DELAY_MS = 900;
/** Pastilles affichées au plus (le compteur exact reste dans `data-count`). */
const MAX_DOTS = 8;

interface RecordSlot {
  id: string | null;
  /** Premier tap reçu : la création de la partie est en file. */
  started: boolean;
  /** Résolue ou close : plus rien à écrire. */
  closed: boolean;
}

const STAR_COUNT: Record<PuzzlePreset, number> = { easy: 1, medium: 2, hard: 3 };

export function PuzzleScreen({ game }: PuzzleScreenProps) {
  const { profile } = useProfile();
  const mechanic = getMechanic(game);
  const [phase, setPhase] = useState<'choose' | 'play'>('choose');
  const [preset, setPreset] = useState<PuzzlePreset>('easy');
  const [round, setRound] = useState<Round<unknown> | null>(null);
  const [roundKey, setRoundKey] = useState(0);
  const [wrongChoices, setWrongChoices] = useState<ReadonlySet<ChoiceId>>(new Set());
  const [solved, setSolved] = useState(false);
  const [started, setStarted] = useState(false);
  const [solvedCount, setSolvedCount] = useState(0);
  const [lastPreset, setLastPreset] = useState<PuzzlePreset | null>(null);

  const presetRef = useRef<PuzzlePreset>('easy');
  const roundRef = useRef<Round<unknown> | null>(null);
  const solvedRef = useRef(false);
  const slotRef = useRef<RecordSlot>({ id: null, started: false, closed: true });
  const writeQueueRef = useRef<Promise<void>>(Promise.resolve());
  const timersRef = useRef(new Set<number>());
  const unmountedRef = useRef(false);
  const clock = useActiveClock();

  // Pause de révision : posée au début de la manche suivante, jamais au milieu d'une manche (PAUSES-REVISION.md §2.1).
  const pause = useReviewPause();

  // Une manche commencée et pas encore remplacée (animation de réussite comprise) est une unité en cours.
  const softEnd = useSoftEnd({
    busy: started || pause.open,
    onTimeUp: async () => {
      await closeRecord('time-up');
    },
  });

  /** Dernière difficulté jouée à ce jeu (parties déjà écrites : on attend la file d'écriture). */
  function refreshLastPreset() {
    if (!profile) return;
    void writeQueueRef.current
      .then(() => listPuzzles(profile.id, game))
      .then((records) => {
        if (!unmountedRef.current) setLastPreset(lastPresetPlayed(records, game));
      })
      .catch((err) => console.error('puzzle history failed', err));
  }

  useEffect(() => {
    unmountedRef.current = false;
    refreshLastPreset();
    const timers = timersRef.current;
    return () => {
      unmountedRef.current = true;
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
      if (softEnd.endedRef.current) return;
      void closeRecord(softEnd.exitReason());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function later(fn: () => void, ms: number) {
    const id = window.setTimeout(() => {
      timersRef.current.delete(id);
      fn();
    }, ms);
    timersRef.current.add(id);
  }

  function enqueue(task: () => Promise<void>): Promise<void> {
    writeQueueRef.current = writeQueueRef.current.then(task, task).catch((err) => {
      console.error('puzzle write failed', err);
    });
    return writeQueueRef.current;
  }

  /** Abandon ou interruption de la manche en cours ; sans effet si rien n'a été tapé ou si elle est résolue. */
  function closeRecord(reason: GameEndReason): Promise<void> {
    const slot = slotRef.current;
    const activeMs = clock.elapsed();
    return enqueue(async () => {
      if (slot.closed) return;
      slot.closed = true;
      if (slot.id) await abandonPuzzle(slot.id, reason, activeMs);
    });
  }

  /** Premier tap de la manche : crée la partie (arbitrage A9). */
  function ensureStarted() {
    const slot = slotRef.current;
    if (slot.started || slot.closed || !profile) return;
    slot.started = true;
    setStarted(true);
    enqueue(async () => {
      const created = await startPuzzle(profile.id, { game, preset: presetRef.current });
      slot.id = created.id;
    });
  }

  /** Début d'une unité : point de contrôle de la fin douce, puis nouvelle manche (graine nouvelle). */
  function startRound() {
    if (softEnd.checkpoint() || !mechanic) return;
    if (pause.checkpoint(startRound)) return;
    const params = PUZZLE_PRESET_PARAMS[game][presetRef.current];
    const seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
    const [next] = mechanic.generateRounds(params as never, 1, createRng(seed));
    if (!next) return;
    slotRef.current = { id: null, started: false, closed: false };
    roundRef.current = next;
    solvedRef.current = false;
    clock.reset();
    setRound(next);
    setRoundKey((k) => k + 1);
    setWrongChoices(new Set());
    setSolved(false);
    setStarted(false);
    setPhase('play');
  }

  function backToChoose() {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current.clear();
    void closeRecord(softEnd.exitReason());
    roundRef.current = null;
    setRound(null);
    setSolved(false);
    setStarted(false);
    setPhase('choose');
    refreshLastPreset();
  }

  function onChoose(choice: ChoiceId) {
    const current = roundRef.current;
    if (!current || solvedRef.current) return;
    ensureStarted();
    const slot = slotRef.current;
    const activeMs = clock.elapsed();
    if (choice === current.answer) {
      solvedRef.current = true;
      setSolved(true);
      setSolvedCount((n) => n + 1);
      playSuccess();
      enqueue(async () => {
        if (slot.closed) return;
        slot.closed = true;
        if (slot.id) await completePuzzle(slot.id, activeMs);
      });
      const delay = mechanic?.solvedDelayMs;
      later(startRound, (typeof delay === 'function' ? delay(current) : delay) ?? DEFAULT_SOLVED_DELAY_MS);
      return;
    }
    // MISS (budget de coups épuisé) ou tout autre choix : erreur douce, la manche continue.
    playError();
    if (choice !== MISS) setWrongChoices((prev) => new Set(prev).add(choice));
    enqueue(async () => {
      if (slot.closed || !slot.id) return;
      await recordPuzzleMiss(slot.id, activeMs);
    });
  }

  const goHome = () => returnTo('hub');

  if (!profile || !mechanic) return null;

  const homeButton = (
    <IconButton size={56} onClick={goHome} aria-label="Retour à l'accueil" data-testid="to-hub">
      <Icon name="home" size={36} />
    </IconButton>
  );

  if (phase === 'choose') {
    return (
      <div class="screen screen--puzzle" data-testid="puzzle" data-game={game} data-phase="choose" data-preset={preset}>
        <GameBackdrop veil="soft" />
        <div class="puzzle-topbar">{homeButton}</div>
        {pause.overlay}
        <div class="puzzle-choose">
          <div class="puzzle-choose__icon" aria-hidden="true">
            <GameIcon id={game} size={72} />
          </div>
          <div class="puzzle-doors" role="group" aria-label="Difficulté">
            {PUZZLE_PRESETS.map((p) => {
              const last = lastPreset === p;
              return (
                <button
                  key={p}
                  type="button"
                  class={`relief puzzle-door puzzle-door--${p}${last ? ' puzzle-door--last' : ''}`}
                  aria-label={`Jouer, ${STAR_COUNT[p]} étoile${STAR_COUNT[p] > 1 ? 's' : ''}`}
                  data-testid={`puzzle-preset-${p}`}
                  data-last={last ? 'true' : 'false'}
                  onClick={() => {
                    playTap();
                    presetRef.current = p;
                    setPreset(p);
                    startRound();
                  }}
                >
                  <span class="puzzle-door__preview">
                    <PresetPreview game={game} preset={p} />
                  </span>
                  <Stars count={STAR_COUNT[p]} size={32} column />
                  {last && <Emoji class="puzzle-door__pin" char={profile.avatar} />}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div class="screen screen--puzzle" data-testid="puzzle" data-game={game} data-phase="play" data-preset={preset}>
      <GameBackdrop />
      <div class="puzzle-topbar">
        {homeButton}
        <div class="puzzle-dots" data-testid="puzzle-solved" data-count={solvedCount}>
          {Array.from({ length: Math.min(solvedCount, MAX_DOTS) }, (_, i) => (
            <span key={i} class="puzzle-dot" />
          ))}
        </div>
        <button
          type="button"
          class="relief puzzle-level"
          aria-label="Changer de difficulté"
          data-testid="puzzle-level"
          onClick={() => {
            playTap();
            backToChoose();
          }}
        >
          <Stars count={STAR_COUNT[preset]} size={20} />
        </button>
      </div>
      {pause.overlay}
      <div class="puzzle-stage" onPointerDownCapture={ensureStarted}>
        {round && (
          <div class="play-round" data-answer={round.answer}>
            <mechanic.View
              key={roundKey}
              round={round}
              wrongChoices={wrongChoices}
              solved={solved}
              onChoose={onChoose}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function Stars({ count, size, column }: { count: number; size: number; column?: boolean }) {
  return (
    <span class={column ? 'puzzle-stars puzzle-stars--col' : 'puzzle-stars'} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <Icon key={i} name="star" size={size} />
      ))}
    </span>
  );
}
