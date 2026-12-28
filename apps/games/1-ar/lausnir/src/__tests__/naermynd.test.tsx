import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { APPENDIX_D1_ACIDS } from '@shared/data/appendix-d';

import { Level0Electrolytes } from '../components/Level0Electrolytes';
import { NaermyndElectrolytes } from '../components/NaermyndElectrolytes';
import { PREDICTION, STEPS } from '../data/naermynd-steps';
import {
  ACETIC_FRACTION,
  aceticIonised,
  beakerState,
  CONCENTRATION_M,
  KA_ACETIC,
  UNITS,
} from '../utils/naermynd';
import { clockPastNextGuard } from './next-guard-clock';

afterEach(cleanup);

describe('Rafkleyfi Nærmynd engine', () => {
  it("takes acetic acid's Ka from the book's Appendix D", () => {
    expect(KA_ACETIC).toBe(APPENDIX_D1_ACIDS.acetic.ka[0]);
    const x = aceticIonised();
    expect((x * x) / (CONCENTRATION_M - x)).toBeCloseTo(KA_ACETIC, 12);
    expect(ACETIC_FRACTION).toBeGreaterThan(0.013);
    expect(ACETIC_FRACTION).toBeLessThan(0.014);
  });

  it('draws twenty units per beaker, and every count as the rounded amount', () => {
    expect(UNITS).toBe(20);
    const nacl = beakerState('nacl');
    expect([nacl.ionPairs, nacl.molecules, nacl.exaggerated]).toEqual([20, 0, false]);
    expect(nacl.bulb).toBe('bright');
    const glucose = beakerState('c6h12o6');
    expect([glucose.ionPairs, glucose.molecules, glucose.exaggerated]).toEqual([0, 20, false]);
    expect(glucose.bulb).toBe('off');
  });

  it("exaggerates acetic acid's one pair only because the true amount rounds to none", () => {
    const acetic = beakerState('ch3cooh');
    expect(Math.round(acetic.trueIonPairs)).toBe(0);
    expect(acetic.trueIonPairs).toBeCloseTo(UNITS * ACETIC_FRACTION, 12);
    expect([acetic.ionPairs, acetic.molecules, acetic.exaggerated]).toEqual([1, 19, true]);
    expect(acetic.bulb).toBe('dim');
  });
});

// `Áfram` ignores a press within 400 ms of appearing; these tests press at once.
clockPastNextGuard();

/** The opening prediction answered: an option picked and `Sjá hvað gerist` pressed. */
function predict(container: HTMLElement, option: string = PREDICTION.outcome) {
  const ui = within(container);
  const label = PREDICTION.options.find((o) => o.id === option)!.label;
  fireEvent.click(ui.getByRole('radio', { name: label }));
  fireEvent.click(ui.getByRole('button', { name: 'Sjá hvað gerist' }));
}

it('draws the battery the text speaks of, in every conductivity cell', () => {
  const { container } = render(<Level0Electrolytes onBack={() => {}} onComplete={() => {}} />);
  expect(container.textContent).toContain('tengd við rafhlöðu og peru');
  const cells = container.querySelectorAll('[data-bulb]');
  expect(cells).toHaveLength(3);
  expect(container.querySelectorAll('[data-battery]')).toHaveLength(cells.length);
});

/** Nærmynd at its scenes: the opening prediction made and left with `Áfram`. */
function scenes(onBack: () => void = () => {}) {
  const view = render(<NaermyndElectrolytes onBack={onBack} />);
  predict(view.container);
  fireEvent.click(within(view.container).getByRole('button', { name: 'Áfram' }));
  return view;
}

/**
 * Nærmynd opens on one prediction: what table salt is once it has dissolved. The slip it is
 * after is whole NaCl units spread through the water; the scenes then set the salt beside a
 * sugar and a weak acid.
 * It is the shared predict-then-see step, asked on every opening and never counted or kept
 * (docs/game-ux-standard.md, docs/particle-view-template.md).
 */
