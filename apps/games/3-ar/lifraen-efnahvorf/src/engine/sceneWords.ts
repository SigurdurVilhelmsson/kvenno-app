/** A scene in words, for a screen reader, and the names its atoms go by in a verdict. */

import {
  atomOf,
  bondOf,
  chargeOf,
  type Scene,
  type SceneAtom,
  type SceneBond,
  type SceneElement,
} from './push';

/** Nominative, accusative and dative with the article: `kolefnið`, `kolefnið`, `kolefninu`. */
export const ELEMENT_WORDS: Record<
  SceneElement,
  { bare: string; the: string; dative: string; genitive: string }
> = {
  H: { bare: 'vetni', the: 'vetnið', dative: 'vetninu', genitive: 'vetnisins' },
  C: { bare: 'kolefni', the: 'kolefnið', dative: 'kolefninu', genitive: 'kolefnisins' },
  N: { bare: 'nitur', the: 'nitrið', dative: 'nitrinu', genitive: 'nitursins' },
  O: { bare: 'súrefni', the: 'súrefnið', dative: 'súrefninu', genitive: 'súrefnisins' },
  F: { bare: 'flúor', the: 'flúorið', dative: 'flúorinu', genitive: 'flúorsins' },
  Cl: { bare: 'klór', the: 'klórið', dative: 'klórinu', genitive: 'klórsins' },
  Br: { bare: 'bróm', the: 'brómið', dative: 'bróminu', genitive: 'brómsins' },
  I: { bare: 'joð', the: 'joðið', dative: 'joðinu', genitive: 'joðsins' },
};

const COUNTS = ['ekkert', 'eitt', 'tvö', 'þrjú', 'fjögur', 'fimm', 'sex'];
/** A count of a neuter word: `þrjú tengi`. */
export const neuter = (count: number): string => COUNTS[count] ?? String(count);

const capital = (text: string) => `${text[0].toUpperCase()}${text.slice(1)}`;

/** `kolefni 2` where the scene has more than one, `bróm` where it has one. */
export function shortName(scene: Scene, id: string): string {
  const { element } = atomOf(scene, id);
  const alike = scene.atoms.filter((atom) => atom.element === element);
  const word = ELEMENT_WORDS[element].bare;
  return alike.length === 1 ? word : `${word} ${alike.findIndex((atom) => atom.id === id) + 1}`;
}

const chargeInWords = (charge: number) =>
  charge === 0 ? '' : charge > 0 ? ', jákvæð hleðsla' : ', neikvæð hleðsla';

const pairsInWords = ({ pairs }: SceneAtom) =>
  pairs === 0 ? '' : pairs === 1 ? ', eitt ótengt par' : `, ${neuter(pairs)} ótengd pör`;

const hydrogensInWords = ({ hydrogens }: SceneAtom) =>
  hydrogens === 0 ? '' : ` með ${['', 'einu vetni', 'tveimur vetnum', 'þremur vetnum'][hydrogens]}`;

/** One atom: `Kolefni 1 með þremur vetnum, jákvæð hleðsla`. */
export function atomInWords(scene: Scene, id: string, withPairs = true): string {
  const atom = atomOf(scene, id);
  return capital(
    `${shortName(scene, id)}${hydrogensInWords(atom)}${chargeInWords(chargeOf(scene, id))}${withPairs ? pairsInWords(atom) : ''}`
  );
}

const ORDER_WORDS: Record<number, string> = { 1: 'Tengi', 2: 'Tvítengi', 3: 'Þrítengi' };

/** One bond: `Tvítengi á milli kolefni 1 og kolefni 2`. */
export function bondInWords(scene: Scene, key: string): string {
  const { a, b, order }: SceneBond = bondOf(scene, key);
  return `${ORDER_WORDS[order]}: ${shortName(scene, a)} og ${shortName(scene, b)}`;
}

/** The whole scene: every atom, then every bond. */
export function sceneInWords(scene: Scene, withPairs = true): string {
  return [
    ...scene.atoms.map(({ id }) => atomInWords(scene, id, withPairs)),
    ...scene.bonds.map(({ a, b }) => bondInWords(scene, `${a}-${b}`)),
  ]
    .map((part) => `${part}.`)
    .join(' ');
}
