import { describe, expect, it } from 'vitest';

import { ELECTRODE_POTENTIALS, type Couple } from '@shared/data/electrode-potentials';
import { constantOf, ecell, isBalanced, nernst } from '@shared/engine/cell';
import { coupleText, E, givenE } from '@shared/engine/potentials';

import { METALS, styrkskerReads, voltageAfter } from '../data/stodvast';
import {
  cellOf,
  ecell2,
  HALF,
  kerritun,
  kerritunRight,
  kerritunSlip,
  nOf,
  speciesOf,
  writeOut,
  type HalfId,
  type TwoHalves,
} from '../engine/ker';

const pair = (anode: HalfId, cathode: HalfId): TwoHalves => ({ anode, cathode });
/** Every cell whose voltage a task or a picture prints. */
const PRINTED = [
  pair('Zn', 'Cu'),
  pair('Cu', 'Ag'),
  pair('Zn', 'Ag'),
  pair('Fe', 'Sn'),
  pair('Zn', 'Fe3'),
  pair('Sn', 'Ag'),
  pair('H2', 'Cu'),
  pair('Mg', 'Cu'),
  pair('Ni', 'Ag'),
  pair('Al', 'Ag'),
  pair('Al', 'Cu'),
  pair('Zn', 'Ni'),
  pair('Ni', 'Sn'),
];

describe('the two decimals the student works from', () => {
  it('give the voltage the four decimals give, in every cell that is printed', () => {
    for (const halves of PRINTED) {
      const four = ecell(cellOf(halves));
      expect(Math.abs(ecell2(halves) - four), JSON.stringify(halves)).toBeLessThanOrEqual(0.0051);
      expect(ecell2(halves)).toBeGreaterThan(0);
    }
  });

  it('are written with the couple, oxari first', () => {
    expect(coupleText('H+/H2')).toBe('H⁺/H₂');
    expect(coupleText('Br2/Br-')).toBe('Br₂/Br⁻');
    expect(coupleText('NO3-/NO')).toBe('NO₃⁻/NO');
    expect(coupleText('O2/OH-')).toBe('O₂/OH⁻');
    expect(givenE('Fe2+/Fe', 'Sn2+/Sn')).toBe(
      'E° er {−0,45 V} fyrir {Fe²⁺/Fe} og {−0,14 V} fyrir {Sn²⁺/Sn}.'
    );
  });

  it('come from half-reactions that are balanced', () => {
    for (const { couple } of Object.values(HALF)) {
      expect(isBalanced(ELECTRODE_POTENTIALS[couple as Couple].halfReaction)).toBe(true);
    }
  });
});

