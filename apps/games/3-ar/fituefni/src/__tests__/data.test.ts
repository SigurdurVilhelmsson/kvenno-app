import { describe, expect, it } from 'vitest';

import type { ChoiceItem } from '@shared/components/Sections';
import { formatDecimal } from '@shared/utils';
import { judgeTarget } from '@shared/utils/labRun';

import { acidInWords } from '../components/ChainView';
import { LINOLEIC, OLEIC, STEARIC, TRILAURIN, TRIOLEIN, TRIPALMITIN } from '../data/acids';
import {
  FITUSYRUR_ITEMS,
  MIXTURES,
  READ_ROWS,
  readingInWords,
  readingOf,
  readingSlip,
} from '../data/fitusyrur';
import { CLASS_IDS, classSlip, CLASSES, FLOKKAR_ITEMS, PARTICLES } from '../data/flokkar';
import { BUTTER, comparedBoth, OLIVE, ROOM, SEARCH, SEARCHED, withCarbons } from '../data/kanna';
import { baseGrams, COCONUT_GRAMS, massOf, OLIVE_GRAMS, SOAP_ITEMS } from '../data/sapa';
import { ESTER_BONDS, marksRight, markSlip, partsSlip } from '../data/thriglyserid';
import { ITEMS } from './play';

const EVERY = Object.values(ITEMS).flatMap((items) => [...items]);
const CHOICES: ChoiceItem[] = EVERY.flatMap((item) =>
  item.kind === 'choice' ? [item.choice] : []
);

describe('every choice', () => {
  it.each(CHOICES.map((choice) => [choice.id, choice] as const))(
    '%s has one right answer, and a wrong one never gives it',
    (_, { options, hint }) => {
      const right = options.filter(({ correct }) => correct);
      expect(right).toHaveLength(1);
      expect(new Set(options.map(({ text }) => text)).size).toBe(options.length);
      // A letter for a row of a table stands in ordinary sentences too.
      if (right[0].text.length === 1 && !/\d/.test(right[0].text)) return;
      const said = new RegExp(`(^|[^\\p{L}\\d])${right[0].text}([^\\p{L}\\d]|$)`, 'iu');
      for (const { correct, why } of options) if (!correct) expect(why).not.toMatch(said);
      expect(hint).not.toMatch(said);
    }
  );
});

describe('Kanna', () => {
  it('asks once two lengths and one bent chain have been compared', () => {
    const [short] = withCarbons(12);
    expect(comparedBoth([short])).toBe(false);
    expect(comparedBoth([short, STEARIC])).toBe(false);
    expect(comparedBoth([OLEIC, STEARIC])).toBe(false);
    expect(comparedBoth([short, STEARIC, OLEIC])).toBe(true);
  });
  it('offers each length with no double bond first, and each acid once', () => {
    for (const { carbons } of SEARCHED) expect(withCarbons(carbons)[0].double).toEqual([]);
    const keys = SEARCHED.map(({ carbons, double }) => `${carbons}:${double.length}`);
    expect(new Set(keys).size).toBe(keys.length);
    expect(SEARCH.rules.filter(({ reply }) => reply === null)).toHaveLength(1);
  });
  it('is right that butter is the more saturated', () => {
    expect(BUTTER.saturated).toBe(70);
    expect(OLIVE.saturated).toBe(13);
  });
});

describe('Fitusýrur', () => {
  // By hand, from the drawings.
  it.each([
    ['oliusyra', 'einómettuð, 18 kolefni og ómega-9'],
    ['palmitinsyra', 'mettuð, 16 kolefni og ekkert tvítengi'],
    ['linolsyra', 'fjölómettuð, 18 kolefni og ómega-6'],
    ['alfalinolensyra', 'fjölómettuð, 18 kolefni og ómega-3'],
    ['arakidonsyra', 'fjölómettuð, 20 kolefni og ómega-6'],
  ])('%s reads %s', (id, words) => {
    const item = FITUSYRUR_ITEMS.find((each) => each.id === id)!;
    if (item.kind !== 'read') throw new Error('not read');
    expect(readingInWords(item.acid)).toBe(words);
  });

  it('asks only for acids its rows can name, and never tells the answer first', () => {
    for (const item of EVERY) {
      if (item.kind !== 'read') continue;
      const right = readingOf(item.acid);
      for (const { key, options } of READ_ROWS) {
        expect(options).toContain(right[key]);
        const wrong = options.find((option) => option !== right[key])!;
        const slip = readingSlip(item.acid, { ...right, [key]: wrong });
        expect(slip).not.toContain(right[key]);
      }
      expect(item.why).not.toBe('');
    }
  });

  it('gives the liquid fat the least saturated acid', () => {
    const saturated = Object.values(MIXTURES).map(({ shares }) => shares[0] + shares[1]);
    expect(saturated).toEqual([40, 14, 35]);
  });

  it('has one acid of each pick that is the one asked for', () => {
    for (const item of EVERY) {
      if (item.kind !== 'pick') continue;
      expect(item.options.filter(({ acid }) => acid === item.answer)).toHaveLength(1);
      expect(item.slip).not.toContain(item.answer.name);
    }
  });
});

