// @vitest-environment jsdom
import { fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import { radios } from './playthrough';
import { Level3 } from '../components/Level3';
import { periodicPuzzles } from '../data/periodic-configs';

/**
 * Stig 3's teaching and feedback against the school's textbook (Efnafræði,
 * kafli 6.4).
 *
 * - The intro said to start from the *nearest* noble gas. For copper (Z = 29),
 *   selenium (34) and bromine (35) the nearest is krypton, and `[Kr] …` is a
 *   distractor on all three — so the rule as written led to a wrong answer on
 *   three of the eight questions. The core is the noble gas *before* the element.
 * - The feedback called bromine's `4s² 3d¹⁰ 4p⁵` its valence electrons. The
 *   textbook: "Gildisrafeindir fyrir aðalflokkafrumefni eru þær með hæsta
 *   n-gildið … Alveg fyllt d-svigrúm teljast sem kjarna-, ekki gildisrafeindir."
 *   Bromine has seven, `4s² 4p⁵`.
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

function renderLevel() {
  const rendered = render(<Level3 onComplete={vi.fn()} onBack={vi.fn()} />);
  return { ui: within(rendered.container), container: rendered.container };
}

const options = radios;

/** Answer each element in turn; return the feedback text shown for each. */
function feedbackByElement(): Record<string, string> {
  const { ui, container } = renderLevel();
  fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
  const out: Record<string, string> = {};
  for (const puzzle of periodicPuzzles) {
    fireEvent.click(options(container).find((b) => b.textContent === puzzle.fullShorthand)!);
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    out[puzzle.element] = container.textContent!;
    fireEvent.click(
      ui.queryByRole('button', { name: 'Næsta' }) ??
        ui.getByRole('button', { name: 'Sjá niðurstöður' })
    );
  }
  return out;
}

describe('the teaching intro', () => {
  it('builds the shorthand on the noble gas before the element, not the nearest one', () => {
    const { container } = renderLevel();
    const text = container.textContent!;
    expect(text).not.toMatch(/nánast/i);
    expect(text).toMatch(/eðalgassins á undan frumefninu/);
  });
});

describe('the valence electrons named after an answer', () => {
  it('leaves a full 3d¹⁰ out of a main-group element’s valence electrons', () => {
    const shown = feedbackByElement();
    expect(shown.Br).toContain('taka þátt í tengjum, eru 4s² 4p⁵.');
    expect(shown.Se).toContain('taka þátt í tengjum, eru 4s² 4p⁴.');
    expect(shown.Br).toContain('3d¹⁰ telst ekki með, því að það er ekki í ysta hvolfinu.');
  });

  it('keeps ns and (n − 1)d for a transition metal', () => {
    const shown = feedbackByElement();
    expect(shown.Fe).toContain('taka þátt í tengjum, eru 4s² 3d⁶.');
    expect(shown.Cu).toContain('taka þátt í tengjum, eru 4s¹ 3d¹⁰.');
    expect(shown.Ca).toContain('taka þátt í tengjum, eru 4s².');
    expect(shown.Fe).not.toContain('telst ekki með');
  });
});

describe('the options', () => {
  it('tell assistive technology which one is chosen, in a group named by the question', () => {
    const { ui, container } = renderLevel();
    fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
    expect(ui.getByRole('radiogroup', { name: 'Hvaða eðalgasstytting er rétt?' })).toBeTruthy();
    const [first, second] = options(container);
    fireEvent.click(first);
    expect(first.getAttribute('aria-checked')).toBe('true');
    expect(second.getAttribute('aria-checked')).toBe('false');
  });

  it('carry no mark of right or wrong after a check', () => {
    const { ui, container } = renderLevel();
    fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
    const wrong = options(container).find(
      (b) => b.textContent !== periodicPuzzles[0].fullShorthand
    )!;
    fireEvent.click(wrong);
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    expect(container.textContent).toContain('Rangt');
    for (const option of options(container)) {
      expect(option.className).not.toMatch(/green|red/);
      expect((option as HTMLButtonElement).disabled).toBe(true);
    }
  });
});

describe('an exception', () => {
  it('is explained with the answer, not after a first wrong try', () => {
    const { ui, container } = renderLevel();
    fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
    const next = () => fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));
    const pick = (text: string) =>
      fireEvent.click(options(container).find((b) => b.textContent === text)!);
    for (const puzzle of periodicPuzzles) {
      if (puzzle.element === 'Cr') break;
      pick(puzzle.fullShorthand);
      fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
      next();
    }
    const chromium = periodicPuzzles.find((p) => p.element === 'Cr')!;
    pick('[Ar] 4s² 3d⁴');
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    const verdict = () => container.querySelector('.feedback-panel')!.textContent!;
    expect(verdict()).toContain(
      'Þetta gefur Aufbau-röðin, en frumefnið er ein af undantekningunum.'
    );
    expect(verdict()).not.toContain('Hálffyllt');

    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    pick(chromium.fullShorthand);
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    expect(verdict()).toContain('Rétt!');
    expect(verdict()).toContain(chromium.exceptionExplanation_is);
  });
});

