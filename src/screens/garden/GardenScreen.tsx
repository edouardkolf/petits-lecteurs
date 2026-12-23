// Le grand jardin (`#/garden`, docs/specs/JARDIN.md §3) : toutes les fleurs gagnées, une parcelle par monde de la carte.
// Un lieu à revoir et à montrer : chaque fleur porte l'étiquette de son niveau et, touchée, dit ce qu'elle a appris.
// Rien à réussir ici, rien n'est écrit en base. La pousse du niveau en cours mène à la carte.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { LevelIcon, TRACK_COLORS } from '../../games/reading/LevelIcon';
import { LEVELS } from '../../games/reading/levels';
import { Pic } from '../../games/reading/views/PictureCard';
import { useProfile } from '../../socle/app/context';
import { navigate, returnTo } from '../../socle/app/routes';
import { useSession } from '../../socle/app/SessionProvider';
import { listReadings } from '../../socle/storage';
import { Icon } from '../../socle/ui/icons/Icon';
import { IconButton } from '../../socle/ui/IconButton';
import { playTap } from '../../socle/ui/sound';
import { TimeRing } from '../../socle/ui/TimeRing';
import { cancelSpeech, speakSequence } from '../../socle/ui/voice';
import { plantSprite, type Plant } from '../hub/garden-layout';
import { SPRITES, SRC } from '../hub/sprites';
import { readingPlants } from '../hub/useGarden';
import { LEVELS_PER_WORLD, WORLD_ORDER, worldIdAt, type WorldId } from '../map/layout';
import { flowerTalk, type FlowerTalk } from './flower-talk';
import { focusPlant, holeAt, openParcels, OVERLAP, PARCEL_H, PARCEL_W } from './parcels';
import sign from './images/etiquette.webp';
import forest from './images/foret.webp';
import sea from './images/mer.webp';
import mountain from './images/montagne.webp';
import clouds from './images/nuages.webp';
import '../../games/reading/reading.css';
import './garden-screen.css';

const GROUND: Record<WorldId, string> = { forest, sea, mountain, clouds };
/** Les fleurs du hub, vues de près. */
const ZOOM = 1.8;
/** La bulle reste au moins ce temps, même sans voix, et un peu après la fin de la phrase. */
const BUBBLE_MIN_MS = 2600;
const BUBBLE_AFTER_MS = 900;
/** Largeur au-delà de laquelle le jardin ne grossit plus (tablette). */
const MAX_WIDTH = 620;
/** Ce qu'on devine de la parcelle suivante, dans la brume. */
const TEASER_H = 150;

interface Talking {
  index: number;
  /** Change à chaque toucher : la bulle et la fleur rejouent leur petit bond. */
  turn: number;
  talk: FlowerTalk;
}

