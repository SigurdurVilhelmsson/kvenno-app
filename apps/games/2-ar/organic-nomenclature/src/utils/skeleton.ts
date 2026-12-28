/**
 * A carbon skeleton as a graph, and the two rules the textbook names an alkane by
 * (efnafræði 2e, ch. 20, m68846):
 *
 *   1. "Til að nefna alkana skal fyrst finna lengstu keðju kolefnisatóma í byggingu hans."
 *   2. Number that chain from the end nearest a branch, so the branches get the lowest
 *      numbers, and put their names with those numbers in front of the chain's name.
 *
 * `naming.ts` beside this file names a chain that is already laid out straight, which is
 * how parts 1 and 2 draw every molecule. Here the chain has to be found: a skeleton is
 * drawn on a grid with its longest chain turning a corner, and nothing in the data says
 * which carbons are the chain. Every name, every length and every number on screen is
 * worked out from the bonds, so a drawing cannot disagree with its answer, and the name is
 * taken from the chain the student traced, not from a stored one.
 *
 * The stems and multipliers are `naming.ts`'s, so the game spells a name one way.
 */

import { BRANCH_MULTIPLIERS, CHAIN_STEMS } from '@shared/engine/organicStems';

export interface Carbon {
  /** `row-col` on the drawing's grid: where the carbon is drawn, nothing about its role. */
  id: string;
  row: number;
  col: number;
}

export interface Skeleton {
  carbons: Carbon[];
  bonds: Array<[string, string]>;
  rows: number;
  cols: number;
}

const cellId = (row: number, col: number) => `${row}-${col}`;

/**
 * Read a skeleton from a small drawing, so the data can be read by a teacher:
 *
 *     C-C-C-C
 *       |
 *       C
 *
 * Carbons stand on even lines at even columns. `-` joins two carbons on a line, `|` on an
 * odd line joins the carbons above and below it. Two carbons side by side with nothing
 * between them are not bonded. Anything else in the drawing is an error, as is a bond with
 * a missing end.
 */
export function parseSkeleton(lines: string[]): Skeleton {
  const at = (line: number, column: number) => lines[line]?.[column] ?? ' ';
  const carbons: Carbon[] = [];
  const bonds: Array<[string, string]> = [];
  const width = Math.max(...lines.map((line) => line.length));

  for (let line = 0; line < lines.length; line++) {
    for (let column = 0; column < width; column++) {
      const char = at(line, column);
      if (char === ' ') continue;
      const row = line / 2;
      const col = column / 2;
      if (char === 'C' && line % 2 === 0 && column % 2 === 0) {
        carbons.push({ id: cellId(row, col), row, col });
      } else if (char === '-' && line % 2 === 0 && column % 2 === 1) {
        if (at(line, column - 1) !== 'C' || at(line, column + 1) !== 'C') {
          throw new Error(`Skeleton: the bond at line ${line}, column ${column} has a loose end`);
        }
        bonds.push([cellId(row, (column - 1) / 2), cellId(row, (column + 1) / 2)]);
      } else if (char === '|' && line % 2 === 1 && column % 2 === 0) {
        if (at(line - 1, column) !== 'C' || at(line + 1, column) !== 'C') {
          throw new Error(`Skeleton: the bond at line ${line}, column ${column} has a loose end`);
        }
        bonds.push([cellId((line - 1) / 2, col), cellId((line + 1) / 2, col)]);
      } else {
        throw new Error(`Skeleton: "${char}" at line ${line}, column ${column} is out of place`);
      }
    }
  }

  const skeleton: Skeleton = {
    carbons,
    bonds,
    rows: Math.max(...carbons.map((c) => c.row)) + 1,
    cols: Math.max(...carbons.map((c) => c.col)) + 1,
  };
  assertAlkane(skeleton);
  return skeleton;
}

/** Each carbon's bonded neighbours. */
export function neighbours(skeleton: Skeleton): Map<string, string[]> {
  const map = new Map<string, string[]>(skeleton.carbons.map((c) => [c.id, []]));
  for (const [a, b] of skeleton.bonds) {
    map.get(a)?.push(b);
    map.get(b)?.push(a);
  }
  return map;
}

/**
 * An open-chain alkane: one molecule, no ring, no carbon with a fifth bond. A ring would
 * make "the longest chain" mean something else, and the game names no ring.
 */
function assertAlkane(skeleton: Skeleton): void {
  const next = neighbours(skeleton);
  if (skeleton.carbons.length === 0) throw new Error('Skeleton: no carbon');
  for (const [id, list] of next) {
    if (list.length > 4) throw new Error(`Skeleton: carbon ${id} has ${list.length} bonds`);
  }
  const seen = new Set<string>([skeleton.carbons[0].id]);
  const queue = [skeleton.carbons[0].id];
  while (queue.length > 0) {
    for (const other of next.get(queue.pop()!) ?? []) {
      if (!seen.has(other)) {
        seen.add(other);
        queue.push(other);
      }
    }
  }
  if (seen.size !== skeleton.carbons.length) throw new Error('Skeleton: not one molecule');
  if (skeleton.bonds.length !== skeleton.carbons.length - 1) {
    throw new Error('Skeleton: a ring, or a bond drawn twice');
  }
}

