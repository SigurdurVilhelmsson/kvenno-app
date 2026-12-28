/**
 * The whole periodic table: the symbol and Icelandic name of all 118 elements, and where each
 * one stands.
 *
 * **The names are the official ones.** Siggi ruled on 2026-11-20, in the textbook's repository
 * (`docs/decisions/2026-11-20-official-element-names-visindavefur.md`), that the list in
 * Vísindavefur answer 89909 holds for chemistry in full. They were read from that page's HTML and
 * not typed. The list gives two names for nitrogen and for tungsten: `nitur` was ruled for the
 * games on 2026-10-02, and `wolfram` agrees with the symbol W.
 *
 * **Places follow from Z**, so no place can disagree with its element. The f rows run from La to
 * Yb and from Ac to No, as in Brown, whose table EFNA3RL05 reads. Then one square is one electron
 * all the way through the table: 2 in s, 6 in p, 10 in d and 14 in f. The Icelandic book keeps La
 * and Ac in group 3 and starts the f rows at Ce and Th.
 */

/** [symbol, name], in order of atomic number from 1. */
const ELEMENTS: readonly (readonly [string, string])[] = [
  ['H', 'vetni'],
  ['He', 'helíum'],
  ['Li', 'liþíum'],
  ['Be', 'beryllíum'],
  ['B', 'bór'],
  ['C', 'kolefni'],
  ['N', 'nitur'],
  ['O', 'súrefni'],
  ['F', 'flúor'],
  ['Ne', 'neon'],
  ['Na', 'natríum'],
  ['Mg', 'magnesíum'],
  ['Al', 'ál'],
  ['Si', 'kísill'],
  ['P', 'fosfór'],
  ['S', 'brennisteinn'],
  ['Cl', 'klór'],
  ['Ar', 'argon'],
  ['K', 'kalíum'],
  ['Ca', 'kalsíum'],
  ['Sc', 'skandíum'],
  ['Ti', 'títan'],
  ['V', 'vanadíum'],
  ['Cr', 'króm'],
  ['Mn', 'mangan'],
  ['Fe', 'járn'],
  ['Co', 'kóbalt'],
  ['Ni', 'nikkel'],
  ['Cu', 'kopar'],
  ['Zn', 'sink'],
  ['Ga', 'gallíum'],
  ['Ge', 'germaníum'],
  ['As', 'arsen'],
  ['Se', 'selen'],
  ['Br', 'bróm'],
  ['Kr', 'krypton'],
  ['Rb', 'rúbidíum'],
  ['Sr', 'strontíum'],
  ['Y', 'yttríum'],
  ['Zr', 'sirkoníum'],
  ['Nb', 'níóbíum'],
  ['Mo', 'mólýbden'],
  ['Tc', 'teknetíum'],
  ['Ru', 'rúþeníum'],
  ['Rh', 'ródíum'],
  ['Pd', 'palladíum'],
  ['Ag', 'silfur'],
  ['Cd', 'kadmíum'],
  ['In', 'indíum'],
  ['Sn', 'tin'],
  ['Sb', 'antímon'],
  ['Te', 'tellúr'],
  ['I', 'joð'],
  ['Xe', 'xenon'],
  ['Cs', 'sesíum'],
  ['Ba', 'baríum'],
  ['La', 'lanþan'],
  ['Ce', 'seríum'],
  ['Pr', 'praseódýmíum'],
  ['Nd', 'neódýmíum'],
  ['Pm', 'prómeþíum'],
  ['Sm', 'samaríum'],
  ['Eu', 'evrópíum'],
  ['Gd', 'gadólíníum'],
  ['Tb', 'terbíum'],
  ['Dy', 'dysprósíum'],
  ['Ho', 'hólmíum'],
  ['Er', 'erbíum'],
  ['Tm', 'túlíum'],
  ['Yb', 'ytterbíum'],
  ['Lu', 'lútetíum'],
  ['Hf', 'hafníum'],
  ['Ta', 'tantal'],
  ['W', 'wolfram'],
  ['Re', 'reníum'],
  ['Os', 'osmíum'],
  ['Ir', 'iridíum'],
  ['Pt', 'platína'],
  ['Au', 'gull'],
  ['Hg', 'kvikasilfur'],
  ['Tl', 'þallíum'],
  ['Pb', 'blý'],
  ['Bi', 'bismút'],
  ['Po', 'póloníum'],
  ['At', 'astatín'],
  ['Rn', 'radon'],
  ['Fr', 'fransíum'],
  ['Ra', 'radíum'],
  ['Ac', 'aktíníum'],
  ['Th', 'þóríum'],
  ['Pa', 'prótaktíníum'],
  ['U', 'úran'],
  ['Np', 'neptúníum'],
  ['Pu', 'plútóníum'],
  ['Am', 'ameríkíum'],
  ['Cm', 'curíum'],
  ['Bk', 'berkelíum'],
  ['Cf', 'kaliforníum'],
  ['Es', 'einsteiníum'],
  ['Fm', 'fermíum'],
  ['Md', 'mendelevíum'],
  ['No', 'nóbelíum'],
  ['Lr', 'lawrensíum'],
  ['Rf', 'rutherfordíum'],
  ['Db', 'dubníum'],
  ['Sg', 'seaborgíum'],
  ['Bh', 'bohríum'],
  ['Hs', 'hassíum'],
  ['Mt', 'meitneríum'],
  ['Ds', 'darmstadtíum'],
  ['Rg', 'röntgeníum'],
  ['Cn', 'kópernikíum'],
  ['Nh', 'níhoníum'],
  ['Fl', 'fleróvíum'],
  ['Mc', 'moskóvíum'],
  ['Lv', 'livermoríum'],
  ['Ts', 'tennessín'],
  ['Og', 'oganesson'],
];

