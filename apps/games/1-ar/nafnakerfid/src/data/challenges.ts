import { foldPrefixVowel } from '../utils/nameMatch';

/**
 * Part 2's twelve compounds, the four types they fall into, and how a typed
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
    /** The name's parts, worked. What follows a `→` is blanked at `partial` support. */
    nameParts: string[];
    /** The parts put together, shown once the name is out. */
    builtFrom: string;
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
      nameParts: ['Málmurinn: kalíum', 'Málmleysinginn: bróm → brómíð'],
      builtFrom: 'kalíum + brómíð',
    },
    hint: 'K er kalíum og Br er bróm. Hvort þeirra fær nýja endingu?',
  },
  {
    id: 2,
    formula: 'CaO',
    correctName: 'Kalsíumoxíð',
    type: 'ionic-simple',
    metal: 'Kalsíum',
    nonmetal: 'oxíð',
    steps: {
      nameParts: ['Málmurinn: kalsíum', 'Málmleysinginn: súrefni → oxíð'],
      builtFrom: 'kalsíum + oxíð',
    },
    hint: 'Ca er kalsíum og O er súrefni. Hvað verður súrefni þegar það fær endinguna -íð?',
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
      nameParts: [
        'Málmurinn: járn, sem hefur breytilega hleðslu',
        'Þrjár Cl⁻ hafa samtals hleðsluna −3 → járnið er Fe³⁺, skrifað (III)',
        'Málmleysinginn: klór → klóríð',
      ],
      builtFrom: 'járn(III) + klóríð',
    },
    hint: 'Hver Cl⁻ hefur hleðsluna −1. Hvaða hleðslu þarf járnið að hafa til að summan verði núll?',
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
      nameParts: [
        'Málmurinn: kopar, sem hefur breytilega hleðslu',
        'Ein O²⁻ er á móti tveimur koparjónum → hvor koparjón er Cu⁺, skrifað (I)',
        'Málmleysinginn: súrefni → oxíð',
      ],
      builtFrom: 'kopar(I) + oxíð',
    },
    hint: 'O²⁻ hefur hleðsluna −2 og koparjónirnar eru tvær. Hvaða hleðslu þarf hvor þeirra að hafa til að summan verði núll?',
  },
  {
    id: 5,
    formula: 'Na₂SO₄',
    correctName: 'Natríumsúlfat',
    type: 'ionic-polyatomic',
    metal: 'Natríum',
    polyatomicIon: 'súlfat',
    steps: {
      nameParts: ['Málmurinn: natríum', 'Fjölatóma jónin: SO₄²⁻ heitir súlfat'],
      builtFrom: 'natríum + súlfat',
    },
    hint: 'Algengustu fjölatóma jónirnar eru súlfat, nítrat, karbónat og hýdroxíð. Hvaða frumefni er með súrefninu í þessari?',
  },
  {
    id: 6,
    formula: 'KNO₃',
    correctName: 'Kalíumnítrat',
    type: 'ionic-polyatomic',
    metal: 'Kalíum',
    polyatomicIon: 'nítrat',
    steps: {
      nameParts: ['Málmurinn: kalíum', 'Fjölatóma jónin: NO₃⁻ heitir nítrat'],
      builtFrom: 'kalíum + nítrat',
    },
    hint: 'Algengustu fjölatóma jónirnar eru súlfat, nítrat, karbónat og hýdroxíð. Hvaða frumefni er með súrefninu í þessari?',
  },
  {
    id: 7,
    formula: 'CO₂',
    correctName: 'Koldíoxíð',
    type: 'molecular',
    prefix1: '',
    prefix2: 'dí',
    steps: {
      nameParts: [
        'Kolefni: eitt atóm → kol (mónó er sleppt)',
        'Súrefni: tvö atóm → dí',
        'Súrefni með endingunni -íð → oxíð',
      ],
      builtFrom: 'kol + dí + oxíð',
    },
    hint: 'C er kolefni, sem verður kol- í nafninu, og O er súrefni. Hvaða forskeyti segir að atómin séu tvö?',
  },
  {
    id: 8,
    formula: 'N₂O₄',
    correctName: 'Díniturtetraoxíð',
    type: 'molecular',
    prefix1: 'dí',
    prefix2: 'tetra',
    steps: {
      nameParts: [
        'Nitur: tvö atóm → dínitur',
        'Súrefni: fjögur atóm → tetra',
        'Súrefni með endingunni -íð → oxíð',
      ],
      builtFrom: 'dí + nitur + tetra + oxíð',
    },
    hint: 'N er nitur og O er súrefni. Hér fá bæði frumefnin forskeyti, því af hvorugu er aðeins eitt atóm.',
  },
  {
    id: 9,
    formula: 'SF₆',
    correctName: 'Brennisteinshexaflúoríð',
    type: 'molecular',
    prefix1: '',
    prefix2: 'hexa',
    steps: {
      nameParts: [
        'Brennisteinn: eitt atóm → brennisteins (mónó er sleppt)',
        'Flúor: sex atóm → hexa',
        'Flúor með endingunni -íð → flúoríð',
      ],
      builtFrom: 'brennisteins + hexa + flúoríð',
    },
    hint: 'S er brennisteinn, sem verður brennisteins- í nafninu, og F er flúor. Teldu flúoratómin.',
  },
  {
    id: 10,
    formula: 'Ca(NO₃)₂',
    correctName: 'Kalsíumnítrat',
    type: 'ionic-polyatomic',
    metal: 'Kalsíum',
    polyatomicIon: 'nítrat',
    steps: {
      nameParts: [
        'Málmurinn: kalsíum',
        'Fjölatóma jónin: NO₃⁻ heitir nítrat, líka þegar jónirnar eru tvær',
      ],
      builtFrom: 'kalsíum + nítrat',
    },
    hint: 'Talan utan við svigann segir hve margar jónirnar eru og það kemur ekki fram í nafninu. Hvaða jón er í sviganum?',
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
      nameParts: [
        'Málmurinn: blý, sem hefur breytilega hleðslu',
        'Tvær O²⁻ hafa samtals hleðsluna −4 → blýið er Pb⁴⁺, skrifað (IV)',
        'Málmleysinginn: súrefni → oxíð',
      ],
      builtFrom: 'blý(IV) + oxíð',
    },
    hint: 'Pb er blý og hvor O²⁻ hefur hleðsluna −2. Hvaða hleðslu þarf blýið að hafa til að summan verði núll?',
  },
  {
    id: 12,
    formula: 'PCl₅',
    correctName: 'Fosfórpentaklóríð',
    type: 'molecular',
    prefix1: '',
    prefix2: 'penta',
    steps: {
      nameParts: [
        'Fosfór: eitt atóm → fosfór (mónó er sleppt)',
        'Klór: fimm atóm → penta',
        'Klór með endingunni -íð → klóríð',
      ],
      builtFrom: 'fosfór + penta + klóríð',
    },
    hint: 'P er fosfór og Cl er klór. Teldu klóratómin.',
  },
];

