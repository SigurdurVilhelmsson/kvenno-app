import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { NaermyndScreen } from '../components/NaermyndScreen';
import { PREDICTION, STEPS } from '../data/naermynd-steps';
import {
  amountsAt,
  blueness,
  countsAt,
  CU_START,
  E_CELL,
  PER_MMOL,
  ZINC_ATOMS,
} from '../engine/naermynd';
import { clockPastNextGuard } from './next-guard-clock';

describe('Oxun og afoxun Nærmynd engine', () => {
  it('draws each amount on the fixed scale, rounded', () => {
    for (let xi = 0; xi <= CU_START; xi += 0.25) {
      const a = amountsAt(xi);
      const c = countsAt(xi);
      expect(c.Cu2).toBe(Math.round(a.Cu2 * PER_MMOL));
      expect(c.Zn2).toBe(Math.round(a.Zn2 * PER_MMOL));
      expect(c.SO4).toBe(Math.round(a.SO4 * PER_MMOL));
      expect(c.Cu).toBe(Math.round(a.Cu * PER_MMOL));
      // Every surface slot holds one atom, zinc or copper.
      expect(c.Zn + c.Cu).toBe(ZINC_ATOMS);
    }
  });

  it('keeps atoms, charge and the meðjón in balance', () => {
    for (let xi = 0; xi <= CU_START; xi += 0.5) {
      const a = amountsAt(xi);
      expect(a.Cu2 + a.Cu).toBeCloseTo(CU_START, 10);
      expect(2 * a.Cu2 + 2 * a.Zn2).toBeCloseTo(2 * a.SO4, 10);
      expect(a.SO4).toBe(CU_START);
      expect(a.electrons).toBeCloseTo(2 * a.Zn2, 10);
    }
  });

  it('fades the blue to nothing and runs by itself', () => {
    expect(blueness(0)).toBe(1);
    expect(blueness(CU_START)).toBe(0);
    expect(E_CELL).toBeCloseTo(1.0988, 4);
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
 * Nærmynd opens on one prediction: the colour of the solution once the reaction has run out.
 * The slip it is after is that the blue belongs to the solution; the scenes then show the copper
 * ions leaving it one by one.
 * It is the shared predict-then-see step, asked on every opening and never counted or kept
 * (docs/game-ux-standard.md, docs/particle-view-template.md).
 */
describe('Oxun og afoxun Nærmynd prediction', () => {
  const text = (container: HTMLElement) => container.textContent ?? '';
  const pictures = (container: HTMLElement) =>
    [...container.querySelectorAll('[role="img"]')].map((el) => el.getAttribute('aria-label'));

  it('asks before any scene, with the second solution still a question mark', () => {
    const { container } = render(<NaermyndScreen onBack={() => {}} />);
    const ui = within(container);
    expect(container.querySelector('h1')?.textContent).toBe('Nærmynd');
    expect(text(container)).toContain(PREDICTION.setup);
    expect(text(container)).toContain(PREDICTION.question);
    expect(ui.getAllByRole('radio').map((el) => el.textContent)).toEqual(
      PREDICTION.options.map((o) => o.label)
    );
    const [label, ...others] = pictures(container);
    expect(others).toEqual([]);
    expect(label).toContain('í blárri koparsúlfatlausn');
    expect(label).toContain('er það sem spurt er um');
    // Neither the colour nor what makes it is given away: no zinc ion and no copper on the strip.
    expect(label).not.toMatch(/litlaus|Zn²⁺/);
    expect(container.querySelector('[data-coat]')).toBeNull();
    expect(container.querySelector('figure')?.textContent).not.toContain('Zn²⁺');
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

  it('opens the second glass on a colourless solution and a coated strip', () => {
    const { container } = render(<NaermyndScreen onBack={() => {}} />);
    predict(container);
    const [label, ...others] = pictures(container);
    expect(others).toEqual([]);
    expect(label).toContain('lausnin er litlaus');
    expect(label).toContain('kopar hefur sest á plötuna');
    expect(label).not.toContain('spurt er um');
    expect(container.querySelector('[data-coat]')).not.toBeNull();
    expect(PREDICTION.xi).toBe(CU_START);
    expect(blueness(PREDICTION.xi)).toBe(0);
    expect(countsAt(PREDICTION.xi).Zn).toBeGreaterThan(0);
    expect(PREDICTION.explanation).toContain('af 5,00 mmól í byrjun eru 0,00 mmól eftir');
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

describe('Oxun og afoxun Nærmynd screen', () => {
  it('opens on the blue solution with nothing reacted', () => {
    scenes();
    expect(screen.getByRole('heading', { name: '1. Sinkplata í koparsúlfatlausn' })).toBeTruthy();
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe(
      'Sinkplata í koparsúlfatlausn: 10 Cu²⁺, 0 Zn²⁺ og 10 SO₄²⁻ í lausn; 14 sinkatóm og 0 koparatóm á yfirborði plötunnar.'
    );
  });

  it('ends colourless at 1,10 V, with the sulfate ions untouched', () => {
    scenes();
    fireEvent.click(screen.getByRole('button', { name: '4. Hvarfinu lýkur' }));
    expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(
      /0 Cu²⁺, 10 Zn²⁺ og 10 SO₄²⁻ í lausn; 4 sinkatóm og 10 koparatóm/
    );
    expect(screen.getByTestId('solution').getAttribute('data-blueness')).toBe('0,00');
    expect(screen.getAllByText(/1,10 V/).length).toBeGreaterThan(0);
  });

  it('moves the flask with the slider', () => {
    scenes();
    fireEvent.click(screen.getByRole('button', { name: '5. Kannaðu sjálf/ur' }));
    fireEvent.change(screen.getByRole('slider'), { target: { value: '1.5' } });
    expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(/7 Cu²⁺, 3 Zn²⁺/);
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
