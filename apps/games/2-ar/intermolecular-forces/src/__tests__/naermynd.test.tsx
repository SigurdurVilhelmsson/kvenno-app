import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { NaermyndScreen } from '../components/NaermyndScreen';
import { PREDICTION, STEPS } from '../data/naermynd-steps';
import { LIQUIDS, WATER_AT_100_KPA } from '../data/vapour-pressure';
import { PER_KPA, vapourCount } from '../engine/naermynd';
import { clockPastNextGuard } from './next-guard-clock';
import { button, passNaermyndPrediction, radios, read } from './playthrough';

describe('Millisameindakraftar Nærmynd data', () => {
  it('carries the book’s vapour pressures at 20 °C', () => {
    // ch10/m68768, the alcohol table; appendix m68863 for water (2333,135 Pa).
    expect(Object.fromEntries(LIQUIDS.map((l) => [l.id, l.kPa]))).toEqual({
      vatn: 2.333135,
      metanol: 11.9,
      etanol: 5.95,
      propanol: 2.67,
      butanol: 0.56,
    });
    expect(WATER_AT_100_KPA).toBeCloseTo(101.3, 1);
  });

  it('draws the vapour on one fixed scale, rounded', () => {
    for (const l of LIQUIDS) expect(vapourCount(l.id)).toBe(Math.round(l.kPa * PER_KPA));
    expect(LIQUIDS.map((l) => vapourCount(l.id))).toEqual([2, 12, 6, 3, 1]);
  });
});

clockPastNextGuard();