describe('Rafkleyfi Nærmynd prediction', () => {
  const text = (container: HTMLElement) => container.textContent ?? '';
  const pictures = (container: HTMLElement) =>
    [...container.querySelectorAll('[role="img"]')].map((el) => el.getAttribute('aria-label'));

  it('asks before any scene, and draws what it asks about as a question mark', () => {
    const { container } = render(<NaermyndElectrolytes onBack={() => {}} />);
    const ui = within(container);
    expect(container.querySelector('h1')?.textContent).toBe('Nærmynd');
    expect(text(container)).toContain(PREDICTION.setup);
    expect(text(container)).toContain(PREDICTION.question);
    expect(ui.getAllByRole('radio').map((el) => el.textContent)).toEqual(
      PREDICTION.options.map((o) => o.label)
    );
    // The dry salt and the lit apparatus are shown; what is in the solution, and the bulb, are not.
    expect(pictures(container)).toHaveLength(1);
    expect(pictures(container)[0]).toContain('það sem spurt er um');
    expect(pictures(container)[0]).not.toContain('pera.');
    expect(container.querySelectorAll('[data-unknown]')).toHaveLength(2);
    expect(container.querySelectorAll('[data-particle]')).toHaveLength(0);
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
      const { container, unmount } = render(<NaermyndElectrolytes onBack={() => {}} />);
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

  it('opens the picture on ions alone, with the bulb lit', () => {
    const { container } = render(<NaermyndElectrolytes onBack={() => {}} />);
    predict(container);
    const s = beakerState('nacl');
    const drawn = (kind: string) => container.querySelectorAll(`[data-particle="${kind}"]`).length;
    expect(PREDICTION.beaker).toBe('nacl');
    expect(pictures(container)).toHaveLength(1);
    expect(pictures(container)[0]).toContain(
      `${s.ionPairs} Na⁺ og ${s.ionPairs} Cl⁻, engin heil eining; björt pera.`
    );
    expect([drawn('Na⁺'), drawn('Cl⁻')]).toEqual([s.ionPairs, s.ionPairs]);
    expect(container.querySelectorAll('[data-particle]')).toHaveLength(2 * s.ionPairs);
    expect(container.querySelectorAll('[data-unknown]')).toHaveLength(0);
    expect(container.querySelector('[data-bulb]')?.getAttribute('data-bulb')).toBe('bright');
    expect(PREDICTION.explanation).toContain('4,00 mmól af jónum');
  });

  it('leads to the first scene, keeps nothing, and asks again at the next opening', () => {
    localStorage.clear();
    const onBack = vi.fn();
    const first = render(<NaermyndElectrolytes onBack={onBack} />);
    predict(first.container, PREDICTION.options.find((o) => o.id !== PREDICTION.outcome)!.id);
    fireEvent.click(within(first.container).getByRole('button', { name: 'Áfram' }));
    expect(
      within(first.container).getByRole('heading', { name: `1. ${STEPS[0].title}` })
    ).toBeTruthy();
    expect(text(first.container)).not.toContain(PREDICTION.question);
    expect(onBack).not.toHaveBeenCalled();
    expect(localStorage.length).toBe(0);
    first.unmount();

    const second = render(<NaermyndElectrolytes onBack={onBack} />);
    expect(text(second.container)).toContain(PREDICTION.question);
    expect(within(second.container).queryByRole('radio', { checked: true })).toBeNull();
    second.unmount();
  });
});

describe('Rafkleyfi Nærmynd screen', () => {
  it('opens with the section bar, and its last scene leads back to the menu', () => {
    const onBack = vi.fn();
    scenes(onBack);
    expect(screen.getByRole('heading', { level: 1, name: 'Nærmynd' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Jónir í lausn' })).toBeTruthy();
    expect(screen.getByLabelText(`1 af ${STEPS.length}`)).toBeTruthy();

    for (let i = 1; i < STEPS.length; i++) {
      fireEvent.click(screen.getByRole('button', { name: 'Áfram' }));
    }
    expect(screen.queryByRole('button', { name: 'Áfram' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('is no longer opened from Rafkleyfi: the menu has its card', () => {
    render(<Level0Electrolytes onComplete={() => {}} onBack={() => {}} />);
    expect(screen.queryByRole('button', { name: /Nærmynd/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Byrja' })).toBeTruthy();
  });

  it('shows each beaker with its bulb, and marks the exaggerated pair', () => {
    scenes();
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe(
      'Natríumklóríð: björt pera; 20 katjónir og 20 anjónir, engin heil eining.'
    );
    expect(screen.queryByTestId('exaggeration-note')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '2. Glúkósi' }));
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe(
      'Glúkósi: slökkt pera; 20 heilar sameindir, engar jónir.'
    );

    fireEvent.click(screen.getByRole('button', { name: '3. Ediksýra' }));
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe(
      'Ediksýra: dauf pera; 19 heilar sameindir og eitt jónapar, teiknað ýkt.'
    );
    expect(screen.getByTestId('exaggerated-pair')).toBeTruthy();
    expect(screen.getByTestId('exaggeration-note').textContent).toContain('innan við ein');
  });

  it('compares the three side by side', () => {
    scenes();
    fireEvent.click(screen.getByRole('button', { name: '4. Allar þrjár saman' }));
    expect(screen.getAllByRole('img')).toHaveLength(3);
    expect(screen.getByTestId('bulb-nacl').getAttribute('data-bulb')).toBe('bright');
    expect(screen.getByTestId('bulb-ch3cooh').getAttribute('data-bulb')).toBe('dim');
    expect(screen.getByTestId('bulb-c6h12o6').getAttribute('data-bulb')).toBe('off');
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
