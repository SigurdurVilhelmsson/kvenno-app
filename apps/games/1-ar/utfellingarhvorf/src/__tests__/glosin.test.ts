import { describe, expect, it } from 'vitest';

import {
  arrangement,
  buildPuzzle,
  givesSolid,
  GLASS_LETTERS,
  judge,
  orders,
  patternOf,
  PUZZLES,
  solidsByReagent,
  testsThatAlwaysSuffice,
} from '../data/glosin';
import { SOLUBILITY_RULES } from '../data/ions';
import { react, solubility } from '../engine/precipitation';

const formulas = (i: number) => PUZZLES[i].unknowns.map((s) => s.formula);

describe('the three puzzles', () => {
  it('are the solutions and labelled solutions the screen lists', () => {
    expect(PUZZLES.map((p) => p.id)).toEqual(['anjon', 'katjon', 'baedi']);
    expect(formulas(0)).toEqual(['NaCl', 'Na₂CO₃', 'NaNO₃']);
    expect(PUZZLES[0].reagents.map((s) => s.formula)).toEqual(['AgNO₃', 'CaCl₂']);
    expect(formulas(1)).toEqual(['Pb(NO₃)₂', 'Ba(NO₃)₂', 'Mg(NO₃)₂', 'KNO₃']);
    expect(PUZZLES[1].reagents.map((s) => s.formula)).toEqual(['KI', 'Na₂SO₄', 'Na₂CO₃']);
    expect(formulas(2)).toEqual(['Ba(NO₃)₂', 'MgCl₂', 'MgSO₄', 'Na₂SO₄']);
    expect(PUZZLES[2].reagents.map((s) => s.formula)).toEqual(['BaCl₂', 'NaOH', 'Na₂CO₃']);
  });

  it('have a glass letter for every solution', () => {
    for (const puzzle of PUZZLES) {
      expect(puzzle.unknowns.length).toBeLessThanOrEqual(GLASS_LETTERS.length);
    }
  });

  // Written out so a reader sees what each glass does; the engine is what says so.
  it('give each solution its own answers to the labelled solutions', () => {
    const patterns = PUZZLES.map((puzzle) => puzzle.unknowns.map((_, u) => patternOf(puzzle, u)));
    expect(patterns).toEqual([
      ['10', '11', '00'],
      ['111', '011', '001', '000'],
      ['001', '011', '111', '100'],
    ]);
    for (const row of patterns) expect(new Set(row).size).toBe(row.length);
  });

  it('take every outcome from the engine and the school table, cell by cell', () => {
    for (const puzzle of PUZZLES) {
      puzzle.unknowns.forEach((unknown, u) => {
        puzzle.reagents.forEach((reagent, r) => {
          const reaction = react(unknown, reagent);
          expect(puzzle.solids[u][r].map((s) => s.formula)).toEqual(
            reaction.precipitates.map((s) => s.formula)
          );
          expect(givesSolid(puzzle, u, r)).toBe(reaction.formsPrecipitate);
          for (const solid of puzzle.solids[u][r]) expect(solubility(solid).soluble).toBe(false);
        });
      });
    }
  });

  it('pour only solutions: every glass and every labelled bottle dissolves', () => {
    for (const puzzle of PUZZLES) {
      for (const salt of [...puzzle.unknowns, ...puzzle.reagents]) {
        expect(solubility(salt).soluble, salt.formula).toBe(true);
      }
    }
  });

  it('never form two solids in one test, so a cell has one thing to show', () => {
    for (const puzzle of PUZZLES) {
      for (const row of puzzle.solids) for (const cell of row) expect(cell.length).toBeLessThan(2);
    }
  });

  it('use every labelled solution: each gives a solid in one glass and none in another', () => {
    for (const puzzle of PUZZLES) {
      puzzle.reagents.forEach((reagent, r) => {
        const outcomes = puzzle.unknowns.map((_, u) => givesSolid(puzzle, u, r));
        expect(outcomes.includes(true), reagent.formula).toBe(true);
        expect(outcomes.includes(false), reagent.formula).toBe(true);
      });
    }
  });

  // The table calls both insoluble; a real glass often disagrees (the file says why).
  it('keep silver away from súlfat and hýdroxíð', () => {
    for (const puzzle of PUZZLES) {
      const ions = (salts: typeof puzzle.unknowns) =>
        salts.flatMap((s) => [s.cation.formula, s.anion.formula]);
      const all = [...ions(puzzle.unknowns), ...ions(puzzle.reagents)];
      if (all.includes('Ag⁺')) {
        expect(all).not.toContain('SO₄²⁻');
        expect(all).not.toContain('OH⁻');
      }
    }
  });

  it('meet the two pairs that dissolve after all in the third puzzle', () => {
    const third = PUZZLES[2];
    const cell = (unknown: string, reagent: string) =>
      givesSolid(
        third,
        third.unknowns.findIndex((s) => s.formula === unknown),
        third.reagents.findIndex((s) => s.formula === reagent)
      );
    // Ba(OH)₂ is the exception in the hydroxide row; MgCl₂ and MgSO₄ dissolve as their rows say.
    expect(cell('Ba(NO₃)₂', 'NaOH')).toBe(false);
    expect(cell('MgCl₂', 'BaCl₂')).toBe(false);
    expect(cell('MgCl₂', 'NaOH')).toBe(true);
    expect(cell('MgSO₄', 'BaCl₂')).toBe(true);
    const hydroxide = SOLUBILITY_RULES.find((rule) => rule.ion === 'OH⁻');
    expect(hydroxide?.exceptions).toContain('Ba²⁺');
  });
});

