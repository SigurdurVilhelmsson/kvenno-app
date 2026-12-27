/**
 * Besta formúlan: three drawn Lewis formulas of one species, each with an octet on every atom,
 * and the student says which is preferred.
 *
 * The species and their candidates are the book's own (Efnafræði 2e, kafli 7, „Formlegar
 * hleðslur og vokmyndir“, m68740): the thiocyanate ion's three arrangements and dinitrogen
 * oxide from its text and worked example, the nitrite ion from „Skoðaðu þekkingu þína“ and
 * nitrosyl chloride from the chapter's exercises. Where the book compares two formulas, the third
 * is another way of joining the same atoms with the same number of electrons.
 *
 * Nothing here says which candidate is right or what its charges are: both are worked out from
 * the drawings by `utils/formalCharge`, and the tests hold every candidate to an octet and to
 * the species' own electron count.
 */

import {
  ELECTRONEGATIVITY,
  chargeLines,
  preferred,
  signed,
  type Guideline,
} from '../utils/formalCharge';
import type { LewisBond, LewisDrawing } from '../utils/lewisLayout';

export interface Candidate {
  id: string;
  /** The formula as it is written on a line, left to right as it is drawn. */
  formula: string;
  drawing: LewisDrawing;
}

export interface BestaItem {
  id: 'co2' | 'scn' | 'n2o' | 'no2' | 'clno';
  /** The species' formula as chemists write it. */
  species: string;
  /** Its name after „fyrir“, in the accusative. */
  nameAccusative: string;
  /** Valence electrons of the species: every candidate shows exactly these. */
  electrons: number;
  /** The ion's charge, 0 for a molecule. */
  charge: number;
  candidates: Candidate[];
}

const BOND_SIGN: Record<LewisBond, string> = { none: ' ', single: '–', double: '=', triple: '≡' };

type End = [symbol: string, bond: LewisBond, lonePairs: number];

/** A chain of three atoms: the left atom, the middle one with its lone pairs, the right atom. */
function chain(
  left: End,
  middle: [symbol: string, lonePairs: number],
  right: End,
  ionCharge = 0
): Candidate {
  const formula = `${left[0]}${BOND_SIGN[left[1]]}${middle[0]}${BOND_SIGN[right[1]]}${right[0]}`;
  return {
    id: formula,
    formula,
    drawing: {
      central: { symbol: middle[0], lonePairs: middle[1] },
      outer: [
        { symbol: left[0], bond: left[1], lonePairs: left[2] },
        { symbol: right[0], bond: right[1], lonePairs: right[2] },
      ],
      ...(ionCharge ? { ionCharge } : {}),
    },
  };
}

export const BESTA_ITEMS: BestaItem[] = [
  {
    id: 'scn',
    species: 'SCN⁻',
    nameAccusative: 'þíósýanatjónina',
    electrons: 16,
    charge: -1,
    candidates: [
      chain(['N', 'double', 2], ['C', 0], ['S', 'double', 2], -1),
      chain(['C', 'double', 2], ['N', 0], ['S', 'double', 2], -1),
      chain(['C', 'double', 2], ['S', 0], ['N', 'double', 2], -1),
    ],
  },
  {
    id: 'n2o',
    species: 'N₂O',
    nameAccusative: 'dínituroxíð',
    electrons: 16,
    charge: 0,
    candidates: [
      chain(['N', 'triple', 1], ['N', 0], ['O', 'single', 3]),
      chain(['N', 'double', 2], ['N', 0], ['O', 'double', 2]),
      chain(['N', 'double', 2], ['O', 0], ['N', 'double', 2]),
    ],
  },
  {
    id: 'no2',
    species: 'NO₂⁻',
    nameAccusative: 'nítrítjónina',
    electrons: 18,
    charge: -1,
    candidates: [
      chain(['O', 'double', 2], ['N', 1], ['O', 'single', 3], -1),
      chain(['N', 'double', 2], ['O', 1], ['O', 'single', 3], -1),
      chain(['N', 'single', 3], ['O', 1], ['O', 'double', 2], -1),
    ],
  },
  {
    id: 'clno',
    species: 'ClNO',
    nameAccusative: 'nítrósýlklóríð',
    electrons: 18,
    charge: 0,
    candidates: [
      chain(['Cl', 'single', 3], ['N', 1], ['O', 'double', 2]),
      chain(['Cl', 'single', 3], ['O', 1], ['N', 'double', 2]),
      chain(['O', 'single', 3], ['Cl', 1], ['N', 'double', 2]),
    ],
  },
];

/**
 * The worked example the practice opens on: the book's three formulas for koldíoxíð. It is weighed
 * by the same functions as the questions, and is not one of them.
 */
