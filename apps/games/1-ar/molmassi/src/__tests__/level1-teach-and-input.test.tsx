// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import { parseStudentNumber } from '@shared/utils';

import {
  TITLES,
  begin,
  button,
  check,
  entryAlert,
  field,
  onward,
  setup,
  startLevel1,
  verdict,
  write,
} from './play';
import { Level1 } from '../components/Level1';

/**
 * Two Stig 1 defects of the kind Stig 2 had.
 *
 * - The water example added `2,016 + 16,00` and printed the total as
 *   `18,015` — the molar mass with oxygen at 15,999, not the 16,00 on the same
 *   screen. A worked sum has to add up to what it shows.
 * - An answer `parseStudentNumber` could not read (`≈ 18`, `abc`) did nothing
 *   at all when Athuga was tapped: no feedback, no message. It is asked for
 *   again in a line under the field, and is not a try
 *   (`docs/game-ux-standard.md`).
 */

setup();

function start() {
  return render(<Level1 title={TITLES[1]} onBack={vi.fn()} onComplete={vi.fn()} />);
}

function decimals(written: string): number {
  return written.includes(',') ? written.split(',')[1].length : 0;
}

/** Every `a + b = c g/mól` on screen adds up, to the fewest decimals among its terms. */
function expectSumsAddUp(text: string) {
  // Either spelling of the unit, so this checks the arithmetic and nothing else.
  const sums = [...text.matchAll(/([\d,]+) \+ ([\d,]+) = ([\d,]+) g\/m[oó]l/g)];
  expect(sums.length, text).toBeGreaterThan(0);
  for (const [line, a, b, total] of sums) {
    const places = Math.min(decimals(a), decimals(b));
    const expected = (parseStudentNumber(a) + parseStudentNumber(b)).toFixed(places);
    expect(total.replace(',', '.'), line).toBe(expected);
  }
}

describe('Stig 1 teaching pages', () => {
  it('open under the level’s bar and go on with Áfram, Áfram, Byrja', () => {
    start();
    expect(screen.getByRole('heading', { level: 1, name: TITLES[1] })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Hvað er mólmassi?' })).toBeTruthy();
    onward();
    expect(screen.getByRole('heading', { level: 2, name: 'Dæmi: vatn, H₂O' })).toBeTruthy();
    onward();
    expect(screen.getByRole('heading', { level: 2, name: 'Dæmi: koldíoxíð, CO₂' })).toBeTruthy();
    expect(button('Áfram')).toBeNull();
    begin();
    expect(field()).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1, name: TITLES[1] })).toBeTruthy();
  });

  it('add up to the totals they print', () => {
    const { container } = start();
    onward();
    expectSumsAddUp(container.textContent ?? '');
    onward();
    expectSumsAddUp(container.textContent ?? '');
  });
});

describe('Stig 1 answer field', () => {
  it('asks again for an answer that cannot be read, instead of doing nothing', () => {
    start();
    startLevel1();

    write('≈ 18');
    check();
    expect(entryAlert()).toMatch(/Þetta er ekki hægt að lesa sem tölu/);
    expect(field().getAttribute('aria-invalid')).toBe('true');
    // Nothing was graded.
    expect(verdict()).toBeNull();

    // Typing again clears it.
    write('18');
    expect(entryAlert()).toBeNull();
    expect(field().getAttribute('aria-invalid')).toBeNull();
  });

  it('asks again for zero, which no molar mass is', () => {
    start();
    startLevel1();
    write('0');
    check();
    expect(entryAlert()).toMatch(/stærri en núll/);
    expect(verdict()).toBeNull();
  });

  it('spends no try on an entry it cannot read', () => {
    start();
    startLevel1();
    write('abc');
    check();
    write('≈ 18');
    check();
    // The first number checked is still the first try: it may be tried again.
    write('5000');
    check();
    expect(verdict()).not.toBeNull();
    expect(button('Reyna aftur')).not.toBeNull();
  });

  it('does not check an empty field', () => {
    start();
    startLevel1();
    expect((button('Athuga') as HTMLButtonElement).disabled).toBe(true);
    write('   ');
    expect((button('Athuga') as HTMLButtonElement).disabled).toBe(true);
  });
});
