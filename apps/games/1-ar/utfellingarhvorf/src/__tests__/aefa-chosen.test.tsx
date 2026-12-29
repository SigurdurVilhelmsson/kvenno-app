import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AefaScreen } from '../components/AefaScreen';
import { SOLUBILITY_RULES, optionText } from '../data/ions';

/**
 * Year-1 audit, Phase 0 item 6 (2026-11-15). Part 2 is select-then-check, and
 * colour was the only cue to what was chosen before Athuga. Each question is
 * a group of radio buttons since 2026-12-22, as every choice on the platform
 * is (`docs/game-ux-standard.md`), so the chosen one says so itself.
 */

describe('Part 2 marks the chosen answers for a screen reader', () => {
  it('checks the chosen answer and the chosen rule, and nothing else', () => {
    render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    expect(
      screen.getByRole('radiogroup', { name: 'Er efnið auðleyst eða torleyst í vatni?' })
    ).toBeTruthy();
    expect(screen.getByRole('radiogroup', { name: 'Hvaða regla ræður því?' })).toBeTruthy();

    const soluble = screen.getByRole('radio', { name: 'Auðleyst' });
    const insoluble = screen.getByRole('radio', { name: 'Torleyst' });
    expect([soluble, insoluble].map((b) => b.getAttribute('aria-checked'))).toEqual([
      'false',
      'false',
    ]);
    fireEvent.click(insoluble);
    expect([soluble, insoluble].map((b) => b.getAttribute('aria-checked'))).toEqual([
      'false',
      'true',
    ]);

    const rules = SOLUBILITY_RULES.map((r) => screen.getByRole('radio', { name: optionText(r) }));
    expect(rules.every((b) => b.getAttribute('aria-checked') === 'false')).toBe(true);
    fireEvent.click(rules[1]);
    expect(rules.map((b) => b.getAttribute('aria-checked'))).toEqual(
      rules.map((_, i) => String(i === 1))
    );
  });

  it('has no "Athuga" to press until both questions are answered', () => {
    render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    const check = () => screen.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement;
    expect(check().disabled).toBe(true);
    fireEvent.click(screen.getByRole('radio', { name: 'Auðleyst' }));
    expect(check().disabled).toBe(true);
    fireEvent.click(screen.getByRole('radio', { name: optionText(SOLUBILITY_RULES[0]) }));
    expect(check().disabled).toBe(false);
  });
});
