// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { NaermyndScreen } from '../components/NaermyndScreen';
import { PREDICTION, STEPS } from '../data/naermynd-steps';
import { SCENE_ACID, UNITS, fraction, strongPH, weakCounts, weakPH } from '../engine/naermynd';
import { clockPastNextGuard } from './next-guard-clock';

/**
 * Nærmynd walked through with reduced motion: it opens on one prediction, then
 * each scene shows the ions of its glasses, and nothing on screen
 * writes a decimal point.
 */

beforeAll(() => {
  window.matchMedia = ((query: string) => ({
    matches: query.includes('reduced-motion'),
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    onchange: null,
    dispatchEvent: () => false,
  })) as never;
});

afterEach(cleanup);

const comma = (n: number) => n.toFixed(2).replace('.', ',');

function expectNoDecimalPoint(where: string) {
  expect(document.body.textContent, `${where}: text`).not.toMatch(/\d\.\d/);
  for (const el of document.querySelectorAll('[aria-label]')) {
    expect(el.getAttribute('aria-label'), `${where}: aria-label`).not.toMatch(/\d\.\d/);
  }
}

// `Áfram` ignores a press within 400 ms of appearing; these tests press at once.
clockPastNextGuard();

/** The opening prediction answered: an option picked and `Sjá hvað gerist` pressed. */
function predict(container: HTMLElement, option: string = PREDICTION.outcome) {
  const ui = within(container);
  const label = PREDICTION.options.find((o) => o.id === option)!.label;
  fireEvent.click(ui.getByRole('radio', { name: label }));
  fireEvent.click(ui.getByRole('button', { name: 'Sjá hvað gerist' }));
}

/** Nærmynd at its scenes: the opening prediction made and left with `Áfram`. */
function scenes(onBack: () => void = () => {}) {
  const view = render(<NaermyndScreen onBack={onBack} />);
  predict(view.container);
  fireEvent.click(within(view.container).getByRole('button', { name: 'Áfram' }));
  return view;
}

/**
 * Nærmynd opens on one prediction: what a tenfold dilution does to the share of a weak acid
 * that has dissociated. The slip it is after is that the share stays put because the acid's
 * constant does. It is the shared predict-then-see step, asked on every opening and never
 * counted or kept (docs/game-ux-standard.md, docs/particle-view-template.md).
 */
