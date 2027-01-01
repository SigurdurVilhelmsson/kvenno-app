import { describe, expect, it } from 'vitest';

import { numbersRight, withVersions, type NumberItem, type PracticeItem } from '@shared/components';
import { DECAYS, STABLE } from '@shared/data/nuclides';
import {
  after,
  isDoublyMagic,
  isNuclearBalanced,
  isStable,
  neutrons,
  nuclide,
  PARTICLES,
  ratio,
  stepsBetween,
  written,
} from '@shared/engine/nuclei';
import { checkItems } from '@shared/testing/items';

import { RUTHERFORD } from '../components/BreytingarScreen';
import { BREYTINGAR_ITEMS } from '../data/breytingar';
import { JOFNUR_ITEMS } from '../data/jofnur';
import { EXAMPLE, RADIR_ITEMS } from '../data/radir';
import { READ, STODUGLEIKI_ITEMS } from '../data/stodugleiki';
import { TEGUNDIR_ITEMS } from '../data/tegundir';

const ALL: readonly PracticeItem[] = [
  ...JOFNUR_ITEMS,
  ...STODUGLEIKI_ITEMS,
  ...TEGUNDIR_ITEMS,
  ...RADIR_ITEMS,
  ...BREYTINGAR_ITEMS,
];
const item = (id: string) => ALL.find((i) => i.id === id)!;
const number = (id: string) => item(id) as NumberItem;
const options = (id: string) => {
  const one = item(id);
  if (one.kind !== 'choice' && one.kind !== 'several') throw new Error(id);
  return one.options;
};

checkItems(ALL);

const EQUATION = /\{([^{}]*→[^{}]*)\}/g;
const equations = (text: string) => [...text.matchAll(EQUATION)].map((m) => m[1]);
/** The nuclide or the particle in an option. */
const symbolIn = (text: string) => /[⁰¹²³⁴⁵⁶⁷⁸⁹]+[₋₊]?[₀-₉]+\p{L}+/u.exec(text)![0];

describe('a nuclear equation with a question mark', () => {
  const asked = ALL.filter((one) => equations(one.given ?? '').some((e) => e.includes('?')));

  it('balances with the right answer and with no other', () => {
    expect(asked.map(({ id }) => id)).toEqual([
      'radon',
      'sesium',
      'eindin',
      'modir',
      'hremming',
      'fluor',
      'fosfor',
    ]);
    for (const one of asked.flatMap(withVersions)) {
      const [equation] = equations(one.given!);
      if (one.kind === 'number') {
        const [a, z] = one.fields.map(({ answer }) => answer);
        expect(isNuclearBalanced(equation.replace('?', written({ z, a }))), one.id).toBe(true);
        continue;
      }
      for (const option of options(one.id)) {
        const filled = equation.replace('?', symbolIn(option.text));
        expect(isNuclearBalanced(filled), `${one.id}: ${filled}`).toBe(Boolean(option.correct));
      }
    }
  });

  it('is one of a decay that happens', () => {
    expect(DECAYS['Rn-222']).toBe('alfa');
    expect(DECAYS['Cs-137']).toBe('beta');
    expect(DECAYS['Na-22']).toBe('jaeind');
    expect(DECAYS['Po-214']).toBe('alfa');
    expect(DECAYS['Cr-51']).toBe('hremming');
  });
});

describe('a whole nuclear equation', () => {
  it('is wrong only where the student is to find that', () => {
    const wrong = options('villa').filter((o) => !equations(o.text).every(isNuclearBalanced));
    expect(wrong.map(({ id }) => id)).toEqual(['p32']);
    expect(options('villa').find((o) => o.correct)!.id).toBe('p32');
    const rest = ALL.filter(({ id }) => id !== 'villa')
      .flatMap((one) => equations(one.given ?? ''))
      .filter((equation) => !/[?…]/.test(equation));
    expect(rest).toHaveLength(1);
    expect([...rest, RUTHERFORD].every(isNuclearBalanced)).toBe(true);
  });

  it('is of the short form when the parts are put in their places', () => {
    // Berkelium: what goes in and what comes out.
    const [a, z] = number('berkelium').fields.map(({ answer }) => answer);
    expect(isNuclearBalanced(`${written('Am-241')} + ⁴₂He → ${written({ z, a })} + 2 ¹₀n`)).toBe(
      true
    );
    expect(after({ z: 27, a: 60 }, 'beta')).toEqual(nuclide('Ni-60'));
  });
});

