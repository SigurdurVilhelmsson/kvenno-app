import { describe, expect, it } from 'vitest';

import {
  CHAIN_ITEMS,
  PRACTICE_DRAWINGS,
  PREDICT_CHAIN,
  PREDICT_NUMBERING,
  drawChainRun,
} from '../data/skeletons';
import { nameChain } from '../utils/naming';
import {
  branchesOn,
  flipSkeleton,
  locantsFrom,
  longestChainLength,
  longestChains,
  longestStraightRun,
  nameSkeleton,
  numberingStart,
  parseSkeleton,
  traceChain,
  type Skeleton,
} from '../utils/skeleton';

/**
 * "Lengsta keðjan" stores only drawings. These tests hold each drawing to the name a
 * chemist gives the molecule, written here by hand, so the engine that reads the name off
 * the bonds and the person who drew the molecule have to agree.
 */

/** The two drawings the predictions show. */
const PREDICTION_DRAWINGS = [{ skeleton: PREDICT_CHAIN }, { skeleton: PREDICT_NUMBERING }];

const nameOf = (skeleton: Skeleton) => nameSkeleton(skeleton, longestChains(skeleton)[0]).name;

/** The names as IUPAC gives them, spelled as the game spells its stems. */
const EXPECTED: Record<string, string> = {
  t: '2-metýlbútan',
  z: '2-metýlpentan',
  arm: '3-metýlhexan',
  steps: '2,3-dímetýlpentan',
  cross: '2,2-dímetýlbútan',
  hook: '3-etýlhexan',
  comb: '2,4-dímetýlhexan',
  gate: '2,2,4-trímetýlpentan',
};

describe('the practice drawings', () => {
  it('has a hand-written name for every drawing, and no other', () => {
    expect(PRACTICE_DRAWINGS.map((d) => d.id).sort()).toEqual(Object.keys(EXPECTED).sort());
  });

  it.each(PRACTICE_DRAWINGS.map((d) => [d.id, d] as const))(
    '%s is named as a chemist names it',
    (id, drawing) => {
      expect(nameOf(drawing.skeleton)).toBe(EXPECTED[id]);
    }
  );

  it.each(PRACTICE_DRAWINGS.map((d) => [d.id, d] as const))(
    '%s gets one name whichever longest chain is traced',
    (id, drawing) => {
      const names = longestChains(drawing.skeleton).map(
        (chain) => nameSkeleton(drawing.skeleton, chain).name
      );
      expect(new Set(names)).toEqual(new Set([EXPECTED[id]]));
    }
  );

  it.each(PRACTICE_DRAWINGS.map((d) => [d.id, d] as const))(
    '%s hides its chain: the longest straight row is shorter than the longest chain',
    (_id, drawing) => {
      expect(longestStraightRun(drawing.skeleton)).toBeLessThan(
        longestChainLength(drawing.skeleton)
      );
    }
  );

  it.each(PRACTICE_DRAWINGS.map((d) => [d.id, d] as const))(
    '%s keeps its name in all four mirror images',
    (id, drawing) => {
      for (const leftRight of [false, true]) {
        for (const topBottom of [false, true]) {
          const mirrored = flipSkeleton(drawing.skeleton, leftRight, topBottom);
          expect(nameOf(mirrored)).toBe(EXPECTED[id]);
          expect(mirrored.carbons).toHaveLength(drawing.skeleton.carbons.length);
        }
      }
    }
  );

  it.each(PRACTICE_DRAWINGS.map((d) => [d.id, d] as const))(
    '%s has an end to number from: the two ends give different numbers',
    (_id, drawing) => {
      for (const chain of longestChains(drawing.skeleton)) {
        const first = locantsFrom(drawing.skeleton, chain, chain[0]);
        const last = locantsFrom(drawing.skeleton, chain, chain[chain.length - 1]);
        expect(first).not.toEqual(last);
        expect(numberingStart(drawing.skeleton, chain)).not.toBeNull();
      }
    }
  );

  it('fits a phone: at most five carbons across and three down', () => {
    // At 360 px the card is 312 px wide inside, and five carbons take 276 (44 px each,
    // 14 px bonds). Three rows are what leaves the name tray and Athuga on a 640 px
    // screen without scrolling; a fourth row would push Athuga off it.
    for (const { skeleton } of [...PRACTICE_DRAWINGS, ...PREDICTION_DRAWINGS]) {
      expect(skeleton.cols).toBeLessThanOrEqual(5);
      expect(skeleton.rows).toBeLessThanOrEqual(3);
    }
  });

  it('breaks the first-number tie by the next number in the tier-three drawing', () => {
    const gate = PRACTICE_DRAWINGS.find((d) => d.id === 'gate')!.skeleton;
    const chain = longestChains(gate)[0];
    const ends = [chain[0], chain[chain.length - 1]].map((end) => locantsFrom(gate, chain, end));
    expect(ends).toContainEqual([2, 2, 4]);
    expect(ends).toContainEqual([2, 4, 4]);
    const start = numberingStart(gate, chain)!;
    expect(locantsFrom(gate, chain, start)).toEqual([2, 2, 4]);
  });
});

