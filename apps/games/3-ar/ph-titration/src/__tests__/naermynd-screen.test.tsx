// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { Naermynd } from '../components/Naermynd';
import { PREDICTION, STEPS } from '../data/naermynd-steps';
import { V_EQ, drawnCounts, particleCountsAt, pHAt } from '../utils/naermynd';

/**
 * Nærmynd walked through as a student would, with reduced motion so every
 * scene lands at once: it opens on one prediction, then each scene shows its
 * own volume's pH, the particle view names the counts that volume should have,
 * and nothing on screen writes a decimal point.
 */

beforeAll(() => {
  // Wider than a phone the level scrolls too (the bench, the result), and jsdom has no
  // scrollBy.
  window.scrollBy = (() => {}) as never;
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

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const settle = () => act(() => vi.advanceTimersByTime(400));
const comma = (n: number) => n.toFixed(2).replace('.', ',');

function expectNoDecimalPoint(where: string) {
  expect(document.body.textContent, `${where}: text`).not.toMatch(/\d\.\d/);
  for (const el of document.querySelectorAll('[aria-label]')) {
    expect(el.getAttribute('aria-label'), `${where}: aria-label`).not.toMatch(/\d\.\d/);
  }
}

function predict(container: HTMLElement, option: string = PREDICTION.outcome) {
  const ui = within(container);
  const label = PREDICTION.options.find((o) => o.id === option)!.label;
  fireEvent.click(ui.getByRole('radio', { name: label }));
  fireEvent.click(ui.getByRole('button', { name: 'Sjá hvað gerist' }));
}

/** `Áfram` ignores a press within 400 ms of appearing, so the test's clock moves past it. */
function leavePrediction(container: HTMLElement) {
  act(() => vi.advanceTimersByTime(500));
  fireEvent.click(within(container).getByRole('button', { name: 'Áfram' }));
}

/** Nærmynd at its scenes: the opening prediction made and left with `Áfram`. */
function scenes(onBack: () => void = () => {}) {
  const view = render(<Naermynd onBack={onBack} />);
  predict(view.container);
  leavePrediction(view.container);
  return view;
}

/**
 * Nærmynd opens on one prediction: the pH at the equivalence point. Its slip is that an acid
 * and a base that have used each other up leave a neutral solution. It is the shared
 * predict-then-see step, asked on every opening and never counted or kept
 * (docs/game-ux-standard.md, docs/particle-view-template.md).
 */
describe('Nærmynd: the opening prediction', () => {
  const text = (container: HTMLElement) => container.textContent ?? '';
  const pictures = (container: HTMLElement) =>
    [...container.querySelectorAll('[role="img"]')].map((el) => el.getAttribute('aria-label'));

  it('asks before any scene, under a picture that stops where the question starts', () => {
    const { container } = render(<Naermynd onBack={() => {}} />);
    const ui = within(container);
    expect(container.querySelector('h1')?.textContent).toBe('Nærmynd');
    // The App leaves focus to the screen it opens, so the bar's title takes it.
    expect(document.activeElement).toBe(container.querySelector('h1'));
    expect(text(container)).toContain(PREDICTION.setup);
    expect(text(container)).toContain(PREDICTION.question);
    expect(ui.getAllByRole('radio').map((el) => el.textContent)).toEqual(
      PREDICTION.options.map((o) => o.label)
    );
    // The flask at the start is drawn; the one at the equivalence point is a question mark.
    expect(pictures(container)).toHaveLength(1);
    expect(pictures(container)[0]).toContain('pH er það sem spurt er um');
    expect(pictures(container)[0]).not.toContain(comma(pHAt(PREDICTION.volume)));
    expect(container.querySelectorAll('[data-unknown]')).toHaveLength(1);
    expect(container.querySelectorAll('[data-particle="HA"]')).toHaveLength(particleCountsAt(0).HA);
    expect(container.querySelector('[data-particle="A"]')).toBeNull();
    expect(text(container)).not.toContain(PREDICTION.explanation);
    expect(text(container)).not.toContain(comma(pHAt(PREDICTION.volume)));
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
      const { container, unmount } = render(<Naermynd onBack={() => {}} />);
      predict(container, option.id);
      const shown = text(container);
      expect(shown, option.id).toContain(
        option.id === PREDICTION.outcome ? 'Spáin stóðst' : 'Spáin stóðst ekki'
      );
      if (option.id === PREDICTION.outcome) expect(shown).not.toContain('Spáin stóðst ekki');
      expect(shown, option.id).toContain(PREDICTION.explanation);
      expect(pictures(container), option.id).toHaveLength(1);
      expect(shown, option.id).not.toMatch(/\d\.\d/);
      for (const label of pictures(container)) expect(label, option.id).not.toMatch(/\d\.\d/);
      unmount();
    }
  });

  it('draws the flask at the equivalence point, with the pH and counts from the engine', () => {
    const { container } = render(<Naermynd onBack={() => {}} />);
    predict(container);
    expect(PREDICTION.volume).toBe(V_EQ);
    // The outcome is what the game's own curve gives at that volume.
    const pH = pHAt(PREDICTION.volume);
    expect(PREDICTION.outcome).toBe(pH > 7.005 ? 'yfir' : pH < 6.995 ? 'undir' : 'sjo');
    expect(PREDICTION.outcome).toBe('yfir');
    expect(text(container)).toContain(`pH ${comma(pH)}`);
    expect(container.querySelector('[data-unknown]')).toBeNull();
    expect(PREDICTION.explanation).toContain(`pH = ${comma(pH)}, yfir 7`);
    // All the acid has reacted and no OH⁻ is left over: what makes the solution basic is the
    // asetatjón, and the one OH⁻ drawn is the exaggerated one, which the caption says.
    const counts = particleCountsAt(PREDICTION.volume);
    expect(counts.HA).toBe(0);
    expect(counts.OH).toBe(0);
    expect(counts.A).toBe(counts.Na);
    expect(counts.flag).toBe('hyd');
    const d = drawnCounts(counts);
    const [label] = pictures(container);
    expect(label).toContain(
      `${d.A} CH₃COO⁻, ${d.HA} CH₃COOH, ${d.OH} OH⁻ og ${d.Na} Na⁺, pH ${comma(pH)}`
    );
    for (const kind of ['HA', 'A', 'OH', 'Na'] as const) {
      const start = kind === 'HA' ? particleCountsAt(0).HA : 0;
      expect(container.querySelectorAll(`[data-particle="${kind}"]`)).toHaveLength(d[kind] + start);
    }
    expect(label).toContain('Ein jón er ýkt');
    expect(d.OH).toBe(1);
    expect(PREDICTION.caption).toContain('Ein CH₃COOH og ein OH⁻ eru ýktar');
  });

  it('leads to the first scene, keeps nothing, and asks again at the next opening', () => {
    localStorage.clear();
    const onBack = vi.fn();
    const first = render(<Naermynd onBack={onBack} />);
    predict(first.container, PREDICTION.options.find((o) => o.id !== PREDICTION.outcome)!.id);
    leavePrediction(first.container);
    expect(within(first.container).getByRole('heading', { level: 3 }).textContent).toBe(
      `1. ${STEPS[0].title}`
    );
    expect(text(first.container)).not.toContain(PREDICTION.question);
    expect(onBack).not.toHaveBeenCalled();
    expect(localStorage.length).toBe(0);
    first.unmount();

    const second = render(<Naermynd onBack={onBack} />);
    expect(text(second.container)).toContain(PREDICTION.question);
    expect(within(second.container).queryByRole('radio', { checked: true })).toBeNull();
    second.unmount();
  });
});

describe('Nærmynd', () => {
  it('walks every scene with the pH and particles of its volume', async () => {
    scenes();
    await settle();
    STEPS.forEach((step, i) => {
      expect(screen.getByRole('heading', { level: 3 }).textContent).toBe(`${i + 1}. ${step.title}`);
      expect(screen.getAllByText(`pH = ${comma(pHAt(step.volume))}`).length).toBeGreaterThan(0);
      const d = drawnCounts(particleCountsAt(step.volume));
      const label = screen
        .getByRole('img', { name: /^Eindirnar í lausninni/ })
        .getAttribute('aria-label')!;
      expect(label).toContain(`${d.HA} CH₃COOH, ${d.A} CH₃COO⁻`);
      expect(label).toContain(`${d.Na} Na⁺`);
      expect(Boolean(screen.queryByText('Ýkt:'))).toBe(Boolean(step.note));
      expectNoDecimalPoint(step.title);
      fireEvent.click(screen.getByRole('button', { name: 'Áfram' }));
    });
  });

  it('lets the student drive the búretta in the last scene', async () => {
    scenes();
    await settle();
    fireEvent.click(screen.getByRole('button', { name: /8\. Kannaðu sjálf/ }));
    await settle();
    const slider = screen.getByLabelText(/Rúmmál NaOH/);
    for (const v of [0, 3.75, 12.5, 24.75, 25, 30.5, 40]) {
      fireEvent.change(slider, { target: { value: String(v) } });
      await settle();
      expect(screen.getAllByText(`pH = ${comma(pHAt(v))}`).length).toBeGreaterThan(0);
      expectNoDecimalPoint(`slider at ${v}`);
    }
    fireEvent.click(screen.getByRole('button', { name: 'Jafngildispunktur' }));
    await settle();
    expect(screen.getByText(/pH = 8,72, yfir 7/)).toBeTruthy();
  });

  it('focuses each new scene title', async () => {
    scenes();
    await settle();
    fireEvent.click(screen.getByRole('button', { name: 'Áfram' }));
    await settle();
    expect(document.activeElement?.textContent).toBe(`2. ${STEPS[1].title}`);
  });
});
