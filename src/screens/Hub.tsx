// Écran hub (docs/specs/HUB.md §2.1, JARDIN.md) : avatar (→ profils), anneau de temps, et le jardin : la cabane mène à la
// lecture, chaque mini-jeu est un objet du décor. Aucun texte visible : seulement des aria-label, pour une enfant de 4 ans non lectrice.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Route } from '../socle/app/routes';
import { markHistoryAnchor, navigate, returnTo } from '../socle/app/routes';
import { useProfile } from '../socle/app/context';
import { useSession } from '../socle/app/SessionProvider';
import { ADVENTURE_GAME_ID, getGame, hubGameIds, resolveAvailability } from '../games';
import { playTap } from '../socle/ui/sound';
import { Emoji } from '../socle/ui/Emoji';
import { Icon } from '../socle/ui/icons/Icon';
import { TimeRing } from '../socle/ui/TimeRing';
import { worldIdAt } from './map/layout';
import { Garden } from './hub/Garden';
import { useGarden } from './hub/useGarden';
import './hub/hub.css';

type TileState = 'ready' | 'checking' | 'unavailable';

export function Hub() {
  const { profile } = useProfile();
  const { remainingRatio } = useSession();
  const [states, setStates] = useState<Record<string, TileState>>({});
  const leavingRef = useRef(false);

  // Retient l'entrée d'historique du hub : la maison de la carte et des jeux y remonte sans empiler
  // (HUB.md §2.4, §4.1).
  useEffect(() => {
    markHistoryAnchor('hub');
  }, []);

  // Le jeu d'aventure de la variante (la lecture dans Petits Lecteurs) a la tuile « carte », pas une tuile à lui.
  const gameIds = profile ? hubGameIds(profile) : [];
  // La liste ne change qu'avec le profil ou les jeux visibles : une chaîne stable évite de relancer
  // les vérifications de disponibilité à chaque rendu.
  // L'aventure de lecture a besoin de la voix : sa disponibilité est vérifiée comme celle d'un jeu (badge sur la carte).
  const adventureId = ADVENTURE_GAME_ID;
  const gameIdsKey = [adventureId, ...gameIds].join(',');

  // Chaque montage relance la vérification de disponibilité (§2.1) : au plus 2 s, jamais bloquante.
  useEffect(() => {
    leavingRef.current = false;
    if (!profile) return undefined;
    let cancelled = false;
    const ids = gameIdsKey ? gameIdsKey.split(',') : [];
    setStates((cur) => {
      const next: Record<string, TileState> = {};
      ids.forEach((id) => { next[id] = cur[id] ?? 'checking'; });
      return next;
    });
    ids.forEach((id) => {
      const game = getGame(id);
      if (!game) return;
      resolveAvailability(game).then((result) => {
        if (cancelled) return;
        setStates((cur) => ({ ...cur, [id]: result.available ? 'ready' : 'unavailable' }));
      });
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id, gameIdsKey]);

  const garden = useGarden(profile ?? null, gameIds);

  if (!profile) return null;

  const goTo = (route: Route) => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    playTap();
    navigate(route);
  };

  const mapState: TileState = states[adventureId] ?? 'checking';
  const muted = <Icon name="speaker-off" size={40} />;
  const openMap = () => goTo({ name: 'map' });

  return (
    <div class="hub" data-testid="hub">
      <Garden
        games={gameIds.flatMap((id) => {
          const game = getGame(id);
          if (!game) return [];
          const state: TileState = states[id] ?? (game.checkAvailability ? 'checking' : 'ready');
          return [{ id, label: game.tileLabel, state, badge: state === 'unavailable' ? muted : undefined, onOpen: () => goTo(game.route) }];
        })}
        school={{ sprite: 'reading', testId: 'hub-tile-map', label: 'Lecture', state: mapState, badge: mapState === 'unavailable' ? muted : undefined, onOpen: openMap }}
        map={{ world: worldIdAt(profile.seenWorld ?? 0), testId: 'hub-map-sign', onOpen: openMap }}
        {...garden}
        onOpenGardens={() => goTo({ name: 'garden' })}
      />
      <button
        type="button"
        class="hub-avatar"
        data-testid="hub-to-profiles"
        aria-label="Retour aux profils"
        onClick={() => returnTo('profiles')}
      >
        <Emoji char={profile.avatar} />
      </button>
      {remainingRatio !== null && <TimeRing ratio={remainingRatio} />}
    </div>
  );
}