describe('the two prediction drawings', () => {
  it('asks about a chain of five that the drawing shows as a row of four', () => {
    expect(nameOf(PREDICT_CHAIN)).toBe('3-metýlpentan');
    expect(longestChainLength(PREDICT_CHAIN)).toBe(5);
    expect(longestStraightRun(PREDICT_CHAIN)).toBe(4);
    expect(PREDICT_CHAIN.carbons).toHaveLength(6);
  });

  it('asks about numbering on a chain drawn straight, where the far end gives 4', () => {
    expect(nameOf(PREDICT_NUMBERING)).toBe('2-metýlpentan');
    const row = PREDICT_NUMBERING.carbons.filter((c) => c.row === 0).map((c) => c.id);
    expect(row).toHaveLength(5);
    expect(locantsFrom(PREDICT_NUMBERING, row, row[0])).toEqual([4]);
    expect(locantsFrom(PREDICT_NUMBERING, row, row[4])).toEqual([2]);
  });
});

describe('a run', () => {
  it('opens on the first drawing as drawn and has five drawings, easiest first', () => {
    for (let seed = 0; seed < 40; seed++) {
      let n = seed;
      const random = () => {
        n = (n * 9301 + 49297) % 233280;
        return n / 233280;
      };
      const run = drawChainRun(random);
      expect(run).toHaveLength(CHAIN_ITEMS);
      expect(run[0]).toBe(PRACTICE_DRAWINGS[0].skeleton);
      const names = run.map(nameOf);
      // No drawing twice in a run.
      expect(new Set(names).size).toBe(CHAIN_ITEMS);
      expect(names[4]).toBe('2,2,4-trímetýlpentan');
      const branches = run.map((s) => branchesOn(s, longestChains(s)[0]));
      expect(branches[0]).toHaveLength(1);
      expect(branches[1]).toHaveLength(1);
    }
  });
});

describe('reading a drawing', () => {
  it('reads carbons and bonds off the grid', () => {
    const s = parseSkeleton(['C-C', '  |', '  C']);
    expect(s.carbons.map((c) => c.id)).toEqual(['0-0', '0-1', '1-1']);
    expect(s.bonds).toEqual([
      ['0-0', '0-1'],
      ['0-1', '1-1'],
    ]);
    expect([s.rows, s.cols]).toEqual([2, 2]);
  });

  it('does not bond two carbons drawn side by side with nothing between them', () => {
    // Two rows joined at one end only: the carbons under each other are not bonded.
    const s = parseSkeleton(['C-C-C', '|    ', 'C-C-C']);
    expect(s.bonds).toHaveLength(5);
    expect(longestChainLength(s)).toBe(6);
  });

  it('refuses a bond with a loose end, a stray character, a ring and two molecules', () => {
    expect(() => parseSkeleton(['C-C-'])).toThrow(/loose end/);
    expect(() => parseSkeleton(['C-C', '  |'])).toThrow(/loose end/);
    expect(() => parseSkeleton(['N-C'])).toThrow(/out of place/);
    expect(() => parseSkeleton(['C C'])).toThrow(/not one molecule/);
    expect(() => parseSkeleton(['C-C', '| |', 'C-C'])).toThrow(/ring/);
  });
});

