import { parseFormula } from '@shared/utils';

import type { Molecule } from './reactions';

/**
 * Jafna og mynd: which picture of molecules an equation stands for, and which equation a picture
 * does. The items are written as terms (`3 H₂`) and everything else is worked out from them: the
 * pictures, the wrong options, what the student's own pick would be written as, and the count of
 * atoms.
 *
 * The wrong options are the mistakes known from research on how students draw equations: the
 * molecules a coefficient counts joined into one, a coefficient read as a subscript, atoms drawn
 * apart, and a molecule left over that the equation does not name.
 *
 * Every substance here is made of molecules, so a frame in a picture is always a molecule or a
 * single atom. A salt has none, and is left to the levels.
 */

export const JAFNA_MYND_TITLE = 'Jafna og mynd';

/** A substance with the number in front of it: `3 H₂`. */
export interface Term {
  formula: string;
  count: number;
}

export interface Sides {
  left: Term[];
  /** Empty when only one substance is asked about, not a whole equation. */
  right: Term[];
}

export type Slip = 'lump' | 'loose' | 'swap' | 'first' | 'single' | 'leftover';

export interface JafnaMyndItem {
  id: string;
  /** What is given and what is chosen. */
  kind: 'term' | 'toPicture' | 'toEquation';
  sides: Sides;
}

const t = (count: number, formula: string): Term => ({ formula, count });

export const JAFNA_MYND_ITEMS: JafnaMyndItem[] = [
  { id: 'vetni', kind: 'term', sides: { left: [t(3, 'H₂')], right: [] } },
  { id: 'vatn', kind: 'term', sides: { left: [t(2, 'H₂O')], right: [] } },
  {
    id: 'ammoniak',
    kind: 'toPicture',
    sides: { left: [t(1, 'N₂'), t(3, 'H₂')], right: [t(2, 'NH₃')] },
  },
  {
    id: 'vetnisklorid',
    kind: 'toEquation',
    sides: { left: [t(1, 'H₂'), t(1, 'Cl₂')], right: [t(2, 'HCl')] },
  },
  {
    id: 'co',
    kind: 'toPicture',
    sides: { left: [t(2, 'CO'), t(1, 'O₂')], right: [t(2, 'CO₂')] },
  },
  {
    id: 'vetnisperoxid',
    kind: 'toEquation',
    sides: { left: [t(2, 'H₂O₂')], right: [t(2, 'H₂O'), t(1, 'O₂')] },
  },
  {
    id: 'metan',
    kind: 'toPicture',
    sides: { left: [t(1, 'CH₄'), t(2, 'O₂')], right: [t(1, 'CO₂'), t(2, 'H₂O')] },
  },
  {
    id: 'eten',
    kind: 'toEquation',
    sides: { left: [t(1, 'C₂H₄'), t(3, 'O₂')], right: [t(2, 'CO₂'), t(2, 'H₂O')] },
  },
];

const SUBSCRIPT = '₀₁₂₃₄₅₆₇₈₉';
const subscript = (n: number) =>
  n === 1 ? '' : [...String(n)].map((digit) => SUBSCRIPT[Number(digit)]).join('');

/** A formula written from its atoms, in the order they stand in it: N 2, H 6 is `N₂H₆`. */
const write = (atoms: { symbol: string; count: number }[]) =>
  atoms.map(({ symbol, count }) => `${symbol}${subscript(count)}`).join('');

/** `3 H₂` read as one molecule holding all the atoms: H₆. */
const lumped = ({ formula, count }: Term): Term =>
  t(1, write(parseFormula(formula).map((atom) => ({ ...atom, count: atom.count * count }))));

/** The atoms of a term, each on its own: 3 H₂ is 6 H. */
const loosened = ({ formula, count }: Term): Term[] =>
  parseFormula(formula).map((atom) => t(atom.count * count, atom.symbol));

/** An element's molecules drawn as single atoms; a compound is left as it is. */
const elementsLoosened = (term: Term): Term[] => {
  const atoms = parseFormula(term.formula);
  return atoms.length === 1 && atoms[0].count > 1 ? loosened(term) : [term];
};

