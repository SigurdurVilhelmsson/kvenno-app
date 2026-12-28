import { describe, expect, it } from 'vitest';

import { elementAt, elementOf, PERIODIC_TABLE } from '../../data/periodic-table';
import {
  atomConfig,
  BLOCKS,
  capacity,
  coreOf,
  FILLING,
  fullText,
  ionConfig,
  isException,
  outerConfig,
  regularConfig,
  shorthand,
  subshellName,
  UNSETTLED,
} from '../electrons';

const short = (symbol: string) => shorthand(atomConfig(elementOf(symbol).z));

describe('electron configurations of all the elements', () => {
  it('fills in the order the book writes', () => {
    expect(FILLING.map(([n, l]) => subshellName({ n, l })).join(' ')).toBe(
      '1s 2s 2p 3s 3p 4s 3d 4p 5s 4d 5p 6s 4f 5d 6p 7s 5f 6d 7p'
    );
  });

  it('gives every atom Z electrons and no subshell too many', () => {
    for (const { z, symbol } of PERIODIC_TABLE) {
      const config = atomConfig(z);
      expect(
        config.reduce((sum, s) => sum + s.e, 0),
        symbol
      ).toBe(z);
      for (const s of config) expect(s.e, symbol).toBeLessThanOrEqual(capacity(s.l));
    }
  });

  /** One square of the table is one electron, which is why the f rows start at La and Ac. */
  it('adds each electron in the block its element stands in', () => {
    for (const { z, symbol, block, inBlock } of PERIODIC_TABLE) {
      const before = z === 1 ? [] : regularConfig(z - 1);
      const now = regularConfig(z);
      const grown = now.find(
        (s) => s.e !== (before.find((b) => b.n === s.n && b.l === s.l)?.e ?? 0)
      );
      expect(BLOCKS[grown!.l], symbol).toBe(block);
      expect(grown!.e, symbol).toBe(inBlock);
    }
  });

  it('puts n at the period in s and p, one lower in d and two lower in f', () => {
    const lower = { s: 0, p: 0, d: 1, f: 2 };
    for (const { z, symbol, block, period, inBlock } of PERIODIC_TABLE) {
      const own = regularConfig(z).find(
        (s) => BLOCKS[s.l] === block && s.n === period - lower[block]
      );
      expect(own?.e, symbol).toBe(inBlock);
    }
  });

  /** The rows of the Icelandic book's figure (m68734) that Brown and NIST give too. */
  it.each([
    ['Cr', '[Ar] 4s¹ 3d⁵'],
    ['Cu', '[Ar] 4s¹ 3d¹⁰'],
    ['Zr', '[Kr] 5s² 4d²'],
    ['Nb', '[Kr] 5s¹ 4d⁴'],
    ['Mo', '[Kr] 5s¹ 4d⁵'],
    ['Ru', '[Kr] 5s¹ 4d⁷'],
    ['Rh', '[Kr] 5s¹ 4d⁸'],
    ['Pd', '[Kr] 4d¹⁰'],
    ['Ag', '[Kr] 5s¹ 4d¹⁰'],
    ['Sb', '[Kr] 5s² 4d¹⁰ 5p³'],
    ['La', '[Xe] 6s² 5d¹'],
    ['Ce', '[Xe] 6s² 4f¹ 5d¹'],
    ['Pr', '[Xe] 6s² 4f³'],
    ['Nd', '[Xe] 6s² 4f⁴'],
    ['Eu', '[Xe] 6s² 4f⁷'],
    ['Gd', '[Xe] 6s² 4f⁷ 5d¹'],
    ['Dy', '[Xe] 6s² 4f¹⁰'],
    ['Lu', '[Xe] 6s² 4f¹⁴ 5d¹'],
    ['W', '[Xe] 6s² 4f¹⁴ 5d⁴'],
    ['Os', '[Xe] 6s² 4f¹⁴ 5d⁶'],
    ['Pt', '[Xe] 6s¹ 4f¹⁴ 5d⁹'],
    ['Au', '[Xe] 6s¹ 4f¹⁴ 5d¹⁰'],
    ['Tl', '[Xe] 6s² 4f¹⁴ 5d¹⁰ 6p¹'],
    ['Rn', '[Xe] 6s² 4f¹⁴ 5d¹⁰ 6p⁶'],
    ['Ac', '[Rn] 7s² 6d¹'],
    ['Th', '[Rn] 7s² 6d²'],
    ['Pa', '[Rn] 7s² 5f² 6d¹'],
    ['U', '[Rn] 7s² 5f³ 6d¹'],
    ['Np', '[Rn] 7s² 5f⁴ 6d¹'],
    ['Pu', '[Rn] 7s² 5f⁶'],
  ])('%s is %s', (symbol, config) => {
    // A noble gas is its own core, so radon's own text is taken from the electrons after xenon.
    const z = elementOf(symbol).z;
    const text = `[${coreOf(z)!.symbol}] ${fullText(outerConfig(z))}`;
    expect(text).toBe(config);
  });

  it('writes the short form from the noble gas before the element', () => {
    expect(short('Nd')).toBe('[Xe] 6s² 4f⁴');
    expect(short('Ca')).toBe('[Ar] 4s²');
    expect(coreOf(2)).toBeNull();
    expect(coreOf(54)).toEqual({ z: 36, symbol: 'Kr' });
  });

  it('marks as exceptions exactly the atoms that differ from the order', () => {
    for (const { z, symbol } of PERIODIC_TABLE) {
      const differs = fullText(atomConfig(z)) !== fullText(regularConfig(z));
      expect(isException(z), symbol).toBe(differs);
    }
  });

  it('holds back the elements the books disagree on', () => {
    for (const symbol of ['Tc', 'Cm', 'Bk', 'Lr', 'Rg', 'Og']) {
      expect(UNSETTLED.has(elementOf(symbol).z), symbol).toBe(true);
    }
    expect(UNSETTLED.has(elementOf('Au').z)).toBe(false);
  });

  it('takes electrons from the highest n first', () => {
    expect(shorthand(ionConfig(26, 2))).toBe('[Ar] 3d⁶');
    expect(shorthand(ionConfig(50, 2))).toBe('[Kr] 5s² 4d¹⁰');
    expect(shorthand(ionConfig(17, -1))).toBe('[Ar]');
  });

  it('refuses a Z that is no element', () => {
    for (const z of [0, 119, 1.5]) expect(() => atomConfig(z)).toThrow();
    expect(() => elementAt(119)).toThrow();
  });
});
