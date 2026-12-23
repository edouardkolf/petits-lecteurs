// Ce que raconte une fleur du grand jardin quand on la touche : la lettre ou le jeu du niveau qui l'a fait pousser.
// Chaque toucher donne un autre mot : l'enfant révise en se promenant, sans question ni réponse. Pur.
import { getGrapheme, keywordPicture, READ_WORDS, SYLLABLES } from '../../games/reading/curriculum';
import type { ReadingLevel } from '../../games/reading/levels';
import { getPicture, isDrumAmbiguous, PICTURES, picturesStartingWith } from '../../games/reading/pictures';
import {
  drumPrompt,
  firstSoundPraise,
  letterSoundPraise,
  machinePraise,
  pairPraise,
  readPraise,
  twinsPraise,
} from '../../games/reading/speech';
import type { Picture, PictureId } from '../../games/reading/types';
import type { SpeechStep } from '../../socle/ui/voice';

export interface FlowerTalk {
  steps: readonly SpeechStep[];
  /** Lettre, syllabe ou mot montré en grand (contenu du programme, jamais une consigne). */
  glyph?: string;
  pictures: readonly PictureId[];
  /** Tambour : un point par syllabe. */
  dots?: number;
}

const DRUM_WORDS = PICTURES.filter((p) => p.syllables.length > 1 && !isDrumAmbiguous(p));

/** Paires de mots qui partagent `key` (premier son ou rime), une par mot qui a un voisin. */
function pairs(key: (p: Picture) => string | null): [Picture, Picture][] {
  const groups = new Map<string, Picture[]>();
  for (const p of PICTURES) {
    const k = key(p);
    if (k) groups.set(k, [...(groups.get(k) ?? []), p]);
  }
  return [...groups.values()].filter((g) => g.length > 1).flatMap((g) => g.map((p, i): [Picture, Picture] => [p, g[(i + 1) % g.length]!]));
}
const START_PAIRS = pairs((p) => p.firstSound);
const END_PAIRS = pairs((p) => p.rhyme);

/** Le `n`-ième choix d'une liste, en partant d'un endroit propre au niveau : deux fleurs voisines ne disent pas la même chose. */
function pick<T>(list: readonly T[], level: ReadingLevel, n: number): T | undefined {
  return list[(level.index * 17 + n) % Math.max(1, list.length)];
}

/** `n` : combien de fois cette fleur a déjà été touchée pendant la visite. */
export function flowerTalk(level: ReadingLevel, n = 0): FlowerTalk {
  switch (level.game) {
    case 'syllable-drum': {
      const p = pick(DRUM_WORDS, level, n)!;
      return { steps: drumPrompt(p.word), pictures: [p.id], dots: p.syllables.length };
    }
    case 'same-start':
    case 'same-end': {
      const start = level.game === 'same-start';
      const [a, b] = pick(start ? START_PAIRS : END_PAIRS, level, n)!;
      return { steps: pairPraise(a.word, b.word, start ? 'start' : 'end'), pictures: [a.id, b.id] };
    }
    case 'syllable-machine': {
      const known = SYLLABLES.filter((s) => s.picture && level.known.includes(s.onset) && level.known.includes(s.vowel));
      const s = pick(known, level, n);
      const word = s?.picture ? getPicture(s.picture) : undefined;
      if (!s || !word) return { steps: [], pictures: [] };
      return { steps: machinePraise(s.id, word.word), glyph: s.id.toUpperCase(), pictures: [word.id] };
    }
    case 'mystery-word': {
      const w = pick(READ_WORDS, level, n)!;
      return { steps: readPraise(w.text), glyph: w.text, pictures: [w.picture] };
    }
    case 'letter-twins': {
      const letters = level.known.filter((id) => id.length === 1);
      const id = pick(letters, level, n) ?? 'a';
      const g = getGrapheme(id);
      return { steps: twinsPraise(id), glyph: `${g?.upper ?? id.toUpperCase()} ${g?.lower ?? id}`, pictures: [] };
    }
    default: {
      // Une lettre : d'abord son mot repère, puis d'autres mots qui commencent par elle.
      const id = level.item.slice(2);
      const glyph = getGrapheme(id)?.upper ?? id.toUpperCase();
      const keyword = keywordPicture(id);
      const words = [...(keyword ? [keyword] : []), ...picturesStartingWith(id).filter((p) => p.id !== keyword?.id)];
      const p = words[(n + (level.game === 'first-sound' || level.game === 'word-start' ? 1 : 0)) % Math.max(1, words.length)];
      if (!p) return { steps: letterSoundPraise(id, null), glyph, pictures: [] };
      return { steps: p === keyword ? letterSoundPraise(id, p.word) : firstSoundPraise(p.word, id), glyph, pictures: [p.id] };
    }
  }
}
