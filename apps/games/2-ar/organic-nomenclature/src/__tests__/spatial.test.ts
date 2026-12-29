import { describe, expect, it } from 'vitest';

import {
  cisTransOf,
  comparePriority,
  groupLabel,
  hasTwoForms,
  letterName,
  letterOf,
  priorityOn,
  ringCisTrans,
  ringHasTwoForms,
  ringName,
  type DoubleBond,
  type RingForm,
} from '../utils/spatial';

/**
 * The shapes of a molecule, held against the examples of the class's naming booklet and
 * against the rule read backwards: a molecule turned over is the same molecule.
 */

const bond = (left: [string, string], right: [string, string]): DoubleBond => ({ left, right });

describe('a group as a formula', () => {
  it.each([
    ['H', 'H', 'H'],
    ['C', 'CH₃', 'H₃C'],
    ['CC', 'CH₂CH₃', 'CH₃CH₂'],
    ['CCC', 'CH₂CH₂CH₃', 'CH₃CH₂CH₂'],
    ['C(C)C', 'CH(CH₃)₂', '(CH₃)₂CH'],
    ['CO', 'CH₂OH', 'HOCH₂'],
    ['CCl', 'CH₂Cl', 'ClCH₂'],
    ['Cl', 'Cl', 'Cl'],
    ['Br', 'Br', 'Br'],
  ])('%s is written %s, and %s on the left', (group, right, left) => {
    expect(groupLabel(group)).toBe(right);
    expect(groupLabel(group, 'left')).toBe(left);
  });
});

describe('priority', () => {
  // From the lowest to the highest, so every pair is one comparison.
  const RISING = ['H', 'C', 'CC', 'C(C)C', 'C(C)(C)C', 'CO', 'CCl', 'N', 'O', 'F', 'Cl', 'Br', 'I'];
  it('orders every pair of groups the same way from either side', () => {
    RISING.forEach((low, i) =>
      RISING.slice(i + 1).forEach((high) => {
        expect(comparePriority(low, high)?.winner, `${low} under ${high}`).toBe(1);
        expect(comparePriority(high, low)?.winner, `${high} over ${low}`).toBe(0);
      })
    );
  });
  it('goes out to where the two first differ, and no further', () => {
    expect(comparePriority('C', 'H')?.step).toBe(1);
    expect(comparePriority('CC', 'C')?.step).toBe(2);
    expect(comparePriority('CCC', 'CC')?.step).toBe(3);
    // The longer chain does not win: the branch is met first.
    expect(comparePriority('CCCC', 'C(C)C')).toMatchObject({ winner: 1, step: 2 });
    // One O outweighs any number of C.
    expect(comparePriority('C(C)(C)C', 'CO')).toMatchObject({ winner: 1, step: 2 });
  });
  it('is nobody’s where the two are alike, and refuses what it cannot compare', () => {
    expect(comparePriority('CC', 'CC')).toBeNull();
    expect(() => comparePriority('C=C', 'C')).toThrow();
  });
});

describe('the two forms of a double bond', () => {
  it.each<[string, DoubleBond, 'Z' | 'E']>([
    // The booklet's three worked examples.
    ['(2Z)-3-metýlpent-2-en', bond(['H', 'C'], ['C', 'CC']), 'Z'],
    ['(2E)-hex-2-en', bond(['C', 'H'], ['H', 'CCC']), 'E'],
    ['(3E)-4-etýlhept-3-en', bond(['CC', 'H'], ['CC', 'CCC']), 'E'],
    ['(Z)-2-bróm-1-klórprópen', bond(['Cl', 'H'], ['Br', 'C']), 'Z'],
    ['(2E)-2-klórbút-2-en', bond(['C', 'H'], ['C', 'Cl']), 'E'],
    ['(2E)-2-ísóprópýlbút-2-en-1-ól', bond(['C', 'H'], ['C(C)C', 'CO']), 'E'],
  ])('%s', (name, shape, letter) => {
    expect(letterOf(shape)).toBe(letter);
    expect(letterName(shape)).toBe(name);
  });
  it('are not there with one group twice on a carbon', () => {
    expect(hasTwoForms(bond(['H', 'H'], ['C', 'H']))).toBe(false);
    expect(hasTwoForms(bond(['C', 'C'], ['C', 'H']))).toBe(false);
    expect(letterOf(bond(['C', 'C'], ['C', 'H']))).toBeNull();
    expect(priorityOn(['C', 'C'])).toBeNull();
  });
  it('are cis and trans only where each carbon carries one hydrogen', () => {
    expect(cisTransOf(bond(['C', 'H'], ['CC', 'H']))).toBe('cis');
    expect(cisTransOf(bond(['C', 'H'], ['H', 'CC']))).toBe('trans');
    expect(cisTransOf(bond(['Br', 'Cl'], ['C', 'H']))).toBeNull();
  });
  it('do not change when the drawing is turned over or read from the other side', () => {
    const GROUPS = ['H', 'C', 'CC', 'Cl', 'Br', 'CO'];
    const swap = ([a, b]: readonly [string, string]): [string, string] => [b, a];
    for (const a of GROUPS)
      for (const b of GROUPS)
        for (const c of GROUPS)
          for (const d of GROUPS) {
            const shape = bond([a, b], [c, d]);
            const letter = letterOf(shape);
            expect(letterOf(bond(swap([a, b]), swap([c, d])))).toBe(letter);
            expect(letterOf(bond([c, d], [a, b]))).toBe(letter);
            // Turning one end alone gives the other form, where there are two.
            const other = letterOf(bond([a, b], swap([c, d])));
            expect(other).toBe(letter === null ? null : letter === 'Z' ? 'E' : 'Z');
          }
  });
});

describe('the two forms of a ring', () => {
  const ring = (size: 4 | 5 | 6, ...groups: RingForm['groups'][number][]): RingForm => ({
    size,
    groups,
  });
  it('are cis with both groups on one side and trans with one on each', () => {
    const at = (up: boolean) => ring(4, { at: 1, group: 'C', up: true }, { at: 2, group: 'C', up });
    expect(ringName(at(true))).toBe('cis-1,2-dímetýlhringbútan');
    expect(ringName(at(false))).toBe('trans-1,2-dímetýlhringbútan');
  });
  it('are not there with one group, or two on one carbon', () => {
    const one = ring(6, { at: 1, group: 'C', up: true });
    const same = ring(5, { at: 1, group: 'Cl', up: true }, { at: 1, group: 'Cl', up: false });
    for (const each of [one, same]) {
      expect(ringHasTwoForms(each)).toBe(false);
      expect(ringCisTrans(each)).toBeNull();
    }
    expect([ringName(one), ringName(same)]).toEqual(['metýlhringhexan', '1,1-díklórhringpentan']);
  });
});
