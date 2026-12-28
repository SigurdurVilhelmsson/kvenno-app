import { describe, expect, it } from 'vitest';

import { elementAt, elementOf, PERIODIC_TABLE } from '@shared/data/periodic-table';
import { UNSETTLED } from '@shared/engine/electrons';

import { BLOKKIR_ITEMS, EXAMPLE_Z, EXCEPTION_Z } from '../data/blokkir';
import { GILDI_ITEMS } from '../data/gildi';
import { periodicPuzzles } from '../data/periodic-configs';
import {
  blockSeen,
  fitting,
  isException,
  isWrittenRight,
  ownSubshell,
  pathBlocks,
  pathTo,
  patternSlip,
  pickedSlip,
  readWritten,
  regularForm,
  shortForm,
  unreadableWritten,
  writtenSlip,
} from '../engine/blokkir';

/**
 * What Blokkir lotukerfisins works out: the short forms, the way to them over the table, which
 * elements fit a pattern, and what a wrong answer is told. The configurations themselves are held
 * by `packages/shared/engine/__tests__/electrons.test.ts`.
 */

const z = (symbol: string) => elementOf(symbol).z;
const single = BLOKKIR_ITEMS.flatMap((item) => (item.kind === 'pattern' ? [] : [item]));
const written = BLOKKIR_ITEMS.flatMap((item) => (item.kind === 'write' ? [item.z] : []));

describe('the ten items', () => {
  it('ask for the ten that the section was designed around, exceptions last', () => {
    expect(
      BLOKKIR_ITEMS.map((i) => (i.kind === 'pattern' ? i.text : elementAt(i.z).symbol))
    ).toEqual(['Zr', 'Nd', 'Tl', 'Sb', 'W', 'Dy', 'ns² np⁴', 'ns² (n − 1)d²', 'Mo', 'Au']);
    expect(single.map((i) => isException(i.z))).toEqual([
      ...Array.from({ length: 6 }, () => false),
      true,
      true,
    ]);
  });

  it('ask for no element whose configuration the books disagree on or nobody has measured', () => {
    for (const { z: at } of single) expect(UNSETTLED.has(at)).toBe(false);
  });

  it('ask for none of the worked examples, and for no element the other sections use', () => {
    const others = [
      EXAMPLE_Z,
      EXCEPTION_Z,
      ...periodicPuzzles.map((p) => p.atomicNumber),
      ...GILDI_ITEMS.map((i) => i.z),
    ];
    for (const { z: at } of single) expect(others).not.toContain(at);
  });

  it('go past strontíum, where the levels stop', () => {
    for (const { z: at } of single) expect(at).toBeGreaterThan(38);
  });

  it('have a short form with one electron for each square of the way', () => {
    for (const { z: at } of single) {
      expect(pathTo(at)).toHaveLength(at - z(shortForm(at).slice(1, 3)));
      expect(pathBlocks(at).reduce((sum, b) => sum + b.squares, 0)).toBe(pathTo(at).length);
    }
  });
});

describe('the way over the table', () => {
  it('ends in the subshell that the rule fills last', () => {
    for (const { z: at } of PERIODIC_TABLE) {
      expect(regularForm(at)).toContain(ownSubshell(at));
    }
  });
});

describe('blockSeen', () => {
  it('gives a block its width once its first and last squares are found, in any periods', () => {
    const seen = (...symbols: string[]) => blockSeen(new Set(symbols.map(z)), 'd');
    expect(seen('H', 'B')).toBe('no');
    expect(seen('Fe')).toBe('some');
    expect(seen('Sc', 'Cd')).toBe('width');
    expect(blockSeen(new Set([1]), 's')).toBe('some');
    expect(blockSeen(new Set([1, 2]), 's')).toBe('width');
    expect(blockSeen(new Set([z('La'), z('No')]), 'f')).toBe('width');
  });
});

