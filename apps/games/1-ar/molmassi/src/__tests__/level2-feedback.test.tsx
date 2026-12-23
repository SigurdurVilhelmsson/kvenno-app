// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import {
  TITLES,
  check,
  entryAlert,
  field,
  retry,
  setup,
  verdict,
  verdictText,
  write,
} from './play';
import { Level2, NOT_POSITIVE, unreadableAnswerMessage } from '../components/Level2';

/**
 * What Stig 2 shows after Athuga.
 *
 * - The worked solution was once printed twice after every answer: in
 *   FeedbackPanel's "Af hverju?" and again in the "Útreikningur" box beneath
 *   it. It is printed once, and only when the answer is out, since its last
 *   line is the answer (`docs/game-ux-standard.md`).
 * - An answer the parser could not read did nothing at all: no feedback, no
 *   message, the button still live. It is asked for again under the field,
 *   and is not a try.
 * - The reference card gave three factors for four kinds of conversion: on a
 *   replay, which skips the teaching page, nothing on screen gave the molar
 *   volume a gas question needs.
 */

setup();

function start() {
  return render(<Level2 title={TITLES[2]} onBack={vi.fn()} onComplete={vi.fn()} initialProgress />);
}

/** Every worked solution's first line starts with this; the reference card does not. */
const SOLUTION_HEADING = 'Einingagreining:';

function count(text: string, needle: string): number {
  return text.split(needle).length - 1;
}

describe('Stig 2 feedback', () => {
  it('prints the worked solution once, and only when the answer is out', () => {
    const { container } = start();
    write('0,000001');
    check();
    expect(verdictText()).toContain('Rangt');
    expect(count(container.textContent ?? '', SOLUTION_HEADING)).toBe(0);
    expect(verdictText()).not.toContain('Útreikningur:');

    retry();
    write('0,000002');
    check();
    expect(verdictText()).toContain('Útreikningur:');
    expect(count(container.textContent ?? '', SOLUTION_HEADING)).toBe(1);
    // The reason is in the open: the panel's "Af hverju?" starts expanded.
    expect(verdictText()).toContain('Rétt svar er');
  });

  it('asks again when an answer cannot be read, instead of doing nothing', () => {
    start();
    // Half a power of ten: the parser refuses it rather than grade the mantissa.
    write('3,5 × 10');
    check();
    expect(entryAlert()).toMatch(/Ógilt gildi/);
    expect(field().getAttribute('aria-invalid')).toBe('true');
    expect(verdict()).toBeNull();

    // Typing again clears it.
    write('3,5');
    expect(entryAlert()).toBeNull();
  });

  it('asks again for zero or less, which no amount here is', () => {
    start();
    write('0');
    check();
    expect(entryAlert()).toBe(NOT_POSITIVE);
    expect(verdict()).toBeNull();
    write('-2');
    check();
    expect(entryAlert()).toBe(NOT_POSITIVE);
    expect(verdict()).toBeNull();
  });

  it('suggests the notation the keyboard can type', () => {
    expect(unreadableAnswerMessage('text')).toContain('2,5e20');
    expect(unreadableAnswerMessage('decimal')).not.toContain('e24');
  });

  it('keeps all four conversion factors beside the question', () => {
    const { container } = start();
    const question = container.querySelector('#molmassi-l2-question');
    // In one column the card stands above the question, which is against the field.
    const card = question?.previousElementSibling;
    expect(card?.querySelector('h2')?.textContent).toBe('Einingagreining — umreikningsstuðlar');
    expect(card?.textContent).toContain('(1 mól / M g)');
    expect(card?.textContent).toContain('(M g / 1 mól)');
    expect(card?.textContent).toContain('(6,022×10²³ / 1 mól)');
    expect(card?.textContent).toContain('mól → L af gasi við STP');
    expect(card?.textContent).toContain('(22,4 L / 1 mól)');
  });

  it('names the unit of the answer beside the field', () => {
    start();
    // The first problem of every run asks for moles from grams.
    expect(field().labels?.[0]?.textContent).toBe('Svar (mól):');
  });
});