describe('kerritun', () => {
  const line = (halves: TwoHalves) => writeOut(kerritun(halves));

  it('goes from the anóða to the katóða with every phase apart', () => {
    expect(line(pair('Zn', 'Cu'))).toBe('Zn | Zn²⁺ || Cu²⁺ | Cu');
    expect(line(pair('H2', 'Cu'))).toBe('Pt | H₂ | H⁺ || Cu²⁺ | Cu');
    expect(line(pair('Zn', 'H2'))).toBe('Zn | Zn²⁺ || H⁺ | H₂ | Pt');
    expect(line(pair('Cu', 'Fe3'))).toBe('Cu | Cu²⁺ || Fe³⁺, Fe²⁺ | Pt');
  });

  it('takes the two ions of one solution in either order, and nothing else out of order', () => {
    const halves = pair('Cu', 'Fe3');
    expect(kerritunRight(halves, ['Cu', '|', 'Cu²⁺', '||', 'Fe²⁺', ',', 'Fe³⁺', '|', 'Pt'])).toBe(
      true
    );
    for (const id of Object.keys(HALF) as HalfId[]) {
      if (id === 'Zn') continue;
      const cell = ecell2(pair('Zn', id)) > 0 ? pair('Zn', id) : pair(id, 'Zn');
      const right = kerritun(cell);
      expect(kerritunRight(cell, right)).toBe(true);
      // Two pieces swapped, or one left out, is another line.
      right.forEach((piece, i) => {
        expect(
          kerritunRight(
            cell,
            right.filter((_, at) => at !== i)
          ),
          `${writeOut(right)} − ${piece}`
        ).toBe(false);
      });
    }
  });

  it('says what is wrong with a line, and never prints the line', () => {
    const says = (halves: TwoHalves, pieces: string) => kerritunSlip(halves, pieces.split(' '));
    const zn = pair('Zn', 'Cu');
    expect(says(zn, 'Cu | Cu²⁺ || Zn²⁺ | Zn')).toContain('röðin er öfug');
    expect(says(zn, 'Zn | Zn²⁺ | Cu²⁺ | Cu')).toContain('Saltbrúin');
    expect(says(zn, 'Zn || Zn²⁺ || Cu²⁺ | Cu')).toContain('Aðeins ein saltbrú');
    expect(says(zn, 'Zn²⁺ | Zn || Cu | Cu²⁺')).toContain('standa yst');
    expect(says(zn, 'Zn | Zn²⁺ || Cu²⁺ | Pt')).toContain('vantar');
    expect(says(zn, 'Zn | Zn²⁺ || Cu²⁺ | Cu | Pt')).toContain('þriðja raftroðið');
    expect(says(zn, 'Zn , Zn²⁺ || Cu²⁺ | Cu')).toContain('í sama fasa');
    expect(says(zn, 'Zn Zn²⁺ || Cu²⁺ | Cu')).toContain('eitt tákn');
    const fe = pair('Cu', 'Fe3');
    expect(says(fe, 'Cu | Cu²⁺ || Fe³⁺ | Fe²⁺ | Pt')).toContain('sömu lausn');
    expect(says(fe, 'Cu | Cu²⁺ || Fe³⁺ , Fe²⁺')).toContain('fasta efni');
    for (const halves of [zn, fe, pair('H2', 'Cu'), pair('Zn', 'H2')]) {
      const right = line(halves);
      expect(kerritunSlip(halves, [...kerritun(halves)].reverse())).not.toContain(right);
      expect(speciesOf(halves).length).toBeGreaterThan(3);
    }
  });
});

describe('a cell that runs down', () => {
  it('keeps its voltage until almost all of the Cu²⁺ is gone', () => {
    expect(voltageAfter(0)).toBeCloseTo(1.1, 6);
    expect(voltageAfter(0.5)).toBeCloseTo(1.09, 2);
    expect(voltageAfter(0.99)).toBeGreaterThan(1);
  });

  it('reads zero when Q is K', () => {
    const halves = pair('Zn', 'Cu');
    const k = constantOf(ecell2(halves), nOf(halves));
    expect(nernst(ecell2(halves), nOf(halves), k)).toBeCloseTo(0, 9);
    expect(Math.round(Math.log10(k))).toBe(37);
  });

  it('gains the same with each tenfold dilution, twice as much for one electron as for two', () => {
    for (const { id, n } of METALS) {
      expect(nOf(pair('Zn', id)) >= n).toBe(true);
      const step = styrkskerReads(id, 0.1);
      expect(styrkskerReads(id, 1)).toBeCloseTo(0, 9);
      expect(styrkskerReads(id, 0.01)).toBeCloseTo(2 * step, 9);
      expect(styrkskerReads(id, 0.001)).toBeCloseTo(3 * step, 9);
    }
    expect(styrkskerReads('Ag', 0.1)).toBeCloseTo(2 * styrkskerReads('Cu', 0.1), 9);
  });
});

describe('E°', () => {
  it('is the book’s value to two decimals', () => {
    expect(E('Fe2+/Fe')).toBe(-0.45);
    expect(E('Sn2+/Sn')).toBe(-0.14);
    expect(E('H+/H2')).toBe(0);
  });
});