beforeEach(() => {
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => cleanup());

const labels = (container: HTMLElement) =>
  [...container.querySelectorAll('[role="img"]')].map((el) => el.getAttribute('aria-label'));
const step = (container: HTMLElement, name: string) => fireEvent.click(button(container, name));
/** A scene by its place in the step row, whose buttons are named `3. Alkóhólaröðin`. */
const scene = (container: HTMLElement, name: string) =>
  fireEvent.click(within(container).getByRole('button', { name }));

/** Nærmynd at its scenes: the opening prediction made. */
function scenes() {
  const { container } = render(<NaermyndScreen onBack={() => {}} />);
  passNaermyndPrediction(container);
  return container;
}

/**
 * Nærmynd opens on one prediction: what is inside the bubbles of boiling water. The commonest
 * answers are hydrogen and oxygen, or air; the scenes then show whole molecules leaving the
 * liquid. It is the shared predict-then-see step, asked on every open and never counted or kept
 * (docs/game-ux-standard.md, docs/particle-view-template.md).
 */
describe('Millisameindakraftar Nærmynd prediction', () => {
  it('asks what is in the bubbles, with a boiling pot drawn and the bubble a question mark', () => {
    const { container } = render(<NaermyndScreen onBack={() => {}} />);
    expect(container.querySelector('h1')?.textContent).toBe('Nærmynd');
    expect(read(container)).toContain(PREDICTION.setup);
    expect(read(container)).toContain(PREDICTION.question);
    expect(radios(container).map((el) => el.textContent)).toEqual(
      PREDICTION.options.map((o) => o.label)
    );
    expect(labels(container)).toHaveLength(1);
    expect(labels(container)[0]).toMatch(/^Vatn sýður í potti við 100 °C .*spurt er um\.$/);
    expect(labels(container)[0]).not.toMatch(/H₂O|sameind/);
    expect(container.querySelectorAll('[data-particle]')).toHaveLength(0);
    expect(read(container)).not.toContain(PREDICTION.explanation);
    expect(read(container)).not.toContain(STEPS[0].title);
    expect((button(container, 'Sjá hvað gerist') as HTMLButtonElement).disabled).toBe(true);
  });

  it('has its outcome among its options: whole water molecules', () => {
    const ids = PREDICTION.options.map((o) => o.id);
    expect(ids).toContain(PREDICTION.outcome);
    expect(new Set(ids).size).toBe(ids.length);
    expect(PREDICTION.options.find((o) => o.id === PREDICTION.outcome)?.label).toMatch(/H₂O/);
  });

  it('shows boiling water with whole molecules in the bubbles, and says whether it held', () => {
    for (const option of PREDICTION.options) {
      const { container, unmount } = render(<NaermyndScreen onBack={() => {}} />);
      const shown = passNaermyndPrediction(container, option.id);
      expect(shown, option.id).toContain(
        option.id === PREDICTION.outcome ? 'Spáin stóðst' : 'Spáin stóðst ekki'
      );
      if (option.id === PREDICTION.outcome) expect(shown).not.toContain('Spáin stóðst ekki');
      expect(shown, option.id).toContain(PREDICTION.explanation);
      expect(shown, option.id).toContain(PREDICTION.caption);
      // After Áfram the scenes open at the first one, whatever was predicted.
      expect(read(container), option.id).toContain(`1. ${STEPS[0].title}`);
      unmount();
    }
  });

  it('opens the bubble on whole water molecules', () => {
    const { container } = render(<NaermyndScreen onBack={() => {}} />);
    fireEvent.click(radios(container)[0]);
    step(container, 'Sjá hvað gerist');
    expect(labels(container)).toHaveLength(1);
    const shown = [...container.querySelectorAll<SVGElement>('[data-particle]')];
    expect(shown.length).toBeGreaterThan(3);
    expect(new Set(shown.map((el) => el.dataset.particle))).toEqual(new Set(['H₂O']));
    expect(labels(container)[0]).toContain(`${shown.length} heilar H₂O-sameindir`);
  });

  it('is asked again each time the section opens, and nothing of it is stored', () => {
    localStorage.clear();
    const first = render(<NaermyndScreen onBack={() => {}} />);
    passNaermyndPrediction(first.container, 'loft');
    first.unmount();
    const second = render(<NaermyndScreen onBack={() => {}} />);
    expect(read(second.container)).toContain(PREDICTION.question);
    expect(
      radios(second.container).every((el) => el.getAttribute('aria-checked') === 'false')
    ).toBe(true);
    expect(localStorage.length).toBe(0);
  });

  it('goes back to the menu from the prediction', () => {
    const onBack = vi.fn();
    const { container } = render(<NaermyndScreen onBack={onBack} />);
    step(container, '← Til baka');
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe('Millisameindakraftar Nærmynd screen', () => {
  it('opens on water and its vapour', () => {
    expect(labels(scenes())).toEqual(['vatn við 20 °C: 2 sameindir í gufunni, 2,33 kPa.']);
  });

  it('orders the alcohols by their vapour', () => {
    const container = scenes();
    scene(container, '3. Alkóhólaröðin');
    expect(labels(container).map((l) => Number(l?.match(/: (\d+) sameind/)?.[1]))).toEqual([
      12, 6, 3, 1,
    ]);
  });

  it('boils water into bubbles of whole molecules', () => {
    const container = scenes();
    scene(container, '4. Vatn sýður');
    expect(labels(container)[0]).toMatch(/heilum H₂O-sameindum/);
  });

  it('lets the student choose a liquid beside water', () => {
    const container = scenes();
    scene(container, '5. Berðu saman sjálf/ur');
    step(container, 'bútanól');
    expect(button(container, 'bútanól').getAttribute('aria-pressed')).toBe('true');
    expect(labels(container)[1]).toMatch(/^bútanól við 20 °C: 1 sameind í/);
  });

  it('prints every number with a decimal comma', () => {
    const { container } = render(<NaermyndScreen onBack={() => {}} />);
    expect(read(container)).not.toMatch(/\d\.\d/);
    expect(passNaermyndPrediction(container)).not.toMatch(/\d\.\d/);
    for (let i = 0; i < STEPS.length; i++) {
      scene(container, `${i + 1}. ${STEPS[i].title}`);
      expect(read(container)).not.toMatch(/\d\.\d/);
    }
  });
});
