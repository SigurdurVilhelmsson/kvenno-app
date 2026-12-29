import type { Amino, Form } from './amino';

/**
 * Where the letters and bonds of an amino acid or a peptide stand. The chain lies flat with the
 * side chains up and the oxygens down, as the course's book draws it. The amine end is on the left
 * unless the drawing is turned round.
 */

export interface Point {
  x: number;
  y: number;
}

export type Part = 'amine' | 'alpha' | 'acid' | 'side';

export interface Letter {
  id: string;
  at: Point;
  text: string;
  anchor: 'start' | 'middle' | 'end';
  part: Part;
  /** Which amino acid it belongs to, from the amine end. */
  of: number;
}

export interface Bond {
  id: string;
  from: Point;
  to: Point;
  double?: boolean;
  /** Where the line stops short of a letter, at each end. */
  cut: [number, number];
}

export interface Drawing {
  letters: Letter[];
  bonds: Bond[];
  rings: { center: Point; r: number; of: number }[];
}

/** Between two atoms along the chain, and between two rows of a side chain. */
export const PITCH = 32;
const ROW = 26;
const CUT = 9;

interface SideAtom {
  x: number;
  y: number;
  text: string;
  /** What it hangs on: an atom before it in the list, the alpha carbon, or the ring's far side. */
  on: number | 'alpha' | 'ring';
  double?: boolean;
}
interface Side {
  atoms: readonly SideAtom[];
  /** A benzene ring on the first atom, by the height of its middle. */
  ring?: number;
}

const up = (...texts: string[]): SideAtom[] =>
  texts.map((text, index) => ({ x: 0, y: index + 1, text, on: index === 0 ? 'alpha' : index - 1 }));

/** `CONH₂` at the end of a chain of so many CH₂. */
const amide = (before: number): Side => ({
  atoms: [
    ...up(...Array<string>(before).fill('CH₂'), 'C'),
    { x: -0.85, y: before + 1.75, text: 'O', on: before, double: true },
    { x: 0.95, y: before + 1.75, text: 'NH₂', on: before },
  ],
});

const RING = 1.75;
const RING_R = 0.95;

/** Every side chain the game draws. A charged one is written as `side` in the form says. */
const SIDES: Record<string, (held: boolean) => Side> = {
  gly: () => ({ atoms: up('H') }),
  ala: () => ({ atoms: up('CH₃') }),
  val: () => ({
    atoms: [
      ...up('CH'),
      { x: -0.75, y: 1.95, text: 'CH₃', on: 0 },
      { x: 0.75, y: 1.95, text: 'CH₃', on: 0 },
    ],
  }),
  ile: () => ({
    atoms: [...up('CH', 'CH₂', 'CH₃'), { x: -1.45, y: 1, text: 'H₃C', on: 0 }],
  }),
  phe: () => ({ atoms: up('CH₂'), ring: 1 + RING }),
  tyr: () => ({
    atoms: [...up('CH₂'), { x: 0, y: 1 + RING + RING_R + 0.75, text: 'OH', on: 'ring' }],
    ring: 1 + RING,
  }),
  ser: () => ({ atoms: up('CH₂', 'OH') }),
  thr: () => ({ atoms: [...up('CH', 'CH₃'), { x: -1.35, y: 1, text: 'HO', on: 0 }] }),
  cys: () => ({ atoms: up('CH₂', 'SH') }),
  asn: () => amide(1),
  gln: () => amide(2),
  asp: (held) => ({ atoms: up('CH₂', held ? 'COOH' : 'COO⁻') }),
  glu: (held) => ({ atoms: up('CH₂', 'CH₂', held ? 'COOH' : 'COO⁻') }),
  arg: () => ({
    atoms: [
      ...up('CH₂', 'CH₂', 'CH₂', 'NH', 'C'),
      { x: -1.05, y: 5.75, text: 'H₂N', on: 4 },
      { x: 1.05, y: 5.75, text: 'NH₂⁺', on: 4, double: true },
    ],
  }),
  lys: (held) => ({ atoms: up('CH₂', 'CH₂', 'CH₂', 'CH₂', held ? 'NH₃⁺' : 'NH₂') }),
};

export const canDraw = ({ id }: Pick<Amino, 'id'>): boolean => id in SIDES;

/** How far from a letter's middle its bond starts: more to the side of a long one. */
function cutAt(text: string, from: Point, to: Point): number {
  if (Math.abs(to.y - from.y) > 0.5 * Math.abs(to.x - from.x)) return CUT;
  return 5 + 3.6 * [...text].length;
}

function sideChain(
  { id }: Pick<Amino, 'id'>,
  alpha: Point,
  held: boolean,
  of: number,
  into: Drawing
): void {
  const { atoms, ring } = SIDES[id](held);
  const place = ({ x, y }: Point): Point => ({ x: alpha.x + x * ROW, y: alpha.y - y * ROW });
  const at = atoms.map(place);
  atoms.forEach(({ text, on, double }, index) => {
    into.letters.push({
      id: `s${of}-${index}`,
      at: at[index],
      text,
      anchor: 'middle',
      part: 'side',
      of,
    });
    if (on === 'ring') {
      const top = place({ x: 0, y: ring! + RING_R });
      into.bonds.push({ id: `s${of}-${index}`, from: top, to: at[index], cut: [0, CUT] });
      return;
    }
    const from = on === 'alpha' ? alpha : at[on];
    into.bonds.push({
      id: `s${of}-${index}`,
      from,
      to: at[index],
      double,
      cut: [
        cutAt(on === 'alpha' ? 'C' : atoms[on].text, from, at[index]),
        cutAt(text, at[index], from),
      ],
    });
  });
  if (ring === undefined) return;
  const center = place({ x: 0, y: ring });
  const corner = (index: number): Point => {
    const angle = Math.PI / 2 + (index * Math.PI) / 3;
    return {
      x: center.x + RING_R * ROW * Math.cos(angle),
      y: center.y + RING_R * ROW * Math.sin(angle),
    };
  };
  for (let index = 0; index < 6; index += 1)
    into.bonds.push({
      id: `r${of}-${index}`,
      from: corner(index),
      to: corner(index + 1),
      cut: [0, 0],
    });
  into.bonds.push({ id: `r${of}`, from: at[0], to: corner(0), cut: [CUT, 0] });
  into.rings.push({ center, r: RING_R * ROW * 0.55, of });
}

