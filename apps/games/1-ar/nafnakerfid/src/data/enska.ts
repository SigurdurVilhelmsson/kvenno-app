import type { ChoiceItem, TextItem } from '@shared/components/Sections';
import { parseFormula } from '@shared/utils/formula';

import { COMPOUNDS } from './compounds';
import { ANIONS, CATIONS, formulaOf } from './ions';

/**
 * Ensk heiti: the class names every substance in Icelandic and in English. An English name is put
 * together here from the two ions, or from the numbers in the formula, and its Icelandic name is
 * the game's own (`compounds.ts`), so the two cannot name different substances.
 */
export const ENSKA_TITLE = 'Ensk heiti';

const CATION_EN: Readonly<Record<string, string>> = {
  na: 'sodium',
  k: 'potassium',
  li: 'lithium',
  nh4: 'ammonium',
  mg: 'magnesium',
  ca: 'calcium',
  ba: 'barium',
  fe2: 'iron(II)',
  fe3: 'iron(III)',
  cu1: 'copper(I)',
  cu2: 'copper(II)',
  pb2: 'lead(II)',
  sn4: 'tin(IV)',
  co2: 'cobalt(II)',
};
const ANION_EN: Readonly<Record<string, string>> = {
  cl: 'chloride',
  br: 'bromide',
  f: 'fluoride',
  o: 'oxide',
  no3: 'nitrate',
  so4: 'sulfate',
  co3: 'carbonate',
  po4: 'phosphate',
};
const FIRST_EN: Readonly<Record<string, string>> = {
  C: 'carbon',
  N: 'nitrogen',
  S: 'sulfur',
  P: 'phosphorus',
};
const SECOND_EN: Readonly<Record<string, string>> = { O: 'oxide', F: 'fluoride', Cl: 'chloride' };
/** One atom gets none: no substance here is written with the prefix for one. */
export const PREFIXES_EN = [
  '',
  'di',
  'tri',
  'tetra',
  'penta',
  'hexa',
  'hepta',
  'octa',
  'nona',
  'deca',
];

/** `tetra` + `oxide` is written `tetroxide`; `di` and `tri` keep their vowel. */
const prefixed = (count: number, word: string) => {
  const prefix = PREFIXES_EN[count - 1];
  return word === 'oxide' && /[ao]$/.test(prefix) ? prefix.slice(0, -1) + word : prefix + word;
};

export interface Substance {
  formula: string;
  is: string;
  en: string;
  /** What the first word names: `járn`. */
  first: string;
  kind: 'einfalt' | 'hleðsla' | 'fjölatóma' | 'sameind';
}

const icelandic = (formula: string) => {
  const found = COMPOUNDS.find((compound) => compound.formula === formula);
  if (!found) throw new Error(`no Icelandic name for ${formula}`);
  return found.name.toLowerCase().replace(/\(([ivx,]+)\)/, (numeral) => numeral.toUpperCase());
};