describe('what a student marked', () => {
  const s = PRACTICE_DRAWINGS[0].skeleton; // 2-metýlbútan: row 0-0, 0-1, 0-2 and 1-1, 2-1 below

  it('says nothing is marked', () => {
    expect(traceChain(s, new Set())).toEqual({ kind: 'empty' });
  });

  it('reads a chain in order from one end, however it was marked', () => {
    const trace = traceChain(s, new Set(['2-1', '0-0', '1-1', '0-1']));
    expect(trace.kind).toBe('chain');
    if (trace.kind !== 'chain') return;
    expect([trace.path, [...trace.path].reverse()]).toContainEqual(['0-0', '0-1', '1-1', '2-1']);
  });

  it('reads the straight row as a chain too, a shorter one', () => {
    const trace = traceChain(s, new Set(['0-0', '0-1', '0-2']));
    expect(trace).toMatchObject({ kind: 'chain' });
    if (trace.kind === 'chain') expect(trace.path).toHaveLength(3);
  });

  it('says when the marked carbons are not joined', () => {
    expect(traceChain(s, new Set(['0-0', '2-1']))).toEqual({ kind: 'apart' });
    expect(traceChain(s, new Set(['0-0', '0-1', '2-1']))).toEqual({ kind: 'apart' });
  });

  it('says when the marked carbons fork', () => {
    expect(traceChain(s, new Set(['0-0', '0-1', '0-2', '1-1']))).toEqual({ kind: 'forked' });
    expect(traceChain(s, new Set(s.carbons.map((c) => c.id)))).toEqual({ kind: 'forked' });
  });

  it('reads one carbon as a chain of one', () => {
    expect(traceChain(s, new Set(['1-1']))).toEqual({ kind: 'chain', path: ['1-1'] });
  });
});

describe('numbering', () => {
  it('refuses to number from a carbon that is not an end', () => {
    const s = PRACTICE_DRAWINGS[0].skeleton;
    const chain = longestChains(s)[0];
    expect(() => locantsFrom(s, chain, chain[1])).toThrow(/not an end/);
  });

  it('has no end to prefer when both give the same numbers', () => {
    const chain = longestChains(PREDICT_CHAIN)[0];
    expect(numberingStart(PREDICT_CHAIN, chain)).toBeNull();
  });

  it('lists the numbered carbons from carbon 1', () => {
    const s = PRACTICE_DRAWINGS[0].skeleton;
    for (const chain of longestChains(s)) {
      for (const path of [chain, [...chain].reverse()]) {
        const named = nameSkeleton(s, path);
        expect(named.numbered[0]).toBe(numberingStart(s, path));
        expect(locantsFrom(s, named.numbered, named.numbered[0])).toEqual([2]);
      }
    }
  });
});

describe('agreement with the name builder of parts 2 and 3', () => {
  it('gives a straight chain with methyl branches the name naming.ts gives it', () => {
    // A chain drawn straight with methyl branches above it, as the Sameindasmiður draws.
    const cases: Array<{ carbons: number; branches: number[] }> = [
      { carbons: 4, branches: [2] },
      { carbons: 5, branches: [2] },
      { carbons: 5, branches: [3] },
      { carbons: 5, branches: [4] },
      { carbons: 6, branches: [2, 4] },
      { carbons: 6, branches: [3, 5] },
      { carbons: 5, branches: [2, 3] },
    ];
    for (const { carbons, branches } of cases) {
      const top = Array.from({ length: carbons }, (_, i) => (branches.includes(i + 1) ? 'C' : ' '));
      const bars = top.map((c) => (c === 'C' ? '|' : ' '));
      const lines = [
        top.join(' '),
        bars.join(' '),
        Array.from({ length: carbons }, () => 'C').join('-'),
      ];
      const skeleton = parseSkeleton(lines);
      const row = skeleton.carbons.filter((c) => c.row === 1).map((c) => c.id);
      const built = nameChain({ carbons, bonds: [], branches });
      expect(nameSkeleton(skeleton, row).name).toBe(built.name);
    }
  });
});
