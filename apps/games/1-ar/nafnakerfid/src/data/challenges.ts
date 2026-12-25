import { foldPrefixVowel } from '../utils/nameMatch';

/**
 * Stig 2's twelve compounds, the four types they fall into, and how a typed
 * name is read. Each compound is worked in three steps: its type, how the name
 * is built, and the name itself.
 */

export type CompoundType = 'ionic-simple' | 'ionic-variable' | 'ionic-polyatomic' | 'molecular';

export interface NamingChallenge {
  id: number;
  formula: string;
  correctName: string;
  type: CompoundType;
  metal?: string;
  nonmetal?: string;
  oxidationState?: string;
  polyatomicIon?: string;
  prefix1?: string;
  prefix2?: string;
  steps: {
    identifyType: string;
    nameParts: string[];
    finalName: string;
  };
  hint: string;
}

export const challenges: NamingChallenge[] = [
  {
    id: 1,
    formula: 'KBr',
    correctName: 'Kalíumbrómíð',
    type: 'ionic-simple',
    metal: 'Kalíum',
    nonmetal: 'brómíð',
    steps: {
      identifyType: 'Jónaefni (málmur + málmleysingi)',
      nameParts: ['Kalíum (málmur)', 'bróm → brómíð'],
      finalName: 'Kalíum + brómíð = Kalíumbrómíð',
    },
    hint: 'K er málmur í flokki 1, Br er málmleysingi',
  },
  {
    id: 2,
    formula: 'CaO',
    correctName: 'Kalsíumoxíð',
    type: 'ionic-simple',
    metal: 'Kalsíum',
    nonmetal: 'oxíð',
    steps: {
      identifyType: 'Jónaefni (málmur + málmleysingi)',
      nameParts: ['Kalsíum (málmur)', 'súrefni → oxíð'],
      finalName: 'Kalsíum + oxíð = Kalsíumoxíð',
    },
    hint: 'Ca er málmur í flokki 2, O er súrefni',
  },
  {
    id: 3,
    formula: 'FeCl₃',
    correctName: 'Járn(III)klóríð',
    type: 'ionic-variable',
    metal: 'Járn',
    nonmetal: 'klóríð',
    oxidationState: 'III',
    steps: {
      identifyType: 'Jónaefni með breytilega hleðslu',
      nameParts: ['Járn (breytileg hleðsla)', '3 Cl⁻ → Fe³⁺ → (III)', 'klór → klóríð'],
      finalName: 'Járn(III) + klóríð = Járn(III)klóríð',
    },
    hint: 'Járn getur haft +2 eða +3 hleðslu. 3 klór þýðir Fe³⁺',
  },
  {
    id: 4,
    formula: 'Cu₂O',
    correctName: 'Kopar(I)oxíð',
    type: 'ionic-variable',
    metal: 'Kopar',
    nonmetal: 'oxíð',
    oxidationState: 'I',
    steps: {
      identifyType: 'Jónaefni með breytilega hleðslu',
      nameParts: ['Kopar (breytileg hleðsla)', '2 Cu + O²⁻ → 2Cu⁺ → (I)', 'súrefni → oxíð'],
      finalName: 'Kopar(I) + oxíð = Kopar(I)oxíð',
    },
    hint: '2 kopar deila einni O²⁻, svo hver Cu er +1',
  },
  {
    id: 5,
    formula: 'Na₂SO₄',
    correctName: 'Natríumsúlfat',
    type: 'ionic-polyatomic',
    metal: 'Natríum',
    polyatomicIon: 'súlfat',
    steps: {
      identifyType: 'Jónaefni með fjölatóma jón',
      nameParts: ['Natríum (málmur)', 'SO₄²⁻ = súlfat (fjölatóma jón)'],
      finalName: 'Natríum + súlfat = Natríumsúlfat',
    },
    hint: 'SO₄ er súlfatjónin, fjölatóma jón með fast nafn',
  },
  {
    id: 6,
    formula: 'KNO₃',
    correctName: 'Kalíumnítrat',
    type: 'ionic-polyatomic',
    metal: 'Kalíum',
    polyatomicIon: 'nítrat',
    steps: {
      identifyType: 'Jónaefni með fjölatóma jón',
      nameParts: ['Kalíum (málmur)', 'NO₃⁻ = nítrat (fjölatóma jón)'],
      finalName: 'Kalíum + nítrat = Kalíumnítrat',
    },
    hint: 'NO₃ er nítratjónin',
  },
  {
    id: 7,
    formula: 'CO₂',
    correctName: 'Koldíoxíð',
    type: 'molecular',
    prefix1: '',
    prefix2: 'dí',
    steps: {
      identifyType: 'Sameindaefni (tveir málmleysingjar)',
      nameParts: ['C: 1 atóm → (sleppum mónó)', 'O: 2 atóm → dí', 'súrefni → oxíð'],
      finalName: 'Kol + dí + oxíð = Koldíoxíð',
    },
    hint: 'Bæði C og O eru málmleysingjar, svo þetta er sameindaefni',
  },
  {
    id: 8,
    formula: 'N₂O₄',
    correctName: 'Díniturtetraoxíð',
    type: 'molecular',
    prefix1: 'dí',
    prefix2: 'tetra',
    steps: {
      identifyType: 'Sameindaefni (tveir málmleysingjar)',
      nameParts: ['N: 2 atóm → dí', 'O: 4 atóm → tetra', 'súrefni → oxíð'],
      finalName: 'Dí + nitur + tetra + oxíð = Díniturtetraoxíð',
    },
    hint: 'N og O eru báðir málmleysingjar',
  },
  {
    id: 9,
    formula: 'SF₆',
    correctName: 'Brennisteinshexaflúoríð',
    type: 'molecular',
    prefix1: '',
    prefix2: 'hexa',
    steps: {
      identifyType: 'Sameindaefni (tveir málmleysingjar)',
      nameParts: ['S: 1 atóm → (sleppum mónó)', 'F: 6 atóm → hexa', 'flúor → flúoríð'],
      finalName: 'Brennisteinn + hexa + flúoríð = Brennisteinshexaflúoríð',
    },
    hint: 'S og F eru báðir málmleysingjar',
  },
  {
    id: 10,
    formula: 'Ca(NO₃)₂',
    correctName: 'Kalsíumnítrat',
    type: 'ionic-polyatomic',
    metal: 'Kalsíum',
    polyatomicIon: 'nítrat',
    steps: {
      identifyType: 'Jónaefni með fjölatóma jón',
      nameParts: ['Kalsíum (málmur)', 'NO₃⁻ = nítrat (×2 breytir ekki nafninu)'],
      finalName: 'Kalsíum + nítrat = Kalsíumnítrat',
    },
    hint: 'Sviginn sýnir að það eru 2 nítratjónir, en nafnið er samt bara nítrat',
  },
  {
    id: 11,
    formula: 'PbO₂',
    correctName: 'Blý(IV)oxíð',
    type: 'ionic-variable',
    metal: 'Blý',
    nonmetal: 'oxíð',
    oxidationState: 'IV',
    steps: {
      identifyType: 'Jónaefni með breytilega hleðslu',
      nameParts: ['Blý (breytileg hleðsla)', '2 O²⁻ = -4 → Pb⁴⁺ → (IV)', 'súrefni → oxíð'],
      finalName: 'Blý(IV) + oxíð = Blý(IV)oxíð',
    },
    hint: 'Blý getur haft +2 eða +4 hleðslu. 2 súrefni = -4, svo blý er +4',
  },
  {
    id: 12,
    formula: 'PCl₅',
    correctName: 'Fosfórpentaklóríð',
    type: 'molecular',
    prefix1: '',
    prefix2: 'penta',
    steps: {
      identifyType: 'Sameindaefni (tveir málmleysingjar)',
      nameParts: ['P: 1 atóm → (sleppum mónó)', 'Cl: 5 atóm → penta', 'klór → klóríð'],
      finalName: 'Fosfór + penta + klóríð = Fosfórpentaklóríð',
    },
    hint: 'P og Cl eru báðir málmleysingjar',
  },
];

