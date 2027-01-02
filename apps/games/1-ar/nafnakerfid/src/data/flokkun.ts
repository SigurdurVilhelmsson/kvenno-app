import type { ChoiceItem } from '@shared/components/Sections';
import { elementOf } from '@shared/data/periodic-table';
import { parseFormula } from '@shared/utils/formula';

/**
 * Jónaefni eða sameindaefni?: the sorting that comes before any name. What a formula is, and every
 * reason, is worked out from the formula, so none can disagree with another (`flokkun.test.ts`).
 */
export const FLOKKUN_TITLE = 'Jónaefni eða sameindaefni?';

/** The metals in the items. Everything else in them is a non-metal. */
export const METALS = [
  'Li',
  'Na',
  'K',
  'Mg',
  'Ca',
  'Ba',
  'Al',
  'Fe',
  'Cu',
  'Zn',
  'Ag',
  'Co',
  'Pb',
  'Sn',
];

export const KINDS = {
  einfalt: 'Jónaefni úr einum málmi og einum málmleysingja',
  fjolatoma: 'Jónaefni með fjölatóma jón',
  sameind: 'Sameindaefni, aðeins úr málmleysingjum',
} as const;
export type Kind = keyof typeof KINDS;

/** The polyatomic ions of the items, as a formula writes them. */
const GROUPS: Readonly<Record<string, string>> = {
  'NH₄': 'ammóníum',
  'NO₃': 'nítrat',
  'SO₄': 'súlfat',
  'CO₃': 'karbónat',
  'PO₄': 'fosfat',
  OH: 'hýdroxíð',
};

const symbols = (formula: string) => parseFormula(formula).map(({ symbol }) => symbol as string);
const metalOf = (formula: string) => symbols(formula).find((symbol) => METALS.includes(symbol));
const name = (symbol: string) => elementOf(symbol).name;

export function kindOf(formula: string): Kind {
  if (metalOf(formula) === undefined && !formula.includes('NH₄')) return 'sameind';
  return symbols(formula).length > 2 ? 'fjolatoma' : 'einfalt';
}

/** Which of them a formula holds: both, in ammonium nitrate. */
const groupsIn = (formula: string) =>
  Object.keys(GROUPS).filter((group) => formula.includes(group));

function why(formula: string): string {
  const kind = kindOf(formula);
  const metal = metalOf(formula);
  if (kind === 'sameind') {
    const [first, second] = symbols(formula).map(name);
    return `Bæði ${first} og ${second} eru málmleysingjar. Atómin deila rafeindum og mynda sameindir.`;
  }
  if (kind === 'einfalt') {
    const other = symbols(formula).find((symbol) => symbol !== metal)!;
    return `${metal} er málmur og myndar jákvæða jón. ${other} er málmleysingi og myndar neikvæða jón.`;
  }
  const groups = groupsIn(formula).map((group) => `${GROUPS[group]} (${group})`);
  return metal === undefined
    ? `Enginn málmur er í efninu, en ${groups.join(' og ')} ${groups.length > 1 ? 'eru fjölatóma jónir' : 'er fjölatóma jón'}. Ammóníum er jákvæð jón, svo efnið er jónaefni.`
    : `${metal} er málmur og ${groups.join(' og ')} er fjölatóma jón.`;
}

function slip(formula: string, picked: Kind): string {
  const kind = kindOf(formula);
  const metal = metalOf(formula);
  const [first, second] = symbols(formula);
  if (kind === 'sameind')
    return picked === 'einfalt'
      ? `Finndu ${first} og ${second} í lotukerfinu. Er annað þeirra málmur?`
      : 'Hvaða fjölatóma jón ætti þetta að vera? Leitaðu að henni í jónatöflunni.';
  if (kind === 'einfalt')
    return picked === 'fjolatoma'
      ? 'Teldu frumefnin í formúlunni. Er einhver jónanna úr fleiri en einu atómi?'
      : `Finndu ${first} í lotukerfinu. Er það málmur eða málmleysingi?`;
  if (picked === 'einfalt') return 'Teldu frumefnin í formúlunni. Hve mörg eru þau?';
  return metal === undefined
    ? 'Enginn málmur er í efninu, það er rétt. En er einhver atómhópur í formúlunni sem er í jónatöflunni?'
    : `Finndu ${metal} í lotukerfinu. Er það málmur eða málmleysingi?`;
}

export const sorting = (formula: string): ChoiceItem => ({
  id: `flokkun-${formula}`,
  prompt: `Hvers konar efni er {${formula}}?`,
  inOrder: true,
  hint: 'Byrjaðu á lotukerfinu: er málmur í efninu? Leitaðu svo í jónatöflunni að hópi atóma sem er í formúlunni.',
  options: (Object.keys(KINDS) as Kind[]).map((kind) => ({
    id: kind,
    text: KINDS[kind],
    correct: kind === kindOf(formula),
    why: kind === kindOf(formula) ? why(formula) : slip(formula, kind),
  })),
});

/** Eight places, each with three formulas: one run asks the first of each, the next the second. */
export const FLOKKUN_FORMULAS: readonly (readonly string[])[] = [
  ['MgO', 'Al₂O₃', 'ZnBr₂'],
  ['SO₂', 'NO₂', 'CO₂'],
  ['KNO₃', 'Na₂SO₄', 'Li₃PO₄'],
  ['CCl₄', 'PCl₃', 'SF₆'],
  ['NH₄Cl', 'NH₄NO₃', '(NH₄)₂SO₄'],
  ['FeCl₃', 'CuBr₂', 'AgF'],
  ['N₂O₅', 'OF₂', 'P₄O₁₀'],
  ['CaCO₃', 'Ba(OH)₂', 'Mg(NO₃)₂'],
];
export const FLOKKUN_ITEMS = FLOKKUN_FORMULAS.map((formulas) => formulas.map(sorting));
