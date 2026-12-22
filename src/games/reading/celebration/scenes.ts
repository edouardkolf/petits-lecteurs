// Registre des 12 fêtes : trois animaux par monde. Le moteur 3D, l'histoire, le corps de l'animal et le décor sont chargés
// à la demande (une seule fête est jouée par fin de niveau) pour ne pas alourdir le démarrage de l'app.
import lettresUrl from './corps/lettres.json?url';
import type { CelebrationWorld, MatierePremiere, SceneModule } from './types';

export const SCENE_ANIMALS: Record<CelebrationWorld, readonly string[]> = {
  foret: ['ecureuil', 'herisson', 'lapin'],
  mer: ['dauphin', 'crabe', 'baleine'],
  montagne: ['marmotte', 'bouquetin', 'aigle'],
  nuages: ['montgolfiere', 'licorne', 'hirondelles'],
};

/** Ce que l'enfant voit, pour les lecteurs d'écran. */
const TITLES: Record<string, string> = {
  ecureuil: 'Un écureuil danse, perché sur la lettre',
  herisson: 'Un hérisson porte la lettre sur ses piquants',
  lapin: 'Un lapin porte la lettre entre ses oreilles',
  dauphin: 'Un dauphin fait tourner la lettre sur son nez',
  crabe: 'Un crabe soulève la lettre dans ses pinces',
  baleine: 'Une baleine soulève la lettre sur un jet de bulles',
  marmotte: 'Une marmotte tient la lettre à bout de bras',
  bouquetin: 'Un bouquetin porte la lettre entre ses cornes',
  aigle: 'Un aigle porte la lettre dans ses serres',
  montgolfiere: 'Un oiseau emporte la lettre en montgolfière',
  licorne: 'Une licorne porte la lettre au bout de sa corne',
  hirondelles: 'Trois hirondelles portent la lettre',
};

/** Le corps sculpté porte le nom de l'animal, sauf dans ces deux fêtes. */
const BODY: Record<string, string> = { montgolfiere: 'oiseau', hirondelles: 'hirondelle' };

const STORIES = import.meta.glob<SceneModule>('./scene3d/scenes/*.js');
const BODIES = import.meta.glob<string>('./corps/*.json', { query: '?url', import: 'default', eager: true });
const BACKDROPS = import.meta.glob<string>('./decor/*.webp', { query: '?url', import: 'default', eager: true });

const animalOf = (key: string) => key.slice(key.indexOf('-') + 1);
const worldOf = (key: string) => key.slice(0, key.indexOf('-'));

export const sceneTitle = (key: string): string => TITLES[animalOf(key)] ?? '';
export const backdropUrl = (world: CelebrationWorld): string => BACKDROPS[`./decor/${world}.webp`] ?? '';

/** Tous les fichiers d'une fête existent (vérifié par les tests). */
export function sceneFiles(key: string): { story: boolean; body: boolean; backdrop: boolean; front: boolean } {
  const animal = animalOf(key);
  return {
    story: `./scene3d/scenes/${animal}.js` in STORIES,
    body: `./corps/${BODY[animal] ?? animal}.json` in BODIES,
    backdrop: `./decor/${worldOf(key)}.webp` in BACKDROPS,
    front: `./decor/${worldOf(key)}-devant.webp` in BACKDROPS,
  };
}

async function json(url: string | undefined): Promise<unknown> {
  if (!url) throw new Error('fête : fichier inconnu');
  const res = await fetch(url);
  if (!res.ok) throw new Error(`fête : ${res.status} ${url}`);
  return res.json();
}

/** Charge la fête `foret-lapin`, etc. ; null si la clé est inconnue. Rejette si un fichier manque (hors ligne, par ex.). */
export async function loadScene(key: string): Promise<{ module: SceneModule; matiere: MatierePremiere } | null> {
  const animal = animalOf(key);
  const story = STORIES[`./scene3d/scenes/${animal}.js`];
  if (!story) return null;
  const world = worldOf(key);
  const [module, J, POLICE] = await Promise.all([story(), json(BODIES[`./corps/${BODY[animal] ?? animal}.json`]), json(lettresUrl)]);
  return { module, matiere: { J, POLICE, fond: BACKDROPS[`./decor/${world}.webp`] ?? '', devant: BACKDROPS[`./decor/${world}-devant.webp`] ?? '' } };
}

/** Charge le moteur 3D en avance, pendant la séance : la fête démarre alors sans attente. */
export function preloadEngine(): void {
  void STORIES['./scene3d/scenes/lapin.js']?.().catch(() => undefined);
}