describe('Þríglýseríð', () => {
  it('takes the three ester bonds and no others', () => {
    expect(ESTER_BONDS).toEqual(['0-ester', '1-ester', '2-ester']);
    expect(marksRight([...ESTER_BONDS].reverse())).toBe(true);
    expect(marksRight(ESTER_BONDS.slice(1))).toBe(false);
    expect(marksRight([...ESTER_BONDS, '0-oxo'])).toBe(false);
  });
  it('says what a wrongly marked bond is, and how many are missing only as a question', () => {
    const slips = [['0-stofn'], ['0-oxo'], ['0-kedja'], ['0-ester']].map(markSlip);
    expect(new Set(slips).size).toBe(4);
    for (const slip of slips) expect(slip).not.toMatch(/á milli súrefnis/);
  });
  it('counts the wrong acids and names none of them', () => {
    const fat = [STEARIC, OLEIC, OLEIC] as const;
    const slip = (top: string, middle: string, bottom: string) =>
      partsSlip(fat, { top, middle, bottom });
    expect(slip('palmitínsýra', 'olíusýra', 'olíusýra')).toMatch(/^Ein fitusýran passar ekki/);
    expect(slip('palmitínsýra', 'línólsýra', 'olíusýra')).toMatch(/^Tvær fitusýrur passa ekki/);
    expect(slip('olíusýra', 'sterínsýra', 'sterínsýra')).toMatch(/^Engin fitusýranna passar/);
  });
});

describe('a drawn acid, for a screen reader', () => {
  it('counts its double bonds in the right number', () => {
    expect(acidInWords(STEARIC)).toBe('Keðja með 18 kolefnum og engu tvítengi.');
    expect(acidInWords(OLEIC)).toContain('cis-tvítengi á kolefni 9, talið frá');
    expect(acidInWords(LINOLEIC)).toContain('cis-tvítengi á kolefnum 9 og 12, talið frá');
  });
});

describe('Flokkar fituefna', () => {
  it('shows each class once, and points a wrong pick at something to look for', () => {
    const shown = FLOKKAR_ITEMS.flatMap((item) => (item.kind === 'class' ? [item.answer] : []));
    expect([...shown].sort()).toEqual([...CLASS_IDS].sort());
    for (const id of CLASS_IDS)
      for (const { name } of Object.values(CLASSES))
        expect(classSlip(id).toLowerCase()).not.toContain(name.toLowerCase());
  });
  it('adds each particle up to a hundred', () => {
    for (const particle of Object.values(PARTICLES))
      expect(Object.values(particle).reduce((a, b) => a + b, 0)).toBe(100);
  });
});

describe('Sápa', () => {
  const said = (id: string) => {
    const item = [...SOAP_ITEMS, ...ITEMS.aefing].find((each) => each.id === id)!;
    if (item.kind !== 'number') throw new Error('not typed');
    return item.number.target;
  };
  // Worked out on paper with C 12,01, H 1,008, O 16,00 and Na 22,99.
  it('weighs the fats and their base', () => {
    expect(massOf(TRIOLEIN)).toBeCloseTo(885.4, 1);
    expect(massOf(TRILAURIN)).toBeCloseTo(639.0, 1);
    expect(massOf(TRIPALMITIN)).toBeCloseTo(807.3, 1);
    expect(said('mol-fita').printed.text).toBe('0,203');
    expect(said('mol-basi').printed.text).toBe('0,610');
    expect(said('massi-basi').printed.text).toBe('24,4');
    expect(said('kokos').printed.text).toBe('22,5');
    expect(said('palmaolia').printed.text).toBe('14,9');
  });
  it('is the batch the class makes', () => {
    expect(OLIVE_GRAMS + COCONUT_GRAMS).toBe(300);
    expect(OLIVE_GRAMS / 300).toBe(0.6);
    expect(baseGrams(OLIVE_GRAMS, TRIOLEIN) + baseGrams(COCONUT_GRAMS, TRILAURIN)).toBeCloseTo(
      46.9,
      1
    );
  });

  const typed = EVERY.flatMap((item) => (item.kind === 'number' ? [item.number] : []));
  it.each(typed.map((item) => [item.id, item] as const))(
    '%s takes its own answer and refuses nothing, half and double',
    (_, { target }) => {
      const judge = (text: string) => judgeTarget(target, text);
      expect(judge(target.printed.text).right).toBe(true);
      for (const wrong of [0, target.raw / 2, target.raw * 2])
        expect(judge(formatDecimal(wrong, 4)).right).toBe(false);
      for (const { value, text } of target.slips) {
        const verdict = judge(formatDecimal(value, 5));
        expect(verdict.right).toBe(false);
        expect(text).not.toContain(target.printed.text);
      }
    }
  );
});

describe('the melting points', () => {
  it('put the liquid ones under room temperature', () => {
    expect(OLEIC.melts!).toBeLessThan(ROOM);
    expect(STEARIC.melts!).toBeGreaterThan(ROOM);
  });
});
