import { describe, expect, it } from 'vitest';

import { ETHANOL_PAIR, ETHER_PAIR, PAIR_ITEMS, SLIP_TEXT, WATER_PAIR } from '../data/vetnistengi';
import {
  type Answer,
  type Molecule,
  type Pair,
  type Slip,
  asBond,
  assertWhole,
  atomOf,
  hydrogenBonds,
  isGiver,
  isRight,
  isTaker,
  lonePairs,
  nearestBond,
  sideOf,
  slipOf,
  tap,
} from '../engine/vetnistengi';

/**
 * Where a hydrogen bond can act is worked out from the drawn atoms and bonds, never stored: a
 * giver is an H bound to N, O or F, a taker an N, O or F with a lone pair, and the two must be
 * in different molecules. These tests hold the rule over every pair of atoms of every item, so
 * no marking a student can make is left without a verdict and a reason.
 */
const item = (id: string) => {
  const found = PAIR_ITEMS.find((i) => i.id === id);
  if (!found) throw new Error(`no item ${id}`);
  return found;
};
const atoms = (pair: Pair) => pair.molecules.flatMap((m) => m.atoms);
const key = ([h, t]: readonly [string, string]) => `${h}>${t}`;

describe('the molecules drawn', () => {
  it('are eight pairs, each with its own id and title', () => {
    expect(PAIR_ITEMS.map((i) => i.id)).toEqual([
      'vatn-vatn',
      'hf-hf',
      'metan-vatn',
      'ammoniak-ammoniak',
      'metanol-vatn',
      'eter-eter',
      'eter-vatn',
      'ammoniak-vatn',
    ]);
    expect(new Set(PAIR_ITEMS.map((i) => i.title)).size).toBe(PAIR_ITEMS.length);
  });

  it('are whole: every atom has the bonds its element makes', () => {
    for (const pair of [...PAIR_ITEMS.map((i) => i.pair), ETHANOL_PAIR]) {
      for (const molecule of pair.molecules) expect(() => assertWhole(molecule)).not.toThrow();
      const ids = atoms(pair).map((a) => a.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('put no two atoms in one cell, and keep the two molecules apart', () => {
    for (const { id, pair } of PAIR_ITEMS) {
      const all = atoms(pair);
      for (const a of all)
        for (const b of all) {
          if (a === b) continue;
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          const bound = sideOf(pair, a.id) === sideOf(pair, b.id);
          // A cell is 44 px of a 58 px step: atoms a step apart do not touch.
          expect(d, `${id}: ${a.id} and ${b.id}`).toBeGreaterThanOrEqual((bound ? 1 : 1.3) - 1e-9);
        }
    }
  });

  it('fit a 360 px phone: 312 px inside the page and the card', () => {
    for (const { id, pair } of PAIR_ITEMS) {
      const xs = atoms(pair).map((a) => a.x);
      const width = Math.round((Math.max(...xs) - Math.min(...xs)) * 58) + 44;
      expect(width, id).toBeLessThanOrEqual(312);
    }
  });

  it('count the lone pairs left on each atom', () => {
    const pairsOn = (id: string, atom: string) => {
      const { pair } = item(id);
      return lonePairs(pair.molecules[sideOf(pair, atom)!], atomOf(pair, atom));
    };
    expect(pairsOn('vatn-vatn', 'a-o')).toBe(2);
    expect(pairsOn('ammoniak-ammoniak', 'a-n')).toBe(1);
    expect(pairsOn('hf-hf', 'a-f')).toBe(3);
    expect(pairsOn('metan-vatn', 'a-c')).toBe(0);
    expect(pairsOn('eter-eter', 'a-o')).toBe(2);
    expect(pairsOn('eter-eter', 'a-c1')).toBe(0);
    expect(pairsOn('vatn-vatn', 'a-h1')).toBe(0);
  });

  it('refuse a drawing that is not a molecule', () => {
    const water: Molecule = {
      name: 'vatn',
      formula: 'H₂O',
      atoms: [
        { id: 'o', element: 'O', hydrogens: 0, x: 0, y: 0 },
        { id: 'h1', element: 'H', hydrogens: 0, x: 1, y: 0 },
        { id: 'h2', element: 'H', hydrogens: 0, x: 0, y: 1 },
      ],
      bonds: [
        ['o', 'h1'],
        ['o', 'h2'],
      ],
    };
    expect(() => assertWhole(water)).not.toThrow();
    // A hydrogen missing: oxygen would be read as having three lone pairs.
    expect(() =>
      assertWhole({ ...water, atoms: water.atoms.slice(0, 2), bonds: [['o', 'h1']] })
    ).toThrow(/o has 1 bonds/);
    expect(() => assertWhole({ ...water, bonds: [...water.bonds, ['o', 'h3']] })).toThrow(
      /bond to no atom/
    );
    expect(() => assertWhole({ ...water, atoms: [...water.atoms, { ...water.atoms[1] }] })).toThrow(
      /an id twice/
    );
    // OH written in one cell would hide the hydrogen that gives the bond.
    expect(() =>
      assertWhole({
        ...water,
        atoms: [{ ...water.atoms[0], hydrogens: 1 }, water.atoms[1]],
        bonds: [['o', 'h1']],
      })
    ).toThrow(/only carbon carries hydrogens/);
  });
});

describe('where a hydrogen bond can act', () => {
  it('is every H on N, O or F against every N, O or F with a lone pair in the other molecule', () => {
    const bonds = (id: string) => hydrogenBonds(item(id).pair).map(key).sort();
    expect(bonds('vatn-vatn')).toEqual(['a-h1>b-o', 'a-h2>b-o', 'b-h1>a-o', 'b-h2>a-o']);
    expect(bonds('hf-hf')).toEqual(['a-h>b-f', 'b-h>a-f']);
    expect(bonds('metan-vatn')).toEqual([]);
    expect(bonds('ammoniak-ammoniak')).toHaveLength(6);
    expect(bonds('metanol-vatn')).toEqual(['a-h>b-o', 'b-h1>a-o', 'b-h2>a-o']);
    expect(bonds('eter-eter')).toEqual([]);
    expect(bonds('eter-vatn')).toEqual(['b-h1>a-o', 'b-h2>a-o']);
    expect(bonds('ammoniak-vatn')).toEqual([
      'a-h1>b-o',
      'a-h2>b-o',
      'a-h3>b-o',
      'b-h1>a-n',
      'b-h2>a-n',
    ]);
  });

  it('never joins two atoms of one molecule, and always a giver to a taker', () => {
    for (const { id, pair } of PAIR_ITEMS)
      for (const [h, t] of hydrogenBonds(pair)) {
        const hSide = sideOf(pair, h)!;
        const tSide = sideOf(pair, t)!;
        expect(hSide, id).not.toBe(tSide);
        expect(isGiver(pair.molecules[hSide], atomOf(pair, h)), id).toBe(true);
        expect(isTaker(pair.molecules[tSide], atomOf(pair, t)), id).toBe(true);
      }
  });

  it('draws the bond between the two atoms that stand nearest, 1,3 cells apart', () => {
    for (const { id, pair } of PAIR_ITEMS) {
      const all = hydrogenBonds(pair);
      const nearest = nearestBond(pair);
      if (all.length === 0) {
        expect(nearest, id).toBeNull();
        continue;
      }
      const length = ([h, t]: readonly [string, string]) =>
        Math.hypot(atomOf(pair, h).x - atomOf(pair, t).x, atomOf(pair, h).y - atomOf(pair, t).y);
      expect(all.map(key), id).toContain(key(nearest!));
      expect(length(nearest!), id).toBeCloseTo(Math.min(...all.map(length)), 10);
      expect(length(nearest!), id).toBeCloseTo(1.3, 10);
    }
  });

  it('gives Kanna its two drawings: ethanol bonds with itself, dimethyl ether does not', () => {
    expect(hydrogenBonds(ETHANOL_PAIR).map(key).sort()).toEqual(['a-h>b-o', 'b-h>a-o']);
    expect(nearestBond(ETHANOL_PAIR)).not.toBeNull();
    expect(nearestBond(ETHER_PAIR)).toBeNull();
    expect(nearestBond(WATER_PAIR)).not.toBeNull();
  });
});

describe('an answer', () => {
  it('is right in either order of marking, and „ekkert“ only where no bond forms', () => {
    for (const { id, pair } of PAIR_ITEMS) {
      const all = hydrogenBonds(pair);
      expect(isRight(pair, 'ekkert'), id).toBe(all.length === 0);
      for (const [h, t] of all) {
        expect(isRight(pair, [h, t]), id).toBe(true);
        expect(isRight(pair, [t, h]), id).toBe(true);
        expect(asBond(pair, [t, h]), id).toEqual([h, t]);
      }
      expect(asBond(pair, 'ekkert'), id).toBeNull();
    }
  });

  it('gets a verdict and a reason for every two atoms a student can mark', () => {
    const seen = new Set<Slip>();
    for (const { id, pair } of PAIR_ITEMS) {
      const all = atoms(pair).map((a) => a.id);
      const right = new Set(hydrogenBonds(pair).flatMap(([h, t]) => [`${h}|${t}`, `${t}|${h}`]));
      for (const a of all)
        for (const b of all) {
          if (a === b) continue;
          const answer: Answer = [a, b];
          const slip = slipOf(pair, answer);
          expect(isRight(pair, answer), `${id}: ${a}, ${b}`).toBe(right.has(`${a}|${b}`));
          // A reason exactly where the answer is wrong, and the same one in either order.
          expect(slip === null, `${id}: ${a}, ${b}`).toBe(isRight(pair, answer));
          expect(slipOf(pair, [b, a]), `${id}: ${a}, ${b}`).toBe(slip);
          if (slip) {
            seen.add(slip);
            expect(SLIP_TEXT[slip], slip).toBeTruthy();
          }
        }
      const none = slipOf(pair, 'ekkert');
      expect(none, id).toBe(hydrogenBonds(pair).length === 0 ? null : 'getur-myndast');
      if (none) seen.add(none);
    }
    // Every reason the screen can give is reached by some marking in the eight pairs.
    expect([...seen].sort()).toEqual(Object.keys(SLIP_TEXT).sort());
  });

  it('names the slip a teacher would', () => {
    const slip = (id: string, a: string, b: string) => slipOf(item(id).pair, [a, b]);
    // The O–H bond inside one water molecule: the commonest mistake.
    expect(slip('vatn-vatn', 'a-o', 'a-h1')).toBe('samgilt-tengi');
    expect(slip('vatn-vatn', 'a-h1', 'a-h2')).toBe('sama-sameind');
    expect(slip('vatn-vatn', 'a-h1', 'b-h1')).toBe('tvo-vetni');
    expect(slip('vatn-vatn', 'a-o', 'b-o')).toBe('ekkert-vetni');
    // A hydrogen of methane against water's oxygen: any hydrogen will not do.
    expect(slip('metan-vatn', 'a-h3', 'b-o')).toBe('vetni-a-kolefni');
    // Water's hydrogen against methane's carbon: carbon has no lone pair.
    expect(slip('metan-vatn', 'b-h1', 'a-c')).toBe('ekkert-rafeindapar');
    // CH₃ marked against the other molecule's oxygen: its hydrogens sit on carbon.
    expect(slip('eter-eter', 'a-c1', 'b-o')).toBe('vetni-a-kolefni');
    expect(slip('eter-eter', 'a-o', 'b-o')).toBe('ekkert-vetni');
    expect(slip('eter-eter', 'a-c1', 'b-c1')).toBe('ekkert-vetni');
    // A giving hydrogen against a hydrogen-carrying carbon.
    expect(slip('metanol-vatn', 'b-h1', 'a-c')).toBe('ekkert-rafeindapar');
    expect(slipOf(item('hf-hf').pair, 'ekkert')).toBe('getur-myndast');
  });

  it('throws for an atom that is in neither molecule', () => {
    expect(() => slipOf(item('hf-hf').pair, ['a-h', 'x'])).toThrow();
  });
});

describe('a first wrong verdict', () => {
  it('says what is wrong with the marking and never where the bond is', () => {
    for (const [slip, text] of Object.entries(SLIP_TEXT)) {
      // No sentence points at a molecule by its number or name, or at a place in the drawing.
      expect(text, slip).not.toMatch(/Sameind [12]|vinstri|hægri|efri|neðri|strikalín/i);
      expect(text, slip).not.toMatch(/\b(H₂O|NH₃|HF|CH₄|CH₃OH|vatn|ammóníak|metan)/);
    }
  });
});

describe('the reason given with the last verdict', () => {
  const directions = (pair: Pair) =>
    new Set(hydrogenBonds(pair).map(([h]) => sideOf(pair, h))).size;

  it('says that none forms exactly where none does', () => {
    for (const { id, pair, why } of PAIR_ITEMS) {
      if (hydrogenBonds(pair).length === 0) expect(why, id).toMatch(/hvorki|myndast ekkert/);
      else expect(why, id).not.toMatch(/hvorki|myndast ekkert/);
    }
  });

  it('says which way the bond can lie between two different molecules', () => {
    expect(directions(item('metanol-vatn').pair)).toBe(2);
    expect(item('metanol-vatn').why).toMatch(/á hvorn veginn sem er/);
    expect(directions(item('ammoniak-vatn').pair)).toBe(2);
    expect(item('ammoniak-vatn').why).toMatch(/ eða /);
    expect(directions(item('eter-vatn').pair)).toBe(1);
    expect(item('eter-vatn').why).toMatch(/aðeins legið á þennan veg/);
  });

  it('names the atom the hydrogen is bound to', () => {
    const bound = { 'vatn-vatn': 'O', 'hf-hf': 'F', 'ammoniak-ammoniak': 'N' } as const;
    for (const [id, element] of Object.entries(bound))
      expect(item(id).why, id).toMatch(new RegExp(`bundið við ${element}\\b`));
  });
});

describe('marking atoms', () => {
  it('marks, unmarks on a second tap, and keeps the last two', () => {
    expect(tap([], 'a')).toEqual(['a']);
    expect(tap(['a'], 'b')).toEqual(['a', 'b']);
    expect(tap(['a', 'b'], 'a')).toEqual(['b']);
    expect(tap(['a', 'b'], 'c')).toEqual(['b', 'c']);
    expect(tap(['a'], 'a')).toEqual([]);
  });
});
