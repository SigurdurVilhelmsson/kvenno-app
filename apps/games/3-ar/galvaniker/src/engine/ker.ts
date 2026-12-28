import {
  CLEAR_SOLUTION,
  COPPER_SOLUTION,
  HALF_STYLE,
  METAL_COLOR,
  type CellSide,
} from '@shared/components';
import {
  ELECTRODE_POTENTIALS,
  standardPotential,
  type Couple,
} from '@shared/data/electrode-potentials';
import { electronsTransferred, type Cell } from '@shared/engine/cell';
import { printDecimal } from '@shared/utils';

/**
 * The half-cells this game builds cells from, their potentials as the student sees them, and
 * kerritun, the short way of writing a cell.
 *
 * The student calculates with the two decimals printed beside each task, so every key is worked
 * out from the same two decimals (`E`), not from the four in the book's table. A test holds the
 * two ways to the same voltage for every pair a task uses.
 */

export interface HalfCell {
  couple: Couple;
  /** What the electrode is made of. */
  electrode: keyof typeof METAL_COLOR;
  /** The metal's name. */
  name: string;
  /**
   * From the electrode to the salt bridge, one entry a phase: `[['Pt'], ['H₂'], ['H⁺']]`.
   * Two substances in one phase stand together.
   */
  phases: readonly (readonly string[])[];
  solution: string;
  gas?: string;
}

const NICKEL_GREEN = '#a5d6ae';
const IRON_GREEN = '#cfe0c0';
const IRON_YELLOW = '#ecd9a0';

const metalHalf = (
  electrode: Exclude<keyof typeof METAL_COLOR, 'Pt'>,
  name: string,
  ion: string,
  couple: Couple,
  solution: string = CLEAR_SOLUTION
): HalfCell => ({ couple, electrode, name, phases: [[electrode], [ion]], solution });

export const HALF = {
  Mg: metalHalf('Mg', 'magnesíum', 'Mg²⁺', 'Mg2+/Mg'),
  Al: metalHalf('Al', 'ál', 'Al³⁺', 'Al3+/Al'),
  Zn: metalHalf('Zn', 'sink', 'Zn²⁺', 'Zn2+/Zn'),
  Fe: metalHalf('Fe', 'járn', 'Fe²⁺', 'Fe2+/Fe', IRON_GREEN),
  Ni: metalHalf('Ni', 'nikkel', 'Ni²⁺', 'Ni2+/Ni', NICKEL_GREEN),
  Sn: metalHalf('Sn', 'tin', 'Sn²⁺', 'Sn2+/Sn'),
  Pb: metalHalf('Pb', 'blý', 'Pb²⁺', 'Pb2+/Pb'),
  Cu: metalHalf('Cu', 'kopar', 'Cu²⁺', 'Cu2+/Cu', COPPER_SOLUTION),
  Ag: metalHalf('Ag', 'silfur', 'Ag⁺', 'Ag+/Ag'),
  H2: {
    couple: 'H+/H2',
    electrode: 'Pt',
    name: 'platína',
    phases: [['Pt'], ['H₂'], ['H⁺']],
    solution: CLEAR_SOLUTION,
    gas: 'H₂',
  },
  Fe3: {
    couple: 'Fe3+/Fe2+',
    electrode: 'Pt',
    name: 'platína',
    phases: [['Pt'], ['Fe³⁺', 'Fe²⁺']],
    solution: IRON_YELLOW,
  },
} as const satisfies Record<string, HalfCell>;
export type HalfId = keyof typeof HALF;

/** E° in volts with the two decimals the student works from. */
export const E = (couple: Couple): number => Math.round(standardPotential(couple) * 100) / 100;

/** `+0,34 V`, `−0,76 V`, `0,00 V`: a potential with its sign. */
export const volts = (value: number): string =>
  `${value > 0 ? '+' : ''}${printDecimal(value, 2)} V`;

/** `1,10 V`: what a meter shows, and a gap between two potentials. */
export const reads = (value: number, digits = 2): string => `${printDecimal(value, digits)} V`;

/** The first substance on one side of a half-reaction, without its count or its state. */
const leading = (side: string) =>
  side
    .split(' + ')[0]
    .replace(/^\d+/, '')
    .replace(/\((?:s|l|g|aq)\)$/, '');

/** A couple as it is written beside its E°, oxari first: `Fe²⁺/Fe`, `H⁺/H₂`. */
export const coupleText = (couple: Couple): string =>
  ELECTRODE_POTENTIALS[couple].halfReaction.split(' → ').map(leading).join('/');

/** `E° er −0,45 V fyrir Fe²⁺/Fe og −0,14 V fyrir Sn²⁺/Sn.` */
export const givenE = (...couples: Couple[]): string =>
  `E° er ${couples.map((c) => `{${volts(E(c))}} fyrir {${coupleText(c)}}`).join(' og ')}.`;

export interface TwoHalves {
  anode: HalfId;
  cathode: HalfId;
}

export const cellOf = ({ anode, cathode }: TwoHalves): Cell => ({
  anode: HALF[anode].couple,
  cathode: HALF[cathode].couple,
});

/** E°ker from the two decimals: katóða − anóða. */
export const ecell2 = (halves: TwoHalves): number => {
  const { anode, cathode } = cellOf(halves);
  return Math.round((E(cathode) - E(anode)) * 100) / 100;
};

export const nOf = (halves: TwoHalves): number => electronsTransferred(cellOf(halves));

