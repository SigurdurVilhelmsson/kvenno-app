import { describe, expect, it } from 'vitest';

import { parseStudentNumber } from '@shared/utils';

import {
  FLEST_PROBLEMS,
  atomsAsked,
  judgeSample,
  mostAtoms,
  slipText,
  targetOf,
  working,
} from '../data/flestAtom';

/** Hvar eru flest atóm?: everything on screen follows from a formula and an amount. */
describe.each(FLEST_PROBLEMS)('$id', (problem) => {
  const most = mostAtoms(problem);
  const typed = targetOf(most, atomsAsked(problem)).printed.text;

  it('has one clear answer among four different substances', () => {
    expect(new Set(problem.samples.map(({ id }) => id)).size).toBe(4);
    for (const sample of problem.samples) {
      // Far enough apart that no rounding on the way changes which is largest.
      if (sample !== most) expect(sample.atomMoles / most.atomMoles).toBeLessThan(0.96);
    }
  });

  it('needs the formula: the most moles of substance are in another sample', () => {
    // Equal masses are the one set where the lightest molecule could win both.
    if (problem.id === 'jafnthung') return;
    const byMoles = [...problem.samples].sort((a, b) => b.moles - a.moles)[0];
    expect(byMoles.id).not.toBe(most.id);
  });

  it('marks the printed number right, and nothing, double or half wrong', () => {
    expect(judgeSample(problem, most.id, typed).right).toBe(true);
    for (const factor of [0, 0.5, 2]) {
      const other = String(most.atomMoles * factor).replace('.', ',');
      expect(judgeSample(problem, most.id, other).right).toBe(false);
    }
  });

  it('prints a working whose own numbers agree', () => {
    for (const sample of problem.samples) {
      const [, moles, count, atoms] = working(sample).match(
        /\{([\d,]+) × (\d+) = ([\d,]+) mól\}$/
      )!;
      const product = parseStudentNumber(moles) * Number(count);
      expect(Math.abs(product - parseStudentNumber(atoms)), working(sample)).toBeLessThan(0.0501);
    }
  });

  it('never gives the answer after a first wrong try', () => {
    for (const { id } of problem.samples) {
      for (const entry of ['0,01', '999', typed]) {
        if (id === most.id && entry === typed) continue;
        const said = slipText(problem, id, entry);
        expect(said).not.toContain(typed);
        expect(said).not.toContain(most.compound.formula);
      }
    }
  });
});

it('tells moles of the substance from moles of atoms', () => {
  const [first] = FLEST_PROBLEMS;
  expect(slipText(first, 'NH₃', '1,2')).toContain('mól af efninu sjálfu');
  expect(slipText(first, 'O₂', '4,0')).toContain('Talan er rétt fyrir þetta sýni');
  expect(slipText(first, 'HCl', '2,2')).toContain('flest mól af efninu');
});
