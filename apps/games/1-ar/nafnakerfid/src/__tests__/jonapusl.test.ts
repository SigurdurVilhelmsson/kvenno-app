/**
 * Jónapúsl's data: every compound the page can make is a real one that the game names the same
 * way, every one of them can be laid down with the pieces on offer, and no prediction's right
 * answer can be told from its place in the list.
 */
import { describe, expect, it } from 'vitest';

import { COMPOUNDS } from '../data/compounds';
import { formulaOf, lowestCounts } from '../data/ions';
import {
  FIRST_PREDICTION,
  LATER_PREDICTIONS,
  PAIRS,
  ROOM,
  THREE_WAYS,
  anion,
  cation,
  chargeLeft,
  compoundName,
  isLowest,
  mostOf,
  statusLine,
} from '../data/jonapusl';

const PREDICTIONS = [FIRST_PREDICTION, ...LATER_PREDICTIONS];
const plain = (text: string) => text.replace(/[{}]/g, '');
const named = (formula: string) => COMPOUNDS.find((compound) => compound.formula === formula)?.name;

describe('the six compounds', () => {
  it('are the ones the two rows of ions make, written lowest first', () => {
    expect(PAIRS.map(({ plus, minus }) => formulaOf(plus, minus))).toEqual([
      'NaF',
      'Na₂O',
      'MgF₂',
      'MgO',
      'AlF₃',
      'Al₂O₃',
    ]);
    expect(PAIRS.map(({ plus, minus }) => compoundName(plus, minus))).toEqual([
      'natríumflúoríð',
      'natríumoxíð',
      'magnesíumflúoríð',
      'magnesíumoxíð',
      'álflúoríð',
      'áloxíð',
    ]);
  });

  it('carry the name the rest of the game gives them', () => {
    const shared = PAIRS.filter(({ plus, minus }) => named(formulaOf(plus, minus)));
    expect(shared.length).toBeGreaterThan(0);
    for (const { plus, minus } of shared) {
      expect(compoundName(plus, minus)).toBe(named(formulaOf(plus, minus))!.toLowerCase());
    }
  });

  it('can all be laid down with the pieces on offer, inside the picture', () => {
    for (const { plus, minus } of PAIRS) {
      const lowest = lowestCounts(plus, minus);
      expect(lowest.cation).toBeLessThanOrEqual(mostOf(plus));
      expect(lowest.anion).toBeLessThanOrEqual(mostOf(minus));
      expect(mostOf(plus) * plus.charge).toBeLessThanOrEqual(ROOM);
      expect(mostOf(minus) * -minus.charge).toBeLessThanOrEqual(ROOM);
    }
  });

  it('close in exactly one lowest way, and need more than one piece in four of six', () => {
    const singles = PAIRS.filter(({ plus, minus }) => {
      const closed: string[] = [];
      for (let c = 1; c <= mostOf(plus); c++) {
        for (let a = 1; a <= mostOf(minus); a++) {
          if (isLowest(plus, minus, { cation: c, anion: a })) closed.push(`${c}:${a}`);
        }
      }
      expect(closed).toHaveLength(1);
      return closed[0] === '1:1';
    });
    expect(singles).toHaveLength(2);
  });
});

describe('the line under the pieces', () => {
  const mg = cation('mg');
  const al = cation('al');
  const f = anion('f');
  const o = anion('o');

  it('counts what is left over, one or many', () => {
    expect(chargeLeft(mg, f, { cation: 1, anion: 1 })).toBe(1);
    expect(statusLine(mg, f, { cation: 1, anion: 1 })).toBe('1 tappi stendur út af.');
    expect(statusLine(al, f, { cation: 1, anion: 1 })).toBe('2 tappar standa út af.');
    expect(statusLine(cation('na'), o, { cation: 1, anion: 1 })).toBe('1 gat er opið.');
    expect(statusLine(mg, o, { cation: 1, anion: 3 })).toBe('4 göt eru opin.');
  });

  it('names a compound only when no smaller set has the same ratio', () => {
    expect(statusLine(mg, o, { cation: 2, anion: 2 })).toBe(
      'Allt passar, en sama hlutfall fæst með færri jónum.'
    );
    expect(statusLine(mg, o, { cation: 1, anion: 1 })).toBe('Allt passar: {MgO}, magnesíumoxíð.');
    expect(statusLine(al, o, { cation: 2, anion: 3 })).toBe('Allt passar: {Al₂O₃}, áloxíð.');
  });
});

describe('the predictions', () => {
  it('each have three options, and one of them holds', () => {
    for (const { options, outcome } of PREDICTIONS) {
      expect(options).toHaveLength(3);
      expect(options.filter(({ id }) => id === outcome)).toHaveLength(1);
      expect(new Set(options.map(({ label }) => label)).size).toBe(3);
    }
  });

  it('do not put the right answer in one place', () => {
    const places = PREDICTIONS.map(({ options, outcome }) =>
      options.findIndex(({ id }) => id === outcome)
    );
    expect(new Set(places).size).toBe(3);
  });

  it('take calcium chloride and calcium nitrate from the ions', () => {
    const ca = cation('ca');
    expect(FIRST_PREDICTION.outcome).toBe('2');
    expect(formulaOf(ca, anion('cl'))).toBe('CaCl₂');
    const brackets = LATER_PREDICTIONS[0].options.find(({ id }) => id === 'brackets')!;
    expect(plain(brackets.label)).toBe('Ca(NO₃)₂');
  });

  it('ask about the numeral with two oxides that rule out counting ions', () => {
    // Cu₂O has two copper ions and the numeral one, CuO one copper ion and the numeral two.
    const o = anion('o');
    const [one, two] = [cation('cu1'), cation('cu2')];
    expect(formulaOf(one, o)).toBe('Cu₂O');
    expect(formulaOf(two, o)).toBe('CuO');
    expect(compoundName(one, o)).toBe('kopar(I)oxíð');
    expect(compoundName(two, o)).toBe('kopar(II)oxíð');
    expect(lowestCounts(one, o).cation).not.toBe(one.charge);
    expect(lowestCounts(two, o).cation).not.toBe(two.charge);
    const setup = plain(LATER_PREDICTIONS[1].setup);
    for (const text of ['Cu₂O heitir kopar(I)oxíð', 'CuO heitir kopar(II)oxíð']) {
      expect(setup).toContain(text);
    }
  });

  it('do not print the last answer before it is asked for', () => {
    const last = LATER_PREDICTIONS[2];
    expect(last.setup).not.toMatch(/mónoxíð|díoxíð|forskeyti|fjöld/i);
  });

  it('close on three compounds the game names the same way', () => {
    expect(THREE_WAYS.map(({ formula }) => formula)).toEqual(['MgF₂', 'CuO', 'CO₂']);
    for (const { formula, name } of THREE_WAYS) {
      const known = named(formula);
      if (known) expect(name.toLowerCase()).toBe(known.toLowerCase());
    }
    expect(named('CO₂')).toBeDefined();
  });
});
