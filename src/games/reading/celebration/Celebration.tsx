// Fête de fin de niveau gagné : une petite histoire en 3D temps réel (trois animaux au choix par monde). La lettre du
// niveau, ou une étoile, tombe du ciel ; l'animal l'attrape et danse avec, sans fin. Aucune voix ici.
// Sans 3D matérielle (vieux téléphone, contexte refusé, fichier absent), une fête simple prend le relais : le décor et la lettre.
import { useEffect, useRef, useState } from 'preact/hooks';
import { backdropUrl, loadScene, sceneTitle } from './scenes';
import type { CelebrationWorld, Fete3D } from './types';
import './celebration.css';

interface CelebrationProps {
  world: CelebrationWorld;
  /** Clé de la scène, ex. 'foret-lapin'. */
  scene: string;
  /** Capitales du son ('A', 'CH'…) ou 'star'. */
  object: string;
  /** Un toucher sur la scène l'amène directement à la danse finale. */
  skipped?: boolean;
  onTap?: () => void;
  /** L'animal vient d'attraper la lettre. */
  onCatch?: () => void;
  /** Le geste principal est fini : l'enfant peut continuer. */
  onDone?: () => void;
}

/** Temps de danse avant de proposer de continuer, et avant la pose fixe du mode « mouvement réduit ». */
const DANCE_S = 0.7;
const STILL_S = 1.1;
/** Au-delà, on n'attend plus la 3D : la fête simple la remplace. */
const LOAD_LIMIT_MS = 7000;
/** Une image doit être prête en moins de 21 ms (environ 48 par seconde), sinon on allège. */
const BUDGET_MS = 21;
/** Le rodage caché ne fait pas attendre plus longtemps que ça ; au-dessus de 8 images par seconde, on garde la 3D. */
const WARM_UP_MS = 1500;
const TOO_SLOW_MS = 120;
const QUALITY_KEY = 'pl.fete.qualite';

interface Quality {
  /** Couches de pelage : 1, 0,5 ou 0. */
  fur: number;
  dpr: number;
}

function savedQuality(): Quality {
  const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 2);
  try {
    const q: unknown = JSON.parse(localStorage.getItem(QUALITY_KEY) ?? 'null');
    if (q && typeof q === 'object' && 'fur' in q && 'dpr' in q && typeof q.fur === 'number' && typeof q.dpr === 'number') {
      return { fur: q.fur, dpr: Math.min(dpr, Math.max(1, q.dpr)) };
    }
  } catch {
    // stockage indisponible : on mesure à nouveau
  }
  return { fur: 1, dpr };
}

/** Un cran plus léger ; false s'il n'y en a plus. */
function lighten(q: Quality): boolean {
  if (q.fur > 0) q.fur -= 0.5;
  else if (q.dpr > 1.5) q.dpr = 1.5;
  else if (q.dpr > 1) q.dpr = Math.max(1, q.dpr - 0.25);
  else return false;
  try {
    localStorage.setItem(QUALITY_KEY, JSON.stringify(q));
  } catch {
    // sans conséquence : on mesurera à nouveau
  }
  return true;
}

const reducedMotion = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
const nextFrame = () => new Promise<number>((ok) => requestAnimationFrame(ok));