/** The same molecule drawn mirrored, left to right and/or top to bottom. */
export function flipSkeleton(skeleton: Skeleton, leftRight: boolean, topBottom: boolean): Skeleton {
  const move = (id: string) => {
    const carbon = skeleton.carbons.find((c) => c.id === id)!;
    const row = topBottom ? skeleton.rows - 1 - carbon.row : carbon.row;
    const col = leftRight ? skeleton.cols - 1 - carbon.col : carbon.col;
    return { id: cellId(row, col), row, col };
  };
  return {
    ...skeleton,
    carbons: skeleton.carbons.map((c) => move(c.id)).sort((a, b) => a.row - b.row || a.col - b.col),
    bonds: skeleton.bonds.map(([a, b]) => [move(a).id, move(b).id]),
  };
}

/**
 * Every longest chain, each once, as the carbons along it. In a molecule with no ring
 * there is one path between any two carbons, so the chains are the paths between ends.
 */
export function longestChains(skeleton: Skeleton): string[][] {
  const next = neighbours(skeleton);
  const order = new Map(skeleton.carbons.map((c, i) => [c.id, i]));
  let best: string[][] = [];
  const walk = (path: string[]) => {
    const tip = path[path.length - 1];
    const onward = (next.get(tip) ?? []).filter((id) => !path.includes(id));
    if (onward.length === 0) {
      // Each path is met from both of its ends: keep the one that starts at the earlier carbon.
      if (order.get(path[0])! > order.get(tip)!) return;
      if (best.length === 0 || path.length > best[0].length) best = [path];
      else if (path.length === best[0].length) best.push(path);
      return;
    }
    for (const id of onward) walk([...path, id]);
  };
  for (const carbon of skeleton.carbons) {
    if ((next.get(carbon.id) ?? []).length <= 1) walk([carbon.id]);
  }
  return best;
}

export const longestChainLength = (skeleton: Skeleton): number => longestChains(skeleton)[0].length;

/**
 * The longest run of carbons bonded in one straight line of the drawing, across or down:
 * what a student sees as "the chain" before learning that a chain may turn a corner.
 */
export function longestStraightRun(skeleton: Skeleton): number {
  const bonded = new Set(skeleton.bonds.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]));
  const has = new Set(skeleton.carbons.map((c) => c.id));
  let best = 1;
  for (const [dRow, dCol] of [
    [0, 1],
    [1, 0],
  ]) {
    for (const start of skeleton.carbons) {
      let length = 1;
      let { row, col } = start;
      while (
        has.has(cellId(row + dRow, col + dCol)) &&
        bonded.has(`${cellId(row, col)}|${cellId(row + dRow, col + dCol)}`)
      ) {
        row += dRow;
        col += dCol;
        length += 1;
      }
      best = Math.max(best, length);
    }
  }
  return best;
}

export type Trace =
  | { kind: 'empty' }
  /** The marked carbons are not all joined to each other. */
  | { kind: 'apart' }
  /** A marked carbon is joined to three or more marked carbons: that is a fork, not a chain. */
  | { kind: 'forked' }
  | { kind: 'chain'; path: string[] };

/** What the carbons a student marked make: one chain, in order from one end, or not a chain. */
export function traceChain(skeleton: Skeleton, marked: ReadonlySet<string>): Trace {
  if (marked.size === 0) return { kind: 'empty' };
  const next = neighbours(skeleton);
  const inChain = (id: string) => (next.get(id) ?? []).filter((other) => marked.has(other));
  const ids = skeleton.carbons.map((c) => c.id).filter((id) => marked.has(id));
  if (ids.some((id) => inChain(id).length > 2)) return { kind: 'forked' };
  // No ring, so marked carbons with at most two marked neighbours each are one or more
  // paths. One path has exactly one bond fewer than it has carbons.
  const bondsInside = ids.reduce((sum, id) => sum + inChain(id).length, 0) / 2;
  if (bondsInside !== ids.length - 1) return { kind: 'apart' };
  const start = ids.find((id) => inChain(id).length <= 1)!;
  const path = [start];
  for (;;) {
    const onward = inChain(path[path.length - 1]).find((id) => !path.includes(id));
    if (!onward) break;
    path.push(onward);
  }
  return { kind: 'chain', path };
}

export interface Branch {
  /** The chain carbon the branch sits on, counted from the start of `path`, from 1. */
  position: number;
  /** Carbons in the branch. */
  size: number;
  /** The branch's own carbons. */
  carbons: string[];
}

