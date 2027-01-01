import { describe, expect, it } from 'vitest';

import {
  numbersRight,
  type NumberItem,
  type OrderItem,
  type PracticeItem,
} from '@shared/components';
import { isNuclearBalanced, nuclide } from '@shared/engine/nuclei';
import { checkItems, equationsOf } from '@shared/testing/items';

import { BINDIORKA_ITEMS } from '../data/bindiorka';
import { CURVE, MEASURED, TOP } from '../data/ferillinn';
import { KJARNAEIND_ITEMS, LETTERS } from '../data/kjarnaeind';
import { FISSION, FUSION, KLOFNUN_ITEMS } from '../data/klofnun';
import { ATOM_MASS, type NuclideId } from '../data/masses';
import { OFN_ITEMS } from '../data/ofn';
import { DT, LIGHT, ORKAN_ITEMS, RUTHERFORD, SPLITS, METHANE_HEAT } from '../data/orkan';
import { bindingEnergy, defect, energyOf, lost, perNucleon } from '../engine/orka';

const ALL: readonly PracticeItem[] = [
  ...BINDIORKA_ITEMS,
  ...KJARNAEIND_ITEMS,
  ...KLOFNUN_ITEMS,
  ...ORKAN_ITEMS,
  ...OFN_ITEMS,
];
const number = (id: string) => ALL.find((i) => i.id === id) as NumberItem;
const key = (id: string) => number(id).fields[0].answer;

checkItems(ALL);

describe('the engine', () => {
  it('gives the binding energies the IAEA lists', () => {
    // Per nucleon, in keV, from the same table's own column.
    const listed: Partial<Record<NuclideId, number>> = {
      'H-2': 1112.2831,
      'He-4': 7073.9156,
      'O-16': 7976.2072,
      'Fe-56': 8790.3563,
      'Ni-62': 8794.5555,
      'Zr-90': 8709.9699,
      'U-235': 7590.9151,
      'U-238': 7570.1262,
    };
    for (const [id, keV] of Object.entries(listed)) {
      const ratio = perNucleon(id as NuclideId) / (keV * 1.602177e-16);
      expect(Math.abs(ratio - 1), id).toBeLessThan(0.002);
    }
  });

  it('gives the same energy by masses of atoms as by binding energies', () => {
    const gain = bindingEnergy('He-4') - bindingEnergy('H-2') - bindingEnergy('H-3');
    expect(energyOf(lost(DT.before, DT.after)) / gain).toBeCloseTo(1, 3);
  });

  it('has a mass for every nucleus that is near its mass number', () => {
    for (const [id, mass] of Object.entries(ATOM_MASS)) {
      expect(Math.abs(mass - nuclide(id).a), id).toBeLessThan(0.12);
      if (nuclide(id).a > 1) expect(defect(id as NuclideId), id).toBeGreaterThan(0);
    }
  });
});

describe('the equations', () => {
  it('balance, those of the options too', () => {
    const own = [FISSION, FUSION, ...SPLITS, ...LIGHT, RUTHERFORD, DT].map((e) =>
      typeof e === 'string' ? e : e.equation
    );
    const asked = ALL.flatMap(equationsOf);
    for (const equation of [...own, ...asked]) {
      if (equation.includes('?')) continue;
      expect(isNuclearBalanced(equation), equation).toBe(true);
    }
    // Those with a gap, with the right answer put in it.
    const filled: [string, string][] = [
      ['fjoldi', '3 ¹₀n'],
      ['myndefni', '⁹⁷₃₉Y'],
      ['sol', '2 ¹₁p'],
    ];
    for (const [id, part] of filled) {
      const [gap] = equationsOf(ALL.find((i) => i.id === id)!);
      const whole = gap.replace(id === 'fjoldi' ? '? ¹₀n' : id === 'sol' ? '2 ?' : '?', part);
      expect(whole).not.toContain('?');
      expect(isNuclearBalanced(whole), whole).toBe(true);
    }
  });

  it('write the masses that are counted', () => {
    // What goes in and out of `lost` is what the equation names.
    for (const { equation, before, after } of [...SPLITS, ...LIGHT, RUTHERFORD, DT]) {
      const mass = (side: readonly string[]) =>
        side.reduce((sum, id) => sum + (id === 'n' ? 1 : nuclide(id).a), 0);
      expect(mass(before), equation).toBe(mass(after));
      // An equation names its particles one by one, save where a 2 or a 3 stands before one.
      const named = equation.split(/ \+ | → /).reduce((sum, part) => {
        const many = /^(\d) /.exec(part);
        return sum + (many ? Number(many[1]) : 1);
      }, 0);
      expect(before.length + after.length, equation).toBe(named);
    }
  });
});

