/**
 * Mynstrið: the data behind the pages.
 *
 * The section claims that only rows of seven make every column agree and that only two empty
 * places let arsenic, selenium and bromine fit. Both are worked out from the game's own elements,
 * so these check every choice the student is offered, and hold the numbers in the sentences to
 * the element table.
 */
import { describe, expect, it } from 'vitest';

import { ELEMENTS } from '../data/elements';
import {
  FILLED,
  FIRST_SIXTEEN,
  GAPS,
  GAPS_NEEDED,
  GAPS_PAGE,
  NOBLE_GASES,
  PERIOD,
  PREDICTIONS,
  ROWS_PAGE,
  ROW_LENGTHS,
  THREE_MORE,
  WITH_NOBLE_GASES,
  element,
  fitting,
  hydrogensOf,
  inRows,
  matchingColumns,
  outerElectronsOf,
  withThreeMore,
  type Row,
} from '../data/mynstrid';
import { shellsOf } from '../utils/atom';

const symbols = (rows: readonly Row[]) =>
  rows.map((row) => row.map((e) => e?.symbol ?? '_').join(' '));
const plain = (text: string) => text.replace(/[{}]/g, '');
const prediction = (id: string) => PREDICTIONS.find((p) => p.id === id)!;
const said = (id: string) => plain(prediction(id).explanation.join(' '));

describe('the elements', () => {
  it('binds as many hydrogen atoms as the known hydrides do', () => {
    // LiH, BeH₂, BH₃, CH₄, NH₃, H₂O, HF and the same down each column.
    // prettier-ignore
    const known: Record<string, number> = {
      Li: 1, Be: 2, B: 3, C: 4, N: 3, O: 2, F: 1, Ne: 0,
      Na: 1, Mg: 2, Al: 3, Si: 4, P: 3, S: 2, Cl: 1, Ar: 0,
      K: 1, Ca: 2, Ga: 3, Ge: 4, As: 3, Se: 2, Br: 1, Kr: 0,
    };
    const used = WITH_NOBLE_GASES.flat().map((e) => e!);
    expect(used).toHaveLength(24);
    for (const e of used) expect([e.symbol, hydrogensOf(e)]).toEqual([e.symbol, known[e.symbol]]);
    expect(() => hydrogensOf(element('Fe'))).toThrow();
  });

  it('has the outer electrons the workshop gives the same atom', () => {
    for (const e of WITH_NOBLE_GASES.flat().map((cell) => cell!)) {
      if (e.atomicNumber > 20) continue;
      expect([e.symbol, outerElectronsOf(e)]).toEqual([e.symbol, shellsOf(e.atomicNumber).at(-1)]);
    }
  });

  it('stands in order of atomic mass, with every main-group element of the time in it', () => {
    const row = [...FIRST_SIXTEEN, ...THREE_MORE];
    const masses = row.map((e) => e.atomicMass);
    expect(masses).toEqual([...masses].sort((a, b) => a - b));
    const between = ELEMENTS.filter(
      ({ atomicNumber, group }) => atomicNumber > 2 && atomicNumber <= 36 && group !== 18
    ).filter((e) => !row.includes(e));
    // What the list leaves out: the ten the page says are waiting, and the two that fill the gaps.
    expect(between.filter(({ group }) => group > 2 && group < 13)).toHaveLength(10);
    expect(between.filter(({ group }) => group >= 13).map((e) => e.symbol)).toEqual(['Ga', 'Ge']);
  });
});