export function salt(cationId: string, anionId: string): Substance {
  const cation = CATIONS.find(({ id }) => id === cationId)!;
  const anion = ANIONS.find(({ id }) => id === anionId)!;
  const formula = formulaOf(cation, anion);
  return {
    formula,
    is: icelandic(formula),
    en: `${CATION_EN[cationId]} ${ANION_EN[anionId]}`,
    first: cation.name.replace(/\(.*/, '').toLowerCase(),
    kind: cation.name.includes('(') ? 'hleðsla' : anion.polyatomic ? 'fjölatóma' : 'einfalt',
  };
}

const FIRST_IS: Readonly<Record<string, string>> = {
  C: 'kolefni',
  N: 'nitur',
  S: 'brennisteinn',
  P: 'fosfór',
};
export function molecular(formula: string): Substance {
  const [one, other] = parseFormula(formula);
  const before = one.count > 1 ? PREFIXES_EN[one.count - 1] : '';
  return {
    formula,
    is: icelandic(formula),
    en: `${before}${FIRST_EN[one.symbol]} ${prefixed(other.count, SECOND_EN[other.symbol])}`,
    first: FIRST_IS[one.symbol],
    kind: 'sameind',
  };
}

/**
 * A name as it is compared: lower case, one space between words and none before a numeral. The
 * other spellings a dictionary gives count: `sulphate`, `aluminum`, `tetraoxide`.
 */
export const plain = (typed: string) =>
  typed
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/ \(/g, '(')
    .replace(/\( /g, '(')
    .replace(/ \)/g, ')')
    .replace(/sulph/g, 'sulf')
    .replace(/aluminum/g, 'aluminium')
    .replace(/(mon|tetr|pent|hex|hept|dec)[ao](?=oxide)/g, '$1');

const NUMERAL = /\(([ivx]+)\)/;
const withoutNumeral = (name: string) => name.replace(NUMERAL, '');

/** What is wrong with a typed name. Never the name itself. */
export function englishSlip(substance: Substance, typed: string): string {
  const wanted = plain(substance.en);
  const given = plain(typed);
  const [first, second = ''] = given.split(' ');
  const [wantedFirst, wantedSecond] = wanted.split(' ');
  if (given === plain(substance.is)) return 'Þetta er íslenska heitið. Hvað heitir efnið á ensku?';
  if (given.replace(/ /g, '') === wanted.replace(/ /g, ''))
    return 'Stafirnir eru réttir. En er enska heitið eitt orð, eins og það íslenska, eða tvö?';
  if (substance.kind === 'hleðsla') {
    if (!NUMERAL.test(given) && withoutNumeral(wanted) === given)
      return `Hér vantar hleðslu málmsins, því ${substance.first} getur myndað fleiri en eina jón. Hvernig er hún skrifuð?`;
    if (withoutNumeral(given) === withoutNumeral(wanted))
      return 'Hleðslan er ekki rétt. Reiknaðu hana út frá hleðslu og fjölda neikvæðu jónanna.';
  }
  if (
    substance.kind !== 'sameind' &&
    /^(mon|di|tri|tetra)|^(mon|di|tri|tetra)/.test(second) &&
    !/^(mon|di|tri|tetra)/.test(wantedSecond)
  )
    return 'Þetta er jónaefni. Eru forskeyti eins og di og tri í heitum jónaefna?';
  if (substance.kind === 'sameind' && first.endsWith(wantedFirst) && second !== wantedSecond)
    return /^(mon|di|tri|tetr|pent|hex|hept|dec)/.test(second)
      ? 'Fyrra orðið er rétt. Berðu forskeytið og endinguna í seinna orðinu saman við formúluna.'
      : 'Fyrra orðið er rétt. Hvernig sést í heiti sameindaefnis hve mörg atóm eru af hvoru frumefni?';
  if (substance.kind === 'sameind' && second === wantedSecond)
    return `Seinna orðið er rétt. Hvað heitir ${substance.first} á ensku, og hve mörg atóm eru af því?`;
  if (second === wantedSecond)
    return `Seinna orðið er rétt. Hvað heitir ${substance.first} á ensku?`;
  if (withoutNumeral(first) === withoutNumeral(wantedFirst))
    return 'Fyrra orðið er rétt. Hvernig endar heiti neikvæðu jónarinnar á ensku?';
  return 'Enska heitið er tvö orð: fyrst jákvæði hlutinn, svo sá neikvæði. Gáðu að hvoru fyrir sig í töflunni þinni.';
}

const HINTS: Readonly<Record<Substance['kind'], string>> = {
  einfalt: 'Byrjaðu á málminum. Endingin -íð verður -ide.',
  hleðsla: 'Rómverska talan er sú sama á ensku og hún stendur við málminn.',
  fjölatóma: 'Endingin -at verður -ate á ensku.',
  sameind: 'Forskeytin eru nánast eins á báðum málum og standa við sama frumefni.',
};

const typedItem = (substance: Substance): TextItem => ({
  id: `enska-${substance.formula}`,
  prompt: `Hvað heitir {${substance.formula}}, ${substance.is}, á ensku?`,
  label: 'Enskt heiti',
  lang: 'en',
  answer: substance.en,
  right: (typed) => plain(typed) === plain(substance.en),
  slip: (typed) => englishSlip(substance, typed),
  hint: HINTS[substance.kind],
  why: {
    einfalt: 'Fyrst kemur heiti málmsins og svo heiti neikvæðu jónarinnar með endingunni -ide.',
    hleðsla:
      'Rómverska talan segir hleðslu málmsins, eins og á íslensku, og er skrifuð fast við heitið.',
    fjölatóma: 'Heiti fjölatóma jónarinnar stendur óbreytt á eftir málminum og endar á -ate.',
    sameind:
      'Forskeytin segja hve mörg atóm eru af hvoru frumefni. Forskeyti fyrir eitt atóm er sleppt í fyrra orðinu.',
  }[substance.kind],
});

/** The other way: an English name, as in an article or on a bottle, and its formula. */
const readItem = (
  { formula, en, is }: Substance,
  why: string,
  wrong: readonly [string, string][]
): ChoiceItem => ({
  id: `lesa-${formula}`,
  prompt: `Á flösku stendur „${en}“. Hver er formúla efnisins?`,
  hint: 'Skrifaðu heitið fyrst á íslensku. Þá eru reglurnar þær sömu og þú þekkir.',
  options: [
    { id: formula, text: formula, correct: true, why: `Þetta er ${is}. ${why}` },
    ...wrong.map(([text, reason]) => ({ id: text, text, why: reason })),
  ],
});

/** Six places with a name to write, three substances to each. */
export const ENSKA_SUBSTANCES: readonly (readonly Substance[])[] = [
  [salt('mg', 'cl'), salt('na', 'o'), salt('k', 'br')],
  [salt('ca', 'co3'), salt('k', 'no3'), salt('na', 'so4')],
  [salt('fe3', 'o'), salt('cu1', 'o'), salt('sn4', 'o')],
  [molecular('CO₂'), molecular('SO₂'), molecular('SF₆')],
  [molecular('N₂O₄'), molecular('PCl₅'), molecular('N₂O₅')],
  [salt('pb2', 'no3'), salt('cu2', 'so4'), salt('co2', 'no3')],
];
export const ENSKA_TYPED = ENSKA_SUBSTANCES.map((substances) => substances.map(typedItem));

export const ENSKA_READ: readonly (readonly ChoiceItem[])[] = [
  [
    readItem(salt('nh4', 'so4'), 'Tvær ammóníumjónir þarf á móti einni súlfatjón.', [
      ['NH₄SO₄', 'Hver er hleðsla hvorrar jónar? Jafnast þær út?'],
      ['(NH₄)₂S', 'Endingin skiptir máli. Hvaða jón heitir sulfate?'],
      ['NH₃SO₄', 'Ammonium og ammonia eru ekki sama eindin. Hvor þeirra er jón?'],
    ]),
    readItem(salt('ca', 'po4'), 'Þrjár kalsíumjónir þarf á móti tveimur fosfatjónum.', [
      ['CaPO₄', 'Hver er hleðsla hvorrar jónar? Jafnast þær út?'],
      ['Ca₂(PO₄)₃', 'Jónirnar eru réttar. Hver er samanlögð hleðsla hvorrar tegundar?'],
      ['K₃PO₄', 'Fosfatjónin er rétt. Hvaða málmur heitir calcium?'],
    ]),
    readItem(salt('k', 'so4'), 'Tvær kalíumjónir þarf á móti einni súlfatjón.', [
      ['KSO₄', 'Hver er hleðsla hvorrar jónar? Jafnast þær út?'],
      ['PSO₄', 'Hvaða tákn hefur frumefnið potassium?'],
      ['K₂S', 'Endingin skiptir máli. Hvaða jón heitir sulfate?'],
    ]),
  ],
  [
    readItem(salt('fe3', 'no3'), 'Talan III er hleðsla járnsins, svo þrjár nítratjónir þarf.', [
      ['FeNO₃', 'Hvað segir rómverska talan um hleðslu járnsins?'],
      ['Fe₃NO₃', 'Rómverska talan er ekki fjöldi járnjóna. Hvað segir hún þá?'],
      ['Fe₃N', 'Endingin skiptir máli. Hvaða jón heitir nitrate?'],
    ]),
    readItem(salt('sn4', 'o'), 'Talan IV er hleðsla tinsins, svo tvær oxíðjónir þarf.', [
      ['SnO₄', 'Rómverska talan er ekki fjöldi oxíðjóna. Hvað segir hún þá?'],
      ['SnO', 'Hvað segir rómverska talan um hleðslu tinsins?'],
      ['TiO₂', 'Jónirnar jafnast út. En hvaða tákn hefur frumefnið tin?'],
    ]),
    readItem(
      salt('fe3', 'o'),
      'Talan III er hleðsla járnsins. Tvær Fe³⁺ jafnast út á móti þremur O²⁻.',
      [
        ['FeO', 'Hvað segir rómverska talan um hleðslu járnsins?'],
        ['Fe₃O', 'Rómverska talan er ekki fjöldi járnjóna. Hvað segir hún þá?'],
        ['IrO₂', 'Hvaða tákn hefur frumefnið iron?'],
      ]
    ),
  ],
];
