import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { molarMassOf } from '@shared/utils';

import { NaermyndScreen } from '../components/NaermyndScreen';
import { PREDICTION, STEPS } from '../data/naermynd-steps';
import {
  amountsAt,
  countsAt,
  IODIDE_FREE_START,
  IODIDE_EQUIVALENCE,
  IODIDE_MAX,
  IODIDE_PER_PRECIPITATE,
  LEAD_START,
  NITRATE_START,
  PER_MMOL,
  PRECIPITATE_FORMULA,
  precipitateMass,
  REACTION,
  SPECTATORS,
} from '../engine/naermynd';
import { renderEquation } from '../engine/precipitation';
import { clockPastNextGuard } from './next-guard-clock';

describe('Útfellingarhvörf Nærmynd engine', () => {
  it("is the game's own pbno3-ki reaction, with its net ionic equation and meðjónir", () => {
    expect(renderEquation(REACTION.net)).toBe('Pb²⁺(aq) + 2I⁻(aq) → PbI₂(s)');
    expect([...SPECTATORS].sort()).toEqual(['K⁺', 'NO₃⁻'].sort());
    expect(IODIDE_PER_PRECIPITATE).toBe(2);
    expect(LEAD_START).toBeCloseTo(2.5, 10);
    expect(NITRATE_START).toBeCloseTo(5, 10);
    expect(IODIDE_EQUIVALENCE).toBeCloseTo(5, 10);
  });

  it('draws each amount on the fixed scale, rounded', () => {
    for (let n = 0; n <= IODIDE_MAX; n += 0.25) {
      const a = amountsAt(n);
      const c = countsAt(n);
      expect(c.Pb2).toBe(Math.round(a.Pb2 * PER_MMOL));
      expect(c.I).toBe(Math.round(a.I * PER_MMOL));
      expect(c.K).toBe(Math.round(a.K * PER_MMOL));
      expect(c.NO3).toBe(Math.round(a.NO3 * PER_MMOL));
      expect(c.PbI2).toBe(Math.round(a.PbI2 * PER_MMOL));
    }
  });

  it('conserves lead, iodide and charge, and never touches the meðjónir', () => {
    for (let n = 0; n <= IODIDE_MAX; n += 0.5) {
      const a = amountsAt(n);
      expect(a.Pb2 + a.PbI2).toBeCloseTo(LEAD_START, 10);
      expect(a.I + 2 * a.PbI2).toBeCloseTo(n, 10);
      expect(a.NO3).toBeCloseTo(NITRATE_START, 10);
      expect(a.K).toBeCloseTo(n, 10);
      // The solution stays neutral.
      expect(2 * a.Pb2 + a.K).toBeCloseTo(a.NO3 + a.I, 10);
    }
  });

  it('draws no lead or iodide too many wherever the slider can stand', () => {
    expect(Number.isInteger(IODIDE_FREE_START)).toBe(true);
    const start = countsAt(0);
    for (let n = 0; n <= IODIDE_MAX; n += 1) {
      const c = countsAt(n);
      expect(c.Pb2 + c.PbI2, `${n} mmól`).toBe(start.Pb2);
      expect(c.I + IODIDE_PER_PRECIPITATE * c.PbI2, `${n} mmól`).toBe(n * PER_MMOL);
      expect(c.K, `${n} mmól`).toBe(n * PER_MMOL);
    }
  });

  it('lets I⁻ stay in solution only once the lead is gone', () => {
    expect(amountsAt(IODIDE_EQUIVALENCE - 1).I).toBe(0);
    expect(amountsAt(IODIDE_EQUIVALENCE).Pb2).toBeCloseTo(0, 10);
    expect(amountsAt(IODIDE_MAX).I).toBeCloseTo(1, 10);
    expect(amountsAt(IODIDE_MAX).PbI2).toBeCloseTo(LEAD_START, 10);
  });

  it('weighs the precipitate with the platform molar mass', () => {
    expect(precipitateMass(IODIDE_EQUIVALENCE)).toBeCloseTo(
      (LEAD_START / 1000) * molarMassOf('PbI₂'),
      10
    );
    expect(precipitateMass(IODIDE_EQUIVALENCE)).toBeCloseTo(1.15, 2);
  });
});

