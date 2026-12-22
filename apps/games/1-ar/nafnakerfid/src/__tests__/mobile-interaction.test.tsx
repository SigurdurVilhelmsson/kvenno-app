// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { nameField, setup, t, toNameStep, tray } from './play';
import { Level2 } from '../components/Level2';
import { Level3 } from '../components/Level3';

setup();

/**
 * The phone pass changed how the answer field and the built name behave on a
 * phone, not what the levels ask. Where the page lands and where focus goes are
 * held by phone-scroll.test.tsx.
 */

describe('Stig 2 answer field on a phone keyboard', () => {
  it('turns off autocorrect, autocapitalise, autocomplete and spellcheck', () => {
    render(<Level2 t={t} onComplete={vi.fn()} onBack={vi.fn()} />);
    toNameStep();
    const input = nameField();
    expect(input.getAttribute('autocapitalize')).toBe('none');
    expect(input.getAttribute('autocorrect')).toBe('off');
    expect(input.getAttribute('autocomplete')).toBe('off');
    expect(input.getAttribute('spellcheck')).toBe('false');
  });

  // A field that takes focus by itself opens the keyboard over the formula on
  // a phone before the student has read the step.
  it('does not take focus by itself', () => {
    render(<Level2 t={t} onComplete={vi.fn()} onBack={vi.fn()} />);
    toNameStep();
    expect(document.activeElement).not.toBe(nameField());
  });
});

describe('Stig 3 built name', () => {
  it('reads as one capitalised word, with line-break chances only between parts', () => {
    render(<Level3 t={t} onComplete={vi.fn()} onBack={vi.fn()} />);
    const parts = within(tray()).getAllByRole('button').slice(0, 3);
    const texts = parts.map((b) => b.textContent ?? '');
    for (const part of parts) fireEvent.click(part);

    const joined = texts.join('');
    const expected = joined.charAt(0).toUpperCase() + joined.slice(1);
    const shown = screen.getByText(
      (_content, el) => el?.tagName === 'P' && el.textContent === expected
    );
    expect(shown.querySelectorAll('wbr')).toHaveLength(texts.length - 1);
  });
});
