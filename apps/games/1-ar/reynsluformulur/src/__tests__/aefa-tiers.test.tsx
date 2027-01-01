// @vitest-environment jsdom
import { cleanup, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AEFA_ITEMS, subscriptHint } from '../components/aefaItems';
import { AefaScreen } from '../components/AefaScreen';
import { PROBLEMS } from '../data/problems';
import { deriveEmpirical } from '../engine/empirical';
import { clockPastNextGuard } from './next-guard-clock';
import { fillColumn, press } from './play';

/**
 * Part 2 answers a wrong column in two tiers (decisions item 46, option b).
 *
 * It printed `rétt: x` beside every wrong cell on the first try and left the inputs open,
 * so entering zeros and copying what it printed passed every column of every compound. The
 * first wrong try now marks which cells are wrong and gives the column's hint; only a second
 * wrong try on the same column shows the values. The Lágstafur hint is built from the
 * compound on screen: it said `1,5 námundað í 2` for all of them, Kalíumdíkrómat's 3,5
 * included, and nothing at all where no multiplier was needed.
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

const FIRST = AEFA_ITEMS[0];

describe('Part 2: a wrong column', () => {
  it('marks the wrong cells first and shows the right values only on a second try', () => {
    const { container } = render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);

    fillColumn(container, FIRST, 0, '0');
    press(container, 'Athuga');
    expect(container.textContent).not.toMatch(/rétt:/);
    expect(container.textContent).toMatch(/merktir ✗ eru rangir/);
    expect(container.textContent).toContain(FIRST.columns[0].hint);

    press(container, 'Reyna aftur');
    press(container, 'Athuga');
    expect(container.textContent).toMatch(/rétt: \d/);
    expect(container.textContent).toMatch(/Rétt gildi eru sýnd/);
  });

  it('locks the fields while the verdict shows, and keeps the marks after Reyna aftur', () => {
    const { container } = render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    const ui = within(container);
    const [first, second] = FIRST.rows;
    const label = (element: string) => `${FIRST.columns[0].label} fyrir ${element}`;

    fillColumn(container, FIRST, 0, '0');
    press(container, 'Athuga');
    expect((ui.getByLabelText(label(first)) as HTMLInputElement).disabled).toBe(true);

    // The verdict says "the fields marked ✗": after Reyna aftur the marks are
    // still there, and focus is on the first of them.
    press(container, 'Reyna aftur');
    expect((ui.getByLabelText(label(first)) as HTMLInputElement).disabled).toBe(false);
    expect(ui.getAllByText('rangt')).toHaveLength(2);
    expect(document.activeElement).toBe(ui.getByLabelText(label(first)));

    // A mark goes when its field is changed.
    fillColumn(container, { ...FIRST, rows: [second] }, 0, '1');
    expect(ui.getAllByText('rangt')).toHaveLength(1);
  });

  it('starts the next column back at the first tier', () => {
    const { container } = render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    // Two wrong tries on the first column, then the right values.
    fillColumn(container, FIRST, 0, '0');
    press(container, 'Athuga');
    press(container, 'Reyna aftur');
    press(container, 'Athuga');
    press(container, 'Reyna aftur');
    fillColumn(container, FIRST, 0);
    press(container, 'Athuga');

    fillColumn(container, FIRST, 1, '0');
    press(container, 'Athuga');
    expect(container.textContent).not.toMatch(/rétt:/);
  });
});

describe('Part 2: the Lágstafur hint', () => {
  const derivedOf = (name: string) => {
    const p = PROBLEMS.find((x) => x.name === name)!;
    return deriveEmpirical(Object.fromEntries(p.percentages.map((q) => [q.element, q.percent])), {
      grams: p.basis === 'grams',
    });
  };

  it("names the compound's own ratio, so Kalíumdíkrómat's is 3,5", () => {
    const hint = subscriptHint(derivedOf('Kalíumdíkrómat'));
    expect(hint).toMatch(/3,5 námundað í 4/);
    expect(hint).not.toMatch(/1,5 námundað/);
  });

  it('says something for every compound, with or without a multiplier', () => {
    for (const p of PROBLEMS) {
      const derived = deriveEmpirical(
        Object.fromEntries(p.percentages.map((q) => [q.element, q.percent])),
        { grams: p.basis === 'grams' }
      );
      const hint = subscriptHint(derived);
      expect(hint.length, p.name).toBeGreaterThan(20);
      if (derived.multiplier > 1)
        expect(hint, p.name).toMatch(new RegExp(`${derived.multiplier} dugar`));
      else expect(hint, p.name).toMatch(/þegar heilar tölur/);
    }
  });

  it('is the hint the Lágstafur column of every empirical table gives', () => {
    for (const item of AEFA_ITEMS.filter((x) => x.part === 'empirical')) {
      const p = PROBLEMS.find((x) => x.id === item.id)!;
      expect(item.columns[2].hint, item.name).toBe(subscriptHint(derivedOf(p.name)));
    }
  });
});
