import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { NaermyndScreen } from '../components/NaermyndScreen';
import { PREDICTION, STEPS } from '../data/naermynd-steps';
import { T_HALF, firstOrderAt } from '../engine/naermynd';
import { clockPastNextGuard } from './next-guard-clock';

const labels = () => screen.getAllByRole('img').map((el) => el.getAttribute('aria-label'));

// The way on ignores a press within 400 ms of a step change; these tests press at once.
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
 * Nærmynd opens on one prediction: how much is left after a second half-life. The commonest
 * answer is nothing, the slip the second scene names; the scenes then set a first-order flask
 * beside a zero-order one, where that answer is right.
 * It is the shared predict-then-see step, asked on every opening and never counted or kept
 * (docs/game-ux-standard.md, docs/particle-view-template.md).
 */
describe('Hvarfhraði Nærmynd prediction', () => {
  const text = (container: HTMLElement) => container.textContent ?? '';
  /** The data as it reads on screen: braces only mark what `Unbroken` keeps on one line. */
  const plain = (marked: string) => marked.replace(/[{}]/g, '');
  const pictures = (container: HTMLElement) =>
    [...container.querySelectorAll('[role="img"]')].map((el) => el.getAttribute('aria-label'));

  it('asks before any scene, beside a picture that stops where the question starts', () => {
    const { container } = render(<NaermyndScreen onBack={() => {}} />);
    const ui = within(container);
    expect(container.querySelector('h1')?.textContent).toBe('Nærmynd');
    expect(text(container)).toContain(plain(PREDICTION.setup));
    expect(text(container)).toContain(plain(PREDICTION.known));
    expect(text(container)).toContain(PREDICTION.question);
    expect(ui.getAllByRole('radio').map((el) => el.textContent)).toEqual(
      PREDICTION.options.map((o) => o.label)
    );
    expect(pictures(container)).toEqual([
      'Í byrjun: 32 af 32 eindum, 1,000 M. Eftir 6,0 klst.: 16 af 32 eindum, 0,500 M. Eftir 12,0 klst.: það sem spurt er um.',
    ]);
    expect(container.querySelectorAll('[data-unknown]')).toHaveLength(1);
    expect(text(container)).not.toContain('0,250 M');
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

  it('opens the third glass on what the engine gives after two half-lives', () => {
    const { container } = render(<NaermyndScreen onBack={() => {}} />);
    predict(container);
    expect(pictures(container)).toEqual([
      'Í byrjun: 32 af 32 eindum, 1,000 M. Eftir 6,0 klst.: 16 af 32 eindum, 0,500 M. Eftir 12,0 klst.: 8 af 32 eindum, 0,250 M.',
    ]);
    expect(container.querySelector('[data-unknown]')).toBeNull();
    expect(PREDICTION.times).toEqual([0, T_HALF, 2 * T_HALF]);
    expect(PREDICTION.known).toContain('1,000 M');
    expect(PREDICTION.known).toContain('0,500 M');
    expect(PREDICTION.explanation).toContain('0,250 M');
    expect(firstOrderAt(2 * T_HALF).concentration).toBeCloseTo(0.25, 12);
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

describe('Hvarfhraði Nærmynd screen', () => {
  it('starts both flasks full', () => {
    scenes();
    expect(labels()).toEqual([
      'Fyrsta stig: H₂O₂: 32 af 32 eindum eftir.',
      'Núllta stig: efnið A: 32 af 32 eindum eftir.',
    ]);
  });

  it('agrees at one half-life and parts at two', () => {
    scenes();
    fireEvent.click(screen.getByRole('button', { name: '2. Einn helmingunartími' }));
    expect(labels()).toEqual([
      'Fyrsta stig: H₂O₂: 16 af 32 eindum eftir.',
      'Núllta stig: efnið A: 16 af 32 eindum eftir.',
    ]);
    fireEvent.click(screen.getByRole('button', { name: '3. Tveir helmingunartímar' }));
    expect(labels()).toEqual([
      'Fyrsta stig: H₂O₂: 8 af 32 eindum eftir.',
      'Núllta stig: efnið A: 0 af 32 eindum eftir.',
    ]);
    expect(screen.getByText('Ekkert eftir')).toBeTruthy();
  });

  it('moves both flasks with the slider', () => {
    scenes();
    fireEvent.click(screen.getByRole('button', { name: '5. Kannaðu sjálf/ur' }));
    fireEvent.change(screen.getByRole('slider'), { target: { value: '18' } });
    expect(labels()[0]).toBe('Fyrsta stig: H₂O₂: 4 af 32 eindum eftir.');
  });

  // The pattern every Nærmynd shares (docs/game-ux-standard.md): the bar says `Nærmynd` with
  // the step as its position, grey goes back a step, orange goes on, and the last step's way
  // on is the menu.
  it('walks the steps with Áfram and ends at the menu', () => {
    const onBack = vi.fn();
    const { unmount } = scenes(onBack);
    expect(screen.getByRole('heading', { level: 1, name: 'Nærmynd' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Helmingunartími' })).toBeTruthy();
    expect(
      (screen.getByRole('button', { name: 'Fyrra skref' }) as HTMLButtonElement).disabled
    ).toBe(true);
    for (let i = 0; i < STEPS.length - 1; i++) {
      expect(screen.getByLabelText(`${i + 1} af ${STEPS.length}`)).toBeTruthy();
      expect(
        screen.getByRole('heading', { level: 3, name: `${i + 1}. ${STEPS[i].title}` })
      ).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: 'Áfram' }));
    }
    expect(screen.queryByRole('button', { name: 'Áfram' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Fyrra skref' }));
    expect(screen.getByLabelText(`${STEPS.length - 1} af ${STEPS.length}`)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Áfram' }));
    expect(onBack).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(onBack).toHaveBeenCalledTimes(1);
    unmount();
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