describe('the curve', () => {
  it('has its top at nickel-62, and falls off on both sides', () => {
    const top = [...CURVE].sort((a, b) => perNucleon(b) - perNucleon(a))[0];
    expect(top).toBe('Ni-62');
    expect(TOP).toBe('Ni-62');
    expect(MEASURED.every((id) => CURVE.includes(id))).toBe(true);
    const masses = CURVE.map((id) => nuclide(id).a);
    expect([...masses].sort((a, b) => a - b)).toEqual(masses);
  });

  it('answers the items that read from it', () => {
    const highest = [...LETTERS].sort((a, b) => perNucleon(b.id) - perNucleon(a.id))[0];
    const ferill = KJARNAEIND_ITEMS.find(({ id }) => id === 'ferill')!;
    expect(ferill.kind === 'choice' && ferill.options.find((o) => o.correct)?.id).toBe(
      highest.letter
    );
    const rod = KJARNAEIND_ITEMS.find(({ id }) => id === 'rod') as OrderItem;
    const energies = rod.order.map((id) => perNucleon(id as NuclideId));
    expect([...energies].sort((a, b) => a - b)).toEqual(energies);
    expect([...rod.things].sort()).toEqual([...rod.order].sort());
    // As the verdict prints them.
    expect(rod.worked.match(/\d,\d\d/g)).toEqual(
      energies.map((energy) => (energy * 1e12).toFixed(2).replace('.', ','))
    );
  });

  it('is high enough where fusion and fission are said to give energy', () => {
    // Sulfur-32 from two of oxygen-16; middling nuclei from plutonium; phosphorus from nickel.
    expect(perNucleon('S-32')).toBeGreaterThan(perNucleon('O-16'));
    expect(perNucleon('P-31')).toBeLessThan(perNucleon('Ni-62'));
    expect(perNucleon('Ag-107')).toBeLessThan(perNucleon('Fe-56'));
    expect(perNucleon('Sn-120')).toBeGreaterThan(perNucleon('U-238'));
    // Thorium and zirconium as they stand in the item that compares them.
    expect(bindingEnergy('Th-232') / 2.83e-10).toBeCloseTo(1, 2);
    expect(bindingEnergy('Zr-90') / 1.26e-10).toBeCloseTo(1, 2);
    expect(bindingEnergy('Si-28') / 3.79e-11).toBeCloseTo(1, 2);
    expect(bindingEnergy('Mg-24') / 3.18e-11).toBeCloseTo(1, 2);
    expect(defect('O-16') / 0.13701).toBeCloseTo(1, 3);
    expect(defect('Ne-20') / 0.17246).toBeCloseTo(1, 3);
  });
});

/** A worked answer from the numbers in its own question, without the engine. */
describe('the keys', () => {
  const like = (id: string, value: number, share = 0.002) =>
    expect(Math.abs(key(id) / value - 1), id).toBeLessThan(share);
  const J = 1.6605e-27 * 2.998e8 ** 2;

  it('are what the numbers in the questions give', () => {
    like('lausar', 4 * 1.007276 + 5 * 1.008665, 1e-6);
    like('kjarnamassi', 18.998403 - 9 * 0.000549, 1e-6);
    like('ryrd', 7 * (1.007276 + 1.008665) - (14.003074 - 7 * 0.000549), 1e-4);
    like('orka', 0.13701 * J);
    like('mol', (3.18e-11 * 6.022e23) / 1000);
    like('brennisteinn', (16 * (1.007276 + 1.008665) - (31.972071 - 16 * 0.000549)) * J);
    like('kisill', 3.79e-11 / 28);
    like('neon', (0.17246 * J) / 20);
    like('massi', 235.0439 + 1.0087 - 89.9077 - 143.9389 - 2 * 1.0087, 0.001);
    like('lithium', (6.015123 + 1.008665 - 3.016049 - 4.002603) * J);
    like('gramm', ((1 / 235) * 6.022e23 * 2.8e-11) / 1000);
    like('metan', ((7.2e7 / 891) * 16.04) / 1000);
    like('solarhringur', ((3e9 * 86400) / 2.998e8 ** 2) * 1000);
    like('sesium', (30.1 * Math.log(1000)) / Math.log(2));
    expect(key('fjoldi')).toBe(3);
  });

  it('agree with one another from question to question', () => {
    // The energy of a gram of uranium goes on into the item about methane.
    expect(key('gramm') / 7.2e7).toBeCloseTo(1, 1);
    expect(Math.round(METHANE_HEAT)).toBe(891);
    // Ten times as much from one fission as from one fusion, and less from a gram.
    const fission = energyOf(lost(SPLITS[0].before, SPLITS[0].after));
    const fusion = energyOf(lost(DT.before, DT.after));
    expect(fission / fusion).toBeGreaterThan(9.5);
    expect(fission / fusion).toBeLessThan(10.5);
    expect(fusion / 5).toBeGreaterThan(fission / 236);
    expect(lost(RUTHERFORD.before, RUTHERFORD.after)).toBeLessThan(0);
  });
});