// `Áfram` ignores a press within 400 ms of appearing; these tests press at once.
clockPastNextGuard();

afterEach(cleanup);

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
 * Nærmynd opens on one prediction: what the liquid over the precipitate holds once all the lead
 * has fallen out. The slip it is after is that a reaction which gives a solid leaves water; the
 * scenes then follow the four ions one portion at a time.
 * It is the shared predict-then-see step, asked on every opening and never counted or kept
 * (docs/game-ux-standard.md, docs/particle-view-template.md).
 */
describe('Útfellingarhvörf Nærmynd prediction', () => {
  const text = (container: HTMLElement) => container.textContent ?? '';
  const pictures = (container: HTMLElement) =>
    [...container.querySelectorAll('[role="img"]')].map((el) => el.getAttribute('aria-label'));

  /** The particles in the picture, by kind. */
  const drawn = (container: HTMLElement) => {
    const counts: Record<string, number> = {};
    for (const el of container.querySelectorAll('[data-particle]')) {
      const kind = el.getAttribute('data-particle')!;
      counts[kind] = (counts[kind] ?? 0) + 1;
    }
    return counts;
  };
  /** What the two solutions hold before they meet: every I⁻ is one KI, as every K⁺ is. */
  const start = countsAt(0);
  const end = countsAt(IODIDE_EQUIVALENCE);
  const solutions = { Pb2: start.Pb2, NO3: start.NO3, K: end.K, I: end.K };

  it('asks before any scene, and draws what it asks about as a question mark', () => {
    const { container } = render(<NaermyndScreen onBack={() => {}} />);
    const ui = within(container);
    expect(container.querySelector('h1')?.textContent).toBe('Nærmynd');
    expect(text(container)).toContain(PREDICTION.setup);
    expect(text(container)).toContain(PREDICTION.question);
    expect(ui.getAllByRole('radio').map((el) => el.textContent)).toEqual(
      PREDICTION.options.map((o) => o.label)
    );
    const [label, ...more] = pictures(container);
    expect(more).toEqual([]);
    expect(label).toContain('innihald vökvans er það sem spurt er um');
    expect(container.querySelectorAll('[data-unknown]')).toHaveLength(1);
    // The two solutions are drawn, and the liquid over the solid is not.
    expect(drawn(container)).toEqual(solutions);
    expect(container.querySelectorAll('[data-crystal]')).toHaveLength(end.PbI2);
    expect(text(container)).not.toContain(PREDICTION.explanation);
    expect(ui.queryByRole('heading', { name: `1. ${STEPS[0].title}` })).toBeNull();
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
      expect(pictures(container).length, option.id).toBeGreaterThan(0);
      expect(shown, option.id).not.toMatch(/\d\.\d/);
      unmount();
    }
  });

  it('names the ions the reaction itself leaves in solution, and draws that beaker', () => {
    const label = (id: string) => PREDICTION.options.find((o) => o.id === id)!.label;
    for (const ion of SPECTATORS) expect(label(PREDICTION.outcome)).toContain(ion);
    for (const ion of SPECTATORS) expect(label('botnfallsjonir')).not.toContain(ion);
    expect(PREDICTION.iodide).toBe(IODIDE_EQUIVALENCE);

    const { container } = render(<NaermyndScreen onBack={() => {}} />);
    predict(container);
    const c = countsAt(IODIDE_EQUIVALENCE);
    expect(c.Pb2).toBe(0);
    expect(c.I).toBe(0);
    const [picture, ...more] = pictures(container);
    expect(more).toEqual([]);
    expect(picture).toContain(
      `${c.PbI2} einingar af ${PRECIPITATE_FORMULA} í gulu botnfalli; ${c.K} K⁺ og ${c.NO3} NO₃⁻ í vökvanum.`
    );
    expect(container.querySelector('[data-unknown]')).toBeNull();
    expect(container.querySelectorAll('[data-crystal]')).toHaveLength(c.PbI2);
    // The two solutions, and the spectator ions once more in the beaker they are poured into.
    expect(drawn(container)).toEqual({
      ...solutions,
      K: solutions.K + c.K,
      NO3: solutions.NO3 + c.NO3,
    });
    // In words: the scenes with the amounts come after it.
    expect(PREDICTION.explanation).toContain('kalíumjónir (K⁺) og nítratjónir (NO₃⁻)');
    expect(PREDICTION.explanation).not.toContain('mmól');
    expect(PREDICTION.explanation).toContain('kalíumnítrati, KNO₃');
  });

  it('leads to the first scene, keeps nothing, and asks again at the next opening', () => {
    localStorage.clear();
    const onBack = vi.fn();
    const first = render(<NaermyndScreen onBack={onBack} />);
    predict(first.container, PREDICTION.options.find((o) => o.id !== PREDICTION.outcome)!.id);
    fireEvent.click(within(first.container).getByRole('button', { name: 'Áfram' }));
    expect(
      within(first.container).getByRole('heading', { name: `1. ${STEPS[0].title}` })
    ).toBeTruthy();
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

describe('Útfellingarhvörf Nærmynd screen', () => {
  it('opens on the clear lead nitrate solution', () => {
    scenes();
    expect(screen.getByRole('heading', { name: '1. Tvær tærar lausnir' })).toBeTruthy();
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe(
      'Tvær tærar lausnir: 5 Pb²⁺, 0 I⁻, 0 K⁺ og 10 NO₃⁻ í lausn; 0 einingar af PbI₂ í botnfallinu.'
    );
  });

  it('strikes the meðjónir through in the complete ionic equation', () => {
    const { container } = scenes();
    fireEvent.click(screen.getByRole('button', { name: '3. Meðjónirnar' }));
    const struck = [...container.querySelectorAll('s')].map((s) => s.textContent);
    expect(struck).toEqual(['2NO₃⁻(aq)', '2K⁺(aq)', '2K⁺(aq)', '2NO₃⁻(aq)']);
    expect(container.textContent).toContain('Pb²⁺(aq) + 2I⁻(aq) → PbI₂(s)');
  });

  it('ends with no lead in solution and 1,15 g of precipitate', () => {
    const { container } = scenes();
    fireEvent.click(screen.getByRole('button', { name: '4. Allt blýið fallið út' }));
    expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(
      /0 Pb²⁺, 0 I⁻, 10 K⁺ og 10 NO₃⁻ í lausn; 5 einingar af PbI₂/
    );
    expect(container.textContent).toContain('1,15 g');
    expect(container.textContent).toContain('KNO₃-lausn');
  });

  it('moves the beaker with the slider, past the point where the lead runs out', () => {
    scenes();
    fireEvent.click(screen.getByRole('button', { name: '5. Kannaðu sjálf/ur' }));
    fireEvent.change(screen.getByRole('slider'), { target: { value: '6' } });
    expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(/0 Pb²⁺, 2 I⁻, 12 K⁺/);
  });

  it('says one unit of precipitate in the singular', () => {
    scenes();
    fireEvent.click(screen.getByRole('button', { name: '5. Kannaðu sjálf/ur' }));
    fireEvent.change(screen.getByRole('slider'), { target: { value: '1' } });
    expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(
      /; 1 eining af PbI₂ í botnfallinu/
    );
  });

  it('prints every number with a decimal comma', () => {
    for (let i = 0; i < STEPS.length; i++) {
      const { container, unmount } = scenes();
      fireEvent.click(screen.getByRole('button', { name: `${i + 1}. ${STEPS[i].title}` }));
      expect(container.textContent).not.toMatch(/\d\.\d/);
      unmount();
    }
  });
});
