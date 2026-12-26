import { describe, expect, it } from 'vitest';

import {
  FIRST_ENERGIES,
  KANNA_STEPS,
  KANNA_SUMMARY,
  SUCCESSIVE,
  X_GROUPS,
  X_VALENCE,
  dips,
  falls,
  firstEnergy,
  groupOf,
  jumpAfter,
  jumpFactor,
  kJ,
  shellFalls,
} from '../data/jonunarorka';
import { atomConfig, valenceElectrons } from '../engine/gildi';

/**
 * Kanna's six predictions say things in words: which electron the jump comes at, which
 * elements dip, how many times larger. Each is held here to the book's numbers and to the
 * game's own configurations, so an edit to a sentence or a number that breaks one fails.
 */

const step = (id: string) => {
  const found = KANNA_STEPS.find((s) => s.id === id);
  if (!found) throw new Error(`no step ${id}`);
  return found;
};

const subshell = (z: number, n: number, l: number) =>
  atomConfig(z).find((s) => s.n === n && s.l === l)?.e ?? 0;

/** Where the largest step up is, by difference and not by ratio. */
const largestDifferenceAfter = (energies: readonly number[]) => {
  let at = 1;
  for (let n = 2; n < energies.length; n++) {
    if (energies[n] - energies[n - 1] > energies[at] - energies[at - 1]) at = n;
  }
  return at;
};

describe('the book’s successive ionisation energies', () => {
  it.each(Object.values(SUCCESSIVE))(
    '$symbol: the large jump comes after its valence electrons',
    ({ z, kJ: energies }) => {
      expect(jumpAfter(energies)).toBe(valenceElectrons(z));
    }
  );

  it.each(Object.values(SUCCESSIVE))(
    '$symbol: the jump is the same place by ratio and by difference',
    ({ kJ: energies }) => {
      expect(largestDifferenceAfter(energies)).toBe(jumpAfter(energies));
    }
  );

  it('each row rises all the way', () => {
    for (const { kJ: energies } of Object.values(SUCCESSIVE)) {
      for (let n = 1; n < energies.length; n++)
        expect(energies[n]).toBeGreaterThan(energies[n - 1]);
    }
  });

  it('prints whole kJ/mól with no decimal mark', () => {
    expect(kJ(3051.8)).toBe('3052');
    expect(kJ(418.8)).toBe('419');
    expect(kJ(11343)).toBe('11343');
  });
});