/** As the chain is at pH 7: both ends charged, and the side chains that can be. */
export const AT_SEVEN = ({ class: kind }: Pick<Amino, 'class'>): Form => ({
  acid: false,
  amine: true,
  side: kind === 'basisk',
});

/** The bonds of the chain that a student can press, by what they join. */
export type ChainBond = 'n-a' | 'a-c' | 'oxo' | 'peptid';
export const chainBond = (id: string): ChainBond | null =>
  (/^(n-a|a-c|oxo|peptid)\d+$/.exec(id)?.[1] as ChainBond | undefined) ?? null;

export function draw(
  peptide: readonly Amino[],
  { form, turned = false }: { form?: Form; turned?: boolean } = {}
): Drawing {
  const drawing: Drawing = { letters: [], bonds: [], rings: [] };
  const { letters, bonds } = drawing;
  const facing = turned ? -1 : 1;
  const x = (place: number) => facing * place * PITCH;
  const outer = (side: 1 | -1): 'start' | 'end' => (side * facing > 0 ? 'start' : 'end');
  const last = peptide.length - 1;

  peptide.forEach((amino, of) => {
    const state = form ?? AT_SEVEN(amino);
    const n = { x: x(of * 3), y: 0 };
    const alpha = { x: x(of * 3 + 1), y: 0 };
    const c = { x: x(of * 3 + 2), y: 0 };
    const below = (at: Point): Point => ({ x: at.x, y: at.y + ROW });

    if (of === 0) {
      const text = state.amine ? (turned ? 'NH₃⁺' : 'H₃N⁺') : turned ? 'NH₂' : 'H₂N';
      letters.push({ id: 'n0', at: n, text, anchor: outer(-1), part: 'amine', of });
    } else {
      letters.push(
        { id: `n${of}`, at: n, text: 'N', anchor: 'middle', part: 'amine', of },
        { id: `nh${of}`, at: below(n), text: 'H', anchor: 'middle', part: 'amine', of }
      );
      bonds.push({ id: `nh${of}`, from: n, to: below(n), cut: [CUT, CUT] });
    }
    letters.push(
      { id: `a${of}`, at: alpha, text: 'C', anchor: 'middle', part: 'alpha', of },
      { id: `ah${of}`, at: below(alpha), text: 'H', anchor: 'middle', part: 'alpha', of },
      { id: `c${of}`, at: c, text: 'C', anchor: 'middle', part: 'acid', of },
      { id: `o${of}`, at: below(c), text: 'O', anchor: 'middle', part: 'acid', of }
    );
    bonds.push(
      { id: `n-a${of}`, from: n, to: alpha, cut: [of === 0 && state.amine ? 13 : CUT, CUT] },
      { id: `ah${of}`, from: alpha, to: below(alpha), cut: [CUT, CUT] },
      { id: `a-c${of}`, from: alpha, to: c, cut: [CUT, CUT] },
      { id: `oxo${of}`, from: c, to: below(c), double: true, cut: [CUT, CUT] }
    );
    if (of === last) {
      const end = { x: x(of * 3 + 3), y: 0 };
      const text = state.acid ? (turned ? 'HO' : 'OH') : turned ? '⁻O' : 'O⁻';
      letters.push({ id: 'end', at: end, text, anchor: outer(1), part: 'acid', of });
      bonds.push({ id: 'end', from: c, to: end, cut: [CUT, CUT] });
    } else {
      bonds.push({ id: `peptid${of}`, from: c, to: { x: x(of * 3 + 3), y: 0 }, cut: [CUT, CUT] });
    }
    sideChain(amino, alpha, state.side, of, drawing);
  });
  return drawing;
}

/** Half the width of a written group, near enough to leave room for it. */
const halfWidth = (text: string) => 4.2 * [...text].length + 1;

/** The box a set of letters fills, with the rings of the same amino acids where they are asked for. */
export function boxOf(letters: readonly Letter[], rings: Drawing['rings'] = []) {
  const spans = [
    ...letters.map(({ at, text, anchor }) => {
      const half = halfWidth(text);
      const [left, right] =
        anchor === 'middle'
          ? [half, half]
          : anchor === 'start'
            ? [6, 2 * half - 4]
            : [2 * half - 4, 6];
      return { left: at.x - left, right: at.x + right, top: at.y - 10, bottom: at.y + 10 };
    }),
    ...rings.map(({ center }) => {
      const r = RING_R * ROW + 2;
      return {
        left: center.x - r,
        right: center.x + r,
        top: center.y - r,
        bottom: center.y + r,
      };
    }),
  ];
  const left = Math.min(...spans.map((span) => span.left));
  const top = Math.min(...spans.map((span) => span.top));
  return {
    left,
    top,
    width: Math.max(...spans.map((span) => span.right)) - left,
    height: Math.max(...spans.map((span) => span.bottom)) - top,
  };
}
