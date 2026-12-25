import { describe, expect, it } from 'vitest';

import {
  CELSIUS_OFFSET,
  reactionEnthalpy,
  reactionEntropy,
  type EnthalpyTerm,
} from '@shared/data/thermo';
import { parseStudentNumber } from '@shared/utils';

import { signed } from '../components/SjalfgengiViews';
import {
  CROWD_WORDS,
  ENERGY_IDS,
  ENERGY_WORDS,
  ICE_IDS,
  ICE_WORDS,
  PACK_WORDS,
  SORTED,
  outcomeOf,
} from '../data/sjalfgengi';
import {
  PROCESSES,
  balance,
  freeEnergy,
  surroundings,
  together,
  type ProcessId,
} from '../utils/entropy-account';
import { ARRANGEMENTS, PARTICLES, arrangementsOf, moved, withLeft } from '../utils/two-boxes';

/**
 * "Gerist það af sjálfu sér?": what its pages say against the book's numbers they are drawn from.
 */

const ALL = Object.values(PROCESSES);
const plain = (sentence: string) => sentence.replace(/[{}]/g, '');
/** A number as the page prints it, read back. */
const printed = (value: number, decimals: number) => {
  const read = parseStudentNumber(signed(value, decimals).replace('−', '-').replace('+', ''));
  if (read === null) throw new Error(`${signed(value, decimals)} does not read back`);
  return read;
};

/** `4Fe(s) + 3O₂(g)` as terms. */
const terms = (side: string): EnthalpyTerm[] =>
  side.split(' + ').map((term) => {
    const [, count, formula, phase] = term.trim().match(/^(\d*)(.+)\((s|l|g|aq)\)$/)!;
    return { formula, phase: phase as EnthalpyTerm['phase'], coefficient: Number(count || 1) };
  });

describe('the account of the system and its surroundings', () => {
  it('has ice melting above 0 °C, not below it, and balanced at it', () => {
    expect(ICE_IDS.map((id) => balance(PROCESSES[id]))).toEqual(['not', 'even', 'happens']);
    expect(together(PROCESSES['ice-even'])).toBeCloseTo(0, 10);
  });

  it('keeps the ice’s own change the same in the three rooms', () => {
    expect(new Set(ICE_IDS.map((id) => PROCESSES[id].system)).size).toBe(1);
  });

  it.each(ALL.map((process) => [process.id, process] as const))(
    '%s: ΔG is the whole account times −T',
    (_, process) => {
      expect(freeEnergy(process)).toBeCloseTo((-process.temperature * together(process)) / 1000, 9);
    }
  );

  it.each([
    ['coldpack', -4.14],
    ['rust', -1484.4],
    ['split', 474.2],
  ] as const)('%s lands on the ΔG° of the book’s own ΔGf° column', (id, book) => {
    expect(Math.abs(freeEnergy(PROCESSES[id]) - book)).toBeLessThan(0.3);
  });

  it.each(ALL.map((process) => [process.id, process] as const))(
    '%s: the printed lines add up to the printed sum',
    (_, process) => {
      const { system, heat, temperature } = process;
      expect(printed(system, 1) + printed(surroundings(process), 1)).toBeCloseTo(
        printed(together(process), 1),
        6
      );
      expect(printed((-temperature * system) / 1000, 2) + printed(heat, 2)).toBeCloseTo(
        printed(freeEnergy(process), 2),
        6
      );
    }
  );
});

describe('the words against the account', () => {
  const BY_ID = Object.fromEntries(SORTED.map((process) => [process.id, process]));

  it.each([
    ['ice', 'ice-warm'],
    ['rust', 'rust'],
    ['split', 'split'],
    ['coldpack', 'coldpack'],
  ] as const)('page 1 says of %s what the account says', (id, account) => {
    const process = PROCESSES[account as ProcessId];
    expect(BY_ID[id].happens).toBe(balance(process) === 'happens');
    expect(BY_ID[id].heat).toBe(process.heat > 0 ? 'in' : 'out');
  });

  it('has water freezing at +10 °C as the ice melting there, turned round', () => {
    expect(BY_ID.freeze.happens).toBe(!BY_ID.ice.happens);
    expect(BY_ID.freeze.heat).toBe('out');
  });

  it('gives heat out, takes it in and moves none, among the four that happen', () => {
    const happening = SORTED.filter((process) => process.happens);
    expect(happening).toHaveLength(4);
    expect(new Set(happening.map((process) => process.heat))).toEqual(
      new Set(['out', 'in', 'none'])
    );
    // And among the two that do not, so heat cannot be read as the rule from those either.
    expect(
      new Set(SORTED.filter((process) => !process.happens).map((process) => process.heat))
    ).toEqual(new Set(['out', 'in']));
    expect(new Set(SORTED.map(outcomeOf)).size).toBe(5);
  });

  it('labels each room with the temperature the account uses', () => {
    for (const id of ICE_IDS) {
      const celsius = parseStudentNumber(
        ICE_WORDS.temperature[id].replace(' °C', '').replace('−', '-').replace('+', '')
      );
      expect(celsius).toBeCloseTo(PROCESSES[id].temperature - CELSIUS_OFFSET, 9);
    }
  });

  it.each(ENERGY_IDS.filter((id) => !id.startsWith('ice')))(
    '%s: the equation on the page is the one the numbers come from',
    (id) => {
      const [left, right] = ENERGY_WORDS.equation[id].split(' → ').map(terms);
      expect(reactionEnthalpy(left, right)).toBeCloseTo(PROCESSES[id].heat, 9);
      expect(reactionEntropy(left, right)).toBeCloseTo(PROCESSES[id].system, 9);
    }
  );

  it('offers one cold-pack answer that the account bears out', () => {
    const { system } = PROCESSES.coldpack;
    const loss = -surroundings(PROCESSES.coldpack);
    const right = system < 0 ? 'less' : system < loss ? 'small' : 'more';
    expect(PACK_WORDS.outcome).toBe(right);
    expect(plain(PACK_WORDS.setup)).toContain('28,1 kJ');
    expect(plain(PACK_WORDS.setup)).toContain('94,1 J/K');
  });

  it('shows both signs of ΔG, so a sign can be found', () => {
    expect(new Set(ENERGY_IDS.map((id) => freeEnergy(PROCESSES[id]) < 0))).toEqual(
      new Set([true, false])
    );
  });
});

describe('four particles in two boxes', () => {
  it('has sixteen arrangements, each once', () => {
    expect(ARRANGEMENTS).toHaveLength(arrangementsOf(PARTICLES.length));
    expect(new Set(ARRANGEMENTS).size).toBe(16);
    expect([4, 3, 2, 1, 0].map((left) => withLeft(left).length)).toEqual([1, 4, 6, 4, 1]);
  });

  it('moves one particle and back again', () => {
    for (const arrangement of ARRANGEMENTS) {
      for (const particle of PARTICLES) {
        const next = moved(arrangement, particle);
        expect(ARRANGEMENTS).toContain(next);
        expect(Math.abs(next.length - arrangement.length)).toBe(1);
        expect(moved(next, particle)).toBe(arrangement);
      }
    }
  });

  it('prints the odds of every particle on one side', () => {
    expect(CROWD_WORDS.rows.map(({ odds }) => plain(odds))).toEqual([
      '1 af 16',
      '1 af 1024',
      '1 af 1,3 × 10³⁰',
    ]);
  });
});
