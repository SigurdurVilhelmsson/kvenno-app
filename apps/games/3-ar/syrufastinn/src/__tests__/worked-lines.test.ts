import { expect, it } from 'vitest';

import { withVersions } from '@shared/components';

import { GRAMM_ITEMS } from '../../../leysnijafnvaegi/src/data/gramm';
import { UPPHAF_ITEMS } from '../data/upphafsstyrkur';

/**
 * Each worked line gives the number it prints (Siggi, 2027-01-02: two figures in the answer,
 * three in the steps). Three figures rounded to two again can miss: 0,0485 gives 0,049 where
 * the answer is 0,048, so that step is printed as 0,04846.
 */
const UNIT = / (?:g\/mól|mól\/L|g\/L|M|L|g)(?!\p{L})/gu;
const NUMBER = '\\d+(?:,\\d+)?(?: × 10[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)?';
const SUM = new RegExp(`(${NUMBER}(?: [·/+] \\(?${NUMBER}\\)?²?)+) = (${NUMBER})`, 'g');
const DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const read = (text: string) => {
  const [digits, power = ''] = text.split(' × 10');
  const exponent = [...power].map((c) => (c === '⁻' ? '-' : DIGITS.indexOf(c))).join('');
  return Number(`${digits.replace(',', '.')}e${exponent || 0}`);
};

function workedOut(sum: string): number {
  const [first, ...rest] = sum.split(/ (?=[·/+] )/);
  return rest.reduce((value, part) => {
    const squared = /\)²$/.test(part);
    const number = read(part.slice(2).replace(/^\(|\)²?$/g, '')) ** (squared ? 2 : 1);
    return part[0] === '·' ? value * number : part[0] === '/' ? value / number : value + number;
  }, read(first));
}

it('rounds each line to what its own numbers give', () => {
  let lines = 0;
  for (const item of [...UPPHAF_ITEMS, ...GRAMM_ITEMS].flatMap(withVersions)) {
    if (item.kind !== 'number') continue;
    const text = item.worked!.replace(/[{}]/g, '').replace(UNIT, '');
    for (const [line, sum, printed] of text.matchAll(SUM)) {
      const figures = printed.split(' ')[0].replace(',', '').replace(/^0+/, '').length;
      expect(Number(workedOut(sum).toPrecision(figures)), `${item.id}: ${line}`).toBe(
        read(printed)
      );
      lines += 1;
    }
  }
  expect(lines).toBeGreaterThan(15);
});