describe('a puzzle that cannot be played', () => {
  it('is refused when two solutions answer every test alike', () => {
    // Both are chlorides of an ion that never falls out: silver clouds both.
    expect(() =>
      buildPuzzle({
        id: 'tviburar',
        unknowns: [
          ['Na⁺', 'Cl⁻'],
          ['K⁺', 'Cl⁻'],
          ['Na⁺', 'NO₃⁻'],
        ],
        reagents: [['Ag⁺', 'NO₃⁻']],
      })
    ).toThrow(/NaCl and KCl answer every test alike/);
  });

  it('is refused when a labelled solution does the same to every glass', () => {
    expect(() =>
      buildPuzzle({
        id: 'thogult',
        unknowns: [
          ['Na⁺', 'Cl⁻'],
          ['Na⁺', 'NO₃⁻'],
        ],
        reagents: [
          ['Ag⁺', 'NO₃⁻'],
          ['K⁺', 'NO₃⁻'],
        ],
      })
    ).toThrow(/KNO₃ does the same to every glass/);
  });

  it('is not what the three shipped puzzles are: the same builder made them', () => {
    expect(
      buildPuzzle({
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
      })
    ).toEqual(PUZZLES[0]);
  });
});

describe('orders', () => {
  it('lists every order once, the listed order first', () => {
    expect(orders(3)).toEqual([
      [0, 1, 2],
      [0, 2, 1],
      [1, 0, 2],
      [1, 2, 0],
      [2, 0, 1],
      [2, 1, 0],
    ]);
    const four = orders(4);
    expect(four.length).toBe(24);
    expect(new Set(four.map((o) => o.join(''))).size).toBe(24);
    expect(four[0]).toEqual([0, 1, 2, 3]);
  });
});

describe('which glass holds what', () => {
  it('is never the order the task lists the solutions in', () => {
    PUZZLES.forEach((puzzle, i) => {
      const listed = puzzle.unknowns.map((_, u) => u);
      for (let round = 0; round < 60; round += 1) {
        expect(arrangement(i, round)).not.toEqual(listed);
      }
    });
  });

  it('holds every solution once', () => {
    PUZZLES.forEach((puzzle, i) => {
      for (let round = 0; round < 30; round += 1) {
        const held = arrangement(i, round);
        expect([...held].sort()).toEqual(puzzle.unknowns.map((_, u) => u));
      }
    });
  });

  it('changes with every finished run and goes through every other order', () => {
    PUZZLES.forEach((puzzle, i) => {
      const others = orders(puzzle.unknowns.length).length - 1;
      const seen = new Set<string>();
      for (let round = 0; round < others; round += 1) {
        expect(arrangement(i, round + 1)).not.toEqual(arrangement(i, round));
        seen.add(arrangement(i, round).join(''));
      }
      expect(seen.size).toBe(others);
    });
  });

  it('is the same every time for the same run, so a path can be recorded', () => {
    expect(arrangement(0, 0)).toEqual(arrangement(0, 0));
    // The first run a new browser meets: no glass stands where the task lists
    // its solution. The phone paths name these glasses.
    expect(arrangement(0, 0)).toEqual([2, 0, 1]);
    expect(arrangement(1, 0)).toEqual([1, 0, 3, 2]);
    expect(arrangement(2, 0)).toEqual([1, 3, 0, 2]);
    PUZZLES.forEach((_, i) => {
      arrangement(i, 0).forEach((u, glass) => expect(u).not.toBe(glass));
    });
  });
});

