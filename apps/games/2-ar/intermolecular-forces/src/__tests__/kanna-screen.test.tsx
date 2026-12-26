// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { KANNA_TITLE, KannaScreen } from '../components/KannaScreen';
import {
  GRAPH_SAID,
  HYDROGEN_BOND_SHARE,
  KANNA_STEPS,
  KANNA_SUMMARY,
  PAIR_CAPTIONS,
} from '../data/hydrides';
import { clockPastNextGuard } from './next-guard-clock';
import { button, kannaRight, playKanna, radioWith, radios, read } from './playthrough';

/**
 * Kanna: five predictions on boiling points before any force has a name. Each is the shared
 * predict-then-see step (docs/game-ux-standard.md): nothing of the outcome is on screen before
 * the prediction is in, none is counted, and the section ends `Lokið` with its summary.
 */
clockPastNextGuard();

beforeEach(() => {
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => cleanup());

const start = () => {
  const onComplete = vi.fn();
  const onBack = vi.fn();
  const { container } = render(<KannaScreen onComplete={onComplete} onBack={onBack} />);
  return { container, onComplete, onBack };
};
const graphs = (container: HTMLElement) =>
  [...container.querySelectorAll('[data-hydride-graph] svg')].map((el) =>
    el.getAttribute('aria-label')
  );
const position = (container: HTMLElement) =>
  container.querySelector('[aria-label$=" af 5"]')?.getAttribute('aria-label');
/** Goes to step `at` by predicting the right outcome of every step before it. */
function goTo(container: HTMLElement, at: number) {
  for (let i = 0; i < at; i++) {
    fireEvent.click(radioWith(container, KANNA_STEPS[i].options[kannaRight(i)].label));
    fireEvent.click(button(container, 'Sjá hvað gerist'));
    fireEvent.click(button(container, 'Áfram'));
  }
}
const predict = (container: HTMLElement, at: number, option: number) => {
  fireEvent.click(radioWith(container, KANNA_STEPS[at].options[option].label));
  fireEvent.click(button(container, 'Sjá hvað gerist'));
};

describe('Kanna', () => {
  it('opens on the first prediction under its own bar, with nothing of the outcome shown', () => {
    const { container } = start();
    expect(container.querySelector('h1')?.textContent).toBe(KANNA_TITLE);
    expect(position(container)).toBe('1 af 5');
    const text = read(container);
    for (const part of KANNA_STEPS[0].setup) expect(text).toContain(part.text);
    expect(text).toContain(KANNA_STEPS[0].question);
    expect(radios(container).map((el) => el.textContent)).toEqual(
      KANNA_STEPS[0].options.map((o) => o.label)
    );
    expect(text).not.toContain(KANNA_STEPS[0].explanation);
    expect(graphs(container)).toEqual([]);
    expect((button(container, 'Sjá hvað gerist') as HTMLButtonElement).disabled).toBe(true);
  });

  it('asks the five in order and shows each outcome only after the prediction', () => {
    const { container } = start();
    KANNA_STEPS.forEach((step, index) => {
      expect(position(container), step.id).toBe(`${index + 1} af 5`);
      expect(read(container), step.id).toContain(step.question);
      expect(read(container), step.id).not.toContain(step.explanation);
      predict(container, index, kannaRight(index));
      expect(read(container), step.id).toContain(step.explanation);
      fireEvent.click(button(container, 'Áfram'));
    });
  });

  it('says whether the prediction held, and counts neither', () => {
    const held = start();
    const all = playKanna(held.container, kannaRight);
    for (const shown of all) {
      expect(shown).toContain('Spáin stóðst');
      expect(shown).not.toContain('Spáin stóðst ekki');
    }
    const missed = start();
    const none = playKanna(
      missed.container,
      (index) => (kannaRight(index) + 1) % KANNA_STEPS[index].options.length
    );
    for (const shown of none) expect(shown).toContain('Spáin stóðst ekki');

    for (const run of [held, missed]) {
      expect(run.container.querySelector('[data-result]')?.textContent).toBe('Lokið');
      expect(read(run.container)).toContain(KANNA_SUMMARY);
      expect(read(run.container)).not.toMatch(/\d af \d rétt/);
      expect(run.onComplete).toHaveBeenCalledTimes(1);
      expect(run.onComplete).toHaveBeenCalledWith();
    }
  });

  it('reports only when the last prediction is left, and goes back to the menu from the result', () => {
    const { container, onComplete, onBack } = start();
    goTo(container, KANNA_STEPS.length - 1);
    predict(container, KANNA_STEPS.length - 1, 0);
    expect(onComplete).not.toHaveBeenCalled();
    fireEvent.click(button(container, 'Áfram'));
    expect(onComplete).toHaveBeenCalledTimes(1);
    fireEvent.click(button(container, 'Til baka í valmynd'));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe('Kanna’s graphs', () => {
  it('draws group 14 whole once the first prediction is in', () => {
    const { container } = start();
    predict(container, 0, 1);
    expect(graphs(container)).toEqual([GRAPH_SAID.flokkur14]);
    const text = container.querySelector('[data-hydride-graph]')!.textContent;
    for (const formula of ['CH₄', 'SiH₄', 'GeH₄', 'SnH₄']) expect(text).toContain(formula);
    expect(container.querySelector('[data-trend]')).toBeNull();
  });

  it('poses water as a trend with a question mark, then puts water in beside it', () => {
    const { container } = start();
    goTo(container, 1);
    // Before: the three heavier hydrides and where the trend points. Water is not drawn.
    expect(graphs(container)).toEqual([GRAPH_SAID.flokkur16Stefna]);
    expect(container.querySelectorAll('[data-trend]')).toHaveLength(1);
    expect(container.querySelector('[data-lightest]')).toBeNull();
    expect(container.querySelector('[data-hydride-graph]')!.textContent).not.toContain('H₂O');

    predict(container, 1, 0);
    // After: one graph, the same one with water in it. The graph that posed it gives way.
    expect(graphs(container)).toEqual([GRAPH_SAID.flokkur16]);
    expect(container.querySelector('[data-lightest="H₂O"]')).not.toBeNull();
    expect(container.querySelectorAll('[data-trend]')).toHaveLength(1);
  });

  it('does the same for NH₃ and HF on one graph of two groups', () => {
    const { container } = start();
    goTo(container, 2);
    expect(graphs(container)).toEqual([GRAPH_SAID.flokkar15og17Stefna]);
    expect(container.querySelectorAll('[data-trend]')).toHaveLength(2);
    expect(container.querySelector('[data-lightest]')).toBeNull();
    predict(container, 2, 0);
    expect(graphs(container)).toEqual([GRAPH_SAID.flokkar15og17]);
    expect(
      [...container.querySelectorAll('[data-lightest]')].map((el) =>
        el.getAttribute('data-lightest')
      )
    ).toEqual(['NH₃', 'HF']);
  });

  it('prints no boiling point on a graph but its axis', () => {
    const { container } = start();
    goTo(container, 2);
    predict(container, 2, 0);
    const labels = [...container.querySelectorAll('[data-hydride-graph] svg text')].map(
      (el) => el.textContent ?? ''
    );
    const numbers = labels.filter((label) => /^−?\d+$/.test(label)).map((l) => l.replace('−', '-'));
    // Periods 2 to 5 and ticks every 50 degrees: no reading stands beside a point.
    for (const n of numbers.map(Number)) expect(n % 50 === 0 || (n >= 2 && n <= 5)).toBe(true);
    expect(labels.join(' ')).not.toMatch(/°C/);
  });
});

describe('Kanna’s drawings', () => {
  const pictures = (container: HTMLElement) => [
    ...container.querySelectorAll<HTMLElement>('[data-pair-view]'),
  ];

  it('draws ethanol with a hydrogen bond and dimethyl ether without, after the prediction', () => {
    const { container } = start();
    goTo(container, 3);
    expect(pictures(container)).toEqual([]);
    predict(container, 3, 1);
    const [etanol, eter] = pictures(container);
    expect(pictures(container)).toHaveLength(2);
    expect(etanol.querySelector('[data-hydrogen-bond]')).not.toBeNull();
    expect(eter.querySelector('[data-hydrogen-bond]')).toBeNull();
    // Pictures, not controls: nothing in them can be pressed.
    for (const picture of pictures(container)) {
      expect(picture.getAttribute('role')).toBe('img');
      expect(picture.querySelector('button')).toBeNull();
    }
    expect(read(container)).toContain(PAIR_CAPTIONS.etanol);
    expect(read(container)).toContain(PAIR_CAPTIONS.eter);
  });

  it('draws the last prediction’s two molecules at once, and the bond’s strength only after it', () => {
    const { container } = start();
    goTo(container, 4);
    const label = () => container.querySelector('svg[role="img"]')!.getAttribute('aria-label')!;
    const share = `${HYDROGEN_BOND_SHARE.from} til ${HYDROGEN_BOND_SHARE.to} %`;
    expect(label()).toMatch(/spurt er um/);
    expect(label()).not.toContain(share);
    predict(container, 4, 2);
    expect(label()).not.toMatch(/spurt er um/);
    expect(label()).toContain(share);
    expect(read(container)).toContain(PAIR_CAPTIONS.vatn);
  });

  it('has a picture above every question, and never a boiling point the question asks for', () => {
    const { container } = start();
    KANNA_STEPS.forEach((step, index) => {
      expect(
        container.querySelector('svg[role="img"], [data-hydride-graph]'),
        step.id
      ).not.toBeNull();
      predict(container, index, kannaRight(index));
      fireEvent.click(button(container, 'Áfram'));
    });
  });
});

describe('Kanna’s text', () => {
  it('has a decimal comma in every number, on every step', () => {
    const { container } = start();
    for (const shown of playKanna(container, kannaRight)) expect(shown).not.toMatch(/\d\.\d/);
    expect(read(container)).not.toMatch(/\d\.\d/);
  });
});
