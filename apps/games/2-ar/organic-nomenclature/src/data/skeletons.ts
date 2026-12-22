import { BRANCH_CHOICES, PARENT_CHOICES, nameParts } from '../utils/nameTray';
import {
  flipSkeleton,
  longestChains,
  nameSkeleton,
  numberingStart,
  parseSkeleton,
  type Skeleton,
} from '../utils/skeleton';

/**
 * The drawings of "Lengsta keðjan". Each is a branched alkane drawn so that its longest
 * chain turns a corner: the row drawn straight across is the trap, since a student who
 * has only seen Stig 2's molecules takes that row for the chain.
 *
 * **Only the drawing is written here.** No name, no chain and no number is stored:
 * `utils/skeleton.ts` finds them from the bonds, and `skeletons.test.ts` holds each
 * drawing to the name a chemist gives it. Only carbons are drawn; the hydrogens fill the
 * bonds that are left, as in the textbook's skeleton drawings.
 */

/** Asked before anything is taught: how long is the longest chain? (3-metýlpentan) */
export const PREDICT_CHAIN = parseSkeleton(['C-C-C-C', '  |    ', '  C    ', '  |    ', '  C    ']);

/** Asked next: which end is the chain numbered from? Drawn straight on purpose. (2-metýlpentan) */
export const PREDICT_NUMBERING = parseSkeleton(['C-C-C-C-C', '      |  ', '      C  ']);

export interface PracticeDrawing {
  id: string;
  /** 1: one branch. 2: two branches, or a longer one. 3: the numbers tie at first. */
  tier: 1 | 2 | 3;
  skeleton: Skeleton;
}

const drawing = (id: string, tier: 1 | 2 | 3, lines: string[]): PracticeDrawing => ({
  id,
  tier,
  skeleton: parseSkeleton(lines),
});

/** The practice drawings. The first opens every run, unmirrored. */
export const PRACTICE_DRAWINGS: PracticeDrawing[] = [
  // 2-metýlbútan
  drawing('t', 1, ['C-C-C', '  |  ', '  C  ', '  |  ', '  C  ']),
  // 2-metýlpentan
  drawing('z', 1, ['  C    ', '  |    ', 'C-C-C  ', '    |  ', '    C-C']),
  // 3-metýlhexan, which the straight row would make "2-etýlpentan"
  drawing('arm', 1, ['C-C-C-C-C', '  |      ', '  C      ', '  |      ', '  C      ']),
  // 2,3-dímetýlpentan
  drawing('steps', 2, ['C-C-C-C', '  | |  ', '  C C  ', '    |  ', '    C  ']),
  // 2,2-dímetýlbútan
  drawing('cross', 2, ['  C  ', '  |  ', 'C-C-C', '  |  ', '  C-C']),
  // 3-etýlhexan, the textbook's worked example
  drawing('hook', 2, ['C-C-C-C-C', '    |    ', '    C    ', '    |    ', '    C-C  ']),
  // 2,4-dímetýlhexan
  drawing('comb', 2, ['C-C-C-C-C', '  |   |  ', '  C   C  ', '      |  ', '      C  ']),
  // 2,2,4-trímetýlpentan, the textbook's figure: both ends meet a branch at carbon 2
  drawing('gate', 3, ['  C   C', '  |   |', 'C-C-C-C', '  |   |', '  C   C']),
];

/**
 * What the name tray can spell, checked as the file loads: one kind of branch, numbers
 * that differ between the two ends (so "which end?" has an answer), and one name whichever
 * longest chain a student traces. A drawing that breaks one of these would be an item
 * nobody can get right, so it stops the build here.
 */
for (const { id, skeleton } of PRACTICE_DRAWINGS) {
  const chains = longestChains(skeleton);
  const names = new Set(chains.map((chain) => nameSkeleton(skeleton, chain).name));
  if (names.size !== 1) {
    throw new Error(`Drawing ${id}: its longest chains give ${[...names].join(' and ')}`);
  }
  for (const chain of chains) {
    if (numberingStart(skeleton, chain) === null) {
      throw new Error(`Drawing ${id}: both ends give the same numbers`);
    }
    const named = nameSkeleton(skeleton, chain);
    if (named.groups.length !== 1) {
      throw new Error(`Drawing ${id}: the name tray offers one kind of branch`);
    }
    const { branch, parent } = nameParts(named);
    if (
      !(BRANCH_CHOICES as readonly string[]).includes(branch) ||
      !PARENT_CHOICES.includes(parent)
    ) {
      throw new Error(`Drawing ${id}: the name tray cannot spell ${named.name}`);
    }
  }
}

/** Items in one run: two with one branch, two from the second tier, then the tie. */
export const CHAIN_ITEMS = 5;

/**
 * One run's drawings, easiest first. The opening drawing is always the same one as drawn;
 * the others are picked and mirrored at random, so a second run is not the first again.
 * A mirror image is the same molecule, and its name is worked out from it like any other.
 */
export function drawChainRun(random: () => number = Math.random): Skeleton[] {
  const [first, ...rest] = PRACTICE_DRAWINGS;
  const pick = (tier: number, count: number) => {
    const pool = rest.filter((d) => d.tier === tier);
    const chosen: PracticeDrawing[] = [];
    while (chosen.length < count && pool.length > 0) {
      chosen.push(...pool.splice(Math.floor(random() * pool.length), 1));
    }
    return chosen;
  };
  const mirrored = (d: PracticeDrawing) => flipSkeleton(d.skeleton, random() < 0.5, random() < 0.5);
  return [first.skeleton, ...[...pick(1, 1), ...pick(2, 2), ...pick(3, 1)].map(mirrored)];
}