describe('judge', () => {
  const held = [1, 0, 3, 2];

  it('marks the right names right', () => {
    expect(judge(held, [1, 0, 3, 2])).toEqual({ kind: 'marked', right: true, correct: 4 });
  });

  it('counts how many glasses are right, and says no more', () => {
    expect(judge(held, [1, 0, 2, 3])).toEqual({ kind: 'marked', right: false, correct: 2 });
    expect(judge(held, [0, 1, 2, 3])).toEqual({ kind: 'marked', right: false, correct: 0 });
    expect(judge(held, [1, 3, 0, 2])).toEqual({ kind: 'marked', right: false, correct: 2 });
  });

  it('asks again when one solution is named for two glasses', () => {
    expect(judge(held, [1, 1, 3, 2])).toEqual({ kind: 'twice', solution: 1 });
    expect(judge(held, [0, 3, 3, 2])).toEqual({ kind: 'twice', solution: 3 });
    // The first solution is index 0, which must not read as "none".
    expect(judge(held, [0, 0, 3, 2])).toEqual({ kind: 'twice', solution: 0 });
  });

  it('never marks a naming with a glass left out as right', () => {
    expect(judge(held, [1, 0, 3, null])).toEqual({ kind: 'marked', right: false, correct: 3 });
  });
});

describe('how many tests are always enough', () => {
  it('is worked out, and is the least a yes-or-no test allows', () => {
    const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1));
    const found = PUZZLES.map(testsThatAlwaysSuffice);
    expect(found).toEqual([3, 5, 5]);
    PUZZLES.forEach((puzzle, i) => {
      const orderings = factorial(puzzle.unknowns.length);
      // n tests tell at most 2^n orders apart.
      expect(2 ** found[i]).toBeGreaterThanOrEqual(orderings);
      expect(2 ** (found[i] - 1)).toBeLessThan(orderings);
    });
  });

  it('is fewer than testing every glass with every labelled solution', () => {
    for (const puzzle of PUZZLES) {
      expect(testsThatAlwaysSuffice(puzzle)).toBeLessThan(
        puzzle.unknowns.length * puzzle.reagents.length
      );
    }
  });
});

describe('the lines under a settled verdict', () => {
  it('name each labelled solution and the solids it gives', () => {
    expect(solidsByReagent(PUZZLES[0])).toEqual([
      { reagent: 'AgNO₃', solids: ['AgCl', 'Ag₂CO₃'] },
      { reagent: 'CaCl₂', solids: ['CaCO₃'] },
    ]);
    expect(solidsByReagent(PUZZLES[1])).toEqual([
      { reagent: 'KI', solids: ['PbI₂'] },
      { reagent: 'Na₂SO₄', solids: ['PbSO₄', 'BaSO₄'] },
      { reagent: 'Na₂CO₃', solids: ['PbCO₃', 'BaCO₃', 'MgCO₃'] },
    ]);
  });

  it('name a solid once though two glasses give it', () => {
    // Both súlfat glasses give BaSO₄ and both magnesíum glasses give Mg(OH)₂.
    expect(solidsByReagent(PUZZLES[2])).toEqual([
      { reagent: 'BaCl₂', solids: ['BaSO₄'] },
      { reagent: 'NaOH', solids: ['Mg(OH)₂'] },
      { reagent: 'Na₂CO₃', solids: ['BaCO₃', 'MgCO₃'] },
    ]);
  });

  it('have a solid for every labelled solution', () => {
    for (const puzzle of PUZZLES) {
      for (const row of solidsByReagent(puzzle)) expect(row.solids.length).toBeGreaterThan(0);
    }
  });
});
