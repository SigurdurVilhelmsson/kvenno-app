import {
  atomSymbol,
  chargeLabel,
  chargeOf,
  elementOf,
  massNumberOf,
  neutralAtom,
  type Atom,
  type Particle,
} from '../utils/atom';
import { nameInSentence } from './elements';

/**
 * Atómsmiðjan and Smíðað eftir pöntun: every word a student reads in the two, and the atoms they
 * are asked about.
 *
 * Part 1 asks for the counts of an atom in fields to fill in. Nothing before it let the student
 * change one count and see what follows, which is where the three numbers get their meaning: a
 * proton changes the element, a neutron only the mass number, an electron only the charge.
 * Atómsmiðjan is that, and the practice then hides the readouts and gives the numbers as an
 * order. The words and the definitions are the book's (`ch02/m68692`). Drafted, and listed for
 * the teacher in `docs/REVIEW-QUEUE.md` C73.
 *
 * Braces keep what is inside them on one line (`Unbroken`).
 */

export const ATOMSMIDJA_TITLE = 'Atómsmiðjan';
export const PONTUN_TITLE = 'Smíðað eftir pöntun';

export const CARDS = {
  atomsmidja: {
    description:
      'Bættu róteind, nifteind eða rafeind við atóm og sjáðu hvað breytist og hvað stendur í stað.',
  },
  pontun: {
    description: 'Smíðaðu atóm og jónir eftir lýsingu: samsætu, jón eða atóm með gefna massatölu.',
  },
};

export const PARTICLE_WORDS: Record<
  Particle,
  { label: string; one: string; dative: string; add: string; remove: string }
> = {
  protons: {
    label: 'Róteindir',
    one: 'róteind',
    dative: 'róteindum',
    add: 'Bæta við róteind',
    remove: 'Taka burt róteind',
  },
  neutrons: {
    label: 'Nifteindir',
    one: 'nifteind',
    dative: 'nifteindum',
    add: 'Bæta við nifteind',
    remove: 'Taka burt nifteind',
  },
  electrons: {
    label: 'Rafeindir',
    one: 'rafeind',
    dative: 'rafeindum',
    add: 'Bæta við rafeind',
    remove: 'Taka burt rafeind',
  },
};

/** One, 21 and 31 take the singular, 11 does not. */
const isSingular = (count: number) => count % 10 === 1 && count % 100 !== 11;

/** `1 róteind`, `7 róteindir`, `21 nifteind`. */
export function countOf(particle: Particle, count: number): string {
  const { label, one } = PARTICLE_WORDS[particle];
  return `${count} ${isSingular(count) ? one : label.toLowerCase()}`;
}

/** After `á móti`: `1 rafeind`, `7 rafeindum`. */
export function countAgainst(particle: Particle, count: number): string {
  const { dative, one } = PARTICLE_WORDS[particle];
  return `${count} ${isSingular(count) ? one : dative}`;
}

export const READOUT_LABELS = {
  element: 'Frumefni',
  atomicNumber: 'Sætistala',
  massNumber: 'Massatala',
  charge: 'Hleðsla',
} as const;

export type Readout = keyof typeof READOUT_LABELS;

/** What the four readouts say of an atom. */
export function readoutsOf(atom: Atom): Record<Readout, string> {
  return {
    element: nameInSentence(elementOf(atom)),
    atomicNumber: String(atom.protons),
    massNumber: String(massNumberOf(atom)),
    charge: chargeLabel(atom),
  };
}

/** The drawing in words, for a screen reader. */
export function drawingLabel(atom: Atom, shells: number[]): string {
  const counts = `Atóm með ${countOf('protons', atom.protons)}, ${countOf('neutrons', atom.neutrons)} og ${countOf('electrons', atom.electrons)}.`;
  return shells.length > 0 ? `${counts} Rafeindir á hvolfum: ${shells.join(', ')}.` : counts;
}

