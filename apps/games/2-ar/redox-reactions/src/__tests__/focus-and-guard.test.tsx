// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { NaermyndScreen } from '../components/NaermyndScreen';
import {
  check,
  pickLevel2,
  startKerspenna,
  startLevel1,
  startLevel2,
  startLevel3,
  typeNumber,
  verdictText,
} from './playthrough';

/**
 * Focus and the double-tap guard (vertical-scroll design, P3). After an answer, focus moves to
 * the verdict, not to a button, so a second Enter lands on nothing; every button that appears
 * with the verdict ignores a press within 400 ms of appearing, so a second tap cannot skip the
 * verdict unread; `Næsta` moves focus to the new question, and `Reyna aftur` back to the field,
 * since the button that was pressed has gone and focus would otherwise fall to <body>.
 *
 * The guard reads `performance.now()`, driven by hand here; fake timers run the frame the
 * focus waits for. Queries are scoped to the rendered container (vitest `retry: 2`).
 */
let clock = 1000;
beforeEach(() => {
  vi.useFakeTimers();
  clock = 1000;
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});

/** The frame the focus move waits for. */
const frame = () =>
  act(() => {
    vi.advanceTimersByTime(50);
  });

const focused = () => document.activeElement as HTMLElement | null;

/** The verdict group focus lands in after a check. */
function expectVerdictFocused(text: 'Rétt!' | 'Rangt') {
  expect(focused()?.getAttribute('role')).toBe('group');
  expect(focused()?.getAttribute('aria-label')).toBe('Niðurstaða');
  expect(focused()?.textContent).toContain(text);
}

describe('1. Oxunartölur', () => {
  it('checks the answer on Enter in the field', () => {
    const { container, ui } = startLevel1();
    const field = ui.getByRole('spinbutton', { name: 'Oxunartala' });
    fireEvent.change(field, { target: { value: '-1' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(verdictText(container)).toContain('Oxunartala Cl í NaCl er −1');
  });

  it('focuses the verdict, drops an early Reyna aftur, then focuses the field again', () => {
    const { container, ui } = startLevel1();
    typeNumber(ui, 99);
    const athuga = ui.getByRole('button', { name: 'Athuga' });
    fireEvent.click(athuga);
    frame();
    expectVerdictFocused('Rangt');
    // Athuga is gone, not relabelled: the row after a check is made of other elements.
    expect(athuga.isConnected).toBe(false);

    // A second tap 150 ms after the first lands on nothing, on either button.
    clock += 150;
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));
    expect(verdictText(container)).toContain('Rangt');
    expect(ui.getByLabelText('1 af 10')).toBeTruthy();

    clock += 400;
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    frame();
    expect(container.querySelector('.feedback-panel')).toBeNull();
    const field = ui.getByRole('spinbutton', { name: 'Oxunartala' }) as HTMLInputElement;
    expect(focused()).toBe(field);
    expect(field.value).toBe('99');
  });

  it('Enter within 400 ms of "Reyna aftur" spends no try on the answer just marked wrong', () => {
    const { container, ui } = startLevel1();
    typeNumber(ui, 99);
    check(ui);
    frame();
    clock += 500;
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    frame();
    const field = ui.getByRole('spinbutton', { name: 'Oxunartala' });

    // The second Enter of a double press lands in the field, which keeps what was typed.
    clock += 150;
    fireEvent.keyDown(field, { key: 'Enter' });
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    expect(container.querySelector('.feedback-panel')).toBeNull();

    clock += 400;
    fireEvent.keyDown(field, { key: 'Enter' });
    frame();
    expectVerdictFocused('Rangt');
    expect(ui.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('moves focus to the next question on Næsta', () => {
    const { ui } = startLevel1();
    typeNumber(ui, -1);
    check(ui);
    frame();
    expectVerdictFocused('Rétt!');
    clock += 500;
    fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));
    expect(ui.getByLabelText('2 af 10')).toBeTruthy();
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
    expect(focused()?.textContent).toMatch(/Hver er oxunartala O í þessu efnasambandi\?/);
  });

  it('focuses the hint when it is opened, not <body>', () => {
    const { ui } = startLevel1();
    fireEvent.click(ui.getByRole('button', { name: 'Vísbending' }));
    frame();
    expect(focused()?.textContent).toMatch(/Natríum er \+1 og summan er 0/);
  });
});

describe('2. Greina redox-hvörf', () => {
  it('focuses the verdict, drops an early Næsta, then focuses the next question', () => {
    const { container, ui } = startLevel2();
    pickLevel2(container, 0, true);
    check(ui);
    frame();
    expectVerdictFocused('Rétt!');

    clock += 150;
    fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));
    expect(ui.getByRole('heading', { name: 'Hvaða frumefni oxast?' })).toBeTruthy();

    clock += 400;
    fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));
    expect(ui.getByRole('heading', { name: 'Hvaða frumefni afoxast?' })).toBeTruthy();
    expect(focused()?.textContent).toBe('Hvaða frumefni afoxast?');
  });

  it('moves focus to the new reaction, not only its question, when one opens', () => {
    const { container, ui } = startLevel2();
    for (let question = 0; question < 4; question++) {
      pickLevel2(container, question, true);
      check(ui);
      clock += 500;
      fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));
    }
    expect(focused()?.textContent).toMatch(/Fe \+ CuSO₄ → FeSO₄ \+ Cu/);
  });

  it('focuses the hint when it is opened', () => {
    const { ui } = startLevel2();
    fireEvent.click(ui.getByRole('button', { name: 'Vísbending' }));
    frame();
    expect(focused()?.tagName).toBe('P');
    expect(focused()?.textContent).toContain('💡');
  });
});

