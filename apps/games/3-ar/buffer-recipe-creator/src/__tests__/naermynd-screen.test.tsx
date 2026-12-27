// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { Naermynd } from '../components/Naermynd';
import { PREDICTION, STEPS } from '../data/naermynd-steps';
import { ACID_PARTICLES, BASE_PARTICLES, countsAfter, pHAfter } from '../engine/naermynd';

/**
 * Nærmynd walked through as a student would, with reduced motion so every
 * scene lands at once: it opens on one prediction, then both glasses show the
 * pH and particles of the scene's volume, and nothing on screen writes a
 * decimal point.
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

/** The opening prediction answered: an option picked and `Sjá hvað gerist` pressed. */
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
 * Nærmynd opens on one prediction: where the H⁺ of the saltsýra went when the buffer's pH
 * hardly moved. Its slips are that the ions stay free and that the buffer's acid takes them.
 * It is the shared predict-then-see step, asked on every opening and never counted or kept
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
    // The glass before the acid is drawn; what the one after it holds is a question mark.
    expect(pictures(container)).toHaveLength(1);
    expect(pictures(container)[0]).toContain('jónirnar eru það sem spurt er um');
    expect(container.querySelectorAll('[data-unknown]')).toHaveLength(1);
    expect(container.querySelectorAll('[data-particle="HA"]')).toHaveLength(ACID_PARTICLES);
    expect(container.querySelectorAll('[data-particle="A"]')).toHaveLength(BASE_PARTICLES);
    expect(container.querySelector('[data-particle="Cl"]')).toBeNull();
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
      const { container, unmount } = render(<Naermynd onBack={() => {}} />);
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

  it('draws the buffer before and after the acid, with the counts and pH from the engine', () => {
    const { container } = render(<Naermynd onBack={() => {}} />);
    predict(container);
    const [before, after] = PREDICTION.volumes;
    expect(before).toBe(0);
    const fresh = countsAfter('buffer', 'HCl', before);
    const spent = countsAfter('buffer', 'HCl', after);
    // The setup's "as much of each" is the buffer the scenes use.
    expect(fresh.HA).toBe(ACID_PARTICLES);
    expect(fresh.A).toBe(BASE_PARTICLES);
    expect(fresh.HA).toBe(fresh.A);
    // The outcome is what the engine gives: every H⁺ added has turned one asetatjón into
    // ediksýra, none is free, and asetat is left over, so the buffer has not run out.
    const added = spent.Cl ?? 0;
    expect(added).toBeGreaterThan(0);
    expect(spent.HA).toBe(fresh.HA + added);
    expect(spent.A).toBe(fresh.A - added);
    expect(spent.A).toBeGreaterThan(0);
    expect(spent.H3O).toBe(0);
    expect(PREDICTION.outcome).toBe('asetat');
    const [label] = pictures(container);
    expect(label).toContain(`Fyrir: ${fresh.HA} CH₃COOH, ${fresh.A} CH₃COO⁻`);
    expect(label).toContain(`HCl: ${spent.HA} CH₃COOH, ${spent.A} CH₃COO⁻`);
    expect(label).not.toContain('H⁺');
    // Both glasses are drawn with those numbers, the second one now too.
    expect(container.querySelectorAll('[data-particle="HA"]')).toHaveLength(fresh.HA + spent.HA);
    expect(container.querySelectorAll('[data-particle="A"]')).toHaveLength(fresh.A + spent.A);
    PREDICTION.volumes.forEach((v) => {
      const pH = comma(pHAfter('buffer', 'HCl', v));
      expect(label).toContain(`pH ${pH}.`);
      expect(text(container)).toContain(`pH ${pH}`);
      expect(PREDICTION.setup).toContain(pH);
      expect(PREDICTION.explanation).toContain(comma(pHAfter('water', 'HCl', v)));
    });
    expect(PREDICTION.explanation).toContain(
      `${fresh.HA} CH₃COOH og ${fresh.A} CH₃COO⁻ á myndinni, eftir eru ${spent.HA} og ${spent.A}`
    );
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

describe('Nærmynd: stuðpúði og vatn', () => {
  it('walks every scene with both glasses at its volume', async () => {
    scenes();
    await settle();
    STEPS.forEach((step, i) => {
      expect(screen.getByRole('heading', { level: 3 }).textContent).toBe(`${i + 1}. ${step.title}`);
      for (const glass of ['buffer', 'water'] as const) {
        const pH = comma(pHAfter(glass, step.reagent, step.volume));
        expect(screen.getAllByText(new RegExp(`pH = ${pH}`)).length).toBeGreaterThan(0);
      }
      const buffer = countsAfter('buffer', step.reagent, step.volume);
      const label = screen
        .getByRole('img', { name: /^Stuðpúði eftir/ })
        .getAttribute('aria-label')!;
      expect(label).toContain(`${buffer.HA} CH₃COOH`);
      if (buffer.A > 0) expect(label).toContain(`${buffer.A} CH₃COO⁻`);
      expectNoDecimalPoint(step.title);
      fireEvent.click(screen.getByRole('button', { name: 'Áfram' }));
    });
    expect(screen.getByRole('heading', { level: 3 }).textContent).toBe(
      `${STEPS.length + 1}. Kannaðu sjálf/ur`
    );
  });

  it('has one way on from every scene, and the way back to the menu from the last', async () => {
    const onBack = vi.fn();
    scenes(onBack);
    await settle();
    STEPS.forEach(() => {
      expect(screen.queryByRole('button', { name: 'Til baka í valmynd' })).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: 'Áfram' }));
    });
    // The last scene is the one to try things on: nothing comes after it.
    expect(screen.queryByRole('button', { name: 'Áfram' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(onBack).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: '← Til baka' }));
    expect(onBack).toHaveBeenCalledTimes(2);
  });

  it('lets the student choose the reagent and drag the slider', async () => {
    scenes();
    await settle();
    fireEvent.click(screen.getByRole('button', { name: `${STEPS.length + 1}. Kannaðu sjálf/ur` }));
    await settle();
    fireEvent.click(screen.getByRole('button', { name: 'Natríumhýdroxíð, NaOH' }));
    const slider = screen.getByRole('slider');
    fireEvent.change(slider, { target: { value: '3' } });
    await settle();
    expect(
      screen.getByText(`pH = ${comma(pHAfter('water', 'NaOH', 3))}`, { exact: false })
    ).toBeTruthy();
    // The fourth scene's button carries the same words, so look past the buttons.
    const said = screen.getAllByText(/Stuðpúðinn er búinn/).filter((e) => !e.closest('button'));
    expect(said.length).toBeGreaterThan(0);
    expectNoDecimalPoint('explore');
  });
});
