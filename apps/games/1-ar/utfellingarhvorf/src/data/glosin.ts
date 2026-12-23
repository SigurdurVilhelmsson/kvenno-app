/**
 * Hvað er í glösunum? The unlabelled glasses, as data.
 *
 * A puzzle is a list of solutions that stand in unlabelled glasses, one in
 * each, and a list of labelled solutions to test them with. Nothing else is
 * written down: what every test gives is worked out by the same engine as the
 * rest of the game, from the school's solubility table, so a puzzle cannot
 * disagree with the rules the student has just written.
 *
 * A puzzle the tests cannot settle is refused when this file loads: two
 * glasses that answer every test alike, or a labelled solution that does the
 * same to every glass. An author's word that a puzzle can be solved is not
 * evidence that it can.
 */
import { makeSalt, react, type Salt } from '../engine/precipitation';

type Pair = [cation: string, anion: string];

export interface PuzzleSpec {
  id: string;
  /** What the glasses hold, in the order the task lists them. */
  unknowns: Pair[];
  /** The labelled solutions on the bench. */
  reagents: Pair[];
}

/**
 * Three puzzles, each a step up. In the first only the anion differs and there
 * are three glasses. In the second only the cation differs. In the third both
 * do, and two pairs that look as if they should give a solid dissolve after
 * all: baríumhýdroxíð and magnesíumsúlfat, which the bench of Kanna has shown.
 *
 * Every pair here is settled plainly by the table. Silver with súlfat or with
 * hýdroxíð is kept out on purpose: the table calls both insoluble, and in a
 * real glass the first often stays clear and the second turns brown.
 */
const SPECS: PuzzleSpec[] = [
  {
    id: 'anjon',
    unknowns: [
      ['Na⁺', 'Cl⁻'],
      ['Na⁺', 'CO₃²⁻'],
      ['Na⁺', 'NO₃⁻'],
    ],
    reagents: [
      ['Ag⁺', 'NO₃⁻'],
      ['Ca²⁺', 'Cl⁻'],
    ],
  },
  {
    id: 'katjon',
    unknowns: [
      ['Pb²⁺', 'NO₃⁻'],
      ['Ba²⁺', 'NO₃⁻'],
      ['Mg²⁺', 'NO₃⁻'],
      ['K⁺', 'NO₃⁻'],
    ],
    reagents: [
      ['K⁺', 'I⁻'],
      ['Na⁺', 'SO₄²⁻'],
      ['Na⁺', 'CO₃²⁻'],
    ],
  },
  {
    id: 'baedi',
    unknowns: [
      ['Ba²⁺', 'NO₃⁻'],
      ['Mg²⁺', 'Cl⁻'],
      ['Mg²⁺', 'SO₄²⁻'],
      ['Na⁺', 'SO₄²⁻'],
    ],
    // Baríumklóríð and not the nitrate: a labelled solution heads a narrow
    // column on a phone, and the shorter formula is the one that fits there.
    reagents: [
      ['Ba²⁺', 'Cl⁻'],
      ['Na⁺', 'OH⁻'],
      ['Na⁺', 'CO₃²⁻'],
    ],
  },
];

export interface Puzzle {
  id: string;
  unknowns: Salt[];
  reagents: Salt[];
  /**
   * `solids[u][r]`: the solids that form when labelled solution `r` is poured
   * into a sample of solution `u`. Empty when the sample stays clear.
   */
  solids: Salt[][][];
}

/** Does labelled solution `r` give a solid with solution `u`? */
export const givesSolid = (puzzle: Puzzle, u: number, r: number): boolean =>
  puzzle.solids[u][r].length > 0;

/** A solution's answers to the labelled solutions, in their order: `10`, `011`. */
export const patternOf = (puzzle: Puzzle, u: number): string =>
  puzzle.reagents.map((_, r) => (givesSolid(puzzle, u, r) ? '1' : '0')).join('');

/**
 * A puzzle from its ions, every outcome asked of the engine. It refuses a
 * puzzle that cannot be solved or that has a bottle with nothing to say, so a
 * new one is found wanting as the game loads and never by a student.
 */