/**
 * The card over the question marked chromium and copper `⚠️ Undantekning`, in amber, before
 * the student had answered: the one thing the item asks them to notice. Siggi ruled on
 * 2026-12-24 that the mark waits for the verdict. It waits for the last one, since a first
 * wrong verdict offers a second try.
 */
describe('the exception mark over Cr and Cu', () => {
  const mark = (container: HTMLElement) => container.querySelector('[data-exception-mark]');
  const amber = (container: HTMLElement) =>
    container.querySelector('[data-item-start]')!.innerHTML.includes('amber');

  it('waits for the last verdict, on the first try and the second', () => {
    const { ui, container } = renderLevel();
    fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
    const pick = (text: string) =>
      fireEvent.click(options(container).find((b) => b.textContent === text)!);
    const check = () => fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    const next = () =>
      fireEvent.click(
        ui.queryByRole('button', { name: 'Næsta' }) ??
          ui.getByRole('button', { name: 'Sjá niðurstöður' })
      );

    const marked: string[] = [];
    for (const puzzle of periodicPuzzles) {
      // The open question: no mark and no amber, whatever the element.
      expect(mark(container), `${puzzle.element}: open`).toBeNull();
      expect(amber(container), `${puzzle.element}: open`).toBe(false);
      expect(container.textContent, `${puzzle.element}: open`).not.toContain('Undantekning');

      // A wrong first try leaves a second one, so the mark still waits.
      const wrong = options(container).find((b) => b.textContent !== puzzle.fullShorthand)!;
      fireEvent.click(wrong);
      check();
      expect(mark(container), `${puzzle.element}: after a wrong first try`).toBeNull();
      expect(amber(container), `${puzzle.element}: after a wrong first try`).toBe(false);
      fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
      expect(mark(container), `${puzzle.element}: on the second try`).toBeNull();

      pick(puzzle.fullShorthand);
      check();
      if (mark(container)) {
        marked.push(puzzle.element);
        expect(mark(container)!.textContent).toBe('Undantekning');
        expect(amber(container)).toBe(true);
      }
      next();
    }
    expect(marked).toEqual(['Cr', 'Cu']);
  });

  it('shows with the answer after a second wrong try', () => {
    const { ui, container } = renderLevel();
    fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
    for (const puzzle of periodicPuzzles) {
      if (puzzle.element === 'Cr') break;
      fireEvent.click(options(container).find((b) => b.textContent === puzzle.fullShorthand)!);
      fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
      fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));
    }
    const chromium = periodicPuzzles.find((p) => p.element === 'Cr')!;
    const [first, second] = options(container)
      .map((b) => b.textContent!)
      .filter((text) => text !== chromium.fullShorthand);
    fireEvent.click(options(container).find((b) => b.textContent === first)!);
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    expect(mark(container)).toBeNull();
    fireEvent.click(options(container).find((b) => b.textContent === second)!);
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    expect(container.textContent).toContain(`Rétt svar: ${chromium.fullShorthand}`);
    expect(mark(container)).not.toBeNull();
  });
});