describe('Nærmynd: the opening prediction', () => {
  const text = (container: HTMLElement) => container.textContent ?? '';
  const pictures = (container: HTMLElement) =>
    [...container.querySelectorAll('[role="img"]')].map((el) => el.getAttribute('aria-label'));
  const pct = (c: number) => (fraction(SCENE_ACID, c) * 100).toFixed(1).replace('.', ',');

  /** The particles in the picture, by kind. */
  const drawn = (container: HTMLElement) => {
    const counts: Record<string, number> = {};
    for (const el of container.querySelectorAll('[data-particle]')) {
      const kind = el.getAttribute('data-particle')!;
      counts[kind] = (counts[kind] ?? 0) + 1;
    }
    return counts;
  };

  it('asks before any scene, and draws what it asks about as a question mark', () => {
    const { container } = render(<NaermyndScreen onBack={() => {}} />);
    const ui = within(container);
    expect(container.querySelector('h1')?.textContent).toBe('Nærmynd');
    expect(text(container)).toContain(PREDICTION.setup);
    expect(text(container)).toContain(PREDICTION.question);
    expect(ui.getAllByRole('radio').map((el) => el.textContent)).toEqual(
      PREDICTION.options.map((o) => o.label)
    );
    // The solution before the dilution, and the glass after it with its share left open.
    const [before, after] = PREDICTION.glasses;
    const counts = weakCounts(SCENE_ACID, before);
    expect(pictures(container)).toHaveLength(1);
    expect(pictures(container)[0]).toContain('hlutinn sem hefur klofnað er það sem spurt er um');
    expect(container.querySelectorAll('[data-unknown]')).toHaveLength(1);
    expect(drawn(container)).toEqual({ HA: counts.HA, A: counts.A, H3O: counts.H3O });
    expect(text(container)).not.toContain(`${pct(after)} %`);
    expect(text(container)).not.toContain(PREDICTION.explanation);
    expect(ui.queryByRole('heading', { level: 3 })).toBeNull();
    expect(
      (ui.getByRole('button', { name: 'Sjá hvað gerist' }) as HTMLButtonElement).disabled
    ).toBe(true);
  });

  it('offers the outcome among three options, once each', () => {
    const ids = PREDICTION.options.map((o) => o.id);
    expect(ids).toHaveLength(3);
    expect(new Set(ids).size).toBe(3);
    expect(ids).toContain(PREDICTION.outcome);
  });

  it('says whether the prediction held, and shows the picture and the reason either way', () => {
    for (const option of PREDICTION.options) {
      const { container, unmount } = render(<NaermyndScreen onBack={() => {}} />);
      predict(container, option.id);
      const shown = text(container);
      expect(shown, option.id).toContain(
        option.id === PREDICTION.outcome ? 'Spáin stóðst' : 'Spáin stóðst ekki'
      );
      if (option.id === PREDICTION.outcome) expect(shown).not.toContain('Spáin stóðst ekki');
      expect(shown, option.id).toContain(PREDICTION.explanation);
      expect(pictures(container), option.id).toHaveLength(1);
      expect(container.querySelector('[data-unknown]'), option.id).toBeNull();
      expect(shown, option.id).not.toMatch(/\d\.\d/);
      for (const label of pictures(container)) expect(label, option.id).not.toMatch(/\d\.\d/);
      unmount();
    }
  });

  it('draws the acid before and after the dilution, with the share from the engine', () => {
    const { container } = render(<NaermyndScreen onBack={() => {}} />);
    predict(container);
    const [before, after] = PREDICTION.glasses;
    expect(after).toBeCloseTo(before / 10, 12);
    const both = PREDICTION.glasses.map((c) => weakCounts(SCENE_ACID, c));
    expect(drawn(container)).toEqual({
      HA: both[0].HA + both[1].HA,
      A: both[0].A + both[1].A,
      H3O: both[0].H3O + both[1].H3O,
    });
    // One molecule takes the singular verb, so the two glasses are worded differently.
    expect(both.map((n) => n.A)).toEqual([1, 3]);
    PREDICTION.glasses.forEach((c, i) => {
      expect(pictures(container)[0]).toContain(
        `${both[i].A} af ${UNITS} sameindum ${['hefur', 'hafa'][i]} klofnað, ${pct(c)} %`
      );
      expect(PREDICTION.explanation).toContain(`${pct(c)} %`);
    });
    // The outcome is what the engine gives: a larger share in the thinner solution.
    expect(fraction(SCENE_ACID, after)).toBeGreaterThan(fraction(SCENE_ACID, before));
    expect(PREDICTION.outcome).toBe('staerri');
    expect(weakCounts(SCENE_ACID, after).A).toBeGreaterThan(weakCounts(SCENE_ACID, before).A);
  });

  it('leads to the first scene, keeps nothing, and asks again at the next opening', () => {
    localStorage.clear();
    const onBack = vi.fn();
    const first = render(<NaermyndScreen onBack={onBack} />);
    predict(first.container, PREDICTION.options.find((o) => o.id !== PREDICTION.outcome)!.id);
    fireEvent.click(within(first.container).getByRole('button', { name: 'Áfram' }));
    expect(within(first.container).getByRole('heading', { level: 3 }).textContent).toBe(
      `1. ${STEPS[0].title}`
    );
    expect(text(first.container)).not.toContain(PREDICTION.question);
    expect(onBack).not.toHaveBeenCalled();
    expect(localStorage.length).toBe(0);
    first.unmount();

    const second = render(<NaermyndScreen onBack={onBack} />);
    expect(text(second.container)).toContain(PREDICTION.question);
    expect(within(second.container).queryByRole('radio', { checked: true })).toBeNull();
    second.unmount();
  });
});