export function Celebration({ world, scene, object, skipped = false, onTap, onCatch, onDone }: CelebrationProps) {
  const host = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<'wait' | 'live' | 'simple'>('wait');
  const live = useRef({ skipped, onCatch, onDone });
  live.current = { skipped, onCatch, onDone };

  useEffect(() => {
    const box = host.current;
    if (!box) return;
    let alive = true;
    let fete: Fete3D | null = null;
    let raf = 0;
    const canvas = document.createElement('canvas');
    canvas.className = 'cel__canvas';
    const quality = savedQuality();
    // La scène est cadrée pour un téléphone tenu droit ; sur un écran large, elle reste centrée sur le décor flou.
    const resize = () => {
      const height = box.clientHeight;
      const width = Math.min(box.clientWidth, Math.round(height * 0.66));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      fete?.taille(width, height, quality.dpr);
    };
    const simple = () => {
      if (!alive) return;
      alive = false;
      cancelAnimationFrame(raf);
      canvas.removeEventListener('webglcontextlost', onLost);
      fete?.fini();
      fete = null;
      setMode('simple');
      live.current.onCatch?.();
      live.current.onDone?.();
    };
    const limit = window.setTimeout(simple, LOAD_LIMIT_MS);

    const play = async () => {
      const loaded = await loadScene(scene);
      if (!alive) return;
      if (!loaded) return simple();
      box.prepend(canvas);
      fete = loaded.module.scene(canvas, object, loaded.matiere);
      fete.qualite(quality.fur);
      resize();
      await fete.pret;
      // Rodage caché : prépare les matières, mesure quelques images et allège tout de suite si le téléphone peine.
      const still = reducedMotion();
      fete.aller(0.01);
      fete.aller(fete.capture + 0.6);
      window.clearTimeout(limit);
      const warmUpEnd = performance.now() + WARM_UP_MS;
      let ms = 0;
      do {
        const times: number[] = [];
        for (let k = 0; k < 9; k += 1) {
          const now = await nextFrame();
          if (!alive) return;
          if (k > 1) times.push(now);
          if (times.length > 2 && now - (times[0] as number) > 300) break; // très lent : inutile d'insister
          fete.aller(fete.capture + 0.2 + k * 0.05);
          if (k === 0) fete.sync();
        }
        ms = ((times[times.length - 1] as number) - (times[0] as number)) / (times.length - 1);
        if (still || ms <= BUDGET_MS || !lighten(quality)) break;
        if (ms > BUDGET_MS * 2) lighten(quality);
        fete.qualite(quality.fur);
        resize();
      } while (performance.now() < warmUpEnd);
      if (ms > TOO_SLOW_MS && !still) return simple();

      const capture = fete.capture;
      let t = still ? capture + STILL_S : 0;
      let last = 0;
      let caught = false;
      let done = false;
      let slow = 0;
      const tick = (now: number) => {
        if (!alive || !fete) return;
        const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
        // Téléphone qui chauffe en cours de route : une seconde trop lente fait descendre d'un cran.
        slow = dt > 0 && dt < 0.1 ? Math.max(0, slow + (dt * 1000 > BUDGET_MS + 4 ? 1 : -1)) : slow;
        if (slow > 40) {
          slow = 0;
          if (lighten(quality)) {
            fete.qualite(quality.fur);
            resize();
          }
        }
        last = now;
        if (live.current.skipped && t < capture + 0.4) t = capture + 0.4;
        else if (!still) t += dt;
        fete.aller(t);
        if (!caught && t >= capture) {
          caught = true;
          live.current.onCatch?.();
        }
        if (!done && t >= capture + DANCE_S) {
          done = true;
          live.current.onDone?.();
        }
        if (!still) raf = requestAnimationFrame(tick);
      };
      setMode('live');
      raf = requestAnimationFrame(tick);
    };
    play().catch(simple);

    const onLost = (e: Event) => {
      e.preventDefault();
      simple();
    };
    canvas.addEventListener('webglcontextlost', onLost);
    window.addEventListener('resize', resize);
    return () => {
      alive = false;
      window.clearTimeout(limit);
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('webglcontextlost', onLost);
      fete?.fini();
      canvas.remove();
    };
  }, [scene, object]);

  return (
    <div
      ref={host}
      class={`cel cel--${mode}`}
      data-testid="reading-celebration"
      data-world={world}
      data-scene={scene}
      data-object={object}
      data-mode={mode}
      role="img"
      aria-label={sceneTitle(scene)}
      onClick={onTap}
    >
      <div class="cel__decor" style={{ backgroundImage: `url(${backdropUrl(world)})` }} aria-hidden="true" />
      {mode === 'simple' && (
        <div class={`cel__object${object === 'star' ? ' cel__object--star' : ''}`} aria-hidden="true">
          {object === 'star' ? '★' : object}
        </div>
      )}
    </div>
  );
}