/** What the marks in the drawing are, beside each. */
export const KEY_LABELS: Record<Particle, string> = {
  protons: 'róteind',
  neutrons: 'nifteind',
  electrons: 'rafeind',
};

export const MODEL_NOTE = 'Myndin er einfölduð: kjarninn er í raun miklu minni.';

export const TABLE_HEADING = 'Fyrstu 20 frumefnin';

// --- Atómsmiðjan: three predictions ---------------------------------------------------------------

export const CARBON_12 = neutralAtom('C', 12);

export interface AtomPrediction {
  id: Particle;
  after: Atom;
  setup: string;
  question: string;
  options: { id: string; label: string }[];
  /** The id of the option that is what happens. */
  outcome: string;
  /** What happened, then why. */
  explanation: string[];
}

export const PREDICTIONS: AtomPrediction[] = [
  {
    id: 'protons',
    after: { ...CARBON_12, protons: 7 },
    setup: 'Þetta er {kolefni-12}: {6 róteindir}, {6 nifteindir} og {6 rafeindir}.',
    question: 'Einni róteind er bætt í kjarnann. Hvað verður um atómið?',
    options: [
      { id: 'charged', label: 'Það er enn kolefni, en með hleðslu' },
      { id: 'other', label: 'Það verður annað frumefni' },
      { id: 'heavier', label: 'Það er enn kolefni, bara þyngra' },
    ],
    outcome: 'other',
    explanation: [
      'Kolefnið er orðið að nitri. Atóm með {7 róteindir} er alltaf nitur. Fjöldi róteinda er sætistalan og hún segir hvert frumefnið er.',
      'Rafeindirnar eru enn 6, svo hleðslan er orðin {1+}. Massatalan er {7 + 6 = 13}.',
    ],
  },
  {
    id: 'neutrons',
    after: { ...CARBON_12, neutrons: 7 },
    setup: 'Aftur er byrjað á {kolefni-12}.',
    question: 'Nú er einni nifteind bætt í kjarnann. Hvað breytist?',
    options: [
      { id: 'mass', label: 'Aðeins massatalan' },
      { id: 'element', label: 'Frumefnið og massatalan' },
      { id: 'charge', label: 'Hleðslan og massatalan' },
    ],
    outcome: 'mass',
    explanation: [
      'Aðeins massatalan breyttist, úr 12 í 13. Róteindirnar eru enn 6, svo þetta er kolefni. Nifteind er óhlaðin, svo hleðslan er áfram 0.',
      '{Kolefni-12} og {kolefni-13} eru samsætur: með jafnmargar róteindir en mismargar nifteindir.',
    ],
  },
  {
    id: 'electrons',
    after: { ...CARBON_12, electrons: 7 },
    setup: 'Enn er byrjað á {kolefni-12}.',
    question: 'Nú er einni rafeind bætt við utan kjarnans. Hvað breytist?',
    options: [
      { id: 'mass', label: 'Massatalan verður 13' },
      { id: 'plus', label: 'Hleðslan verður {1+}' },
      { id: 'minus', label: 'Hleðslan verður {1−}' },
    ],
    outcome: 'minus',
    explanation: [
      'Hleðslan er orðin {1−}: {7 rafeindir} eru nú á móti {6 róteindum} og rafeind er neikvætt hlaðin. Atóm með hleðslu kallast jón.',
      'Frumefnið og massatalan standa í stað, því að ekkert breyttist í kjarnanum.',
    ],
  },
];

// --- Atómsmiðjan: the workshop --------------------------------------------------------------------

export const WORKSHOP = {
  heading: 'Nú smíðar þú',
  body: 'Bættu eindum við eða taktu þær burt og finndu allt fernt á listanum.',
  listHeading: 'Finndu',
  /** Said of the atom the workshop starts from, and again whenever the student is back at it. */
  start: 'Þetta er {kolefni-12}, skrifað {¹²C}. Talan framan við táknið er massatalan.',
  found: [
    'Róteindirnar segja hvert frumefnið er. Nifteindirnar breyta aðeins massatölunni og rafeindirnar aðeins hleðslunni.',
    'Smiðjan leyfir hvaða samsetningu sem er, en í náttúrunni eru fæstar þeirra stöðugar.',
  ],
};