export const typeNames: Record<CompoundType, { name: string; color: string; description: string }> =
  {
    'ionic-simple': {
      name: 'Einfalt jónaefni',
      color: 'blue',
      description: 'Málmur + málmleysingi, fær endinguna -íð',
    },
    'ionic-variable': {
      name: 'Jónaefni (breytileg hleðsla)',
      color: 'purple',
      description: 'Málmur með breytilega hleðslu, notar rómverskar tölur',
    },
    'ionic-polyatomic': {
      name: 'Jónaefni (fjölatóma jón)',
      color: 'teal',
      description: 'Inniheldur fjölatóma jón eins og súlfat, nítrat eða karbónat',
    },
    molecular: {
      name: 'Sameindaefni',
      color: 'orange',
      description: 'Tveir málmleysingjar, notar grísk forskeyti',
    },
  };

/**
 * How much of the worked breakdown Step 2 shows for a given item.
 *
 * B14: Step 2 used to end with `→ {finalName}` and Step 3 repeated it in a box
 * labelled "Mundu:", directly above the input asking for the name. Both are
 * gone; what replaces them is a fade, so the method is still taught before it
 * is tested.
 *
 * Support is withdrawn per compound type rather than per position, because the
 * twelve items introduce four types and then revisit three of them: the first
 * item of a type is worked in full, the second hides the transformations, and
 * any later one gives only the pattern. Ordered by position instead, the
 * revisit items — which are the ones that should be independent — would have
 * come out with the most help.
 */