describe('a written short form', () => {
  it('is right with the noble gas picked or typed, in any order of the subshells', () => {
    for (const at of written) {
      const [core, ...rest] = shortForm(at).split(' ');
      const gas = core.slice(1, -1);
      expect(isWrittenRight(readWritten(rest.join(' '), gas), at)).toBe(true);
      expect(isWrittenRight(readWritten([...rest].reverse().join(' '), gas), at)).toBe(true);
      expect(isWrittenRight(readWritten(shortForm(at), null), at)).toBe(true);
    }
    expect(isWrittenRight(readWritten('[kr]5s24d2', null), z('Zr'))).toBe(true);
  });

  it('is wrong with another noble gas, whatever follows it', () => {
    for (const at of written) {
      const rest = shortForm(at).split(' ').slice(1).join(' ');
      expect(isWrittenRight(readWritten(rest, 'Ne'), at)).toBe(false);
      expect(isWrittenRight(readWritten(`[He] ${rest}`, null), at)).toBe(false);
    }
  });

  it('is asked for again when it cannot be read or has no noble gas', () => {
    expect(unreadableWritten(readWritten('tveir', 'Xe'))).toContain('ekki hægt að lesa sem');
    expect(unreadableWritten(readWritten('6s2 4f4', null))).toContain('Veldu eðalgasið');
    expect(unreadableWritten(readWritten('6s2 4f4', 'Xe'))).toBeNull();
  });

  const slip = (symbol: string, gas: string, text: string) =>
    writtenSlip(readWritten(text, gas), z(symbol));

  it('is told what is wrong with it', () => {
    expect(slip('Zr', 'Xe', '5s2 4d2')).toContain('[Xe] er á eftir frumefninu');
    expect(slip('Zr', 'Ar', '5s2 4d2')).toContain('[Ar] er ekki eðalgasið næst á undan');
    expect(slip('Zr', 'Kr', '5s2 5d2')).toContain('5d er ekki að fyllast í 5. lotu');
    expect(slip('Zr', 'Kr', '4s2 5s2')).toContain('[Kr] stendur þegar fyrir 4s');
    expect(slip('Zr', 'Kr', '4d4')).toBe('5s fyllist alveg áður en rafeind fer í 4d.');
    expect(slip('Zr', 'Kr', '5s2 4d3')).toContain('Rafeindirnar eru 41');
    expect(slip('Zr', 'Kr', '5s2 5s2')).toContain('tvisvar');
    expect(slip('Nd', 'Xe', '6s2 5d4')).toBe('4f fyllist alveg áður en rafeind fer í 5d.');
    expect(slip('Tl', 'Xe', '6s2 4f14 5d11')).toBe('5d rúmar mest 10 rafeindir.');
    expect(slip('Tl', 'Xe', '6s2 5d10 6p1')).toContain('röðunum tveimur neðst');
    expect(slip('Mo', 'Kr', '5s2 4d4')).toContain('Þetta gefur reglan');
    expect(slip('Mo', 'Kr', '4d6')).toContain('rétt taldar');
  });

  /** Everything a student could plausibly write: any gas, one or two electrons moved or lost. */
  it('is never told the answer, whatever was written', () => {
    for (const at of written) {
      const right = shortForm(at);
      const rest = right.split(' ').slice(1);
      const texts = [
        regularForm(at).split(' ').slice(1).join(' '),
        rest.slice(0, -1).join(' ') || '5s1',
        rest.slice(1).join(' '),
        '5s1',
        '6s2 5d3 6p1',
        '6p6 7s2 5f3',
      ];
      for (const gas of ['Ne', 'Ar', 'Kr', 'Xe', 'Rn']) {
        for (const text of texts) {
          const answer = readWritten(text, gas);
          if (isWrittenRight(answer, at)) continue;
          const told = writtenSlip(answer, at);
          expect(told, `${text} for ${right}`).not.toMatch(/undefined|null|NaN/);
          expect(told).not.toContain(rest.join(' '));
          for (const part of rest) {
            if (!texts.includes(part)) expect(told).not.toContain(part);
          }
        }
      }
    }
  });
});

describe('a picked square', () => {
  it('is told its own configuration and where it parts from the one asked for', () => {
    expect(pickedSlip(z('As'), z('Sb'))).toContain('Eðalgasið');
    expect(pickedSlip(z('Nb'), z('Sb'))).toContain('hvaða blokk');
    expect(pickedSlip(z('Te'), z('Sb'))).toContain('ekki sætið í blokkinni');
    for (const item of BLOKKIR_ITEMS) {
      if (item.kind !== 'find') continue;
      const { name, symbol } = elementAt(item.z);
      for (const { z: at } of PERIODIC_TABLE) {
        if (at === item.z) continue;
        const told = pickedSlip(at, item.z);
        expect(told.toLowerCase()).not.toContain(`${name} (`);
        expect(told).not.toContain(`(${symbol})`);
      }
    }
  });

  it('fits a pattern by its valence electrons, an exception by its own', () => {
    const symbols = (zs: number[]) => zs.map((at) => elementAt(at).symbol);
    expect(symbols(fitting({ s: 2, p: 4 }))).toEqual(['O', 'S', 'Se', 'Te', 'Po', 'Lv']);
    // Þóríum is in the f rows and has its two electrons in 6d.
    expect(symbols(fitting({ s: 2, d: 2 }))).toEqual(['Ti', 'Zr', 'Hf', 'Th', 'Rf']);
    expect(symbols(fitting({ s: 1, d: 5 }))).toEqual(['Cr', 'Mo']);
    expect(patternSlip(z('Pb'))).toContain('6s² 6p²');
  });
});