describe('3. Stilla redox-jöfnur', () => {
  it('focuses the verdict, drops an early Næsta, then focuses the next step', () => {
    const { ui } = startLevel3();
    // The bar carries the level's one name (decision 84), the same as the menu card's.
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe('3. Stilla redox-jöfnur');

    fireEvent.change(ui.getByLabelText('Hvað oxast?'), { target: { value: 'Zn' } });
    fireEvent.change(ui.getByLabelText('Hvað afoxast?'), { target: { value: 'Cu' } });
    check(ui);
    frame();
    expectVerdictFocused('Rétt!');

    clock += 150;
    fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));
    expect(ui.queryByText('Skref 2: Oxunarhálfhvarf')).toBeNull();

    clock += 400;
    fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));
    expect(focused()?.textContent).toBe('Skref 2: Oxunarhálfhvarf');
  });

  it('a double tap on the free hint opens that one alone, and each focuses the hint', () => {
    const { ui } = startLevel3();
    fireEvent.change(ui.getByLabelText('Hvað oxast?'), { target: { value: 'Zn' } });
    fireEvent.change(ui.getByLabelText('Hvað afoxast?'), { target: { value: 'Cu' } });
    check(ui);
    clock += 500;
    fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));

    // Step 2 of the first reaction: behind the free hint stands the step's answer, 2 electrons.
    fireEvent.click(ui.getByRole('button', { name: 'Vísbending' }));
    frame();
    expect(focused()?.textContent).toContain('Hver rafeind er −1');
    const costly = () => ui.getByRole('button', { name: /^Sýna svarið/ });
    clock += 150;
    fireEvent.click(costly());
    expect(ui.queryByText('Rétt svar: 2 e⁻')).toBeNull();

    clock += 400;
    fireEvent.click(costly());
    frame();
    expect(focused()?.textContent).toContain('Hver rafeind er −1');
    expect(focused()?.textContent).toContain('Rétt svar: 2 e⁻');
    expect(ui.queryByRole('button', { name: /^Sýna svarið/ })).toBeNull();
  });

  it('"Reyna aftur" focuses the step\'s first field, with what was typed', () => {
    const { ui } = startLevel3();
    fireEvent.change(ui.getByLabelText('Hvað oxast?'), { target: { value: 'Xx' } });
    fireEvent.change(ui.getByLabelText('Hvað afoxast?'), { target: { value: 'Yy' } });
    check(ui);
    frame();
    expectVerdictFocused('Rangt');
    clock += 500;
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    frame();
    const field = ui.getByLabelText('Hvað oxast?') as HTMLInputElement;
    expect(focused()).toBe(field);
    expect(field.value).toBe('Xx');
  });

  it('Enter within 400 ms of "Reyna aftur" spends no try on the step just marked wrong', () => {
    const { container, ui } = startLevel3();
    fireEvent.change(ui.getByLabelText('Hvað oxast?'), { target: { value: 'Xx' } });
    fireEvent.change(ui.getByLabelText('Hvað afoxast?'), { target: { value: 'Yy' } });
    check(ui);
    frame();
    clock += 500;
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    frame();

    clock += 150;
    fireEvent.keyDown(ui.getByLabelText('Hvað oxast?'), { key: 'Enter' });
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    expect(container.querySelector('.feedback-panel')).toBeNull();

    clock += 400;
    fireEvent.keyDown(ui.getByLabelText('Hvað oxast?'), { key: 'Enter' });
    frame();
    expectVerdictFocused('Rangt');
    expect(ui.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });
});