export interface Find {
  id: string;
  label: string;
  met: (atom: Atom) => boolean;
  /** Said of an atom that meets it, with that atom's own numbers. */
  said: (atom: Atom) => string;
}

const balance = (atom: Atom) =>
  `{${countOf('protons', atom.protons)}} á móti {${countAgainst('electrons', atom.electrons)}}`;

export const FINDS: Find[] = [
  {
    id: 'element',
    label: 'Annað frumefni en kolefni',
    met: (atom) => atom.protons !== CARBON_12.protons,
    said: (atom) =>
      `{${atomSymbol(atom)}} er ${nameInSentence(elementOf(atom))}, með {sætistöluna ${atom.protons}}.`,
  },
  {
    id: 'isotope',
    label: 'Önnur samsæta kolefnis',
    met: (atom) => atom.protons === CARBON_12.protons && atom.neutrons !== CARBON_12.neutrons,
    said: (atom) =>
      `{${atomSymbol(atom)}} er önnur samsæta kolefnis en {¹²C}: með {6 róteindir}, en {${countOf('neutrons', atom.neutrons)}}.`,
  },
  {
    id: 'cation',
    label: 'Katjón, með jákvæða hleðslu',
    met: (atom) => chargeOf(atom) > 0,
    said: (atom) => `{${atomSymbol(atom)}} er katjón: ${balance(atom)}.`,
  },
  {
    id: 'anion',
    label: 'Anjón, með neikvæða hleðslu',
    met: (atom) => chargeOf(atom) < 0,
    said: (atom) => `{${atomSymbol(atom)}} er anjón: ${balance(atom)}.`,
  },
];

// --- Smíðað eftir pöntun --------------------------------------------------------------------------

/** What an order names. Each is checked by itself, in the order the item lists them. */
export type Ask = 'element' | 'atomicNumber' | 'neutrons' | 'mass' | 'electrons' | 'charge';

export interface Order {
  id: string;
  /** The atom on the bench when the item opens. */
  start: Atom;
  ordered: Atom;
  text: string;
  /** Together these settle the atom; a test holds that over every atom the workshop can make. */
  asks: Ask[];
}

const atom = (protons: number, neutrons: number, electrons: number): Atom => ({
  protons,
  neutrons,
  electrons,
});

export const ORDERS: Order[] = [
  {
    id: 'kolefni-14',
    start: neutralAtom('C', 12),
    ordered: neutralAtom('C', 14),
    text: 'Smíðaðu hlutlaust atóm af {kolefni-14}.',
    asks: ['element', 'mass', 'charge'],
  },
  {
    id: 'natriumjon',
    start: neutralAtom('Na', 23),
    ordered: atom(11, 12, 10),
    text: 'Smíðaðu natríumjónina {²³Na⁺}.',
    asks: ['element', 'mass', 'charge'],
  },
  {
    id: 'surefni-16',
    start: neutralAtom('N', 14),
    ordered: neutralAtom('O', 16),
    text: 'Smíðaðu hlutlaust atóm af {súrefni-16}.',
    asks: ['element', 'mass', 'charge'],
  },
  {
    id: 'fluoridjon',
    start: neutralAtom('F', 19),
    ordered: atom(9, 10, 10),
    text: 'Smíðaðu flúoríðjónina {¹⁹F⁻}.',
    asks: ['element', 'mass', 'charge'],
  },
  {
    id: 'klor-samsaeta',
    start: neutralAtom('Cl', 35),
    ordered: neutralAtom('Cl', 37),
    text: 'Smíðaðu hlutlaust atóm af þeirri samsætu klórs sem hefur {20 nifteindir}.',
    asks: ['element', 'neutrons', 'charge'],
  },
  {
    id: 'saetistala-12',
    start: neutralAtom('Ne', 20),
    ordered: neutralAtom('Mg', 25),
    text: 'Smíðaðu hlutlaust atóm með {sætistöluna 12} og {massatöluna 25}.',
    asks: ['atomicNumber', 'mass', 'charge'],
  },
  {
    id: 'jon-2-minus',
    start: neutralAtom('Ne', 20),
    ordered: atom(8, 8, 10),
    text: 'Smíðaðu jón með {10 rafeindir}, {hleðsluna 2−} og {massatöluna 16}.',
    asks: ['electrons', 'charge', 'mass'],
  },
  {
    id: 'jon-3-plus',
    start: neutralAtom('Ne', 20),
    ordered: atom(13, 14, 10),
    text: 'Smíðaðu jón með {10 rafeindir}, {hleðsluna 3+} og {massatöluna 27}.',
    asks: ['electrons', 'charge', 'mass'],
  },
];

