import { describe, expect, it } from 'vitest';

import { withVersions } from '@shared/components';
import { formatDecimal } from '@shared/utils';

import { HLEDSLA_ITEMS } from '../data/hledsla';
import { LINE_VALUE, LINURIT_ITEMS, plotRight } from '../data/linurit';
import { ORKA_ITEMS } from '../data/orka';
import { OXID_ITEMS } from '../data/oxid';
import { SLATER_ITEMS } from '../data/slater';
import { STAERD_ITEMS } from '../data/staerd';
import {
  isPlot,
  numbersRight,
  orderRight,
  type Item,
  type NumberItem,
  type OrderItem,
} from '../items';

const SECTIONS: Record<string, readonly Item[]> = {
  hledsla: HLEDSLA_ITEMS,
  slater: SLATER_ITEMS,
  linurit: LINURIT_ITEMS,
  staerd: STAERD_ITEMS,
  orka: ORKA_ITEMS,
  oxid: OXID_ITEMS,
};
/** Each item with its other versions, which are held to the same rules. */
const ALL = Object.values(SECTIONS)
  .flat()
  .flatMap((item) => [...withVersions(item)]);

/** Every order of a list. */
const orders = <T>(things: readonly T[]): T[][] =>
  things.length < 2
    ? [[...things]]
    : things.flatMap((thing, i) =>
        orders([...things.slice(0, i), ...things.slice(i + 1)]).map((rest) => [thing, ...rest])
      );

describe('every item', () => {
  it('has an id of its own', () => {
    expect(new Set(ALL.map(({ id }) => id)).size).toBe(ALL.length);
  });

  it('has one right option among its choices, and says something about each', () => {
    for (const item of ALL) {
      if (item.kind !== 'choice') continue;
      expect(item.options.filter((o) => o.correct).length, item.id).toBe(1);
      for (const option of item.options) expect(option.why.length, item.id).toBeGreaterThan(20);
    }
  });

  it('is never answered by zero, by double or half the answer, or by nothing at all', () => {
    for (const item of ALL) {
      if (item.kind !== 'number') continue;
      const right = item.fields.map((f) => f.answer);
      expect(numbersRight(item, right), item.id).toBe(true);
      const bads = [
        right.map(() => 0),
        right.map((n) => 2 * n),
        right.map((n) => n / 2),
        right.map(() => NaN),
      ];
      for (const bad of bads) {
        expect(numbersRight(item, bad), `${item.id}: ${bad.join(', ')}`).toBe(
          // Zero is an answer to `Hve margar rafeindir`, so all four can only meet it at 0.
          right.every((n, i) => n === bad[i])
        );
      }
    }
  });
});

describe('a first wrong verdict', () => {
  /** Whole numbers near the answers, where a real slip lands. */
  const wrongEntries = (item: NumberItem): number[][] =>
    [-10, -8, -2, -1, -0.35, 0.35, 1, 2, 8, 10].flatMap((off) =>
      item.fields.map((_, at) =>
        item.fields.map((f, i) =>
          i === at ? Math.max(0, Math.round((f.answer + off) * 100) / 100) : f.answer
        )
      )
    );

  const numberIn = (text: string, value: number) => {
    const printed = [formatDecimal(value), formatDecimal(value, 2)];
    return printed.some((n) => new RegExp(`(?<![\\d,])${n}(?!\\d|,\\d)`).test(text));
  };

  it('never prints the number asked for', () => {
    for (const item of ALL) {
      if (item.kind !== 'number' || item.fields.length > 1) continue;
      const [{ answer }] = item.fields;
      const question = `${item.prompt} ${item.given ?? ''}`;
      if (numberIn(question, answer)) continue;
      for (const entries of wrongEntries(item)) {
        if (numbersRight(item, entries)) continue;
        const text = item.slip(entries);
        expect(numberIn(text, answer), `${item.id}, ${entries}: ${text}`).toBe(false);
      }
    }
  });

  it('never prints the order asked for, and names two things that stand the wrong way round', () => {
    const order = ALL.filter((item): item is OrderItem => item.kind === 'order');
    expect(order.length).toBeGreaterThan(2);
    for (const item of order) {
      expect([...item.things].sort()).toEqual([...item.order].sort());
      expect(item.things.join(), `${item.id} is listed in order`).not.toBe(item.order.join());
      for (const picked of orders(item.order)) {
        if (orderRight(item, picked)) continue;
        const text = item.slip(picked);
        expect(text).not.toContain(item.order.join(' < '));
        const named = /Berðu saman (\S+) og (\S+)\. /.exec(text);
        if (!named) {
          expect(text).toContain('Röðin er öfug');
          continue;
        }
        const [, a, b] = named;
        expect(picked.indexOf(b)).toBe(picked.indexOf(a) + 1);
        expect(item.order.indexOf(a)).toBeGreaterThan(item.order.indexOf(b));
      }
    }
  });

  it('never names the right option', () => {
    for (const item of ALL) {
      if (item.kind !== 'choice') continue;
      const right = item.options.find((o) => o.correct)!;
      for (const option of item.options) {
        if (option !== right) expect(option.why, item.id).not.toContain(right.text);
      }
    }
  });
});

describe('the points on the graph', () => {
  it('are right on the line and wrong a whole unit off it', () => {
    const plots = LINURIT_ITEMS.filter(isPlot);
    expect(plots.length).toBeGreaterThan(0);
    for (const item of plots) {
      const right = Object.fromEntries(item.open.map((z) => [z, LINE_VALUE[item.line](z)]));
      expect(plotRight(item, right), item.id).toBe(true);
      for (const z of item.open) {
        const off = { ...right, [z]: right[z] + 1 };
        expect(plotRight(item, off), `${item.id}: ${z}`).toBe(false);
        expect(item.slip(off).length).toBeGreaterThan(20);
      }
    }
  });
});