/** The branches on a chain: whatever hangs off it, with where it sits. */
export function branchesOn(skeleton: Skeleton, path: string[]): Branch[] {
  const next = neighbours(skeleton);
  const onChain = new Set(path);
  const branches: Branch[] = [];
  path.forEach((anchor, index) => {
    for (const first of next.get(anchor) ?? []) {
      if (onChain.has(first)) continue;
      const carbons = [first];
      for (let i = 0; i < carbons.length; i++) {
        for (const other of next.get(carbons[i]) ?? []) {
          if (other !== anchor && !carbons.includes(other)) carbons.push(other);
        }
      }
      // A branch that branches again (ísóprópýl) has a name this screen does not teach.
      if (carbons.some((id) => (next.get(id) ?? []).length > 2)) {
        throw new Error(`Skeleton: the branch at ${first} is itself branched`);
      }
      branches.push({ position: index + 1, size: carbons.length, carbons });
    }
  });
  return branches;
}

/** Negative when `a` is lower at the first number where the two lists differ. */
function compareLocants(a: number[], b: number[]): number {
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
}

const sorted = (numbers: number[]) => [...numbers].sort((a, b) => a - b);

/** The numbers the branches get when the chain is counted from the carbon `from`. */
export function locantsFrom(skeleton: Skeleton, path: string[], from: string): number[] {
  if (from !== path[0] && from !== path[path.length - 1]) {
    throw new Error(`Skeleton: ${from} is not an end of the chain`);
  }
  const positions = branchesOn(skeleton, path).map((b) => b.position);
  return sorted(from === path[0] ? positions : positions.map((p) => path.length + 1 - p));
}

/**
 * The end the chain is numbered from: the one that gives the branches the lowest numbers,
 * compared at the first number that differs (2,2,4 before 2,4,4). `null` when both ends
 * give the same numbers, so either is right.
 */
export function numberingStart(skeleton: Skeleton, path: string[]): string | null {
  const first = path[0];
  const last = path[path.length - 1];
  const order = compareLocants(
    locantsFrom(skeleton, path, first),
    locantsFrom(skeleton, path, last)
  );
  return order === 0 ? null : order < 0 ? first : last;
}

export interface BranchGroup {
  /** `metýl`, `etýl`: the alkane's stem with `-ýl`, as the textbook builds it. */
  alkyl: string;
  /** Carbons in one branch of this kind. */
  size: number;
  /** Where the branches of this kind sit, lowest first; one number for each branch. */
  locants: number[];
  /** `dí`, `trí`, or nothing for one branch. */
  multiplier: string;
}

export interface SkeletonName {
  /** `2,2-dímetýlbútan`. */
  name: string;
  /** `bútan`: the chain alone. */
  parent: string;
  chainLength: number;
  /** One group for each kind of branch, in the order the name lists them (alphabetical). */
  groups: BranchGroup[];
  /** The chain's carbons in the order the name counts them: `numbered[0]` is carbon 1. */
  numbered: string[];
}

/** `2,2`: the numbers of one kind of branch, as a name writes them. */
export const locantText = (locants: number[]): string => locants.join(',');

/**
 * The name of the molecule, read from the chain given. The chain is numbered from the end
 * that gives the lowest numbers; where both ends give the same, the order of `path` stands.
 */
export function nameSkeleton(skeleton: Skeleton, path: string[]): SkeletonName {
  const stem = CHAIN_STEMS[path.length];
  if (!stem) throw new Error(`Skeleton: no stem for a chain of ${path.length} carbons`);
  const fromLast = numberingStart(skeleton, path) === path[path.length - 1];
  const numbered = fromLast ? [...path].reverse() : path;
  const bySize = new Map<number, number[]>();
  for (const branch of branchesOn(skeleton, numbered)) {
    bySize.set(branch.size, [...(bySize.get(branch.size) ?? []), branch.position]);
  }
  const groups: BranchGroup[] = [...bySize.entries()]
    .map(([size, positions]) => {
      const branchStem = CHAIN_STEMS[size];
      if (!branchStem) throw new Error(`Skeleton: no name for a branch of ${size} carbons`);
      return {
        alkyl: `${branchStem}ýl`,
        size,
        locants: sorted(positions),
        multiplier: BRANCH_MULTIPLIERS[positions.length] ?? '',
      };
    })
    // The textbook: "eru hliðarhóparnir skráðir í stafrófsröð". The multiplier is not counted.
    .sort((a, b) => a.alkyl.localeCompare(b.alkyl, 'is'));
  const parent = `${stem}an`;
  const prefix = groups
    .map((group) => `${locantText(group.locants)}-${group.multiplier}${group.alkyl}`)
    .join('-');
  return { name: `${prefix}${parent}`, parent, chainLength: path.length, groups, numbered };
}