describe('what is said of a nucleus', () => {
  it('is stable or not as the table has it', () => {
    for (const id of ['geislavirkur', 'ofthungur']) {
      for (const option of options(id)) {
        const symbol = symbolIn(option.text);
        const listed = Object.entries(STABLE).some(([z, masses]) =>
          masses.some((a) => written({ z: Number(z), a }) === symbol)
        );
        expect(listed, option.text).toBe(!option.correct);
      }
    }
    expect([isStable('P-31'), isStable('P-32')]).toEqual([true, false]);
    expect(STABLE[55]).toEqual([133]);
    expect(Math.max(...Object.keys(STABLE).map(Number))).toBe(83);
  });

  it('is doubly magic or not as the counts have it', () => {
    const names: Record<string, string> = {
      o16: 'O-16',
      fe56: 'Fe-56',
      ca48: 'Ca-48',
      zr90: 'Zr-90',
      pb208: 'Pb-208',
    };
    for (const option of options('tvitofrandi')) {
      expect(isDoublyMagic(names[option.id]), option.id).toBe(Boolean(option.correct));
    }
  });

  it('counts the stable isotopes of tin, antimony and lead', () => {
    expect([STABLE[50].length, STABLE[51].length]).toEqual([10, 2]);
    expect(STABLE[82]).toEqual([204, 206, 207, 208]);
  });

  it('reads the chart where the belt is', () => {
    const posed = withVersions(number('lesa')) as NumberItem[];
    READ.forEach(({ z, range }, i) => {
      const counts = STABLE[z].map((a) => a - z);
      expect([Math.min(...counts), Math.max(...counts)]).toEqual(range);
      for (const n of counts) expect(numbersRight(posed[i], [n]), `${z}: ${n}`).toBe(true);
    });
  });

  it('quotes the ratios the counts give', () => {
    const near = (name: string, said: number) =>
      expect(Math.abs(ratio(name) - said)).toBeLessThan(0.0051);
    near('Au-197', 1.49);
    near('Hg-202', 1.53);
  });
});

describe('how a nucleus decays', () => {
  it('is as the table has it', () => {
    expect(DECAYS['Na-24']).toBe('beta');
    expect(DECAYS['Ne-19']).toBe('jaeind');
    expect(DECAYS['Am-241']).toBe('alfa');
    expect(DECAYS['Co-60']).toBe('beta');
    expect(DECAYS['Rn-222']).toBe('alfa');
    expect(isStable(after('Na-24', 'beta'))).toBe(true);
    expect(isStable(after('Ne-19', 'jaeind'))).toBe(true);
  });
});

describe('a series', () => {
  it('has the steps the student is asked for', () => {
    const key = (id: string) => number(id).fields.map(({ answer }) => answer);
    expect(key('thorium')).toEqual([6, 4]);
    expect(key('radonrod')).toEqual([4, 4]);
    expect(stepsBetween(EXAMPLE.from, EXAMPLE.to)).toEqual({ alfa: 8, beta: 4 });
  });

  it('from uranium-235 can end at one of the stable leads only', () => {
    for (const option of options('endir')) {
      const mass = Number(option.text.split('-')[1]);
      const steps = stepsBetween('U-235', { z: 82, a: mass });
      expect(steps !== null, option.text).toBe(Boolean(option.correct));
    }
  });

  it('is at uranium-234 after an alpha and two beta decays', () => {
    const end = (['alfa', 'beta', 'beta'] as const).reduce(after, nuclide('U-238'));
    expect(written(end)).toBe(symbolIn(options('thrjar').find((o) => o.correct)!.text));
  });
});

describe('a typed answer', () => {
  it('is told which slip gives it', () => {
    const told: [string, number[], string][] = [
      ['jod', [131], 'massatalan'],
      ['jod', [53], 'sætistalan'],
      ['jod', [184], 'lagðar saman'],
      ['modir', [206, 80], 'dregin frá'],
      ['modir', [214, 82], 'neðri talnanna'],
      ['modir', [210, 84], 'Hve margar kjarnaeindir'],
      ['lesa', [60], 'á línunni'],
      ['lesa', [145], 'massatölunni'],
      ['hlutfall', [2.42], 'nifteindirnar einar'],
      ['hlutfall', [0.71], 'teljaranum'],
      ['kobalt', [2.22, 2.14], 'nifteindirnar einar'],
      ['kobalt', [1.22, 1.31], 'á hinn veginn'],
      ['thorium', [24, 4], 'munurinn á massatölunum'],
      ['thorium', [6, 8], 'munurinn á sætistölunum'],
      ['fosfor', [31, 15], 'nifteindin með sér'],
      ['fosfor', [30, 14], 'Massatalan stemmir'],
      ['berkelium', [244, 97], 'ein nifteind'],
      ['berkelium', [245, 97], 'kemur út aftur'],
    ];
    for (const [id, entries, words] of told) {
      expect(number(id).slip(entries), `${id}: ${entries}`).toContain(words);
    }
  });

  it('is right after ordinary rounding', () => {
    expect(numbersRight(number('hlutfall'), [1.418])).toBe(true);
    expect(numbersRight(number('hlutfall'), [1.4])).toBe(false);
    expect(numbersRight(number('kobalt'), [1.22, 1.14])).toBe(true);
    expect(neutrons('Cs-133')).toBe(78);
  });
});

it('writes an alpha particle as the books do', () => {
  expect(PARTICLES.alfa.symbol).toBe('⁴₂He');
});
