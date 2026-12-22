// Fête de fin de niveau gagné : une scène animée par monde (trois animaux au choix), jouée une seule fois, qui finit sur
// sa pose finale. L'objet que l'animal manipule est la lettre du niveau, ou une étoile pour les autres niveaux.
// Pas de voix ici : la musique de réussite est lancée par ReadingEnd.
import { useEffect, useState } from 'preact/hooks';
import { preloadImages } from './images';
import { renderScene, type RenderedScene } from './render';
import { loadScene } from './scenes';
import type { CelebrationWorld } from './types';
import './celebration.css';

interface CelebrationProps {
  world: CelebrationWorld;
  /** Clé de la scène, ex. 'foret-lapin'. */
  scene: string;
  /** Capitales du son ('A', 'CH'…) ou 'star'. */
  object: string;
  /** Un toucher sur la scène l'amène directement à sa pose finale. */
  skipped?: boolean;
  onTap?: () => void;
}

export function Celebration({ world, scene, object, skipped = false, onTap }: CelebrationProps) {
  const [rendered, setRendered] = useState<RenderedScene | null>(null);
  useEffect(() => {
    let alive = true;
    void loadScene(scene).then(async (module) => {
      if (!module || !alive) return;
      const next = renderScene(module, object);
      await preloadImages(next.svg);
      if (alive) setRendered(next);
    });
    return () => {
      alive = false;
    };
  }, [scene, object]);
  return (
    <div
      class={`cel${skipped ? ' cel--skipped' : ''}`}
      data-testid="reading-celebration"
      data-world={world}
      data-scene={scene}
      data-object={object === 'star' ? 'star' : object}
      role="img"
      aria-label={rendered?.title}
      onClick={onTap}
    >
      {rendered && (
        <>
          <style>{rendered.css}</style>
          <svg
            class="cel__svg"
            viewBox="0 0 412 915"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
            style={rendered.vars}
            dangerouslySetInnerHTML={{ __html: rendered.svg }}
          />
        </>
      )}
    </div>
  );
}
