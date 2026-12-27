import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { NaermyndScreen, showQ } from '../components/NaermyndScreen';
import { PREDICTION } from '../data/naermynd-prediction';
import { K, SPECIES, T_MAX, countsAt, qAt } from '../engine/naermynd';
import { clockPastNextGuard } from './next-guard-clock';

clockPastNextGuard();
afterEach(cleanup);

function predict(container: HTMLElement, option: string = PREDICTION.outcome) {
  const ui = within(container);
  const label = PREDICTION.options.find((o) => o.id === option)!.label;
  fireEvent.click(ui.getByRole('radio', { name: label }));
  fireEvent.click(ui.getByRole('button', { name: 'Sjá hvað gerist' }));
}

/** Nærmynd at its two flasks: the opening prediction made and left with `Áfram`. */
function flasks(onBack: () => void = () => {}) {
  const view = render(<NaermyndScreen onBack={onBack} />);
  predict(view.container);
  fireEvent.click(within(view.container).getByRole('button', { name: 'Áfram' }));
  return view;
}

/**
 * Nærmynd opens on one prediction: what a flask started from the products alone holds at
 * equilibrium. Its slips are that a reaction only runs from left to right, so nothing
 * happens, and that it runs all the way back. It is the shared predict-then-see step, asked
 * on every opening and never counted or kept (docs/game-ux-standard.md,
 * docs/particle-view-template.md).
 */
describe('NaermyndScreen: the opening prediction', () => {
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
  const listed = (c: Record<string, number>) => SPECIES.map((s) => `${c[s]} ${s}`).join(', ');

  it('asks before the flasks, and draws what it asks about as a question mark', () => {
    const { container } = render(<NaermyndScreen onBack={() => {}} />);
    const ui = within(container);
    expect(container.querySelector('h1')?.textContent).toBe('Nærmynd');
    expect(text(container)).toContain(`${PREDICTION.setup} ${PREDICTION.equation}`);
    expect(text(container)).toContain(PREDICTION.question);
    expect(ui.getAllByRole('radio').map((el) => el.textContent)).toEqual(
      PREDICTION.options.map((o) => o.label)
    );
    // The flask as it is filled, and the same flask with what it then holds left open.
    const start = countsAt(PREDICTION.flask, 0);
    expect(pictures(container)).toEqual([
      `Lokuð flaska. Í byrjun: ${start['CO₂']} CO₂, ${start['H₂']} H₂. Við jafnvægi: innihaldið er það sem spurt er um.`,
    ]);
    expect(container.querySelectorAll('[data-unknown]')).toHaveLength(1);
    expect(drawn(container)).toEqual({ 'CO₂': start['CO₂'], 'H₂': start['H₂'] });
    expect(text(container)).not.toContain(PREDICTION.explanation);
    expect(ui.queryByRole('heading', { name: 'Tvær leiðir að sama jafnvægi' })).toBeNull();
    expect(ui.queryByRole('slider')).toBeNull();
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

  it('opens on the flask at equilibrium, with the counts the engine gives', () => {
    const { container } = render(<NaermyndScreen onBack={() => {}} />);
    predict(container);
    // The setup's flask: the products alone, as much of each.
    const start = countsAt(PREDICTION.flask, 0);
    expect(PREDICTION.flask).toBe('myndefni');
    expect(start.CO).toBe(0);
    expect(start['H₂O']).toBe(0);
    expect(start['CO₂']).toBeGreaterThan(0);
    expect(start['CO₂']).toBe(start['H₂']);
    // The outcome is what the engine gives: all four are there, in the mixture the flask
    // started from the reactants also ends in, and Q has reached K.
    const end = countsAt(PREDICTION.flask, PREDICTION.time);
    for (const s of SPECIES) expect(end[s], s).toBeGreaterThan(0);
    expect(PREDICTION.outcome).toBe('oll');
    expect(end).toEqual(countsAt('hvarfefni', PREDICTION.time));
    expect(Math.abs(qAt(PREDICTION.flask, PREDICTION.time) - K) / K).toBeLessThan(0.005);
    expect(pictures(container)[0]).toContain(`Við jafnvægi: ${listed(end)}.`);
    // The two flasks together, so a species is counted in both.
    expect(drawn(container)).toEqual(
      Object.fromEntries(SPECIES.map((s) => [s, start[s] + end[s]]))
    );
    // The explanation counts by species, so the picture says which colour is which.
    const legend = [...container.querySelectorAll('[data-picture-key] > span')];
    expect(legend.map((el) => el.textContent)).toEqual([...SPECIES]);
    expect(PREDICTION.explanation).toContain(
      `${end.CO} CO, ${end['H₂O']} H₂O, ${end['CO₂']} CO₂ og ${end['H₂']} H₂`
    );
    // Q and K are the next screen's: the two flasks show them moving, and say what they are.
    expect(PREDICTION.explanation).not.toMatch(/\b[QK]\b/);
  });

  it('leads to the two flasks, keeps nothing, and asks again at the next opening', () => {
    localStorage.clear();
    const onBack = vi.fn();
    const first = flasks(onBack);
    const ui = within(first.container);
    expect(ui.getByRole('heading', { name: 'Tvær leiðir að sama jafnvægi' })).toBeTruthy();
    expect(ui.getByText('Q = 0')).toBeTruthy();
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

describe('NaermyndScreen', () => {
  it('opens at time zero with Q = 0 in one flask and ∞ in the other', () => {
    flasks();
    expect(screen.getByRole('heading', { level: 1, name: 'Nærmynd' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Tvær leiðir að sama jafnvægi' })).toBeTruthy();
    expect(screen.getByText('Q = 0')).toBeTruthy();
    expect(screen.getByText('Q = ∞')).toBeTruthy();
    expect(
      screen.getByRole('img', { name: /^Byrjað á hvarfefnum: 20 CO, 20 H₂O, 0 CO₂, 0 H₂\.$/ })
    ).toBeTruthy();
  });

  it('reads the ICE table off the particles once the slider reaches equilibrium', () => {
    flasks();
    fireEvent.change(screen.getByRole('slider', { name: 'Tími' }), {
      target: { value: String(T_MAX) },
    });
    expect(screen.getAllByText('Q = K')).toHaveLength(2);
    expect(screen.getAllByRole('rowheader', { name: 'Jafnvægi' })).toHaveLength(2);
    expect(
      screen.getByRole('img', { name: /^Byrjað á myndefnum: 11 CO, 11 H₂O, 9 CO₂, 9 H₂\.$/ })
    ).toBeTruthy();
    expect(screen.getByText(/Báðar flöskurnar enda í sömu blöndu/)).toBeTruthy();
  });

  it('names its play button Spila or Stöðva, and Spila again at the end', () => {
    // The run starts over from "Spila" at its end; the button had a third name there.
    flasks();
    expect(screen.getByRole('button', { name: 'Spila' })).toBeTruthy();
    fireEvent.change(screen.getByRole('slider', { name: 'Tími' }), {
      target: { value: String(T_MAX) },
    });
    expect(screen.getByRole('button', { name: 'Spila' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Spila' }));
    expect(screen.getByRole('button', { name: 'Stöðva' })).toBeTruthy();
    // Back at the start, not left at the end.
    expect(screen.getByText('Q = 0')).toBeTruthy();
  });

  it('prints Q with a decimal comma', () => {
    expect(showQ(0.64)).toBe('0,64');
    expect(showQ(2.2)).toBe('2,20');
    expect(showQ(0)).toBe('0');
  });
});