describe('the book’s first ionisation energies', () => {
  it('are elements 1 to 20 in order', () => {
    expect(FIRST_ENERGIES.map((e) => e.z)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
  });

  it('fall where a new shell opens: after each noble gas', () => {
    expect(shellFalls().map((e) => e.symbol)).toEqual(['Li', 'Na', 'K']);
  });

  it('dip where a p subshell opens and where its first pair forms', () => {
    expect(dips().map((e) => e.symbol)).toEqual(['B', 'O', 'Al', 'S']);
    // B and Al: the first p electron. O and S: the fourth, which is the first to pair.
    expect(subshell(5, 2, 1)).toBe(1);
    expect(subshell(13, 3, 1)).toBe(1);
    expect(subshell(8, 2, 1)).toBe(4);
    expect(subshell(16, 3, 1)).toBe(4);
  });

  it('every fall is one or the other', () => {
    expect(falls().length).toBe(shellFalls().length + dips().length);
  });

  it('a shell fall is far larger than a dip', () => {
    const drop = (symbol: string) => {
      const here = firstEnergy(symbol);
      return FIRST_ENERGIES[here.z - 2].kJ - here.kJ;
    };
    const smallestShell = Math.min(...shellFalls().map((e) => drop(e.symbol)));
    const largestDip = Math.max(...dips().map((e) => drop(e.symbol)));
    expect(smallestShell).toBeGreaterThan(5 * largestDip);
  });
});

describe('the six predictions', () => {
  it('each outcome is one of its options, and option ids are unique', () => {
    for (const s of KANNA_STEPS) {
      const ids = s.options.map((o) => o.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids).toContain(s.outcome);
    }
  });

  it('kalíum: the second electron takes many times the first', () => {
    const { K } = SUCCESSIVE;
    const s = step('onnur');
    expect(s.outcome).toBe('margfalt');
    // „Nokkru meiri, innan við tvöfalt“ must be false for the outcome to be the only right one.
    expect(K.kJ[1] / K.kJ[0]).toBeGreaterThan(2);
    expect(jumpFactor(K.kJ)).toBe(7);
    expect(s.drawn).toContain(`${kJ(K.kJ[0])} kJ/mól`);
    expect(s.explanation).toContain(`${kJ(K.kJ[1])} kJ/mól`);
    expect(s.explanation).toContain('um 7 sinnum');
    // „Fyrsta rafeindin var ein í ysta hvolfi atómsins.“
    expect(valenceElectrons(K.z)).toBe(1);
  });

  it('kalsíum: the jump comes at the third electron', () => {
    const { Ca } = SUCCESSIVE;
    const s = step('stokk');
    expect(s.outcome).toBe('3');
    expect(s.outcome).toBe(String(valenceElectrons(Ca.z) + 1));
    expect(jumpFactor(Ca.kJ)).toBe(4);
    expect(s.explanation).toContain('um 4 sinnum');
    for (const n of [0, 1, 2]) expect(s.explanation).toContain(kJ(Ca.kJ[n]));
    // „er í flokki 2“ and „hefur tvær rafeindir í ysta hvolfi“.
    expect(valenceElectrons(Ca.z)).toBe(2);
    // The option that names no jump is false: the jump is over four times, every other step
    // under two.
    const ratios = Ca.kJ.slice(1).map((value, n) => value / Ca.kJ[n]);
    expect(ratios[1]).toBeGreaterThan(4);
    expect(ratios.filter((_, n) => n !== 1).every((ratio) => ratio < 2)).toBe(true);
  });

  it('the unknown element is arsen, in group 15, and its name is not given away', () => {
    const { As } = SUCCESSIVE;
    const s = step('othekkt');
    expect(X_VALENCE).toBe(5);
    expect(X_VALENCE).toBe(valenceElectrons(As.z));
    expect(groupOf(X_VALENCE)).toBe(15);
    expect(s.outcome).toBe('15');
    expect(X_GROUPS).toEqual([13, 14, 15, 16]);
    expect(s.options.map((o) => o.id)).toEqual(['13', '14', '15', '16']);
    expect(`${s.setup} ${s.question}`).not.toMatch(/arsen|\bAs\b/i);
    // „Stökkið kemur við sjöttu rafeindina“ and „fyrstu sex jónunarorkur“.
    expect(As.kJ.length).toBe(6);
    expect(jumpAfter(As.kJ) + 1).toBe(6);
    expect(s.explanation).toContain(`úr ${kJ(As.kJ[4])} í ${kJ(As.kJ[5])} kJ/mól`);
  });

  it('litíum: far below helíum, as at natríum and kalíum', () => {
    const s = step('nytt-hvolf');
    expect(s.outcome).toBe('laegri');
    expect(firstEnergy('Li').kJ).toBeLessThan(firstEnergy('He').kJ / 2);
    expect(s.drawn).toContain(`${kJ(firstEnergy('H').kJ)} kJ/mól`);
    expect(s.drawn).toContain(`${kJ(firstEnergy('He').kJ)} kJ/mól`);
    expect(s.explanation).toContain(`${kJ(firstEnergy('Li').kJ)} kJ/mól`);
    // „Sú þriðja byrjar nýtt hvolf.“
    expect(atomConfig(3).map((c) => c.n)).toEqual([1, 2]);
  });

  it('bór: below beryllíum, where 2p opens, and the same at ál', () => {
    const s = step('undirhvolf');
    expect(s.outcome).toBe('laegri');
    expect(firstEnergy('B').kJ).toBeLessThan(firstEnergy('Be').kJ);
    expect(firstEnergy('Al').kJ).toBeLessThan(firstEnergy('Mg').kJ);
    // „Þriðja og fjórða rafeindin fylla 2s. Sú fimmta byrjar 2p.“
    expect(subshell(4, 2, 0)).toBe(2);
    expect(subshell(4, 2, 1)).toBe(0);
    expect(subshell(5, 2, 1)).toBe(1);
    expect(s.explanation).toContain(`${kJ(firstEnergy('B').kJ)} kJ/mól`);
  });

  it('súrefni: below nitur, where 2p takes its first pair, and the same at brennisteinn', () => {
    const s = step('porun');
    expect(s.outcome).toBe('laegri');
    expect(firstEnergy('O').kJ).toBeLessThan(firstEnergy('N').kJ);
    expect(firstEnergy('S').kJ).toBeLessThan(firstEnergy('P').kJ);
    // „Í nitri eru þrjár rafeindir í 2p“; „súrefni hefur fjórar“.
    expect(subshell(7, 2, 1)).toBe(3);
    expect(subshell(8, 2, 1)).toBe(4);
    expect(s.drawn).toContain(`${kJ(firstEnergy('C').kJ)} kJ/mól`);
    expect(s.drawn).toContain(`${kJ(firstEnergy('N').kJ)} kJ/mól`);
    expect(s.explanation).toContain(`${kJ(firstEnergy('O').kJ)} kJ/mól`);
  });

  it('no text shows a number with a full stop in it', () => {
    const all = [
      KANNA_SUMMARY,
      ...KANNA_STEPS.flatMap((s) => [
        s.setup,
        s.drawn ?? '',
        s.question,
        s.explanation,
        ...s.options.map((o) => o.label),
      ]),
    ];
    for (const text of all) expect(text).not.toMatch(/\d\.\d/);
  });

  it('a prediction’s options do not show its explanation’s numbers', () => {
    // What the student is asked to predict is not printed before the prediction.
    const hidden: [string, number][] = [
      ['onnur', SUCCESSIVE.K.kJ[1]],
      ['stokk', SUCCESSIVE.Ca.kJ[2]],
      ['nytt-hvolf', firstEnergy('Li').kJ],
      ['undirhvolf', firstEnergy('B').kJ],
      ['porun', firstEnergy('O').kJ],
    ];
    for (const [id, value] of hidden) {
      const s = step(id);
      const before = [s.setup, s.drawn, s.question, ...s.options.map((o) => o.label)].join(' ');
      expect(before).not.toContain(kJ(value));
    }
  });
});