/** Highest atomic number in the table. */
export const LAST_Z = ELEMENTS.length;

export type Block = 's' | 'p' | 'd' | 'f';

export interface TableElement {
  z: number;
  symbol: string;
  /** Lower case, as Icelandic writes it inside a sentence. */
  name: string;
  period: number;
  /** 1 to 18; `null` in the two f rows, which belong to no group. */
  group: number | null;
  block: Block;
  /** Place in the block's own row, from 1: the fourth square of the f row is 4. */
  inBlock: number;
}

/** The last element of each period: the noble gases, and the end of the table. */
const PERIOD_ENDS = [2, 10, 18, 36, 54, 86, 118];

function place(z: number): Pick<TableElement, 'period' | 'group' | 'block' | 'inBlock'> {
  const period = PERIOD_ENDS.findIndex((end) => z <= end) + 1;
  const start = (PERIOD_ENDS[period - 2] ?? 0) + 1;
  /** Which square of its period this is, from 1. */
  const step = z - start + 1;
  const length = PERIOD_ENDS[period - 1] - start + 1;
  // Helium's two electrons fill 1s, though it stands over the p block with the noble gases.
  if (z === 2) return { period, group: 18, block: 's', inBlock: 2 };
  if (step <= 2) return { period, group: step, block: 's', inBlock: step };
  const fromEnd = length - step;
  if (fromEnd < 6) return { period, group: 18 - fromEnd, block: 'p', inBlock: 6 - fromEnd };
  if (fromEnd < 16) return { period, group: 18 - fromEnd, block: 'd', inBlock: 16 - fromEnd };
  return { period, group: null, block: 'f', inBlock: step - 2 };
}

/** Every element, in order of atomic number. */
export const PERIODIC_TABLE: readonly TableElement[] = ELEMENTS.map(([symbol, name], i) => ({
  z: i + 1,
  symbol,
  name,
  ...place(i + 1),
}));

export function elementAt(z: number): TableElement {
  const element = PERIODIC_TABLE[z - 1];
  if (!element) throw new Error(`no element with Z = ${z}`);
  return element;
}

export function elementOf(symbol: string): TableElement {
  const element = PERIODIC_TABLE.find((e) => e.symbol === symbol);
  if (!element) throw new Error(`no element ${symbol}`);
  return element;
}

/** The name as it opens a sentence or stands alone: `Neódýmíum`. */
export const capitalName = (element: Pick<TableElement, 'name'>): string =>
  element.name.charAt(0).toUpperCase() + element.name.slice(1);
