// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { OxidationStateDisplay } from '../components/OxidationStateDisplay';
import { clockPastNextGuard } from './next-guard-clock';
import { check, pickLevel2, radios, startLevel2, verdictText, type Section } from './playthrough';

/**
 * Stig 2 asks "Hvað oxast?" under a diagram of the reaction. That diagram labelled the answer —
 * "↑ OXAST" on one species, "↓ AFOXAST" on the other, and "Na oxast: 0 → +1" beneath — before
 * the student had answered. Once that was fixed the labels came in with the first answer, so
 * they printed "Cl afoxast" above the second question, "Hvað afoxast?" — an answer shown before
 * it is given, which a count of right answers cannot count (mobile-pass decision 1 (b)). They now
 * come in with the second answer. Since 2026-12-22 an answer is picked and then checked with
 * `Athuga` (docs/game-ux-standard.md), so "answer" below means both. Queries are scoped to the
 * rendered container and every render is unmounted (vitest `retry: 2`, no RTL auto-cleanup).
 */
beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

clockPastNextGuard();

type Ui = ReturnType<typeof within>;

/** The oxidation-number diagram: the dark panel whose legend explains the badge colours. */
function diagram(ui: Ui): HTMLElement {
  const legend = ui.getByText('Neikvæð oxunartala');
  return legend.closest('.shadow-lg') as HTMLElement;
}

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

const LABELS = /OXAST|AFOXAST|oxast:|afoxast:|Tapar|Öðlast/;

/** Pick an option of item `index`, right or wrong, and check it. */
function answer(section: Section, index: number, right = true) {
  pickLevel2(section.container, index, right);
  check(section.ui);
}

const next = (ui: Ui) => fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));

/** Answer the first two questions of the first reaction, which is when the labels arrive. */
function pastSecondAnswer(section: Section) {
  answer(section, 0);
  next(section.ui);
  answer(section, 1);
}

describe('Stig 2 does not print the answer above its question', () => {
  it('shows the oxidation numbers but not which species is oxidised or reduced, until the second answer', () => {
    const section = startLevel2();
    const { ui } = section;
    wait(3000);
    const panel = diagram(ui);
    // The route to the answer stays: both oxidation numbers, before and after.
    expect(panel.querySelector('[aria-label="Oxunartala Na: +1"]')).not.toBeNull();
    expect(panel.querySelector('[aria-label="Oxunartala Cl: −1"]')).not.toBeNull();
    // The answer does not.
    expect(panel.textContent).not.toMatch(LABELS);

    // Not after the first answer either, nor while "Hvað afoxast?" is asked.
    answer(section, 0);
    wait(3000);
    expect(diagram(ui).textContent).not.toMatch(LABELS);
    next(ui);
    wait(3000);
    expect(ui.getByRole('heading', { name: 'Hvað afoxast?' })).toBeTruthy();
    expect(diagram(ui).textContent).not.toMatch(LABELS);

    // A wrong second answer brings them in as well: the verdict has then said both.
    answer(section, 1, false);
    wait(3000);
    expect(diagram(ui).textContent).toMatch(/↑ OXAST/);
    expect(diagram(ui).textContent).toMatch(/Na oxast: 0 → \+1/);
    expect(diagram(ui).textContent).toMatch(/Cl afoxast: 0 → −1/);
  });

  it('does not say what is reduced in the verdict on what is oxidised', () => {
    const section = startLevel2();
    answer(section, 0, false);
    // The first question's verdict, right or wrong, keeps the second question's answer back.
    expect(verdictText(section.container)).toContain('Rétt svar: Na');
    expect(verdictText(section.container)).not.toMatch(/afoxast/);
  });

  it('keeps the labels for the questions that reason from them, and hides them for the next reaction', () => {
    const section = startLevel2();
    const { ui } = section;
    pastSecondAnswer(section);
    for (let question = 2; question <= 3; question++) {
      next(ui);
      wait(3000);
      expect(diagram(ui).textContent, `question ${question + 1}`).toMatch(/↑ OXAST/);
      answer(section, question);
    }
    next(ui);
    wait(3000);
    expect(ui.getByText('Fe + CuSO₄ → FeSO₄ + Cu')).toBeTruthy();
    expect(diagram(ui).textContent).not.toMatch(/OXAST|AFOXAST|oxast:|afoxast:/);
  });

  it('does not replay the animation, and hide the explanation, when a hint is opened', () => {
    const section = startLevel2();
    const { ui } = section;
    pastSecondAnswer(section);
    next(ui);
    wait(3000);
    expect(diagram(ui).textContent).toMatch(/Na oxast:/);

    // The level's own hint button (the half-reaction tool below has one of its own).
    fireEvent.click(ui.getByRole('button', { name: 'Vísbending' }));
    wait(600); // past the 500 ms at which a restarted animation hides the explanation
    expect(diagram(ui).textContent).toMatch(/Na oxast:/);
  });
});