/** The number in front read as if it belonged to the first atom alone: 2 H₂O is H₄O. */
const onFirstAtom = ({ formula, count }: Term): Term =>
  t(
    1,
    write(
      parseFormula(formula).map((atom, i) =>
        i === 0 ? { ...atom, count: atom.count * count } : atom
      )
    )
  );

/** The two numbers of an element's molecules changed round: 3 H₂ is 2 H₃. */
const swapped = ({ formula, count }: Term): Term => {
  const [atom] = parseFormula(formula);
  return t(atom.count, write([{ symbol: atom.symbol, count }]));
};

const both = (sides: Sides, change: (term: Term) => Term | Term[]): Sides => ({
  left: sides.left.flatMap(change),
  right: sides.right.flatMap(change),
});

/** One molecule more of the last reactant than the equation asks for, still there afterwards. */
const withLeftover = ({ left, right }: Sides): Sides => {
  const extra = left[left.length - 1];
  return {
    left: [...left.slice(0, -1), t(extra.count + 1, extra.formula)],
    right: [...right, t(1, extra.formula)],
  };
};

export interface JafnaMyndOption {
  id: string;
  sides: Sides;
  /** What a student who picks it got wrong; `null` on the right one. */
  slip: Slip | null;
}

/** The four options of an item, the right one first. The screen shuffles them. */
export function optionsOf({ kind, sides }: JafnaMyndItem): JafnaMyndOption[] {
  const wrong: Record<Slip, () => Sides> = {
    lump: () => both(sides, lumped),
    loose: () => both(sides, kind === 'term' ? loosened : elementsLoosened),
    swap: () => both(sides, swapped),
    first: () => both(sides, onFirstAtom),
    single: () => both(sides, ({ formula }) => t(1, formula)),
    leftover: () => withLeftover(sides),
  };
  const isElement = parseFormula(sides.left[0].formula).length === 1;
  const slips: Slip[] =
    kind === 'term'
      ? ['lump', 'loose', isElement ? 'swap' : 'first']
      : kind === 'toPicture'
        ? ['lump', 'single', 'leftover']
        : ['lump', 'loose', 'single'];
  return [
    { id: 'right', sides, slip: null },
    ...slips.map((slip) => ({ id: slip, sides: wrong[slip](), slip })),
  ];
}

const termText = ({ formula, count }: Term) => (count === 1 ? formula : `${count}${formula}`);
const sideText = (terms: Term[]) => terms.map(termText).join(' + ');

/** As a chemist writes it: `N₂ + 3H₂ → 2NH₃`, or `3H₂` for one substance. */
export const writtenAs = ({ left, right }: Sides) =>
  right.length === 0 ? sideText(left) : `${sideText(left)} → ${sideText(right)}`;

