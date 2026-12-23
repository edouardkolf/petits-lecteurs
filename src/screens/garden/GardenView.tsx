// La vue des quatre jardins (`#/garden`, docs/specs/JARDIN.md) : au bout de l'arche du hub, tout ce qui a poussé se voit
// d'un coup. Un jardin par monde, le long du chemin ; on en touche un pour y entrer. Affichage seul, rien en base.
import { useEffect, useRef, useState } from 'preact/hooks';
import { useBox } from '../../games/coloring/useBox';
import { useProfile } from '../../socle/app/context';
import { markHistoryAnchor, navigate, returnTo } from '../../socle/app/routes';
import { useSession } from '../../socle/app/SessionProvider';
import { Emoji } from '../../socle/ui/Emoji';
import { Icon } from '../../socle/ui/icons/Icon';
import { IconButton } from '../../socle/ui/IconButton';
import { playTap } from '../../socle/ui/sound';
import { TimeRing } from '../../socle/ui/TimeRing';
import { fitScene, plantSprite, SCENE_H, SCENE_W } from '../hub/garden-layout';
import { SPRITES, SRC } from '../hub/sprites';
import { LEVELS_PER_WORLD, worldIdAt } from '../map/layout';
import { WORLD_META } from '../map/worlds';
import { openParcels } from './parcels';
import { useGardenPlants } from './useGardenPlants';
import { GARDEN_COUNT, STOPS, viewHole, viewZone } from './view';
import ground from './images/vue.webp';
import '../hub/garden.css';
import './garden-screen.css';

/** Les fleurs du hub, un peu réduites. */
const ZOOM = 0.86;

export function GardenView() {
  const { profile } = useProfile();
  const { remainingRatio } = useSession();
  const plants = useGardenPlants();
  const { ref, box } = useBox();
  const [shaken, setShaken] = useState<{ world: number; turn: number } | null>(null);
  const leavingRef = useRef(false);

  // On revient ici en sortant d'un jardin, sans empiler d'entrée d'historique.
  useEffect(() => {
    markHistoryAnchor('garden');
  }, []);

  if (!profile) return null;
  const fit = box ? fitScene(box.width, box.height) : null;
  const open = plants ? openParcels(plants) : 0;
  const stop = STOPS[Math.max(0, open - 1)]!;

  const enter = (world: number) => {
    if (leavingRef.current) return;
    if (world >= open) {
      // Pas encore ouvert : la brume frémit, rien ne gronde.
      setShaken((cur) => ({ world, turn: (cur?.turn ?? 0) + 1 }));
      return;
    }
    leavingRef.current = true;
    playTap();
    navigate({ name: 'garden', world });
  };

  return (
    <div class="screen screen--map gd gd-view" data-testid="garden-view" data-open={open}>
      <div class="map-home">
        <IconButton size={56} onClick={() => returnTo('hub')} aria-label="Retour à l'accueil" data-testid="to-hub">
          <Icon name="home" size={36} />
        </IconButton>
      </div>
      {remainingRatio !== null && <TimeRing ratio={remainingRatio} />}
      <div class="gd-view__box" ref={ref}>
        {fit && plants && (
          <div class="garden-scene" style={{ width: SCENE_W, height: SCENE_H, transform: `translate(${fit.left}px, ${fit.top}px) scale(${fit.k})` }}>
            <img class={`garden-ground${fit.left > 1 ? ' garden-ground--wide' : ''}`} src={ground} alt="" draggable={false} />
            {Array.from({ length: GARDEN_COUNT }, (_, world) => {
              const zone = viewZone(world);
              const id = worldIdAt(world);
              const closed = world >= open;
              const first = world * LEVELS_PER_WORLD;
              return (
                <button
                  key={closed && shaken?.world === world ? `${world}-${shaken.turn}` : world}
                  type="button"
                  class={`gd-view__garden${closed ? ' gd-view__garden--closed' : ''}${world === open - 1 ? ' gd-view__garden--here' : ''}${closed && shaken?.world === world ? ' gd-view__garden--shake' : ''}`}
                  data-testid={`garden-${world}`}
                  data-world={id}
                  data-state={closed ? 'closed' : 'open'}
                  data-blooms={plants.slice(first, first + LEVELS_PER_WORLD).filter((p) => p === 'bloom').length}
                  aria-label={`Le jardin de ${WORLD_META[id].label}`}
                  aria-disabled={closed ? 'true' : undefined}
                  style={zone}
                  onClick={() => enter(world)}
                >
                  {plants.slice(first, first + LEVELS_PER_WORLD).map((plant, slot) => {
                    const name = plantSprite(plant, first + slot);
                    if (!name) return null;
                    const s = SPRITES[name]!;
                    const [x, y] = viewHole(world, slot);
                    return (
                      <img
                        key={slot}
                        class="gd-view__plant"
                        src={SRC[name]}
                        alt=""
                        draggable={false}
                        style={{ left: x - zone.left - s.ax * ZOOM, top: y - zone.top - s.ay * ZOOM, width: s.w * ZOOM, height: s.h * ZOOM, zIndex: 9 - Math.floor(slot / 9) }}
                      />
                    );
                  })}
                  {closed && <span class="gd-view__mist" />}
                </button>
              );
            })}
            <span class="gd-view__me" data-testid="garden-me" aria-hidden="true" style={{ left: stop[0], top: stop[1] }}>
              <Emoji char={profile.avatar} />
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