describe('Stig 2 answer order', () => {
  it('does not always put the species that is oxidised on the left', () => {
    // Six of the eight reactions list the oxidised species first, so "Hvað oxast?" was
    // answered by the left option three times in four.
    const orders = new Set<string>();
    for (let i = 0; i < 30 && orders.size < 2; i++) {
      const { container, unmount } = startLevel2();
      orders.add(
        radios(container)
          .map((option) => option.textContent)
          .join(',')
      );
      unmount();
    }
    expect(orders).toEqual(new Set(['Na,Cl', 'Cl,Na']));
  });

  it('grades by the text of the option, wherever the shuffle put it', () => {
    for (let i = 0; i < 6; i++) {
      const { container, ui, unmount } = startLevel2();
      fireEvent.click(ui.getByRole('radio', { name: 'Na' }));
      check(ui);
      expect(verdictText(container)).toContain('Rétt!');
      unmount();
    }
  });

  it('marks the pick in orange and nothing right or wrong on the options', () => {
    const { container, ui, unmount } = startLevel2();
    fireEvent.click(ui.getByRole('radio', { name: 'Cl' }));
    check(ui);
    for (const option of radios(container)) {
      expect(option.className).not.toMatch(/green|red/);
      expect((option as HTMLButtonElement).disabled).toBe(true);
    }
    expect(ui.getByRole('radio', { name: 'Cl' }).getAttribute('aria-checked')).toBe('true');
    unmount();
  });
});

describe('electron animation direction', () => {
  it('sends the electrons from the oxidised species toward the reduced one', () => {
    // 2Fe₂O₃ + 3C → 4Fe + 3CO₂ draws Fe first, but C is what gives electrons away.
    const { container } = render(
      <OxidationStateDisplay
        changes={[
          { element: 'Fe', before: 3, after: 0 },
          { element: 'C', before: 0, after: 4 },
        ]}
      />
    );
    wait(600);
    expect(container.querySelectorAll('.animate-electron-transfer-left')).toHaveLength(4);
    expect(container.querySelectorAll('.animate-electron-transfer')).toHaveLength(0);
  });

  it('keeps the left-to-right flight where the oxidised species is drawn first', () => {
    const { container } = render(
      <OxidationStateDisplay
        changes={[
          { element: 'Na', before: 0, after: 1 },
          { element: 'Cl', before: 0, after: -1 },
        ]}
      />
    );
    wait(600);
    expect(container.querySelectorAll('.animate-electron-transfer')).toHaveLength(1);
    expect(container.querySelectorAll('.animate-electron-transfer-left')).toHaveLength(0);
  });

  it('draws no electrons while the verdict is hidden', () => {
    const { container } = render(
      <OxidationStateDisplay
        revealVerdict={false}
        changes={[
          { element: 'Na', before: 0, after: 1 },
          { element: 'Cl', before: 0, after: -1 },
        ]}
      />
    );
    wait(600);
    expect(container.querySelectorAll('[class*="animate-electron-transfer"]')).toHaveLength(0);
    expect(container.textContent).not.toMatch(/OXAST|AFOXAST/);
  });
});