/** One side of the picture. Its caption names the electrode's part only where it is asked for. */
export function side(id: HalfId, part?: 'anóða' | 'katóða', note?: string): CellSide {
  const half: HalfCell = HALF[id];
  return {
    symbol: half.electrode,
    metal: METAL_COLOR[half.electrode],
    solution: half.solution,
    gas: half.gas,
    note,
    ...(part && {
      caption: part === 'anóða' ? 'Anóða (−)' : 'Katóða (+)',
      captionColor: part === 'anóða' ? HALF_STYLE.oxun.line : HALF_STYLE.afoxun.line,
    }),
  };
}

/** The ions in the solution, as they are named under a beaker: `Fe³⁺, Fe²⁺`. */
export const ionsOf = (id: HalfId): string => HALF[id].phases.at(-1)!.join(', ');

export const BRIDGE = '||';
export const PHASE = '|';
export const SAME = ',';
/** The three signs of kerritun, each with its name for a screen reader. */
export const SIGNS: readonly { sign: string; name: string }[] = [
  { sign: PHASE, name: 'eitt strik' },
  { sign: BRIDGE, name: 'tvö strik' },
  { sign: SAME, name: 'komma' },
];
const isSign = (piece: string) => SIGNS.some(({ sign }) => sign === piece);

/** `Zn | Zn²⁺ || Cu²⁺ | Cu`: pieces with a space round each line, and none before a comma. */
export const writeOut = (pieces: readonly string[]): string =>
  pieces.join(' ').replaceAll(' ,', ',');

/** The pieces of a cell's kerritun in their order, anóða first. */
export function kerritun({ anode, cathode }: TwoHalves): string[] {
  const line = (phases: readonly (readonly string[])[]) =>
    phases.flatMap((phase, i) => [
      ...(i > 0 ? [PHASE] : []),
      ...phase.flatMap((species, j) => (j > 0 ? [SAME, species] : [species])),
    ]);
  return [...line(HALF[anode].phases), BRIDGE, ...line([...HALF[cathode].phases].reverse())];
}

/** The substances of a cell. */
export const speciesOf = (halves: TwoHalves): string[] => [
  ...new Set(kerritun(halves).filter((piece) => !isSign(piece))),
];

type Side = string[][];

/** Reads a line of pieces into sides and phases, or null where two pieces do not belong together. */
function read(pieces: readonly string[]): Side[] | null {
  const sides: Side[] = [[[]]];
  let after: 'sign' | 'species' = 'sign';
  for (const piece of pieces) {
    if (isSign(piece)) {
      if (after === 'sign') return null;
      if (piece === BRIDGE) sides.push([[]]);
      else if (piece === PHASE) sides.at(-1)!.push([]);
      after = 'sign';
    } else {
      if (after === 'species') return null;
      sides.at(-1)!.at(-1)!.push(piece);
      after = 'species';
    }
  }
  return after === 'sign' ? null : sides;
}

/** Substances in one phase can stand in either order. */
const key = (sides: Side[]) =>
  sides.map((phases) => phases.map((phase) => [...phase].sort().join('+')).join('|')).join('||');

export const kerritunRight = (halves: TwoHalves, pieces: readonly string[]): boolean => {
  const typed = read(pieces);
  return typed !== null && key(typed) === key(read(kerritun(halves))!);
};

/** What is wrong with a line, the first thing first. It never gives the line itself. */
export function kerritunSlip(halves: TwoHalves, pieces: readonly string[]): string {
  const typed = read(pieces);
  if (!typed)
    return 'Milli tveggja efna stendur alltaf eitt tákn, og línan byrjar og endar á efni.';
  if (typed.length !== 2)
    return typed.length < 2
      ? 'Saltbrúin skilur hálfkerin að. Hvaða tákn stendur fyrir hana?'
      : 'Aðeins ein saltbrú er í kerinu, og táknið fyrir hana stendur því einu sinni.';
  const right = read(kerritun(halves))!;
  const mirrored = [...right].reverse().map((phases) => [...phases].reverse());
  if (key(typed) === key(mirrored))
    return 'Hálfkerin eru rétt skrifuð en röðin er öfug. Hvort raftroðið á að standa fyrst?';
  const missing = right.flat(2).find((species) => !typed.flat(2).includes(species));
  if (missing === 'Pt')
    return 'Jónir í lausn og gas geta ekki verið raftroð. Hvaða fasta efni leiðir rafeindirnar að þeim?';
  if (missing) return 'Eitt efnið í kerinu vantar í línuna.';
  const extra = typed.flat(2).find((species) => !right.flat(2).includes(species));
  if (extra === 'Pt')
    return 'Báðir málmarnir eru fastir og leiða sjálfir rafeindirnar. Þarf þá þriðja raftroðið?';
  if (extra) return 'Eitt efnið í línunni er ekki í þessu keri.';
  const electrodes = [right[0][0][0], right[1].at(-1)![0]];
  const ends = [typed[0][0], typed[1].at(-1)!];
  if (ends.some((phase) => !phase.some((species) => electrodes.includes(species))))
    return 'Raftroðin standa yst, hvort sínum megin, og lausnirnar næst saltbrúnni.';
  const same = right.flat().find((phase) => phase.length > 1);
  if (same && !typed.flat().some((phase) => same.every((species) => phase.includes(species))))
    return 'Tvær jónir í sömu lausn eru í sama fasa. Hvaða tákn stendur á milli þeirra?';
  if (
    typed
      .flat()
      .some((phase) => phase.length > 1 && !(same && phase.every((s) => same.includes(s))))
  )
    return 'Komma stendur aðeins á milli efna í sama fasa. Eru þessi efni í sama fasa?';
  return 'Berðu hálfkerin saman við línuna, hvort fyrir sig. Hvaða efni snertast?';
}
