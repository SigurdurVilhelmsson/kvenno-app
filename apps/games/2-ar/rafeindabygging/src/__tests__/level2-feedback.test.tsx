// @vitest-environment jsdom
import { fireEvent, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import { startLevel2 } from './playthrough';
import { configPuzzles } from '../data/electron-configs';

/**
 * What Stig 2 tells a student after they submit, beyond right or wrong.
 *
 * - The electron-count hint read the grader's normalised copy of the answer,
 *   which has its spaces stripped, so `1s2 2s2` for hydrogen arrived as `1s22s2`
 *   and was counted as 22 electrons: "Þú ert með 21 rafeindir of mörg (heild:
 *   22, ætti að vera 1)". It now reads what the student typed.
 * - The hint's Icelandic: `vanta` takes the accusative (`Þig vantar`), the
 *   noun agrees with the number (`1 rafeind`), and `of mörg` agreed with nothing.
 * - The orbital diagram paired electrons before Hund's rule allows, so it drew
 *   carbon's 2p² as one full box and two empty ones directly above an
 *   explanation saying the opposite.
 *
 * Since 2026-12-22 a first wrong try shows only what is wrong (docs/game-ux-standard.md):
 * the configuration, its explanation and the orbital diagram come with a right answer or a
 * second wrong one. Text that is not a configuration at all is asked for again and uses no try.
 *
 * Queries are scoped to this render's container: vitest runs with `retry: 2`
 * and no RTL auto-cleanup, so a failed attempt leaves its DOM behind.
 */

clockPastNextGuard();

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});

afterEach(() => {
  delete (Element.prototype as Partial<Element>).scrollIntoView;
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

function startLevel() {
  const { ui, container } = startLevel2();
  return { ui, container };
}

function input(ui: ReturnType<typeof within>): HTMLInputElement {
  return ui.getByRole('textbox') as HTMLInputElement;
}

function submit(ui: ReturnType<typeof within>, answer: string) {
  fireEvent.change(input(ui), { target: { value: answer } });
  fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
}

/** The element symbol on screen now. */
function currentElement(container: HTMLElement): string {
  return container.querySelector('.text-4xl')!.textContent!;
}

/** Answer correctly until the named element is on screen. */
function advanceTo(ui: ReturnType<typeof within>, container: HTMLElement, element: string) {
  for (let guard = 0; currentElement(container) !== element; guard++) {
    if (guard >= configPuzzles.length) throw new Error(`no puzzle for ${element}`);
    const here = configPuzzles.find((p) => p.element === currentElement(container))!;
    submit(ui, here.correctConfig);
    fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));
  }
}

/** What the verdict says is wrong: the text under "Af hverju?" in the feedback panel. */
function hint(container: HTMLElement): string | null {
  return container.querySelector('.feedback-panel .whitespace-pre-line')?.textContent ?? null;
}

describe('the electron-count hint', () => {
  it('counts a spaced answer subshell by subshell, not as one merged number', () => {
    const { ui, container } = startLevel();
    submit(ui, '1s2 2s2');
    expect(hint(container)).toBe('Þú ert með 3 rafeindir aukalega (heild: 4, ætti að vera 1).');
  });

  it('counts two-digit exponents and superscripts', () => {
    const { ui, container } = startLevel();
    advanceTo(ui, container, 'Fe');
    submit(ui, '1s2 2s2 2p6 3s2 3p6 4s2 3d8');
    expect(hint(container)).toBe('Þú ert með 2 rafeindir aukalega (heild: 28, ætti að vera 26).');
  });

  it('says what is missing in the accusative, with the noun agreeing with the number', () => {
    const { ui, container } = startLevel();
    advanceTo(ui, container, 'C');
    submit(ui, '1s² 2s² 2p¹');
    expect(hint(container)).toBe('Þig vantar 1 rafeind (heild: 5, ætti að vera 6).');
  });

  it('reads unspaced ASCII the only way it can be read', () => {
    const { ui, container } = startLevel();
    advanceTo(ui, container, 'Na');
    submit(ui, '1s22s22p63s2');
    expect(hint(container)).toBe('Þú ert með 1 rafeind aukalega (heild: 12, ætti að vera 11).');
  });

  it('asks again, without a verdict or a used try, for text that is not a list of subshells', () => {
    const { ui, container } = startLevel();
    advanceTo(ui, container, 'Na');
    submit(ui, '[Ne] 3s2');
    expect(hint(container)).toBeNull();
    expect(container.textContent).not.toMatch(/Rangt|Rétt!/);
    // The feedback panel is an alert too; this is the line under the field.
    const asked = () => container.querySelector('p[role="alert"]');
    expect(asked()?.textContent).toBe(
      'Skrifaðu alla rafeindaskipanina frá 1s, án eðalgasstyttingar.'
    );
    // The field is still open and Athuga still there: the try was not used.
    expect(input(ui).disabled).toBe(false);
    submit(ui, '1s2 2s2 2p6 3s1');
    expect(container.textContent).toContain('Rétt!');
    expect(asked()).toBeNull();
  });

  it('keeps what was typed in the field for the second try', () => {
    const { ui, container } = startLevel();
    advanceTo(ui, container, 'C');
    submit(ui, '1s2 2s2 2p1');
    expect(input(ui).disabled).toBe(true);
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    expect(input(ui).disabled).toBe(false);
    expect(input(ui).value).toBe('1s2 2s2 2p1');
    submit(ui, '1s2 2s2 2p2');
    expect(container.textContent).toContain('Rétt!');
  });
});