describe('Kerspenna', () => {
  it('focuses the verdict, then the field again on Reyna aftur and the question on Næsta', () => {
    const { ui } = startKerspenna(() => (clock += 500));
    const field = () => ui.getByLabelText(/^Svar í/) as HTMLInputElement;
    fireEvent.change(field(), { target: { value: '-0,59' } });
    fireEvent.keyDown(field(), { key: 'Enter' });
    frame();
    expectVerdictFocused('Rangt');

    clock += 500;
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    frame();
    expect(focused()).toBe(field());
    expect(field().value).toBe('-0,59');

    fireEvent.change(field(), { target: { value: '0,59' } });
    clock += 500;
    check(ui);
    frame();
    expectVerdictFocused('Rétt!');
    clock += 500;
    fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));
    expect(ui.getByLabelText('2 af 10')).toBeTruthy();
    expect(focused()?.tagName).toBe('H2');
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
  });

  it('Enter within 400 ms of "Reyna aftur" spends no try on the number just marked wrong', () => {
    const { container, ui } = startKerspenna(() => (clock += 500));
    const field = () => ui.getByLabelText(/^Svar í/) as HTMLInputElement;
    fireEvent.change(field(), { target: { value: '-0,59' } });
    check(ui);
    frame();
    clock += 500;
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    frame();

    clock += 150;
    fireEvent.keyDown(field(), { key: 'Enter' });
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    expect(container.querySelector('.feedback-panel')).toBeNull();

    clock += 400;
    fireEvent.keyDown(field(), { key: 'Enter' });
    frame();
    expectVerdictFocused('Rangt');
    expect(ui.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });
});

describe('Nærmynd', () => {
  it('drops the second tap of a double tap on Áfram, and focuses each new step', () => {
    const onBack = vi.fn();
    const { container } = render(<NaermyndScreen onBack={onBack} />);
    const ui = within(container);
    // The section opens on its prediction; the scenes follow it.
    fireEvent.click(ui.getAllByRole('radio')[0]);
    fireEvent.click(ui.getByRole('button', { name: 'Sjá hvað gerist' }));
    clock += 500;
    fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));
    expect(ui.getByLabelText('1 af 5')).toBeTruthy();
    clock += 500;
    fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));
    expect(ui.getByLabelText('2 af 5')).toBeTruthy();
    expect(focused()?.tagName).toBe('H3');
    clock += 150;
    fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));
    expect(ui.getByLabelText('2 af 5')).toBeTruthy();

    // The last step's way on is the menu, guarded the same way.
    fireEvent.click(ui.getByRole('button', { name: /^5\. / }));
    clock += 150;
    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(onBack).not.toHaveBeenCalled();
    clock += 400;
    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe('screen swaps', () => {
  it('focus the section name in its bar, and back on the menu the first level not yet done', () => {
    localStorage.setItem(
      'redox-reactions-progress',
      JSON.stringify({
        level1Completed: true,
        level1Score: 90,
        level2Completed: false,
        level2Score: 0,
        level3Completed: false,
        level3Score: 0,
        totalGamesPlayed: 1,
      })
    );
    const { container } = render(<App />);
    const ui = within(container);
    for (const [card, name] of [
      [/Nærmynd/, 'Nærmynd'],
      [/3\. Stilla redox-jöfnur/, '3. Stilla redox-jöfnur'],
      [/Kerspenna/, 'Kerspenna'],
    ] as const) {
      fireEvent.click(ui.getByRole('button', { name: card }));
      expect(focused()?.tagName).toBe('H1');
      expect(focused()?.textContent).toBe(name);

      fireEvent.click(ui.getByRole('button', { name: /Til baka/ }));
      const next = ui.getByRole('button', { name: /2\. Greina redox-hvörf/ });
      expect(next.getAttribute('data-level-card')).toBe('2');
      expect(focused()).toBe(next);
    }
  });
});