describe('the pages', () => {
  it('lets every column agree at seven in a row and at no other length offered', () => {
    const agree = ROW_LENGTHS.map((n) => matchingColumns(inRows(FIRST_SIXTEEN, n)).length);
    expect(agree).toEqual([0, 0, PERIOD, 1]);
    expect(ROW_LENGTHS.map((n) => plain(ROWS_PAGE.status(n)))).toEqual([
      'Með 5 í röð passar enginn dálkur.',
      'Með 6 í röð passar enginn dálkur.',
      'Með 7 í röð passa allir dálkarnir.',
      'Með 8 í röð passar aðeins 1 af 8 dálkum.',
    ]);
    // The found box names the first column.
    const first = inRows(FIRST_SIXTEEN, PERIOD).map((row) => row[0]!.name.toLowerCase());
    expect(ROWS_PAGE.found[1].toLowerCase()).toContain(`${first[0]}, ${first[1]} og ${first[2]}`);
  });

  it('fits all three only with two places left empty', () => {
    expect(GAPS.map((n) => fitting(n).map((e) => e.symbol))).toEqual([
      ['As'],
      [],
      ['As', 'Se', 'Br'],
    ]);
    expect(GAPS.map((n) => GAPS_PAGE.status(n))).toEqual([
      'Án eyðu hefur aðeins eitt þeirra sömu neðri tölu og dálkurinn.',
      'Með einni eyðu hefur ekkert þeirra sömu neðri tölu og dálkurinn.',
      'Með tveimur eyðum hafa öll þrjú sömu neðri tölu og dálkurinn.',
    ]);
    expect(symbols(withThreeMore(0))[2]).toBe('K Ca As Se Br _ _');
    expect(symbols(withThreeMore(GAPS_NEEDED))[2]).toBe('K Ca _ _ As Se Br');
    // The two empty places are under aluminium and silicon, as the found box says.
    const rows = withThreeMore(GAPS_NEEDED);
    const over = rows[1].filter((_, column) => rows[2][column] === null);
    expect(over.map((e) => e!.name)).toEqual(['Ál', 'Kísill']);
  });

  it('fills the gaps and adds the noble gases without breaking a column', () => {
    expect(matchingColumns(FILLED)).toHaveLength(PERIOD);
    expect(matchingColumns(WITH_NOBLE_GASES)).toHaveLength(PERIOD + 1);
    // Every column is one group and every row one period of today's table.
    for (let column = 0; column <= PERIOD; column++)
      expect(new Set(WITH_NOBLE_GASES.map((row) => row[column]!.group)).size).toBe(1);
    for (const row of WITH_NOBLE_GASES) expect(new Set(row.map((e) => e!.period)).size).toBe(1);
    const numbers = WITH_NOBLE_GASES.flat().map((e) => e!.atomicNumber);
    expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
  });
});

describe('the predictions', () => {
  it('has one right option each, in three different places', () => {
    const places = PREDICTIONS.map(({ options, outcome }) =>
      options.findIndex(({ id }) => id === outcome)
    );
    expect(places).toEqual([1, 2, 0]);
  });

  it('describes germanium, and one wrong thing in each other option', () => {
    const ge = element('Ge');
    const labels = prediction('germanium').options.map(({ label }) => {
      const [, hydrogens, low, high] = /Tengist (\d) .*\{(\d+) og (\d+)\}/.exec(label)!;
      return [
        Number(hydrogens) === hydrogensOf(ge),
        ge.atomicMass > Number(low) && ge.atomicMass < Number(high),
      ];
    });
    expect(labels).toEqual([
      [false, true],
      [true, true],
      [true, false],
    ]);
    expect(said('germanium')).toContain(
      'meðalatómmassinn er 72,6 og eitt atóm tengist 4 vetnisatómum'
    );
    expect(said('germanium')).toContain('gallíum, sem fannst árið 1875. Það tengist 3');
  });

  it('gives argon the larger mass and the smaller atomic number', () => {
    const [argon, potassium] = [NOBLE_GASES[1], element('K')];
    expect(argon.atomicMass).toBeGreaterThan(potassium.atomicMass);
    expect(plain(prediction('argon').setup)).toContain('er 39,9 en kalíums 39,1');
    expect(said('argon')).toContain('argon er númer 18 og kalíum númer 19');
    expect(NOBLE_GASES.every((e) => hydrogensOf(e) === 0)).toBe(true);
  });

  it('counts potassium out shell by shell', () => {
    const shells = shellsOf(element('K').atomicNumber);
    expect(said('outer')).toContain(`19 rafeindir á fjórum hvolfum: 2, 8, 8 og 1`);
    expect(shells).toEqual([2, 8, 8, 1]);
    expect(outerElectronsOf(element('Na'))).toBe(1);
    // Nine is what a third shell that never closes at eight would hold.
    expect(prediction('outer').options.at(-1)!.label).toBe(`${19 - 2 - 8} rafeindir`);
  });
});
