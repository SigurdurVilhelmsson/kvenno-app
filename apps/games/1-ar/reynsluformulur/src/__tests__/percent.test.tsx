// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AEFA_ITEMS, PERCENT_TABLES } from '../components/aefaItems';
import { AefaScreen } from '../components/AefaScreen';
import { PERCENT_ITEMS } from '../data/percent';
import { clockPastNextGuard } from './next-guard-clock';
import { fillColumn, playTable, press } from './play';

/**
 * Part 2's first part, percent composition (decision 3, 2026-11-15). The three compounds are
 * the book's (`ch03/m68702`), and the numbers it prints must come out of the derived data:
 * ammonia 82,24 % N, iron(III) oxide 69,9 % Fe, aspirin C₉H₈O₄. They are the first three
 * items of part 2's one run.
 *
 * Queries are scoped to the rendered container (vitest `retry: 2`, no RTL auto-cleanup).
 */

clockPastNextGuard();
beforeEach(() => {
  localStorage.clear();
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});
afterEach(cleanup);

describe('percent composition data', () => {
  it("reproduces the book's printed results", () => {
    const [ammonia, iron, aspirin] = PERCENT_ITEMS;
    expect(ammonia.rows[0].percent).toBeCloseTo(82.24, 2);
    expect(iron.rows[0].percent).toBeCloseTo(69.9, 1);
    expect(aspirin.formula).toBe('C₉H₈O₄');
  });

  it('sums every compound to 100 %', () => {
    for (const item of PERCENT_ITEMS) {
      const sum = item.rows.reduce((s, r) => s + r.percent, 0);
      expect(sum).toBeCloseTo(100, 6);
    }
  });
});

describe('percent composition in part 2', () => {
  it('comes first, one table per compound of the book', () => {
    expect(PERCENT_TABLES.map((t) => t.id)).toEqual(PERCENT_ITEMS.map((p) => p.id));
    expect(AEFA_ITEMS.slice(0, PERCENT_TABLES.length)).toEqual(PERCENT_TABLES);
    for (const table of PERCENT_TABLES) {
      expect(table.columns.map((c) => c.label)).toEqual(['Massi í 1 móli', 'Massaprósenta']);
    }
  });

  it('marks wrong cells first and shows the values only on a second wrong try', () => {
    const { container } = render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);

    fillColumn(container, PERCENT_TABLES[0], 0, '0');
    press(container, 'Athuga');
    expect(container.textContent).not.toMatch(/rétt:/);
    expect(container.textContent).toMatch(/merktir ✗ eru rangir/);

    press(container, 'Reyna aftur');
    press(container, 'Athuga');
    expect(container.textContent).toMatch(/rétt: \d/);
  });

  it('gives the molar mass with the second column, where it is divided by', () => {
    const { container } = render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    expect(container.textContent).not.toContain('17,03 g/mól');
    fillColumn(container, PERCENT_TABLES[0], 0);
    press(container, 'Athuga');
    expect(container.textContent).toContain('Mólmassi efnisins er 17,03 g/mól.');
  });

  it('runs both columns of all three compounds, then goes on to the empirical formula', () => {
    const { container } = render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);

    for (const table of PERCENT_TABLES) {
      expect(container.textContent).toContain('Prósentusamsetning · dálkur 1 af 2');
      playTable(container, table);
      expect(container.textContent).toMatch(/ og [\d,]+ % \S+\. Samtals 100,00 %/);
      press(container, 'Næsta');
    }
    expect(container.textContent).toContain('Reynsluformúla · dálkur 1 af 3: Mól');
  });
});
