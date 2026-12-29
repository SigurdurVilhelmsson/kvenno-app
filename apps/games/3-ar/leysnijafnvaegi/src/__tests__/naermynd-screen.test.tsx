import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { mixPicture } from '../components/mix-picture';
import { NaermyndScreen } from '../components/NaermyndScreen';
import { PREDICTION, STEPS } from '../data/naermynd-steps';
import { formatScientific } from '../engine/ksp';
import { AGCL, MIX_CONCENTRATIONS, S_WATER, mixAt } from '../engine/naermynd';
import { clockPastNextGuard } from './next-guard-clock';

afterEach(cleanup);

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
 * Nærmynd opens on one prediction: whether silver chloride comes down when two very dilute
 * solutions are poured together. The slip it is after is the first-year rule read as a law,
 * that a salt the rules call insoluble always precipitates. It is the shared predict-then-see
 * step, asked on every opening and never counted or kept (docs/game-ux-standard.md,
 * docs/particle-view-template.md).
 */
describe('Leysnijafnvægi Nærmynd: the opening prediction', () => {
  const text = (container: HTMLElement) => container.textContent ?? '';
  const pictures = (container: HTMLElement) =>
    [...container.querySelectorAll('[role="img"]')].map((el) => el.getAttribute('aria-label'));
  const sci = (v: number) => formatScientific(v, 2);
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
    expect(text(container)).toContain(`${PREDICTION.rule} ${PREDICTION.setup}`);
    expect(text(container)).toContain(PREDICTION.question);
    expect(ui.getAllByRole('radio').map((el) => el.textContent)).toEqual(
      PREDICTION.options.map((o) => o.label)
    );
    // The two solutions with their ions, and a beaker with what is in it left open.
    expect(pictures(container)).toHaveLength(1);
    expect(pictures(container)[0]).toContain('hvort botnfall myndast er það sem spurt er um');
    expect(container.querySelectorAll('[data-unknown]')).toHaveLength(1);
    expect(drawn(container)).toEqual({ Ag: 7, NO3: 7, Na: 7, Cl: 7 });
    expect(text(container)).not.toContain('Ekkert botnfall');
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

  it('draws the mixture with no solid, and takes Q and Ksp from the engine', () => {
    const { container } = render(<NaermyndScreen onBack={() => {}} />);
    predict(container);
    const mix = mixAt(PREDICTION.concentration);
    // The outcome is what the engine gives: Q under Ksp, so nothing comes down.
    expect(mix.precipitates).toBe(false);
    expect(mix.q).toBeLessThan(AGCL.ksp);
    expect(PREDICTION.outcome).toBe('ekkert');
    // The mixture is thinner than a saturated solution, as the reason says.
    expect(mix.diluted.cation).toBeLessThan(S_WATER);
    expect(pictures(container)[0]).toContain(
      'Eftir blöndun: 7 Ag⁺, 7 Cl⁻, 7 Na⁺, 7 NO₃⁻, allar í lausn, ekkert botnfall.'
    );
    // The same ions in the two solutions and in the mixture, and no solid.
    expect(drawn(container)).toEqual({ Ag: 14, NO3: 14, Na: 14, Cl: 14 });
    expect(container.querySelector('[data-crystal]')).toBeNull();
    expect(mixPicture(PREDICTION.concentration).solid).toEqual({ white: 0, red: 0 });
    for (const value of [mix.diluted.cation, mix.q, AGCL.ksp]) {
      expect(PREDICTION.explanation).toContain(sci(value));
    }
    expect(PREDICTION.setup).toContain(`${sci(PREDICTION.concentration)} M`);
    // It is one of the strengths the mixing scene then offers, so the scene can replay it.
    expect(MIX_CONCENTRATIONS).toContain(PREDICTION.concentration);
    // The slip is a real one: at the next strength up the same pouring does give a solid.
    const stronger = MIX_CONCENTRATIONS[MIX_CONCENTRATIONS.indexOf(PREDICTION.concentration) - 1];
    expect(mixAt(stronger).precipitates).toBe(true);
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

describe('Leysnijafnvægi Nærmynd', () => {
  it('walks the scenes with Áfram, counted in the bar, and ends on the way back to the menu', () => {
    const onBack = vi.fn();
    scenes(onBack);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Nærmynd');
    expect(
      (screen.getByRole('button', { name: 'Fyrra skref' }) as HTMLButtonElement).disabled
    ).toBe(true);
    STEPS.forEach((step, i) => {
      // A scene beyond the course is named with the mark, read after a comma.
      const name = step.extra
        ? new RegExp(`^${i + 1}\\. ${step.title}, ?Ítarefni$`)
        : `${i + 1}. ${step.title}`;
      expect(screen.getByRole('heading', { name })).toBeTruthy();
      expect(document.querySelector('[aria-label*=" af "]')?.textContent).toBe(
        `${i + 1}/${STEPS.length}`
      );
      if (i + 1 < STEPS.length) {
        expect(screen.queryByRole('button', { name: 'Til baka í valmynd' })).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Áfram' }));
      }
    });
    // The last scene: the one orange way on is back to the menu.
    expect(screen.queryByRole('button', { name: 'Áfram' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('opens on the saturated solution and says the ions are exaggerated', () => {
    scenes();
    expect(screen.getByRole('heading', { name: '1. Mettuð lausn' })).toBeTruthy();
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe(
      'Mettuð lausn: 3 Ag⁺, 3 Cl⁻; botnfall, hvítt silfurklóríð.'
    );
    expect(screen.getByText(/teiknaðar miklu fleiri en þær eru í raun/)).toBeTruthy();
  });

  it('tips the Q meter when the solutions are dilute enough', () => {
    scenes();
    fireEvent.click(screen.getByRole('button', { name: '3. Tveimur lausnum blandað saman' }));
    expect(screen.getByText(/Q > Ksp, silfurklóríð fellur út/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /× 10⁻⁵ M/ }));
    expect(screen.getByText(/Q < Ksp, ekkert botnfall/)).toBeTruthy();
    expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(/ekkert botnfall\.$/);
  });

  it('turns the Mohr flask red only once the chloride is nearly gone', () => {
    scenes();
    fireEvent.click(screen.getByRole('button', { name: '4. Mohr-títrun, Ítarefni' }));
    const slider = screen.getByRole('slider');
    fireEvent.change(slider, { target: { value: '-6' } });
    expect(screen.getByText(/Hvítt AgCl fellur út\. Ekkert rautt enn\./)).toBeTruthy();
    fireEvent.change(slider, { target: { value: '-4.5' } });
    expect(screen.getByText(/Rautt Ag₂CrO₄ fellur út: Cl⁻ er næstum búið\./)).toBeTruthy();
  });

  it('has four scenes, each with an equation', () => {
    expect(STEPS.map((s) => s.title)).toEqual([
      'Mettuð lausn',
      'Samjón bætt við',
      'Tveimur lausnum blandað saman',
      'Mohr-títrun',
    ]);
    for (const s of STEPS) expect(s.equations.length).toBeGreaterThan(0);
  });

  it('marks the Mohr titration as Ítarefni, and no other scene', () => {
    // Siggi's ruling, 2026-12-23: the order of precipitation with the Mohr titration goes
    // beyond the course. Nærmynd counts nothing, so the scene only carries the mark.
    expect(STEPS.filter((s) => s.extra).map((s) => s.title)).toEqual(['Mohr-títrun']);
    scenes();
    STEPS.forEach((step, i) => {
      const mark = document.querySelector('h3 [data-extra-mark]');
      expect(mark?.textContent ?? null, step.title).toBe(step.extra ? 'Ítarefni' : null);
      if (i + 1 < STEPS.length) fireEvent.click(screen.getByRole('button', { name: 'Áfram' }));
    });
  });
});
