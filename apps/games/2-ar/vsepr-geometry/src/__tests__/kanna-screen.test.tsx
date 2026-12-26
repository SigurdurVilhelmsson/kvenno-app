// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';

import { KannaScreen } from '../components/KannaScreen';
import { KANNA_STEPS, KANNA_SUMMARY, KANNA_TITLE } from '../data/kanna';
import { clockPastNextGuard } from './next-guard-clock';

/**
 * Kanna, played through its real buttons: three predictions before Stig 1. The student commits
 * before the molecule is shown as it is, nothing is counted, and it ends `Lokið`
 * (docs/game-ux-standard.md).
 *
 * Every query is scoped to the container rendered here: vitest runs with retries and no RTL
 * auto-cleanup, so a document-wide query could see an earlier attempt's DOM.
 */

beforeEach(() => {
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
});
afterEach(cleanup);
clockPastNextGuard();

function open() {
  const onComplete = vi.fn();
  const onBack = vi.fn();
  const { container } = render(<KannaScreen onComplete={onComplete} onBack={onBack} />);
  return { container, ui: within(container), onComplete, onBack };
}

type Game = ReturnType<typeof open>;

const options = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLButtonElement>('[role="radio"]'));

/** Picks an option by its place and shows what happens. */
function predict({ ui, container }: Game, place: number) {
  fireEvent.click(options(container)[place]);
  fireEvent.click(ui.getByRole('button', { name: 'Sjá hvað gerist' }));
}

const onward = ({ ui }: Game) => fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));

/** Goes to a step by predicting the first option of each step before it. */
function goTo(game: Game, step: number) {
  for (let i = 0; i < step; i++) {
    predict(game, 0);
    onward(game);
  }
}

/** Predicts every step (`right`: what happens, or the option after it) and goes on. */
function playAll(game: Game, right: boolean) {
  for (const step of KANNA_STEPS) {
    const at = step.options.findIndex((o) => o.id === step.outcome);
    predict(game, right ? at : (at + 1) % step.options.length);
    onward(game);
  }
}

/** The reveal after a commit waits one frame before it moves focus: here a frame runs at once. */
function framesAtOnce() {
  let spy: MockInstance<typeof window.requestAnimationFrame> | undefined;
  beforeEach(() => {
    spy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0);
      return 0;
    });
  });
  afterEach(() => spy?.mockRestore());
}

describe('a prediction', () => {
  framesAtOnce();

  it('asks before it shows: the molecule as it is comes only with the prediction', () => {
    const game = open();
    const { container, ui } = game;
    const [metan] = KANNA_STEPS;
    expect(container.textContent).toContain(KANNA_TITLE);
    expect(container.textContent).toContain(metan.setup);
    expect(container.textContent).toContain(metan.question);
    // The formula as it stands on paper is there; the tetrahedron and its angle are not.
    expect(
      container.querySelector('svg[aria-label^="Lewis-formúla metans á blaði"]')
    ).not.toBeNull();
    expect(container.querySelector('svg[aria-label^="Metan sem ferflötungur"]')).toBeNull();
    // A question mark stands where the molecule itself goes.
    expect(container.querySelectorAll('[data-unknown]')).toHaveLength(1);
    expect(container.querySelector('[data-bond="front"], [data-bond="back"]')).toBeNull();
    expect(container.textContent).not.toContain(metan.explanation);
    const reveal = ui.getByRole('button', { name: 'Sjá hvað gerist' }) as HTMLButtonElement;
    expect(reveal.disabled).toBe(true);
    expect(ui.queryByRole('button', { name: 'Áfram' })).toBeNull();

    predict(game, 0);
    const shown = container.querySelector('svg[aria-label^="Metan sem ferflötungur"]');
    expect(shown).not.toBeNull();
    expect(shown?.querySelector('[data-bond="front"]')).not.toBeNull();
    expect(shown?.querySelector('[data-bond="back"]')).not.toBeNull();
    expect(shown?.textContent).toContain('109,5°');
    expect(container.querySelector('[data-unknown]')).toBeNull();
    expect(container.textContent).toContain(metan.explanation);
    expect(ui.getByRole('button', { name: 'Áfram' })).toBeTruthy();
  });

  it('says whether the prediction held, and never calls it right or wrong', () => {
    for (const held of [true, false]) {
      const game = open();
      const step = KANNA_STEPS[0];
      const at = step.options.findIndex((o) => o.id === step.outcome);
      predict(game, held ? at : (at + 1) % step.options.length);
      const text = game.container.textContent ?? '';
      expect(text).toContain(held ? 'Spáin stóðst' : 'Spáin stóðst ekki');
      if (held) expect(text).not.toContain('Spáin stóðst ekki');
      expect(text).not.toMatch(/Rétt!|Rangt/);
      cleanup();
    }
  });

  it('shows its place among the three', () => {
    const game = open();
    KANNA_STEPS.forEach((step, index) => {
      expect(game.container.textContent).toContain(`${index + 1}/${KANNA_STEPS.length}`);
      expect(game.container.textContent).toContain(step.question);
      expect(options(game.container).map((o) => o.textContent)).toEqual(
        step.options.map((o) => o.label)
      );
      predict(game, 0);
      onward(game);
    });
  });

  it('moves focus to what happened, never to Áfram', () => {
    const game = open();
    predict(game, 0);
    const group = game.container.querySelector('[data-prediction] [role="group"]');
    expect(group).not.toBeNull();
    expect(document.activeElement).toBe(group);
  });
});

