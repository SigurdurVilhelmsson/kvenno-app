// @vitest-environment jsdom
import { cleanup, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AEFA_ITEMS, AEFA_ROUNDS, PERCENT_TABLES } from '../components/aefaItems';
import { AefaScreen } from '../components/AefaScreen';
import { clockPastNextGuard } from './next-guard-clock';
import { fillColumn, playTable, playTables, press } from './play';

/**
 * Part 2 as one practice run on the platform's one interface
 * (`docs/game-ux-standard.md`): every compound is an item, every column a step
 * committed with `Athuga`, and the run ends in `N af M rétt`.
 *
 *  - A column that is not the last must be right before the next opens: a
 *    wrong one has `Reyna aftur` and no `Næsta`, and a right one opens the next
 *    at once, with a line saying so.
 *  - The last column ends the item as every practice item does: a second try,
 *    then the answer, then `Næsta` alone.
 *  - A compound counts unless a column had its values printed.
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

const TOTAL = AEFA_ITEMS.length;
const FIRST = AEFA_ITEMS[0];
const names = (container: HTMLElement) =>
  within(container)
    .getAllByRole('button')
    .map((b) => b.textContent?.trim());

describe('Part 2: a column that must be right', () => {
  it('has Reyna aftur and no Næsta when it is wrong', () => {
    const { container } = render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    fillColumn(container, FIRST, 0, '0');
    press(container, 'Athuga');

    expect(within(container).getByText('Rangt')).toBeTruthy();
    expect(names(container)).toContain('Reyna aftur');
    expect(names(container)).not.toContain('Næsta');
    expect(names(container)).not.toContain('Athuga');
  });

  it('opens the next column at once when it is right, and says so', () => {
    const { container } = render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    fillColumn(container, FIRST, 0);
    press(container, 'Athuga');

    expect(container.textContent).toContain(`Dálkurinn ${FIRST.columns[0].label} er réttur.`);
    expect(container.textContent).toContain(`dálkur 2 af 2: ${FIRST.columns[1].label}`);
    expect(names(container)).toContain('Athuga');
    expect(names(container)).not.toContain('Næsta');
    // The values just entered stand beside the new fields.
    expect(container.textContent).toContain('14,01 g');
  });
});

describe('Part 2: the last column', () => {
  it('gives a second try, then prints the answer and leaves Næsta alone', () => {
    const { container } = render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    fillColumn(container, FIRST, 0);
    press(container, 'Athuga');

    fillColumn(container, FIRST, 1, '0');
    press(container, 'Athuga');
    expect(names(container)).toEqual(expect.arrayContaining(['Reyna aftur', 'Næsta']));
    expect(container.textContent).not.toMatch(/rétt:/);
    expect(container.textContent).not.toContain('Samtals');

    press(container, 'Reyna aftur');
    press(container, 'Athuga');
    expect(names(container)).toContain('Næsta');
    expect(names(container)).not.toContain('Reyna aftur');
    expect(container.textContent).toMatch(/rétt: 82,24/);
    expect(container.textContent).toContain('Samtals 100,00 %');
  });

  it('says Rétt! with the result when it is right', () => {
    const { container } = render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    playTable(container, FIRST);
    expect(within(container).getByText('Rétt!')).toBeTruthy();
    expect(container.textContent).toContain('82,24 % N og 17,76 % H. Samtals 100,00 %.');
    expect(names(container)).toContain('Næsta');
  });
});

describe('Part 2: the run', () => {
  it('counts a compound unless a column had its values printed', () => {
    const onComplete = vi.fn();
    const { container } = render(<AefaScreen onComplete={onComplete} onBack={() => {}} />);
    const ui = within(container);

    // Right first time.
    playTable(container, AEFA_ITEMS[0]);
    press(container, 'Næsta');
    // One wrong try on a column, then right: a right second try counts.
    playTable(container, AEFA_ITEMS[1], 1);
    press(container, 'Næsta');
    // Two wrong tries print the values: the compound no longer counts.
    playTable(container, AEFA_ITEMS[2], 2);
    press(container, 'Næsta');
    // A last column left wrong does not count either.
    const fourth = AEFA_ITEMS[3];
    fourth.columns.slice(0, -1).forEach((_, i) => {
      fillColumn(container, fourth, i);
      press(container, 'Athuga');
    });
    fillColumn(container, fourth, fourth.columns.length - 1, '0');
    press(container, 'Athuga');
    press(container, 'Næsta');

    playTables(container, 4, TOTAL - 1);
    playTable(container, AEFA_ITEMS[TOTAL - 1]);
    expect(onComplete).not.toHaveBeenCalled();
    press(container, 'Sjá niðurstöður');

    expect(onComplete).toHaveBeenCalledOnce();
    expect(onComplete).toHaveBeenCalledWith(TOTAL - 2, TOTAL);
    expect(ui.getByRole('heading', { name: '2. Reikna reynsluformúlu' })).toBeTruthy();
    expect(ui.getByText(`${TOTAL - 2} af ${TOTAL} rétt`)).toBeTruthy();

    // Æfa aftur starts the run again from the first compound, of the other set.
    press(container, 'Æfa aftur');
    expect(ui.getByLabelText(`1 af ${TOTAL}`)).toBeTruthy();
    expect(container.textContent).toContain(AEFA_ROUNDS[1][0].name);
  });

  it('says where the student is, compound by compound', () => {
    const { container } = render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    const ui = within(container);
    expect(ui.getByLabelText(`1 af ${TOTAL}`)).toBeTruthy();
    playTable(container, AEFA_ITEMS[0]);
    press(container, 'Næsta');
    expect(ui.getByLabelText(`2 af ${TOTAL}`)).toBeTruthy();
  });

  it('can skip percent composition, which then is not counted', () => {
    const onComplete = vi.fn();
    const { container } = render(<AefaScreen onComplete={onComplete} onBack={() => {}} />);
    const ui = within(container);

    press(container, 'Beint í reynsluformúluna');
    const skipped = PERCENT_TABLES.length;
    expect(ui.getByLabelText(`${skipped + 1} af ${TOTAL}`)).toBeTruthy();
    expect(container.textContent).toContain('Reynsluformúla · dálkur 1 af 3: Mól');
    // The link belongs to percent composition and goes with it.
    expect(ui.queryByRole('button', { name: 'Beint í reynsluformúluna' })).toBeNull();

    playTables(container, skipped, TOTAL - 1);
    playTable(container, AEFA_ITEMS[TOTAL - 1]);
    press(container, 'Sjá niðurstöður');
    expect(onComplete).toHaveBeenCalledWith(TOTAL - skipped, TOTAL);
  });
});