const VALUE: Record<Ask, (atom: Atom) => number> = {
  element: (a) => a.protons,
  atomicNumber: (a) => a.protons,
  neutrons: (a) => a.neutrons,
  mass: massNumberOf,
  electrons: (a) => a.electrons,
  charge: chargeOf,
};

/** The first thing the order names that this atom does not have; null when it is the atom ordered. */
export function missed(order: Order, made: Atom): Ask | null {
  return order.asks.find((ask) => VALUE[ask](made) !== VALUE[ask](order.ordered)) ?? null;
}

/**
 * What a first wrong try is told: what the student made, and the first of its numbers that the
 * order names otherwise. Never the count that would be right.
 */
const SLIPS: Record<Ask, (made: Atom) => string> = {
  element: (a) =>
    `Það er ${nameInSentence(elementOf(a))}, með {${countOf('protons', a.protons)}}. Fjöldi róteinda segir hvert frumefnið er.`,
  atomicNumber: (a) => `Sætistalan er fjöldi róteinda, hér ${a.protons}.`,
  neutrons: (a) => `Það hefur {${countOf('neutrons', a.neutrons)}}.`,
  mass: (a) =>
    `Massatalan er {${a.protons} + ${a.neutrons} = ${massNumberOf(a)}}: róteindir og nifteindir saman.`,
  electrons: (a) => `Það hefur {${countOf('electrons', a.electrons)}}.`,
  charge: (a) => `Hleðslan er {${chargeLabel(a)}}: ${balance(a)}.`,
};

export const slipText = (ask: Ask, made: Atom): string =>
  `Þú smíðaðir {${atomSymbol(made)}}. ${SLIPS[ask](made)}`;

export const answerText = ({ ordered }: Order, made: Atom): string =>
  `Þú smíðaðir {${atomSymbol(made)}}. Rétt svar: {${countOf('protons', ordered.protons)}}, {${countOf('neutrons', ordered.neutrons)}} og {${countOf('electrons', ordered.electrons)}}.`;

/** The three numbers of the finished atom, each worked out from the counts. */
export function workedText({ ordered }: Order): string {
  const { protons, neutrons, electrons } = ordered;
  const charge = chargeOf(ordered);
  const signed = charge > 0 ? `+${charge}` : charge < 0 ? `−${-charge}` : '0';
  return `{${atomSymbol(ordered)}}: {sætistala ${protons}}, {massatala ${protons} + ${neutrons} = ${massNumberOf(ordered)}}, {hleðsla ${protons} − ${electrons} = ${signed}}.`;
}

export const HINT = [
  'Sætistala = fjöldi róteinda',
  'Massatala = róteindir + nifteindir',
  'Hleðsla = róteindir − rafeindir',
];

export const PRACTICE = {
  start: ({ start }: Order) =>
    `Í byrjun er þetta {${nameInSentence(elementOf(start))}-${massNumberOf(start)}}, {${atomSymbol(start)}}.`,
  closing:
    'Fyrst róteindirnar, þá er frumefnið komið. Nifteindirnar fylla upp í massatöluna og rafeindirnar ráða hleðslunni.',
};