describe('a typed answer', () => {
  it('is told which slip gives it', () => {
    const J = 1.6605e-27 * 2.998e8 ** 2;
    const told: [string, number, string][] = [
      ['lausar', 9.07104, 'fimm og nifteindirnar fjórar'],
      ['lausar', 13.1071, 'fjöldi allra kjarnaeinda'],
      ['lausar', 9, 'massatalan'],
      ['kjarnamassi', 18.998403, 'massi atómsins'],
      ['kjarnamassi', 18.987972, '19 rafeinda'],
      ['kjarnamassi', 18.997854, 'ein rafeind'],
      ['kjarnamassi', 19.003344, 'ekki verið þyngri'],
      ['ryrd', 0.108513, 'með rafeindunum sjö'],
      ['ryrd', 0.10467, 'leggja massa þeirra við'],
      ['ryrd', -0.112356, 'jákvæð tala'],
      ['orka', 0.13701 * 1.6605e-27 * 2.998e8, 'c í öðru veldi'],
      ['orka', 0.13701 * 2.998e8 ** 2, 'enn í amu'],
      ['orka', 0.13701 * 1.6605e-27, 'massinn í kg'],
      ['orka', (0.13701 * J) / 16, 'allan kjarnann'],
      ['mol', 1.915e13, 'í J'],
      ['mol', 1.915e16, 'fleiri eða færri'],
      ['mol', 7.98e8, 'deilt með 24'],
      ['brennisteinn', 0.282985 * J, 'með rafeindunum 16'],
      ['kisill', 3.79e-11 / 14, 'deilt með 14'],
      ['kisill', 3.79e-11, 'alls kjarnans'],
      ['kisill', 3.79e-11 * 28, 'margfaldað með'],
      ['neon', 0.17246 * J, 'alls kjarnans'],
      ['neon', (0.17246 * J) / 10, 'deilt með 10'],
      ['fjoldi', 2, 'vinstra megin'],
      ['massi', 1.1973, 'tvær koma út'],
      ['massi', 2.206, 'tvær koma út'],
      ['massi', -0.1886, 'jákvæður'],
      ['massi', -0.8201, 'jákvæður'],
      ['lithium', 0.005136 * 2.998e8 ** 2, 'enn í amu'],
      ['lithium', -7.67e-13, 'orka losnar'],
      ['gramm', 7.175e10, 'í J'],
      ['gramm', 1.686e10, 'úr heilu móli'],
      ['gramm', 3.963e12, 'margfaldað með mólmassanum'],
      ['metan', 1297600, 'í g'],
      ['metan', 80899, 'fjöldi móla'],
      ['metan', 5043.6, 'deilt með mólmassanum'],
      ['solarhringur', 0.002884, 'í kg'],
      ['solarhringur', 3.338e-5, 'einni sekúndu'],
      ['solarhringur', 864592, 'c í öðru veldi'],
      ['sesium', 100, '10 %'],
      ['sesium', 60.14, 'jafnmikið sundrist'],
      ['sesium', 0.0434, 'hafa sundrast'],
    ];
    for (const [id, typed, words] of told) {
      expect(numbersRight(number(id), [typed]), `${id}: ${typed}`).toBe(false);
      expect(number(id).slip([typed]), `${id}: ${typed}`).toContain(words);
    }
  });

  it('is right after ordinary rounding on the way', () => {
    const rounded: [string, number][] = [
      ['lausar', 9.0724],
      ['kjarnamassi', 18.9935],
      ['ryrd', 0.112],
      ['orka', 2.04e-11],
      ['orka', 2.05e-11],
      ['mol', 1.92e10],
      ['brennisteinn', 4.35e-11],
      ['brennisteinn', 4.36e-11],
      ['kisill', 1.35e-12],
      ['neon', 1.29e-12],
      ['massi', 0.189],
      ['lithium', 7.7e-13],
      ['gramm', 7.2e7],
      ['gramm', 7.1e7],
      ['metan', 1300],
      ['solarhringur', 2.9],
      ['sesium', 300],
      ['sesium', 301],
    ];
    for (const [id, typed] of rounded) {
      expect(numbersRight(number(id), [typed]), `${id}: ${typed}`).toBe(true);
    }
  });
});
