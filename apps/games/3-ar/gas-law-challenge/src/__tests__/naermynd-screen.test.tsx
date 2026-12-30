import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { formatDecimal } from '@shared/utils';

import { NaermyndScreen } from '../components/NaermyndScreen';
import { PREDICTION } from '../data/naermynd-steps';
import { N0, P0, T0, celsius, particleCount, stateAt } from '../engine/naermynd';
import { clockPastNextGuard } from './next-guard-clock';

clockPastNextGuard();
afterEach(cleanup);

const readout = (v: string) => document.querySelector(`[data-readout="${v}"]`)?.textContent ?? '';

function predict(container: HTMLElement, option: string = PREDICTION.outcome) {
  const ui = within(container);
  const label = PREDICTION.options.find((o) => o.id === option)!.label;
  fireEvent.click(ui.getByRole('radio', { name: label }));
  fireEvent.click(ui.getByRole('button', { name: 'Sjá hvað gerist' }));
}

/** Nærmynd at its four scenes: the opening prediction made and left with `Áfram`. */
function scenes(onBack: () => void = () => {}) {
  const view = render(<NaermyndScreen onBack={onBack} />);
  predict(view.container);
  fireEvent.click(within(view.container).getByRole('button', { name: 'Áfram' }));
  return view;
}

/**
 * Nærmynd opens on one prediction: the gas under a free stimpill is heated until its reading
 * in °C has doubled. The slip it is after is taking the volume to follow the Celsius number.
 * It is the shared predict-then-see step, asked on every opening and never counted or kept
 * (docs/game-ux-standard.md, docs/particle-view-template.md).
 */