describe('the format and order of an answer (decisions item 64)', () => {
  it('accepts commas, semicolons and carets as separators', () => {
    for (const answer of [
      '1s2, 2s2, 2p2',
      '1s2; 2s2; 2p2',
      '1s^2 2s^2 2p^2',
      '1s^2,2s^2,2p^2',
      '1s² 2s² 2p²',
    ]) {
      const { ui, container } = startLevel();
      advanceTo(ui, container, 'C');
      submit(ui, answer);
      expect(container.textContent, answer).toMatch(/Rétt!/);
      document.body.innerHTML = '';
    }
  });

  it('says why iron written in shell order is wrong, rather than only Rangt', () => {
    const { ui, container } = startLevel();
    advanceTo(ui, container, 'Fe');
    submit(ui, '1s2 2s2 2p6 3s2 3p6 3d6 4s2');
    expect(container.textContent).not.toMatch(/Rétt!/);
    expect(hint(container)).toBe(
      'Réttar rafeindir, en skrifaðu í Aufbau-röð: 4s fyllist á undan 3d.'
    );
  });

  it('names a superscript hávísir, the word the book uses (decisions item 13)', () => {
    const { container } = startLevel();
    expect(container.textContent).toContain('Notaðu tölustafi (1s2) eða hávísa (1s²)');
    expect(container.textContent).not.toMatch(/yfirskrift/i);
  });

  it('does not blame the order when the electrons are wrong', () => {
    const { ui, container } = startLevel();
    advanceTo(ui, container, 'Fe');
    // Right total, wrong distribution: 3d⁷ 4s¹ is not a reordering of the key.
    submit(ui, '1s2 2s2 2p6 3s2 3p6 3d7 4s1');
    expect(hint(container)).toMatch(/^Rafeindirnar eru rétt taldar, en ekki í réttum undirhvolfum/);
    expect(hint(container)).not.toMatch(/fyllist á undan/);
  });
});

describe('the element card', () => {
  it('says 1 rafeind for hydrogen, not 1 rafeindir', () => {
    const { container } = startLevel();
    const count = Array.from(container.querySelectorAll('div')).find(
      (d) => d.children.length === 0 && /^\s*\d+ rafeind/.test(d.textContent ?? '')
    );
    expect(count?.textContent?.trim()).toBe('1 rafeind');
  });

  it('labels the answer box so a screen reader can name it', () => {
    const { ui } = startLevel();
    expect(ui.getByRole('textbox', { name: /Sláðu inn rafeindaskipan/ })).toBeTruthy();
  });
});

describe('the orbital diagram', () => {
  /** Electrons drawn in each box, grouped by subshell label. */
  function diagram(container: HTMLElement): Record<string, number[]> {
    const out: Record<string, number[]> = {};
    for (const box of Array.from(container.querySelectorAll('.orbital-box'))) {
      const group = box.parentElement!.parentElement!;
      const label = group.querySelector('.font-mono')!.textContent!;
      const arrows = (box.textContent!.match(/[↑↓]/g) ?? []).length;
      (out[label] ??= []).push(arrows);
    }
    return out;
  }

  it('fills every orbital singly before pairing, for every element in the level', () => {
    const { ui, container } = startLevel();
    const violations: string[] = [];

    configPuzzles.forEach((puzzle, i) => {
      submit(ui, puzzle.correctConfig);
      const drawn = diagram(container);
      puzzle.orbitalOrder.forEach((subshell, j) => {
        const boxes = drawn[subshell];
        const total = boxes.reduce((a, b) => a + b, 0);
        if (total !== puzzle.electronCounts[j]) {
          violations.push(`${puzzle.element} ${subshell}: drew ${total} electrons`);
        }
        if (boxes.includes(2) && boxes.includes(0)) {
          violations.push(`${puzzle.element} ${subshell}: drew [${boxes.join(', ')}]`);
        }
      });
      if (i < configPuzzles.length - 1) {
        fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));
      }
    });

    expect(violations).toEqual([]);
  });

  it('draws the three cases its own explanations describe', () => {
    const { ui, container } = startLevel();
    const drawnFor = (element: string) => {
      advanceTo(ui, container, element);
      const puzzle = configPuzzles.find((p) => p.element === element)!;
      submit(ui, puzzle.correctConfig);
      const drawn = diagram(container);
      fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));
      return drawn;
    };
    // "2p rafeindir dreifast í aðskilin svigrúm"
    expect(drawnFor('C')['2p']).toEqual([1, 1, 0]);
    // "eina í hverju svigrúmi (Hund)"
    expect(drawnFor('N')['2p']).toEqual([1, 1, 1]);
    // "eitt 2p svigrúm hefur rafeindapar, hin tvö hafa einstaka rafeind"
    expect(drawnFor('O')['2p']).toEqual([2, 1, 1]);
  });
});
