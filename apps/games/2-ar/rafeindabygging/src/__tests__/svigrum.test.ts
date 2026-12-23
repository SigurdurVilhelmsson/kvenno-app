import { describe, expect, it } from 'vitest';

import { firstEnergy } from '../data/jonunarorka';
import { SVIGRUM_INTRO, SVIGRUM_ITEMS, configText, slipText } from '../data/svigrum';
import {
  ROWS,
  electronCount,
  emptyFilling,
  expectedFilling,
  isRight,
  rowCounts,
  slipOf,
  tap,
  unpaired,
  wrongRows,
  type Filling,
  type Occupancy,
} from '../engine/svigrum';

/** Every atom the diagram can draw: hydrogen to zinc, less the two that break the filling order. */
const DRAWABLE = Array.from({ length: 30 }, (_, i) => i + 1).filter((z) => z !== 24 && z !== 29);

const rowIndex = (label: string) => ROWS.findIndex((r) => r.label === label);
const boxesOf = (z: number, label: string) => [...expectedFilling(z)[rowIndex(label)]].sort();

/** A small seeded generator, so a failure can be run again. */
function random(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/** A diagram with exactly `electrons` electrons, placed anywhere a box has room. */
function scatter(electrons: number, next: () => number): Filling {
  const filling = ROWS.map((r) => Array<number>(r.boxes).fill(0));
  let left = electrons;
  while (left > 0) {
    const r = Math.floor(next() * ROWS.length);
    const b = Math.floor(next() * ROWS[r].boxes);
    if (filling[r][b] < 2) {
      filling[r][b] += 1;
      left -= 1;
    }
  }
  return filling as Occupancy[][];
}

describe('the diagram', () => {
  it('is fifteen boxes in filling order', () => {
    expect(ROWS.map((r) => r.label)).toEqual(['1s', '2s', '2p', '3s', '3p', '4s', '3d']);
    expect(ROWS.map((r) => r.boxes)).toEqual([1, 1, 3, 1, 3, 1, 5]);
    expect(electronCount(emptyFilling())).toBe(0);
  });

  it('a tap goes empty, one, a pair, empty, and touches one box', () => {
    const one = tap(emptyFilling(), 2, 1);
    expect(one[2]).toEqual([0, 1, 0]);
    const two = tap(one, 2, 1);
    expect(two[2]).toEqual([0, 2, 0]);
    expect(tap(two, 2, 1)[2]).toEqual([0, 0, 0]);
    expect(electronCount(two)).toBe(2);
    // The diagram before the tap is left as it was.
    expect(one[2]).toEqual([0, 1, 0]);
  });

  it('draws carbon, nitrogen, oxygen and iron by Hund’s rule', () => {
    expect(boxesOf(6, '2p')).toEqual([0, 1, 1]);
    expect(boxesOf(7, '2p')).toEqual([1, 1, 1]);
    expect(boxesOf(8, '2p')).toEqual([1, 1, 2]);
    expect(boxesOf(26, '4s')).toEqual([2]);
    expect(boxesOf(26, '3d')).toEqual([1, 1, 1, 1, 2]);
  });

  it('holds as many electrons as the atom, for every atom it draws', () => {
    for (const z of DRAWABLE) expect(electronCount(expectedFilling(z))).toBe(z);
  });

  it('refuses chromium, copper and any atom that needs 4p', () => {
    expect(() => expectedFilling(24)).toThrow();
    expect(() => expectedFilling(29)).toThrow();
    expect(() => expectedFilling(31)).toThrow();
  });
});

describe('what counts as right', () => {
  it('the atom’s own diagram is right and has no slip', () => {
    for (const z of DRAWABLE) {
      expect(isRight(expectedFilling(z), z)).toBe(true);
      expect(slipOf(expectedFilling(z), z)).toBeNull();
    }
  });

  it('which box of a subshell holds an electron does not matter', () => {
    const carbon = expectedFilling(6).map((boxes) => [...boxes]);
    carbon[rowIndex('2p')] = [1, 0, 1];
    expect(isRight(carbon, 6)).toBe(true);
    carbon[rowIndex('2p')] = [0, 1, 1];
    expect(isRight(carbon, 6)).toBe(true);
  });

  it('a pair beside an empty orbital is wrong, and the slip is Hund’s rule', () => {
    const carbon = expectedFilling(6).map((boxes) => [...boxes]);
    carbon[rowIndex('2p')] = [2, 0, 0];
    expect(isRight(carbon, 6)).toBe(false);
    expect(slipOf(carbon, 6)).toBe('hund');
    expect(wrongRows(carbon, 6)).toEqual([rowIndex('2p')]);
  });

  it('3d before 4s is wrong, and the slip is the filling order', () => {
    const potassium = expectedFilling(19).map((boxes) => [...boxes]);
    potassium[rowIndex('4s')] = [0];
    potassium[rowIndex('3d')] = [1, 0, 0, 0, 0];
    expect(slipOf(potassium, 19)).toBe('rod');
  });

  it('one electron too many or too few is a slip of number', () => {
    for (const { z } of SVIGRUM_ITEMS) {
      const right = expectedFilling(z);
      for (let r = 0; r < ROWS.length; r++) {
        for (let b = 0; b < ROWS[r].boxes; b++) {
          // One tap changes the count by +1, +1 or −2: never to the same count.
          expect(slipOf(tap(right, r, b), z)).toBe('fjoldi');
        }
      }
    }
  });
});

describe('each slip’s sentence is true of the diagram it is said to', () => {
  const capacity = ROWS.map((r) => 2 * r.boxes);
  /** The filling order broken: a subshell holds electrons while one before it has room. */
  const outOfOrder = (filling: Filling) => {
    const counts = rowCounts(filling);
    return counts.some(
      (count, r) => count > 0 && counts.slice(0, r).some((c, k) => c < capacity[k])
    );
  };
  /** Hund’s rule broken: a pair in a subshell that still has an empty orbital. */
  const pairedEarly = (filling: Filling) =>
    filling.some((boxes) => boxes.includes(2) && boxes.includes(0));

  it.each(DRAWABLE.map((z) => [z]))('Z = %i, a thousand diagrams with the right count', (z) => {
    const next = random(1000 + z);
    for (let i = 0; i < 1000; i++) {
      const filling = scatter(z, next);
      const slip = slipOf(filling, z);
      expect(slip).not.toBe('fjoldi');
      expect(slip === 'rod').toBe(outOfOrder(filling));
      if (slip === 'hund') expect(pairedEarly(filling)).toBe(true);
      // In order and no early pair is the atom's diagram, and nothing else is.
      expect(slip === null).toBe(!outOfOrder(filling) && !pairedEarly(filling));
      expect(slip === null).toBe(isRight(filling, z));
    }
  });
});

describe('the six atoms', () => {
  it('can all be drawn, and none breaks the filling order', () => {
    for (const { z } of SVIGRUM_ITEMS) expect(DRAWABLE).toContain(z);
    expect(SVIGRUM_ITEMS.map((i) => i.symbol)).toEqual(['C', 'N', 'O', 'S', 'K', 'Fe']);
  });

  it('are written out as the configuration engine writes them', () => {
    expect(configText(6)).toBe('1s² 2s² 2p²');
    expect(configText(26)).toBe('1s² 2s² 2p⁶ 3s² 3p⁶ 4s² 3d⁶');
  });

  it('each note is true of the atom’s diagram', () => {
    // Kolefni: „rafeindirnar tvær í 2p fara hvor í sitt svigrúm“.
    expect(boxesOf(6, '2p')).toEqual([0, 1, 1]);
    // Nitur: „ein rafeind í hverju svigrúmi: undirhvolfið er hálffullt“.
    expect(boxesOf(7, '2p')).toEqual([1, 1, 1]);
    // Súrefni: „fleiri en svigrúmin, svo tvær þeirra parast“, and the dip Kanna showed.
    expect(boxesOf(8, '2p')).toEqual([1, 1, 2]);
    expect(firstEnergy('O').kJ).toBeLessThan(firstEnergy('N').kJ);
    // Brennisteinn: „eitt par í 3p og tvær óparaðar rafeindir“.
    expect(boxesOf(16, '3p')).toEqual([1, 1, 2]);
    expect(unpaired(expectedFilling(16))).toBe(2);
    // Kalíum: „síðasta rafeindin fer í 4s“, with 3d empty.
    expect(boxesOf(19, '4s')).toEqual([1]);
    expect(boxesOf(19, '3d')).toEqual([0, 0, 0, 0, 0]);
    expect(boxesOf(18, '4s')).toEqual([0]);
    // Járn: „4s fyllist á undan 3d … sú sjötta parast“.
    expect(boxesOf(26, '4s')).toEqual([2]);
    expect(boxesOf(26, '3d')).toEqual([1, 1, 1, 1, 2]);
  });
});

describe('what a first wrong try is told', () => {
  it('says how many electrons were placed, in the right number, and not how many to place', () => {
    for (const { z } of SVIGRUM_ITEMS) {
      const short = tap(expectedFilling(z), 0, 0); // 1s emptied: two short
      const text = slipText('fjoldi', short);
      expect(text).toContain(String(z - 2));
      expect(text).not.toMatch(new RegExp(`(^|\\D)${z}(\\D|$)`));
    }
    expect(slipText('fjoldi', tap(emptyFilling(), 0, 0))).toContain('er 1 rafeind.');
    expect(slipText('fjoldi', expectedFilling(5))).toContain('eru 5 rafeindir.');
    expect(slipText('fjoldi', expectedFilling(21))).toContain('er 21 rafeind.');
    expect(slipText('fjoldi', expectedFilling(11))).toContain('eru 11 rafeindir.');
  });

  it('states a rule and never the configuration or the subshell at fault', () => {
    for (const { z } of SVIGRUM_ITEMS) {
      const right = expectedFilling(z);
      for (const slip of ['rod', 'hund'] as const) {
        const text = slipText(slip, right);
        expect(text).not.toContain(configText(z));
        // Superscripts only ever come from a written configuration.
        expect(text).not.toMatch(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/);
        // The same sentence for every atom: nothing in it comes from this one.
        expect(text).toBe(slipText(slip, emptyFilling()));
      }
    }
  });

  it('names the three rules as the opening page does', () => {
    expect(SVIGRUM_INTRO.rules.map((r) => r.name)).toEqual([
      'Aufbau-reglan',
      'Einsetulögmál Paulis',
      'Regla Hunds',
    ]);
    expect(slipText('rod', emptyFilling())).toContain('Aufbau-reglan');
    expect(slipText('hund', emptyFilling())).toContain('Regla Hunds');
  });
});