describe('Gaslögmál Nærmynd: the opening prediction', () => {
  const text = (container: HTMLElement) => container.textContent ?? '';
  const pictures = (container: HTMLElement) =>
    [...container.querySelectorAll('svg[role="img"]')].map((el) => el.getAttribute('aria-label'));

  it('asks before any scene, under a picture that stops at the question, and takes focus', () => {
    const { container } = render(<NaermyndScreen onBack={() => {}} />);
    const ui = within(container);
    expect(container.querySelector('h1')?.textContent).toBe('Nærmynd');
    expect(document.activeElement).toBe(container.querySelector('h1'));
    expect(text(container)).toContain(PREDICTION.setup);
    expect(text(container)).toContain(PREDICTION.question);
    expect(ui.getAllByRole('radio').map((el) => el.textContent)).toEqual(
      PREDICTION.options.map((o) => o.label)
    );
    // The cylinder before the heating is drawn; the volume after it is a question mark, with no
    // stimpill to read it from.
    expect(pictures(container)).toHaveLength(1);
    expect(pictures(container)[0]).toContain('rúmmálið er það sem spurt er um');
    expect(container.querySelectorAll('[data-unknown]')).toHaveLength(1);
    expect(container.querySelectorAll('[data-piston]')).toHaveLength(1);
    expect(text(container)).not.toContain(
      formatDecimal(stateAt('charles', PREDICTION.to).V, 1) + ' L'
    );
    expect(text(container)).not.toContain(PREDICTION.explanation);
    expect(ui.queryByRole('slider')).toBeNull();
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

  it('heats to twice the reading in °C and draws what the engine gives', () => {
    const { container } = render(<NaermyndScreen onBack={() => {}} />);
    predict(container);
    // The setup: the scenes' starting state, and a reading in °C that doubles.
    expect(PREDICTION.from).toBe(T0);
    expect(celsius(PREDICTION.to)).toBeCloseTo(2 * celsius(PREDICTION.from), 9);
    const before = stateAt('charles', PREDICTION.from);
    const after = stateAt('charles', PREDICTION.to);
    expect(before.P).toBe(P0);
    expect(after.P).toBe(P0);
    expect(after.n).toBe(N0);
    // The outcome is the engine's: the volume follows the kelvins, so it grows a little.
    const growth = (after.V / before.V - 1) * 100;
    expect(after.V / before.V).toBeCloseTo(PREDICTION.to / PREDICTION.from, 9);
    expect(growth).toBeGreaterThan(5);
    expect(growth).toBeLessThan(15);
    expect(PREDICTION.outcome).toBe('litid');
    expect(PREDICTION.options.find((o) => o.id === 'litid')!.label).toBe(
      `Það eykst um ${formatDecimal(growth, 0)} %`
    );
    const volume = (v: number) => `${formatDecimal(v, 1)} L`;
    const degrees = (t: number) => `${formatDecimal(celsius(t), 0)} °C`;
    expect(PREDICTION.setup).toContain(volume(before.V));
    expect(PREDICTION.setup).toContain(
      `úr ${degrees(PREDICTION.from)} í ${degrees(PREDICTION.to)}`
    );
    expect(PREDICTION.explanation).toContain(`úr ${volume(before.V)} í ${volume(after.V)}`);
    expect(PREDICTION.explanation).toContain(
      `úr ${formatDecimal(PREDICTION.from, 0)} K í ${formatDecimal(PREDICTION.to, 0)} K`
    );
    const count = particleCount(N0);
    expect(pictures(container)).toEqual([
      `Strokkur með ${count} eindum undir stimpli með lóði. ` +
        `Fyrir hitun: ${degrees(PREDICTION.from)}, ${volume(before.V)}. ` +
        `Eftir hitun: ${degrees(PREDICTION.to)}, ${volume(after.V)}.`,
    ]);
    // Both cylinders hold the same gas, and the stimpill stands higher in the heated one.
    expect(container.querySelectorAll('svg[role="img"] circle')).toHaveLength(2 * count);
    const pistons = [...container.querySelectorAll('[data-piston]')].map((el) =>
      Number(el.getAttribute('y'))
    );
    expect(pistons).toHaveLength(2);
    expect(pistons[1]).toBeLessThan(pistons[0]);
    expect(text(container)).toContain(PREDICTION.caption);
  });

  it('leads to the scenes, keeps nothing, and asks again at the next opening', () => {
    localStorage.clear();
    const onBack = vi.fn();
    const first = scenes(onBack);
    const ui = within(first.container);
    expect(ui.getByRole('heading', { level: 3 }).textContent).toBe('1. Lögmál Boyles');
    expect(ui.getByLabelText('1 af 4')).toBeTruthy();
    expect(text(first.container)).not.toContain(PREDICTION.question);
    expect(document.activeElement).not.toBe(document.body);
    expect(onBack).not.toHaveBeenCalled();
    expect(localStorage.length).toBe(0);
    first.unmount();

    const second = render(<NaermyndScreen onBack={onBack} />);
    expect(text(second.container)).toContain(PREDICTION.question);
    expect(within(second.container).queryByRole('radio', { checked: true })).toBeNull();
    second.unmount();
  });
});

describe('Gaslögmál Nærmynd screen', () => {
  it('starts on Boyle with the starting state and marks what is fixed', () => {
    scenes();
    expect(screen.getByRole('heading', { level: 3 }).textContent).toBe('1. Lögmál Boyles');
    expect(readout('P')).toMatch(/^1,00 atm/);
    expect(readout('T')).toContain('300 K (27 °C)');
    expect(readout('T')).toContain('breytist ekki');
    expect(readout('n')).toContain('breytist ekki');
    expect(readout('P')).not.toContain('breytist ekki');
  });

  it('doubles the pressure when the volume is halved', () => {
    scenes();
    const slider = screen.getByRole('slider');
    fireEvent.change(slider, { target: { value: '24' } });
    const p24 = readout('P');
    fireEvent.change(slider, { target: { value: '12' } });
    expect(p24).toMatch(/^1,03 atm/);
    expect(readout('P')).toMatch(/^2,05 atm/);
    expect(document.querySelector('[data-kinetic="push"]')?.textContent).toBe('× 1,00');
  });

  it('shows the line to absolute zero on the Charles scene only', () => {
    scenes();
    expect(screen.queryByText('Rúmmál á móti hitastigi í °C')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '2. Lögmál Charles' }));
    expect(screen.getByText('Rúmmál á móti hitastigi í °C')).toBeTruthy();
    expect(readout('P')).toContain('breytist ekki');
  });

  it('adds one circle per step of the mólfjöldi slider (Avogadro)', () => {
    scenes();
    fireEvent.click(screen.getByRole('button', { name: '4. Lögmál Avogadros' }));
    const circles = () => document.querySelectorAll('svg[data-live] circle').length;
    const before = circles();
    fireEvent.change(screen.getByRole('slider'), { target: { value: '1.05' } });
    expect(circles()).toBe(before + 1);
    expect(screen.getByRole('slider').getAttribute('aria-valuetext')).toContain('21 eind');
  });

  it('opens with the section bar and walks the scenes with Áfram', () => {
    const onBack = vi.fn();
    scenes(onBack);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Nærmynd');
    expect(screen.getByLabelText('1 af 4')).toBeTruthy();
    expect(
      (screen.getByRole('button', { name: 'Fyrra skref' }) as HTMLButtonElement).disabled
    ).toBe(true);

    for (let i = 2; i <= 4; i++) {
      fireEvent.click(screen.getByRole('button', { name: 'Áfram' }));
      expect(screen.getByLabelText(`${i} af 4`)).toBeTruthy();
    }
    // The last scene has no Áfram: the one orange button leads back to the menu.
    expect(screen.queryByRole('button', { name: 'Áfram' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(onBack).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Fyrra skref' }));
    expect(screen.getByLabelText('3 af 4')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '← Til baka' }));
    expect(onBack).toHaveBeenCalledTimes(2);
  });

  it('states the scale of the picture on screen', () => {
    scenes();
    expect(screen.getByText(/Hver hringur stendur fyrir 0,050 mól/)).toBeTruthy();
  });
});
