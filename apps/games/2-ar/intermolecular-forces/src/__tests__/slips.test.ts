import { describe, expect, it } from 'vitest';

import { molecules } from '../components/Level1';
import { problems } from '../components/Level2';
import { forceSlipLines, listForces, orderSlip, type ForceId } from '../utils/slips';

/**
 * What a first wrong verdict says in parts 1 and 2. It has to be true of the answer given
 * and it must not hand over the answer: no missing force is named or counted, and no place in
 * an order is pointed at (docs/game-ux-standard.md).
 */

const FORCES: ForceId[] = ['london', 'dipole', 'hydrogen'];
const SUBSETS = [1, 2, 3, 4, 5, 6, 7].map((bits) => FORCES.filter((_, i) => bits & (1 << i)));
const same = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((x) => b.includes(x));

describe('a wrong set of forces', () => {
  it('always gets at least one line, on every molecule and every wrong set of ticks', () => {
    for (const molecule of molecules) {
      for (const ticks of SUBSETS) {
        if (same(ticks, molecule.correctIMFs)) continue;
        const lines = forceSlipLines(molecule.correctIMFs, new Set(ticks));
        expect(lines.length, `${molecule.formula}: ${ticks.join('+')}`).toBeGreaterThan(0);
      }
    }
  });

  it('names the rule a wrong tick breaks, once each', () => {
    // CH₄ has London forces only.
    const lines = forceSlipLines(['london'], new Set(['london', 'dipole', 'hydrogen']));
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatch(/^Tvískauts-tvískauts kraftar krefjast skautaðrar sameindar/);
    expect(lines[1]).toMatch(/^Vetnistengi krefjast H sem er bundið beint við N, O eða F/);
  });

  it('says that something is missing without naming or counting it', () => {
    const all: ForceId[] = ['london', 'dipole', 'hydrogen'];
    const one = forceSlipLines(all, new Set(['london', 'dipole']));
    const two = forceSlipLines(all, new Set(['london']));
    expect(one).toEqual(['Það sem þú valdir er rétt, en eitthvað vantar í svarið.']);
    // With three forces to pick from, "two are missing" would be the answer.
    expect(two).toEqual(one);
    for (const line of [...one, ...two]) {
      expect(line).not.toMatch(/vetnistengi|tvískauts|London|einn|tvo|\d/i);
    }
  });

  it('says a wrong tick and a missing force apart', () => {
    // HCl: London and dipole forces. Hydrogen bonds ticked alone.
    const lines = forceSlipLines(['london', 'dipole'], new Set(['hydrogen']));
    expect(lines).toEqual([
      'Vetnistengi krefjast H sem er bundið beint við N, O eða F.',
      'Eitthvað vantar líka í svarið.',
    ]);
  });

  it('never calls a tick on London forces wrong: every molecule has them', () => {
    for (const molecule of molecules) expect(molecule.correctIMFs).toContain('london');
  });
});

describe('the forces as the answer names them', () => {
  it('reads as a sentence, London with its capital', () => {
    expect(listForces(['london'])).toBe('London-dreifikraftar');
    expect(listForces(['london', 'dipole'])).toBe(
      'London-dreifikraftar og tvískauts-tvískauts kraftar'
    );
    expect(listForces(['london', 'dipole', 'hydrogen'])).toBe(
      'London-dreifikraftar, tvískauts-tvískauts kraftar og vetnistengi'
    );
  });
});

describe('a wrong order', () => {
  it('counts the compounds in place and points at none', () => {
    expect(orderSlip(['c', 'b', 'a'], ['a', 'b', 'c'])).toBe('Eitt efni er á réttum stað.');
    expect(orderSlip(['b', 'c', 'a'], ['a', 'b', 'c'])).toBe('Ekkert efni er á réttum stað.');
    expect(orderSlip(['a', 'b', 'd', 'c'], ['a', 'b', 'c', 'd'])).toBe(
      'Tvö efni eru á réttum stað.'
    );
  });

  it('is true of every wrong order of every problem, and never names a compound', () => {
    const permutations = <T>(items: T[]): T[][] =>
      items.length <= 1
        ? [items]
        : items.flatMap((x, i) =>
            permutations([...items.slice(0, i), ...items.slice(i + 1)]).map((rest) => [x, ...rest])
          );
    for (const problem of problems) {
      for (const order of permutations([...problem.correctOrder])) {
        const inPlace = order.filter((id, i) => problem.correctOrder[i] === id).length;
        if (inPlace === order.length) continue;
        const line = orderSlip(order, problem.correctOrder);
        expect(line).toMatch(/^(Ekkert|Eitt|Tvö|Þrjú) efni (er|eru) á réttum stað\.$/);
        for (const compound of problem.compounds) {
          expect(line).not.toContain(compound.formula);
          expect(line).not.toContain(compound.name);
        }
      }
    }
  });
});