export function GardenScreen() {
  const { profile } = useProfile();
  const { remainingRatio } = useSession();
  const [plants, setPlants] = useState<Plant[] | null>(null);
  const [talking, setTalking] = useState<Talking | null>(null);
  const [width, setWidth] = useState(() => window.innerWidth || PARCEL_W);
  const touches = useRef(new Map<number, number>());
  const turnRef = useRef(0);
  const leavingRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!profile) return undefined;
    let cancelled = false;
    listReadings(profile.id)
      .then((records) => !cancelled && setPlants(readingPlants(records, profile)))
      .catch((err) => {
        console.error('GardenScreen load failed', err);
        if (!cancelled) setPlants(readingPlants([], profile));
      });
    return () => {
      cancelled = true;
      turnRef.current += 1;
      cancelSpeech();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth || PARCEL_W);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // On arrive devant la dernière fleur.
  useLayoutEffect(() => {
    if (!plants) return;
    scrollRef.current?.querySelector(`[data-plant="${focusPlant(plants)}"]`)?.scrollIntoView({ block: 'center' });
  }, [plants !== null]);

  if (!profile) return null;

  const touch = async (index: number) => {
    const n = touches.current.get(index) ?? 0;
    touches.current.set(index, n + 1);
    const turn = (turnRef.current += 1);
    const talk = flowerTalk(LEVELS[index]!, n);
    setTalking({ index, turn, talk });
    const least = new Promise((resolve) => window.setTimeout(resolve, BUBBLE_MIN_MS));
    const result = await speakSequence(talk.steps).catch(() => 'error' as const);
    if (result === 'ended') await new Promise((resolve) => window.setTimeout(resolve, BUBBLE_AFTER_MS));
    await least;
    if (turnRef.current === turn) setTalking(null);
  };

  const play = () => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    playTap();
    navigate({ name: 'map' });
  };

  const k = Math.min(width, MAX_WIDTH) / PARCEL_W;
  const open = plants ? openParcels(plants) : 0;
  const teaser = open < WORLD_ORDER.length ? worldIdAt(open) : null;

  return (
    <div class="screen screen--map gd" data-testid="big-garden" data-parcels={open} data-world={open > 0 ? worldIdAt(open - 1) : undefined}>
      <div class="map-home">
        <IconButton size={56} onClick={() => returnTo('hub')} aria-label="Retour à l'accueil" data-testid="to-hub">
          <Icon name="home" size={36} />
        </IconButton>
      </div>
      {remainingRatio !== null && <TimeRing ratio={remainingRatio} />}
      <div class="gd-scroll" ref={scrollRef}>
        {plants && (
          <div class="gd-track" style={{ width: PARCEL_W * k, height: ((PARCEL_H - OVERLAP) * open + OVERLAP + (teaser ? TEASER_H - OVERLAP : 0)) * k }}>
            <div class="gd-scale" style={{ width: PARCEL_W, transform: `scale(${k})` }}>
              {teaser && (
                <div class="gd-teaser" aria-hidden="true" style={{ height: TEASER_H }}>
                  <img src={GROUND[teaser]} alt="" draggable={false} />
                </div>
              )}
              {Array.from({ length: open }, (_, i) => open - 1 - i).map((world, order) => (
                <Parcel
                  key={world}
                  world={world}
                  top={(teaser ? TEASER_H - OVERLAP : 0) + order * (PARCEL_H - OVERLAP)}
                  depth={open - order}
                  plants={plants}
                  talking={talking}
                  onFlower={touch}
                  onSprout={play}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface ParcelProps {
  world: number;
  top: number;
  depth: number;
  plants: readonly Plant[];
  talking: Talking | null;
  onFlower: (index: number) => void;
  onSprout: () => void;
}

function Parcel({ world, top, depth, plants, talking, onFlower, onSprout }: ParcelProps) {
  const id = worldIdAt(world);
  const first = world * LEVELS_PER_WORLD;
  const speaking = talking && Math.floor(talking.index / LEVELS_PER_WORLD) === world ? talking : null;
  return (
    <section class="gd-parcel" data-world={id} style={{ top, width: PARCEL_W, height: PARCEL_H, zIndex: speaking ? 20 : depth }}>
      <img class="gd-ground" src={GROUND[id]} alt="" draggable={false} />
      {plants.slice(first, first + LEVELS_PER_WORLD).map((plant, slot) => {
        const index = first + slot;
        const level = LEVELS[index];
        const name = plantSprite(plant, index);
        if (!name || !level) return null;
        const [x, y] = holeAt(slot);
        const s = SPRITES[name]!;
        const bloom = plant === 'bloom';
        const hop = speaking?.index === index ? speaking.turn : 0;
        const colors = TRACK_COLORS[level.track];
        return (
          <button
            key={index}
            type="button"
            class={`gd-plant${bloom ? '' : ' gd-plant--next'}`}
            data-testid={bloom ? 'garden-flower' : 'garden-sprout'}
            data-plant={index}
            data-level={level.id}
            aria-label={bloom ? `Fleur du niveau ${level.index}` : `Jouer au niveau ${level.index}`}
            style={{ left: x - 42, top: y - 58, zIndex: Math.round(y), '--m-main': colors.main, '--m-dark': colors.dark }}
            onClick={() => (bloom ? onFlower(index) : onSprout())}
          >
            <img
              key={hop}
              class={`gd-sprite${hop ? ' gd-sprite--hop' : ''}`}
              src={SRC[name]}
              alt=""
              draggable={false}
              style={{ left: 42 - s.ax * ZOOM, top: 58 - s.ay * ZOOM, width: s.w * ZOOM, height: s.h * ZOOM, transformOrigin: `${s.ax * ZOOM}px ${s.ay * ZOOM}px` }}
            />
            <span class="gd-sign">
              <img src={sign} alt="" draggable={false} />
              <span class="gd-sign__face">
                <LevelIcon level={level} />
              </span>
            </span>
          </button>
        );
      })}
      {speaking && <Bubble key={speaking.turn} talk={speaking.talk} slot={speaking.index - first} />}
    </section>
  );
}

/** Ce que dit la fleur, en grand au-dessus d'elle : la lettre ou la syllabe, l'image du mot, les points du tambour. */
function Bubble({ talk, slot }: { talk: FlowerTalk; slot: number }) {
  const [x, y] = holeAt(slot);
  const wide = (talk.glyph?.length ?? 0) > 3;
  return (
    <div class="gd-bubble-at" style={{ left: Math.min(PARCEL_W - 124, Math.max(124, x)), top: y - 76, '--tail': `${x - Math.min(PARCEL_W - 124, Math.max(124, x))}px` }}>
      <div class={`plaque gd-bubble${wide ? ' gd-bubble--wide' : ''}`} data-testid="garden-bubble" data-glyph={talk.glyph} data-pictures={talk.pictures.join(' ')} aria-hidden="true">
        {talk.glyph && <span class="gd-bubble__glyph">{talk.glyph}</span>}
        {talk.pictures.map((id) => (
          <Pic key={id} id={id} />
        ))}
        {talk.dots && (
          <span class="gd-bubble__dots">
            {Array.from({ length: talk.dots }, (_, i) => (
              <i key={i} />
            ))}
          </span>
        )}
      </div>
    </div>
  );
}