export const BESTA_EXAMPLE: BestaItem = {
  id: 'co2',
  species: 'CO₂',
  nameAccusative: 'koldíoxíð',
  electrons: 16,
  charge: 0,
  candidates: [
    chain(['O', 'double', 2], ['C', 0], ['O', 'double', 2]),
    chain(['O', 'triple', 1], ['C', 0], ['O', 'single', 3]),
    chain(['O', 'double', 2], ['O', 0], ['C', 'double', 2]),
  ],
};

/** A candidate's atoms as they are drawn, left to right, each with its formal charge. */
export function chargesInOrder(c: Candidate): { atom: string; charge: number }[] {
  const [middle, left, right] = chargeLines(c.drawing);
  return [left, middle, right].map(({ atom, charge }) => ({ atom, charge }));
}

/** „N −1, C 0, S 0“: the charges as a verdict prints them. */
export const chargeList = (c: Candidate) =>
  chargesInOrder(c)
    .map(({ atom, charge }) => `${atom} ${signed(charge)}`)
    .join(', ');

/** What a screen reader is told of a candidate: its formula and where the lone pairs are. */
export function candidateLabel(c: Candidate): string {
  const { central, outer } = c.drawing;
  const pairs = [outer[0], central, outer[1]].map((a) => `${a.symbol} ${a.lonePairs}`).join(', ');
  return `${c.formula}. Stök rafeindapör: ${pairs}.`;
}

/** The likeliest candidate of an item, and the guideline each of the others loses by. */
export function answerOf(item: BestaItem): { best: Candidate; lostBy: (Guideline | null)[] } {
  const { index, lostBy } = preferred(item.candidates.map((c) => c.drawing));
  return { best: item.candidates[index], lostBy };
}

/** The four guidelines, numbered as the book numbers them. */
export const GUIDELINES: { number: 1 | 2 | 3 | 4; text: string }[] = [
  {
    number: 1,
    text: 'Formúla þar sem allar formlegar hleðslur eru núll er æskilegri en formúla þar sem sumar eru það ekki.',
  },
  {
    number: 2,
    text: 'Ef einhverjar formlegar hleðslur verða að vera aðrar en núll er formúlan með minnstu hleðslurnar æskilegri.',
  },
  {
    number: 3,
    text: 'Formúla er æskilegri þegar formlegar hleðslur atóma hlið við hlið eru núll eða með gagnstæðu formerki.',
  },
  {
    number: 4,
    text: 'Þegar hleðslurnar eru jafn stórar er sú formúla æskilegri þar sem neikvæða formlega hleðslan er á rafneikvæðara atóminu, því sem dregur rafeindir fastar að sér. O er rafneikvæðara en N, og N er rafneikvæðara en C og S.',
  },
];

/** What is wrong with a candidate that loses by a guideline, for the last verdict. */
const LOSES: Record<Guideline, string> = {
  1: 'ekki eru allar formlegar hleðslur núll (leiðbeining 1)',
  2: 'formlegu hleðslurnar eru stærri (leiðbeining 2)',
  4: 'hleðslurnar eru jafn stórar, en neikvæða hleðslan er ekki á rafneikvæðasta atóminu (leiðbeining 4)',
};

/** What a first wrong try is told: the chosen formula's own charges, and how it falls short. */
const FALLS_SHORT: Record<Guideline, string> = {
  1: 'Önnur formúla hefur minni formlegar hleðslur.',
  2: 'Önnur formúla hefur minni formlegar hleðslur.',
  4: 'Önnur formúla hefur jafn stórar hleðslur, en neikvæðu hleðsluna á öðru atómi.',
};

/** The reason under a first wrong verdict. It names no other candidate. */
export function firstMiss(item: BestaItem, picked: Candidate): string {
  const by = answerOf(item).lostBy[item.candidates.indexOf(picked)];
  if (by === null) throw new Error('The likeliest candidate is not a miss');
  return `Í ${picked.formula} eru formlegu hleðslurnar ${chargeList(picked)}. ${FALLS_SHORT[by]}`;
}

/** The whole comparison, for a right answer and for the last verdict. */
export function comparison(item: BestaItem): string {
  const { best, lostBy } = answerOf(item);
  const others = item.candidates
    .map((c, i) => ({ c, by: lostBy[i] }))
    .filter((o): o is { c: Candidate; by: Guideline } => o.by !== null)
    .map(({ c, by }) => `Í ${c.formula} eru þær ${chargeList(c)}: ${LOSES[by]}.`);
  return [`Í ${best.formula} eru formlegu hleðslurnar ${chargeList(best)}.`, ...others].join(' ');
}

/** The most electronegative atom of a candidate, for the test of guideline 4's wording. */
export function mostElectronegative(c: Candidate): string {
  const atoms = chargesInOrder(c).map((a) => a.atom);
  return atoms.reduce((top, atom) => {
    const [a, b] = [ELECTRONEGATIVITY[atom], ELECTRONEGATIVITY[top]];
    if (a === undefined || b === undefined) throw new Error(`No electronegativity for ${atom}`);
    return a > b ? atom : top;
  });
}

export const BESTA_TITLE = 'Besta formúlan';