const listed = (parts: string[]) =>
  parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} og ${parts.at(-1)}`;

const atomsText = (atoms: { symbol: string; count: number }[]) =>
  listed(atoms.map(({ symbol, count }) => `${count} ${symbol}`));

const framesText = ({ formula, count }: Term) =>
  count === 1
    ? `1 rammi með ${atomsText(parseFormula(formula))}`
    : `${count} rammar, hver með ${atomsText(parseFormula(formula))}`;

/** What a picture shows, for a student who cannot see it: frames and atoms, never the formula. */
export const pictureLabel = ({ left, right }: Sides) =>
  right.length === 0
    ? `Mynd: ${left.map(framesText).join('; ')}.`
    : `Mynd. Vinstra megin: ${left.map(framesText).join('; ')}. Hægra megin: ${right
        .map(framesText)
        .join('; ')}.`;

/** The molecules of one side as the drawing takes them, one entry for each frame. */
export const framesOf = (terms: Term[]): Molecule[] =>
  terms.flatMap(({ formula, count }) =>
    Array.from({ length: count }, () => ({
      formula,
      elements: Object.fromEntries(parseFormula(formula).map((atom) => [atom.symbol, atom.count])),
      coefficient: 1,
    }))
  );

/** All the atoms of one side, in the order they first appear. */
export function atomsOf(terms: Term[]): { symbol: string; count: number }[] {
  const all = new Map<string, number>();
  for (const term of terms) {
    for (const { symbol, count } of parseFormula(term.formula)) {
      all.set(symbol, (all.get(symbol) ?? 0) + count * term.count);
    }
  }
  return [...all].map(([symbol, count]) => ({ symbol, count }));
}

export const questionOf = ({ kind, sides }: JafnaMyndItem) =>
  kind === 'term'
    ? `Hvaða mynd sýnir {${writtenAs(sides)}}?`
    : kind === 'toPicture'
      ? 'Hvaða mynd á við jöfnuna?'
      : 'Hvaða jafna á við myndina?';

/** What the student's own pick got wrong. Never what the answer is. */
const SLIP_TEXT: Record<Slip, { picture: string; equation: string }> = {
  lump: {
    picture: 'Allt sem er saman í ramma er ein sameind.',
    equation: 'Lágstafur telur atóm í einni sameind. Hann telur ekki sameindir.',
  },
  loose: {
    picture: 'Atóm sem er eitt í ramma er stakt.',
    equation: 'Efnatákn án lágstafs er eitt stakt atóm.',
  },
  swap: {
    picture: 'Stóra talan telur ramma, litla talan telur atóm í ramma.',
    equation: '',
  },
  first: {
    picture: 'Stuðull á við alla sameindina, ekki aðeins fyrsta frumefnið.',
    equation: '',
  },
  single: {
    picture: 'Berðu fjölda ramma saman við stuðlana.',
    equation: 'Berðu stuðlana saman við fjölda ramma.',
  },
  leftover: {
    picture: 'Jafna nefnir aðeins það sem hvarfast og það sem myndast.',
    equation: '',
  },
};

/** The reason under a first wrong try: what was picked, and what that means. */
export function slipText({ kind }: JafnaMyndItem, { sides, slip }: JafnaMyndOption): string {
  if (slip === null) return '';
  return kind === 'toEquation'
    ? `${SLIP_TEXT[slip].equation} Jafnan sem þú valdir á við þessa mynd:`
    : `Myndin sem þú valdir sýnir {${writtenAs(sides)}}. ${SLIP_TEXT[slip].picture}`;
}

/** The same under a second wrong try, after the answer: the drawing of it is not repeated. */
export function pickedText({ kind }: JafnaMyndItem, { sides, slip }: JafnaMyndOption): string {
  if (slip === null) return '';
  return kind === 'toEquation'
    ? `Þú valdir {${writtenAs(sides)}}. ${SLIP_TEXT[slip].equation}`
    : `Myndin sem þú valdir sýnir {${writtenAs(sides)}}. ${SLIP_TEXT[slip].picture}`;
}

/** Why the right one is right. */
export function whyText({ kind, sides }: JafnaMyndItem): string {
  if (kind === 'term') {
    const [term] = sides.left;
    return `{${framesText(term)}}. Stuðullinn telur sameindirnar og lágstafurinn atómin í hverri.`;
  }
  return `Hver sameind á sinn ramma. Atómin eru jafn mörg beggja megin: {${atomsText(
    atomsOf(sides.left)
  )}}.`;
}

export const TEACH = {
  heading: 'Stóra talan og litla talan',
  why: 'Efnajafna er stutt lýsing á sameindum. Hér velur þú myndina sem á við jöfnuna og stundum öfugt, jöfnuna sem á við myndina.',
  rules: [
    {
      name: 'Stuðull,',
      text: 'stóra talan fyrir framan, telur sameindir. Hver sameind á sinn ramma.',
    },
    { name: 'Lágstafur,', text: 'litla talan, telur atóm í einni sameind.' },
  ],
  exampleHeading: 'Dæmi',
  example: { left: [t(3, 'CO₂')], right: [] } as Sides,
  exampleText: '{3CO₂} eru þrjár sameindir og í hverri eru {1 C} og {2 O}.',
};

export const PICK = { picture: 'Veldu mynd', equation: 'Veldu jöfnu' };