export type SupportLevel = 'full' | 'partial' | 'none';

export function supportLadder(items: { type: CompoundType }[]): SupportLevel[] {
  const seen = new Map<CompoundType, number>();
  return items.map((item) => {
    const n = (seen.get(item.type) ?? 0) + 1;
    seen.set(item.type, n);
    return n === 1 ? 'full' : n === 2 ? 'partial' : 'none';
  });
}

/**
 * At `partial` support the input to each step stays and the transformation is
 * blanked, so `súrefni → oxíð` becomes `súrefni → ?`. A part with nothing to
 * transform is shown whole.
 */
export function fadePart(part: string, support: SupportLevel): string {
  if (support !== 'partial') return part;
  const arrow = part.indexOf('→');
  return arrow === -1 ? part : `${part.slice(0, arrow + 1)} ?`;
}

/** The naming pattern for a type, shown once the worked parts are withdrawn. */
export const TYPE_PATTERNS: Record<CompoundType, string> = {
  'ionic-simple': 'málmur + málmleysingi með -íð endingu',
  'ionic-variable': 'málmur + (rómversk tala fyrir hleðsluna) + -íð',
  'ionic-polyatomic': 'málmur + nafn fjölatóma jónarinnar',
  molecular: 'grískt forskeyti + fyrra frumefni, forskeyti + seinna með -íð',
};

export const greekPrefixes = [
  { count: 1, prefix: 'mónó-', note: '(sleppum fyrir fyrra frumefni)' },
  { count: 2, prefix: 'dí-', note: '' },
  { count: 3, prefix: 'trí-', note: '' },
  { count: 4, prefix: 'tetra-', note: '' },
  { count: 5, prefix: 'penta-', note: '' },
  { count: 6, prefix: 'hexa-', note: '' },
  { count: 7, prefix: 'hepta-', note: '' },
  { count: 8, prefix: 'okta-', note: '' },
];

/**
 * A typed name as the grader reads it: case, spaces and brackets never count,
 * nor the prefix vowel the textbook leaves to the student. Step 2 builds N₂O₄
 * as `dí + nitur + tetra + oxíð`, so the unelided form is exactly what
 * following the steps produces.
 */
export function nameKey(answer: string): string {
  return foldPrefixVowel(answer.toLowerCase().trim().replace(/\s+/g, '').replace(/[()]/g, ''));
}

/**
 * The same with the Icelandic letters folded away, so `Kalsiumoxid` matches.
 * Such a name is accepted, but the reply shows how it is spelled (decision 36
 * (c)): a phone keyboard types every Icelandic letter, and accepting the
 * flattened form in silence teaches it.
 */
export function foldLetters(answer: string): string {
  return nameKey(answer)
    .replace(/í/g, 'i')
    .replace(/ú/g, 'u')
    .replace(/ý/g, 'y')
    .replace(/ó/g, 'o')
    .replace(/á/g, 'a')
    .replace(/é/g, 'e')
    .replace(/ð/g, 'd')
    .replace(/æ/g, 'ae')
    .replace(/ö/g, 'o');
}