describe('water', () => {
  it('leaves the second hydrogen and the lone pairs open: they would show the bend', () => {
    const game = open();
    goTo(game, 1);
    expect(game.container.textContent).toContain(KANNA_STEPS[1].question);
    const unfinished = game.container.querySelector('svg[aria-label^="Vatn"]');
    expect(unfinished?.querySelector('[data-unknown]')).not.toBeNull();
    expect(
      Array.from(unfinished?.querySelectorAll('text') ?? []).map((t) => t.textContent)
    ).toEqual(['?', 'O', 'H']);
    expect(game.container.querySelector('[data-lone-pair]')).toBeNull();
    expect(game.container.textContent).not.toContain('104,5°');
    predict(game, 0);
    const water = game.container.querySelector('svg[aria-label^="Vatn"]');
    expect(water).not.toBeNull();
    expect(water?.querySelector('[data-unknown]')).toBeNull();
    expect(water?.querySelectorAll('[data-lone-pair]')).toHaveLength(4);
    expect(water?.textContent).toContain('104,5°');
  });
});

describe('the field', () => {
  it('shows both molecules without arrows, and the arrows and their sums only after', () => {
    const game = open();
    goTo(game, 2);
    const { container } = game;
    expect(container.textContent).toContain(KANNA_STEPS[2].question);
    // Both shapes are drawn before the prediction (the question is what the shape does), with
    // the field off: a charged plate would show which way each turns.
    const picture = container.querySelector('svg[role="img"]') as SVGSVGElement;
    const spots = () =>
      Array.from(picture.querySelectorAll('g[transform]')).map((molecule) =>
        Array.from(molecule.querySelectorAll('circle')).map((c) => c.getAttribute('cx'))
      );
    const before = spots();
    expect(before.map((atoms) => atoms.length)).toEqual([3, 3]);
    expect(picture.getAttribute('aria-label')).toContain('það sem spurt er um');
    expect(picture.textContent).toBe('');
    expect(container.querySelector('[data-moment]')).toBeNull();
    expect(container.querySelector('[data-sum]')).toBeNull();
    expect(container.querySelector('[data-summed]')).toBeNull();

    predict(game, 0);
    expect(picture.textContent).toBe('+−+−');
    // Koldíoxíð lies as it did, and vatn has turned.
    expect(spots()[0]).toEqual(before[0]);
    expect(spots()[1]).not.toEqual(before[1]);
    const co2 = container.querySelector('[data-summed="co2"]') as HTMLElement;
    const h2o = container.querySelector('[data-summed="h2o"]') as HTMLElement;
    expect(co2.querySelectorAll('[data-moment]')).toHaveLength(2);
    expect(co2.querySelector('[data-sum="zero"]')).not.toBeNull();
    expect(co2.textContent).toContain('óskautuð');
    expect(h2o.querySelectorAll('[data-moment]')).toHaveLength(2);
    expect(h2o.querySelector('[data-sum="arrow"]')).not.toBeNull();
    expect(h2o.textContent).toContain('Summan vísar að O');
    // The legend names both arrows.
    expect(container.textContent).toContain('tengisvægi');
    expect(container.textContent).toContain('summa');
  });
});

describe('the end', () => {
  it('is Lokið whatever was predicted, with the summary, and is reported once', () => {
    for (const right of [true, false]) {
      const game = open();
      playAll(game, right);
      expect(game.container.querySelector('[data-result]')?.textContent).toBe('Lokið');
      expect(game.container.textContent).toContain(KANNA_SUMMARY);
      expect(game.container.textContent).not.toMatch(/\d af \d rétt/);
      expect(game.onComplete).toHaveBeenCalledTimes(1);
      // A second run would be the same three screens: there is no Æfa aftur.
      expect(game.ui.queryByRole('button', { name: 'Æfa aftur' })).toBeNull();
      fireEvent.click(game.ui.getByRole('button', { name: 'Til baka í valmynd' }));
      expect(game.onBack).toHaveBeenCalledTimes(1);
      cleanup();
    }
  });

  it('is not reported before the last prediction is passed', () => {
    const game = open();
    goTo(game, 2);
    predict(game, 0);
    expect(game.onComplete).not.toHaveBeenCalled();
    onward(game);
    expect(game.onComplete).toHaveBeenCalledTimes(1);
  });

  it('can be left for the menu at any step, and is then not reported', () => {
    const game = open();
    goTo(game, 1);
    fireEvent.click(game.ui.getByRole('button', { name: /Til baka/ }));
    expect(game.onBack).toHaveBeenCalledTimes(1);
    expect(game.onComplete).not.toHaveBeenCalled();
  });
});