describe('Nærmynd: hversu mikið klofnar?', () => {
  it('walks every scene with the ions of its glasses, and the pH only where pH is compared', () => {
    scenes();
    STEPS.forEach((step, i) => {
      expect(screen.getByRole('heading', { level: 3 }).textContent).toBe(`${i + 1}. ${step.title}`);
      const images = screen.getAllByRole('img');
      expect(images).toHaveLength(step.glasses.length);
      step.glasses.forEach((g, k) => {
        const pH = g.strong ? strongPH(g.c) : weakPH(SCENE_ACID, g.c);
        const label = images[k].getAttribute('aria-label');
        if (step.showsPH) expect(label).toContain(`pH ${comma(pH)}`);
        // Part 3 asks for the pH of 0,010 M flússýra, so the dilution scenes print none.
        else expect(document.body.textContent).not.toContain(comma(pH));
        if (!g.strong) {
          expect(images[k].getAttribute('aria-label')).toContain(
            `${weakCounts(SCENE_ACID, g.c).A} F⁻`
          );
        }
      });
      expectNoDecimalPoint(step.title);
      // The bar says which scene this is, and one orange button goes on.
      expect(document.querySelector('[aria-label*=" af "]')?.textContent).toBe(
        `${i + 1}/${STEPS.length + 1}`
      );
      expect(screen.queryByRole('button', { name: 'Til baka í valmynd' })).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: 'Áfram' }));
    });
    expect(screen.getByRole('heading', { level: 3 }).textContent).toBe(
      `${STEPS.length + 1}. Kannaðu sjálf/ur`
    );
  });

  it('opens with the section bar, and ends on the way back to the menu', () => {
    const onBack = vi.fn();
    scenes(onBack);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Nærmynd');
    // The first scene has no scene before it.
    expect(
      (screen.getByRole('button', { name: 'Fyrra skref' }) as HTMLButtonElement).disabled
    ).toBe(true);
    for (let i = 0; i < STEPS.length; i += 1) {
      fireEvent.click(screen.getByRole('button', { name: 'Áfram' }));
    }
    // The last scene: no further scene, so the orange button leaves.
    expect(screen.queryByRole('button', { name: 'Áfram' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Fyrra skref' }));
    expect(screen.getByRole('heading', { level: 3 }).textContent).toBe(
      `${STEPS.length}. ${STEPS[STEPS.length - 1].title}`
    );
    fireEvent.click(screen.getByRole('button', { name: 'Áfram' }));
    fireEvent.click(screen.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('keeps green and red out of the scenes', () => {
    // They are the verdict's colours (docs/game-ux-standard.md), and no scene has one.
    scenes();
    for (let i = 0; i <= STEPS.length; i += 1) {
      for (const el of document.querySelectorAll('[class]')) {
        expect(el.getAttribute('class'), `scene ${i + 1}`).not.toMatch(
          /\b(?:bg|text|border)-(?:green|red|emerald)-/
        );
      }
      if (i < STEPS.length) fireEvent.click(screen.getByRole('button', { name: 'Áfram' }));
    }
  });

  it('lets the student choose an acid and a concentration', () => {
    scenes();
    fireEvent.click(screen.getByRole('button', { name: `${STEPS.length + 1}. Kannaðu sjálf/ur` }));
    fireEvent.change(screen.getByLabelText('Veik sýra'), { target: { value: 'ediksyra' } });
    fireEvent.click(screen.getByRole('button', { name: '0,010 M' }));
    expect(screen.getByText(/lausn af ediksýru/)).toBeTruthy();
    expectNoDecimalPoint('explore');
  });
});