export const typeNames: Record<CompoundType, { name: string; color: string; description: string }> =
  {
    'ionic-simple': {
      name: 'Einfalt jónaefni',
      color: 'blue',
      description: 'Málmur sem hefur alltaf sömu hleðslu, og málmleysingi',
    },
    'ionic-variable': {
      name: 'Jónaefni (breytileg hleðsla)',
      color: 'purple',
      description: 'Málmur sem getur haft fleiri en eina hleðslu',
    },
    'ionic-polyatomic': {
      name: 'Jónaefni (fjölatóma jón)',
      color: 'teal',
      description: 'Í efninu er jón eins og súlfat, nítrat eða karbónat',
    },
    molecular: {
      name: 'Sameindaefni',
      color: 'orange',
      description: 'Eingöngu málmleysingjar',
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

/** The naming pattern for a type: over the worked parts, in the card under the step and in a wrong name's verdict. */
export const TYPE_PATTERNS: Record<CompoundType, string> = {
  'ionic-simple': 'málmur + málmleysingi með endingunni -íð',
  'ionic-variable': 'málmur + rómversk tala í sviga + málmleysingi með endingunni -íð',
  'ionic-polyatomic': 'málmur + nafn fjölatóma jónarinnar',
  molecular:
    'forskeyti + fyrra frumefni + forskeyti + seinna frumefni með endingunni -íð. Mónó- er sleppt fremst',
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
  { count: 9, prefix: 'nóna-', note: '' },
  { count: 10, prefix: 'deka-', note: '' },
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
