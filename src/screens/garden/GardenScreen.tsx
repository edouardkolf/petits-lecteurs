// Un jardin vu de près (`#/garden/<monde>`, docs/specs/JARDIN.md) : les 26 fleurs d'un monde de la carte.
// Un lieu à revoir et à montrer : chaque fleur porte l'étiquette de son niveau et, touchée, dit ce qu'elle a appris.
// Rien à réussir ici, rien n'est écrit en base. La pousse du niveau en cours fait un petit bond, et on reste au jardin.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { LevelIcon, TRACK_COLORS } from '../../games/reading/LevelIcon';
import { LEVELS } from '../../games/reading/levels';
import { Pic } from '../../games/reading/views/PictureCard';
import { useBox } from '../../games/coloring/useBox';
import { useProfile } from '../../socle/app/context';
import { returnTo } from '../../socle/app/routes';
import { useSession } from '../../socle/app/SessionProvider';
import { Icon } from '../../socle/ui/icons/Icon';
import { IconButton } from '../../socle/ui/IconButton';
import { TimeRing } from '../../socle/ui/TimeRing';
import { cancelSpeech, speakSequence } from '../../socle/ui/voice';
import { plantSprite, type Plant } from '../hub/garden-layout';
import { SPRITES, SRC } from '../hub/sprites';
import { LEVELS_PER_WORLD, worldIdAt, type WorldId } from '../map/layout';
import { flowerTalk, type FlowerTalk } from './flower-talk';
import { focusPlant, holeAt, openParcels, PARCEL_H, PARCEL_W, parcelScale } from './parcels';
import { useGardenPlants } from './useGardenPlants';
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

interface Talking {
  index: number;
  /** Change à chaque toucher : la bulle et la fleur rejouent leur petit bond. */
  turn: number;
  talk: FlowerTalk;
}

export function GardenScreen({ world }: { world: number }) {
  const { profile } = useProfile();
  const { remainingRatio } = useSession();
  const plants = useGardenPlants();
  const [talking, setTalking] = useState<Talking | null>(null);
  const { ref, box } = useBox();
  const touches = useRef(new Map<number, number>());
  const turnRef = useRef(0);
  /** Combien de fois la pousse a été touchée : elle rejoue son bond à chaque fois. */
  const [sproutHops, setSproutHops] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  // En sortant : la voix se tait et la bulle en cours ne revient pas.
  useEffect(
    () => () => {
      turnRef.current += 1;
      cancelSpeech();
    },
    [],
  );

  const closed = plants !== null && world >= openParcels(plants);
  useEffect(() => {
    if (closed) returnTo('garden'); // adresse tapée à la main : ce jardin n'est pas encore ouvert
  }, [closed]);

  // On arrive devant la dernière fleur.
  useLayoutEffect(() => {
    if (!plants || !box) return;
    scrollRef.current?.querySelector(`[data-plant="${focusPlant(plants, world)}"]`)?.scrollIntoView({ block: 'center' });
  }, [plants !== null && box !== null]);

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

  const k = box ? parcelScale(box.width, box.height) : 1;

  return (
    <div class="screen screen--map gd" data-testid="big-garden" data-world={worldIdAt(world)}>
      <div class="map-home">
        <IconButton size={56} onClick={() => returnTo('garden')} aria-label="Retour aux jardins" data-testid="to-gardens">
          <Icon name="back" size={36} />
        </IconButton>
      </div>
      {remainingRatio !== null && <TimeRing ratio={remainingRatio} />}
      <div class="gd-view__box" ref={ref}>
        <div class="gd-scroll" ref={scrollRef}>
          {plants && box && !closed && (
            <div class="gd-track" style={{ width: PARCEL_W * k, height: PARCEL_H * k, marginLeft: (box.width - PARCEL_W * k) / 2 }}>
              <div class="gd-scale" style={{ width: PARCEL_W, transform: `scale(${k})` }}>
                <Parcel world={world} plants={plants} talking={talking} sproutHops={sproutHops} onFlower={touch} onSprout={() => setSproutHops((n) => n + 1)} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface ParcelProps {
  world: number;
  plants: readonly Plant[];
  talking: Talking | null;
  sproutHops: number;
  onFlower: (index: number) => void;
  onSprout: () => void;
}

function Parcel({ world, plants, talking, sproutHops, onFlower, onSprout }: ParcelProps) {
  const id = worldIdAt(world);
  const first = world * LEVELS_PER_WORLD;
  return (
    <section class="gd-parcel" data-world={id} style={{ width: PARCEL_W, height: PARCEL_H }}>
      <img class="gd-ground" src={GROUND[id]} alt="" draggable={false} />
      {plants.slice(first, first + LEVELS_PER_WORLD).map((plant, slot) => {
        const index = first + slot;
        const level = LEVELS[index];
        const name = plantSprite(plant, index);
        if (!name || !level) return null;
        const [x, y] = holeAt(slot);
        const s = SPRITES[name]!;
        const bloom = plant === 'bloom';
        const hop = !bloom ? sproutHops : talking?.index === index ? talking.turn : 0;
        const colors = TRACK_COLORS[level.track];
        return (
          <button
            key={index}
            type="button"
            class={`gd-plant${bloom ? '' : ' gd-plant--next'}`}
            data-testid={bloom ? 'garden-flower' : 'garden-sprout'}
            data-plant={index}
            data-level={level.id}
            aria-label={bloom ? `Fleur du niveau ${level.index}` : `Prochaine fleur, niveau ${level.index}`}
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
      {talking && <Bubble key={talking.turn} talk={talking.talk} slot={talking.index - first} />}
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
