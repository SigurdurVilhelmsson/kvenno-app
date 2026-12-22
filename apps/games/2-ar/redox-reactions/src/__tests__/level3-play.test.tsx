// @vitest-environment jsdom
import { cleanup, fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import {
  LEVEL3_TOTAL,
  check,
  elementSymbol,
  playLevel3,
  startLevel3,
  verdictText,
} from './playthrough';
import { problems } from '../data/half-reactions';

/**
 * Stig 3 played through its real buttons. Queries are scoped to the rendered container (vitest
 * `retry: 2`, no RTL auto-cleanup), and every render is unmounted: the answer fields are found by
 * `<label htmlFor>`, and a leftover copy of the level would answer to the same id.
 */
afterEach(cleanup);
clockPastNextGuard();

type Ui = ReturnType<typeof startLevel3>['ui'];

/** Answers the identify step of the first problem and returns the verdict text. */
function identify(ui: Ui, container: HTMLElement, oxidized: string, reduced: string) {
  fireEvent.change(ui.getByLabelText('Hvað oxast?'), { target: { value: oxidized } });
  fireEvent.change(ui.getByLabelText('Hvað afoxast?'), { target: { value: reduced } });
  check(ui);
  return verdictText(container);
}

describe('Stig 3 can be finished', () => {
  it('goes from each balanced equation on, through all six problems, to its result', () => {
    // The balanced-equation step once had no button: the only one sat inside the verdict, which
    // was cleared on the way to that step, so the level stopped at the first problem.
    const run = playLevel3('correct');
    expect(run).toMatchObject({ correct: LEVEL3_TOTAL, total: LEVEL3_TOTAL, reports: 1 });
    expect(run.result).toContain(`${LEVEL3_TOTAL} af ${LEVEL3_TOTAL} rétt`);
  });

  it('says where the student is: the step out of 24 in the bar, the problem on the card', () => {
    const { container, ui, unmount } = startLevel3();
    expect(ui.getByLabelText(`1 af ${LEVEL3_TOTAL}`)).toBeTruthy();
    expect(container.textContent).toContain(`Dæmi 1 af ${problems.length}`);
    expect(ui.getByRole('img', { name: 'Skref 1 af 4' })).toBeTruthy();
    unmount();
  });
});

describe('Stig 3 reads a species the way a phone keyboard types it', () => {
  it('accepts every problem answered in plain ASCII, as a phone keyboard writes it', () => {
    // Cu²⁺ → Cu2+, O₂ → O2, Br⁻ → Br-, with the trailing space a word suggestion leaves.
    const ascii = (s: string) =>
      s
        .replace(/[²]/g, '2')
        .replace(/[³]/g, '3')
        .replace(/[⁺]/g, '+')
        .replace(/[⁻]/g, '-')
        .replace(/[₂]/g, '2') + ' ';
    expect(playLevel3('correct', { identify: ascii }).correct).toBe(LEVEL3_TOTAL);
  });

  it('accepts the species exactly as the question prints it', () => {
    expect(playLevel3('correct', { identify: (s) => s }).correct).toBe(LEVEL3_TOTAL);
  });

  it('still accepts the bare element symbol, as it always has', () => {
    expect(playLevel3('correct', { identify: elementSymbol }).correct).toBe(LEVEL3_TOTAL);
  });

  it('rejects the product in place of the species, a wrong charge, and a swapped pair', () => {
    for (const [ox, red] of [
      ['Zn2+', 'Cu2+'], // Zn²⁺ is what Zn becomes, not what is oxidised
      ['Zn', 'Cu+'], // the wrong charge on copper
      ['Cu', 'Zn'], // the two swapped
    ]) {
      const { container, ui, unmount } = startLevel3();
      expect(identify(ui, container, ox, red), `${ox}, ${red}`).toContain('Rangt');
      unmount();
    }
  });

  it('says so when the product was typed where the reactant is asked for', () => {
    const { container, ui, unmount } = startLevel3();
    const verdict = identify(ui, container, 'Zn2+', 'Cu2+');
    expect(verdict).toContain('Svarið við „Hvað oxast?“ stenst ekki.');
    expect(verdict).toContain('Spurt er um efnin vinstra megin við örina, ekki myndefnin.');
    unmount();
  });

  it('does not check a field holding nothing but a space', () => {
    const { container, ui, unmount } = startLevel3();
    fireEvent.change(ui.getByLabelText('Hvað oxast?'), { target: { value: 'Zn' } });
    fireEvent.change(ui.getByLabelText('Hvað afoxast?'), { target: { value: ' ' } });
    expect((ui.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement).disabled).toBe(true);
    expect(container.querySelector('.feedback-panel')).toBeNull();
    unmount();
  });
});

describe('Stig 3 counts are whole numbers', () => {
  it('marks every whole number but 2 wrong where the answer is 2', () => {
    for (const value of ['0', '4', '1']) {
      const { container, ui, unmount } = startLevel3();
      expect(identify(ui, container, 'Zn', 'Cu')).toContain('Rétt!');
      fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));
      fireEvent.change(ui.getByRole('spinbutton'), { target: { value } });
      check(ui);
      expect(verdictText(container), value).toContain('Rangt');
      unmount();
    }
  });
});

describe('Stig 3 example placeholder', () => {
  it('is not the answer to any problem', () => {
    // "t.d. Zn" sat in the "Hvað oxast?" field of the first problem, whose answer is Zn.
    const { ui, unmount } = startLevel3();
    const placeholder = ui.getByLabelText('Hvað oxast?').getAttribute('placeholder') ?? '';
    const example = placeholder.replace(/^t\.d\.\s*/, '');
    expect(example).not.toBe('');
    for (const p of problems) {
      for (const species of [p.oxidationHalf.species, p.reductionHalf.species]) {
        expect(elementSymbol(species)).not.toBe(example);
      }
    }
    unmount();
  });
});