export function buildPuzzle(spec: PuzzleSpec): Puzzle {
  const unknowns = spec.unknowns.map(([c, a]) => makeSalt(c, a));
  const reagents = spec.reagents.map(([c, a]) => makeSalt(c, a));
  const puzzle: Puzzle = {
    id: spec.id,
    unknowns,
    reagents,
    solids: unknowns.map((unknown) =>
      reagents.map((reagent) => react(unknown, reagent).precipitates)
    ),
  };

  const patterns = unknowns.map((_, u) => patternOf(puzzle, u));
  patterns.forEach((pattern, u) => {
    const twin = patterns.indexOf(pattern);
    if (twin !== u) {
      throw new RangeError(
        `Puzzle ${spec.id}: ${unknowns[twin].formula} and ${unknowns[u].formula} answer every ` +
          `test alike (${pattern}), so no test tells them apart.`
      );
    }
  });
  reagents.forEach((reagent, r) => {
    const outcomes = new Set(unknowns.map((_, u) => givesSolid(puzzle, u, r)));
    if (outcomes.size < 2) {
      throw new RangeError(
        `Puzzle ${spec.id}: ${reagent.formula} does the same to every glass, so it tests nothing.`
      );
    }
  });
  return puzzle;
}

export const PUZZLES: Puzzle[] = SPECS.map(buildPuzzle);

export const GLASS_LETTERS = ['A', 'B', 'C', 'D'];

/** Every order of `n` things, in dictionary order: the first is the listed order. */
export function orders(n: number): number[][] {
  if (n === 0) return [[]];
  const all: number[][] = [];
  const walk = (taken: number[]) => {
    if (taken.length === n) {
      all.push(taken);
      return;
    }
    for (let i = 0; i < n; i += 1) if (!taken.includes(i)) walk([...taken, i]);
  };
  walk([]);
  return all;
}

/**
 * Which solution each glass holds, glass A first.
 *
 * Never the order the task lists them in, and a new one each time the three
 * puzzles have been played through: `round` is how many runs this browser has
 * finished. It is worked out from that count, with no chance in it, so the
 * same run always meets the same glasses, and a test, a phone path and a
 * student who comes back mid-run all see what was there before.
 */
export function arrangement(puzzleIndex: number, round: number): number[] {
  const shuffled = orders(PUZZLES[puzzleIndex].unknowns.length).slice(1);
  return shuffled[(7 * round + 3 * puzzleIndex + 3) % shuffled.length];
}

/** The solution the student has put to each glass, glass A first; `null` where none yet. */
export type Naming = (number | null)[];

export type Judgement =
  /** One solution is named for two glasses: asked again, and no try is used. */
  { kind: 'twice'; solution: number } | { kind: 'marked'; right: boolean; correct: number };

/** The names against what the glasses hold. Call it once every glass has a name. */
export function judge(held: number[], named: Naming): Judgement {
  const twice = named.find((u, glass) => u !== null && named.indexOf(u) !== glass);
  if (twice !== undefined && twice !== null) return { kind: 'twice', solution: twice };
  const correct = held.filter((u, glass) => named[glass] === u).length;
  return { kind: 'marked', right: correct === held.length, correct };
}

/**
 * How many tests are always enough, however the glasses turn out, when each is
 * chosen well. Searched, not stored: every order of the solutions is a
 * candidate, a test splits the candidates in two, and the answer is the least
 * depth at which some choice of tests leaves one candidate on every branch.
 */
export function testsThatAlwaysSuffice(puzzle: Puzzle): number {
  const glasses = puzzle.unknowns.length;
  const cells: [number, number][] = [];
  for (let glass = 0; glass < glasses; glass += 1) {
    for (let r = 0; r < puzzle.reagents.length; r += 1) cells.push([glass, r]);
  }
  const settles = (alive: number[][], depth: number): boolean => {
    if (alive.length <= 1) return true;
    // A test has two outcomes, so `depth` of them tell at most 2^depth apart.
    if (alive.length > 2 ** depth) return false;
    return cells.some(([glass, r]) => {
      const solid = alive.filter((held) => givesSolid(puzzle, held[glass], r));
      if (solid.length === 0 || solid.length === alive.length) return false;
      const clear = alive.filter((held) => !givesSolid(puzzle, held[glass], r));
      return settles(solid, depth - 1) && settles(clear, depth - 1);
    });
  };
  const candidates = orders(glasses);
  for (let depth = 0; depth <= cells.length; depth += 1) {
    if (settles(candidates, depth)) return depth;
  }
  // Unreachable: `buildPuzzle` has refused a puzzle its tests cannot settle.
  throw new RangeError(`Puzzle ${puzzle.id} cannot be settled by its tests.`);
}

/**
 * The solids each labelled solution gives in a puzzle, each once, for the lines
 * under a settled verdict. Every labelled solution has one: `buildPuzzle` refuses a
 * labelled solution that leaves every glass clear.
 */
export function solidsByReagent(puzzle: Puzzle): { reagent: string; solids: string[] }[] {
  return puzzle.reagents.map((reagent, r) => ({
    reagent: reagent.formula,
    solids: [
      ...new Set(puzzle.unknowns.flatMap((_, u) => puzzle.solids[u][r].map((s) => s.formula))),
    ],
  }));
}
