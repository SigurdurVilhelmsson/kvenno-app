import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { answerText, CHANGES, changeLabel, equationOf, ITEMS, SIGNS } from '../data/formerki';
import { changeOf, signOf, type Change, type Sign } from '../utils/entropy-sign';
import {
  clockPastGuards,
  has,
  isRight,
  next,
  panel,
  position,
  press,
  reason,
  resultCount,
  stubBrowser,
  verdictGroup,
} from './play';

/**
 * Formerki ΔS, played through the menu as a student would: the teaching page, then the twelve
 * equations on the shared practice loop, with the reason and the sign checked together.
 */

clockPastGuards();

beforeEach(() => {
  localStorage.clear();
  stubBrowser();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const TOTAL = ITEMS.length;

/** Open the section from the menu and go on to the equations. */
function practise() {
  const { container } = render(<App />);
  press(container, /Formerki ΔS/);
  press(container, 'Byrja');
  return container;
}

/** The item on screen, by the equation it prints. */
function onScreen(container: HTMLElement) {
  const printed = container.querySelector('[data-item-equation]')?.textContent;
  const item = ITEMS.find((i) => equationOf(i) === printed);
  if (!item) throw new Error(`No item prints "${printed}"`);
  return item;
}

const signLabel = (sign: Sign) => SIGNS.find(({ id }) => id === sign)!.label;

const option = (container: HTMLElement, name: string) =>
  within(container).getByRole('radio', { name }) as HTMLButtonElement;

function pick(container: HTMLElement, change: Change, sign: Sign) {
  fireEvent.click(option(container, changeLabel(change)));
  fireEvent.click(option(container, signLabel(sign)));
}

function answer(container: HTMLElement, change: Change, sign: Sign) {
  pick(container, change, sign);
  press(container, 'Athuga');
}

function answerRight(container: HTMLElement) {
  const change = changeOf(onScreen(container));
  answer(container, change, signOf(change));
}

/** A reading that is wrong for the item on screen, with the sign that goes with it. */
function answerWrong(container: HTMLElement) {
  const right = changeOf(onScreen(container));
  const change = CHANGES.find(({ id }) => id !== right && signOf(id) !== signOf(right))!.id;
  answer(container, change, signOf(change));
}

const check = (container: HTMLElement) =>
  within(container).getByRole('button', { name: 'Athuga' }) as HTMLButtonElement;

describe('the teaching page', () => {
  it('explains before it asks, and counts nothing', () => {
    const { container } = render(<App />);
    press(container, /Formerki ΔS/);
    expect(position(container)).toBeNull();
    expect(within(container).queryAllByRole('radio')).toHaveLength(0);
    expect(
      within(container)
        .getAllByRole('heading', { level: 2 })
        .map((h) => h.textContent)
    ).toEqual(['Gasið vegur þyngst', 'Þrjár spurningar, í þessari röð']);
    const rows = [...container.querySelectorAll('[data-formerki-bars] tr')];
    expect(rows.map((r) => r.querySelector('th')!.textContent)).toEqual([
      'C(s)',
      'H₂O(l)',
      'NaCl(s)',
      'CH₄(g)',
      'N₂(g)',
      'O₂(g)',
      'CO₂(g)',
    ]);
    // No brace that keeps a unit on one line is printed.
    expect(container.textContent).not.toMatch(/[{}]/);
    press(container, 'Byrja');
    expect(position(container)).toBe(`1 af ${TOTAL}`);
  });
});

describe('an equation', () => {
  it('is checked only once both the change and the sign are picked', () => {
    const container = practise();
    expect(check(container).disabled).toBe(true);
    fireEvent.click(option(container, changeLabel('gasUp')));
    expect(check(container).disabled).toBe(true);
    fireEvent.click(option(container, signLabel('plus')));
    expect(check(container).disabled).toBe(false);
  });

  it('counts only when both are right', () => {
    const container = practise();
    // Water boils: the right sign for the wrong reason.
    answer(container, 'solidGoes', 'plus');
    expect(isRight(container)).toBe(false);
    expect(reason(container)).toMatch(/Ekkert efni í jöfnunni er merkt \(s\)/);
    press(container, 'Reyna aftur');
    // The right reason and the wrong sign.
    answer(container, 'gasUp', 'minus');
    expect(isRight(container)).toBe(false);
  });

  it('says on a first try which half is wrong, and prints no answer', () => {
    const container = practise();
    answer(container, 'gasUp', 'minus');
    expect(reason(container)).toBe('Þú last breytinguna rétt. Hvað segir hún þá um formerkið?');
    expect(verdictGroup(container)!.textContent).not.toContain('Rétt svar');
    expect(verdictGroup(container)!.textContent).not.toContain('118,8');
    press(container, 'Reyna aftur');
    // Both picks are kept, so only the wrong half needs changing.
    expect(option(container, changeLabel('gasUp')).getAttribute('aria-checked')).toBe('true');
    fireEvent.click(option(container, signLabel('plus')));
    press(container, 'Athuga');
    expect(isRight(container)).toBe(true);
    expect(verdictGroup(container)!.textContent).toContain('Mól af gasi: 0 fyrir, 1 eftir.');
    expect(verdictGroup(container)!.textContent).toContain('ΔS° = 188,8 − 70,0 = +118,8 J/(mól·K)');
  });

  it('prints the answer, the count and the working after a second wrong try', () => {
    const container = practise();
    answerWrong(container);
    press(container, 'Reyna aftur');
    answerWrong(container);
    expect(panel(container)).toContain(answerText(ITEMS[0]));
    expect(verdictGroup(container)!.textContent).toContain('ΔS° = ');
    expect(has(container, 'Reyna aftur')).toBe(false);
  });

  it('says of equal moles of gas that the count does not settle the sign', () => {
    const container = practise();
    for (let i = 0; i < 3; i++) {
      answerRight(container);
      next(container);
    }
    expect(onScreen(container).id).toBe('nituroxid');
    answerRight(container);
    expect(verdictGroup(container)!.textContent).toContain('Talningin sker ekki úr.');
    expect(verdictGroup(container)!.textContent).toContain('+24,8');
  });

  it('opens its hint for nothing, and moves focus to it', async () => {
    const container = practise();
    press(container, 'Vísbending');
    const hint = within(container).getByRole('group', { name: 'Vísbending' });
    expect(hint.textContent).toContain('Teldu fyrst mólin sem eru merkt (g).');
    expect(hint.textContent).not.toMatch(/[{}]/);
    await waitFor(() => expect(document.activeElement).toBe(hint));
    expect(has(container, /Vísbending/)).toBe(false);
    answerRight(container);
    expect(isRight(container)).toBe(true);
    expect(panel(container)).not.toMatch(/telst ekki með/);
  });

  it('shows the particles for the first four and not after', () => {
    const container = practise();
    const drawn: boolean[] = [];
    for (let i = 0; i < TOTAL; i++) {
      drawn.push(container.querySelector('[data-formerki-picture]') !== null);
      answerRight(container);
      if (i < TOTAL - 1) next(container);
    }
    expect(drawn).toEqual(Array.from({ length: TOTAL }, (_, i) => i < 4));
  });

  it('draws a ball for every mole of gas in the equation', () => {
    const container = practise();
    for (let i = 0; i < 4; i++) {
      const item = onScreen(container);
      const picture = container.querySelector('[data-formerki-picture]')!;
      const count = (side: typeof item.reactants) =>
        side
          .filter(({ phase }) => phase !== 's' && phase !== 'l')
          .reduce((n, t) => n + t.coefficient, 0);
      const flasks = [...picture.querySelectorAll('svg')].map(
        (svg) => svg.querySelectorAll('circle').length
      );
      expect(flasks, item.id).toEqual([count(item.reactants), count(item.products)]);
      answerRight(container);
      next(container);
    }
  });
});

describe('a whole run', () => {
  it('ends N af M rétt, with every value on one scale, and the menu keeps the best', () => {
    const container = practise();
    const seen: string[] = [];
    for (let i = 0; i < TOTAL; i++) {
      seen.push(onScreen(container).id);
      expect(position(container)).toBe(`${i + 1} af ${TOTAL}`);
      if (i === 1) {
        // A second try that is right counts.
        answerWrong(container);
        press(container, 'Reyna aftur');
      }
      if (i === 5) answerWrong(container);
      else answerRight(container);
      expect(container.textContent, seen[i]).not.toMatch(/[{}]/);
      expect(container.textContent, seen[i]).not.toMatch(/\d\.\d/);
      next(container);
    }
    expect(seen).toEqual(ITEMS.map(({ id }) => id));
    expect(resultCount(container)).toBe(`${TOTAL - 1} af ${TOTAL} rétt`);
    const scale = container.querySelector('[data-formerki-scale]')!;
    expect(scale.querySelectorAll('dt')).toHaveLength(CHANGES.length);
    expect(scale.textContent).toContain('+118,8, +178,7, +273,6');
    expect(container.textContent).not.toMatch(/[{}]/);

    press(container, 'Til baka í valmynd');
    const card = container.querySelector('[data-mode-start="formerki"]')!;
    expect(card.textContent).toContain(`${TOTAL - 1} af ${TOTAL} rétt`);

    // A poorer round does not replace it.
    press(container, /Formerki ΔS/);
    press(container, 'Byrja');
    for (let i = 0; i < TOTAL; i++) {
      answerWrong(container);
      next(container);
    }
    expect(resultCount(container)).toBe(`0 af ${TOTAL} rétt`);
    press(container, 'Æfa aftur');
    expect(position(container)).toBe(`1 af ${TOTAL}`);
    press(container, /Til baka/);
    expect(container.querySelector('[data-mode-start="formerki"]')!.textContent).toContain(
      `${TOTAL - 1} af ${TOTAL} rétt`
    );
  });
});
