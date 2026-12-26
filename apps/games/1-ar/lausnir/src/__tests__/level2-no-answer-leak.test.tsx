import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

import { formatDecimal } from '@shared/utils';

import { Level2 } from '../components/Level2';
import { SCENARIOS } from '../data/scenarios';
import { clockPastNextGuard } from './next-guard-clock';

// These tests press Næsta at once; step the clock past its 400 ms guard.
clockPastNextGuard();

/**
 * B16: "half of Level 2's items display the answer before the student
 * answers". The concentration scenarios drew the "after" beaker fully — fill,
 * molecules, volume and molarity in words — dimmed to 30% opacity but perfectly
 * legible, before any answer was given.
 *
 * The temperature scenarios never did: `TemperatureComparison` draws its after
 * beaker at the *before* temperature until the answer is in, and that is the
 * behaviour this fix brings to the other half.
 *
 * The review's "half" was measured against a six-scenario level; the cooling
 * harvest has since taken it to twelve, of which five are concentration. The
 * defect was the same in all of them.
 */

const CONCENTRATION_SCENARIOS = SCENARIOS.filter((s) => s.type === 'concentration');

/** The before/after strip, so the assertion is not confused by the options. */
function visual(): HTMLElement {
  const el = document.querySelector('[data-item-start] .flex.items-center.justify-center.gap-4');
  expect(el, 'the before/after visual is not on screen').not.toBeNull();
  return el as HTMLElement;
}

/** Check the right option, or a wrong one. */
function answerCurrentScenario(scenario: (typeof SCENARIOS)[number], correct: boolean) {
  const option = scenario.options.find((o) => o.correct === correct)!;
  fireEvent.click(screen.getByText(option.text).closest('button')!);
  fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
}

describe('Lausnir Level 2 does not show the answer before the student answers', () => {
  it('still has concentration scenarios to check', () => {
    expect(CONCENTRATION_SCENARIOS.length).toBe(5);
    expect(SCENARIOS.length).toBe(12);
  });

  it('draws the after beaker as unknown until the answer is in', () => {
    render(<Level2 onComplete={() => {}} onBack={() => {}} />);

    for (const scenario of SCENARIOS) {
      const isConcentration = scenario.type === 'concentration';

      if (isConcentration) {
        const after = scenario.visualAfter;
        const text = visual().textContent ?? '';

        expect(
          text,
          `the resulting molarity ${formatDecimal(after.concentration, 1)} M is on screen before the student answers`
        ).not.toContain(`${formatDecimal(after.concentration, 1)} M`);
        if (after.volumeML !== scenario.visualBefore.volumeML) {
          // Where the volume does not change it is part of the setup, not the
          // answer, and the before beaker legitimately shows it.
          expect(
            text,
            `the resulting volume ${after.volumeML} mL is on screen before the student answers`
          ).not.toContain(`${after.volumeML} mL`);
        }
        expect(text).toContain('? M');
        expect(screen.getByLabelText('Óþekkt')).toBeDefined();
      }

      // A wrong first try is still before the answer: the picture stays unknown.
      answerCurrentScenario(scenario, false);
      if (isConcentration) {
        expect(visual().textContent).toContain('? M');
        expect(screen.getByLabelText('Óþekkt')).toBeDefined();
      }
      fireEvent.click(screen.getByRole('button', { name: 'Reyna aftur' }));
      answerCurrentScenario(scenario, true);

      if (isConcentration) {
        const after = scenario.visualAfter;
        const text = visual().textContent ?? '';
        // Revealed once the answer is right — that is where the checking happens.
        expect(text).toContain(`${formatDecimal(after.concentration, 1)} M`);
        expect(text).toContain(`${after.volumeML} mL`);
        expect(screen.queryByLabelText('Óþekkt')).toBeNull();
      }

      fireEvent.click(screen.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));
    }
  });

  it('names the bubbles only once they are drawn, and never where a gas is cooled', () => {
    render(<Level2 onComplete={() => {}} onBack={() => {}} />);
    const picture = () => document.querySelector('[data-before-after]')?.textContent ?? '';
    let warmed = 0;
    let cooled = 0;

    for (const scenario of SCENARIOS) {
      // Before the answer, `loftbólurnar gas á leið úr vatninu` would say that the gas leaves.
      expect(picture(), scenario.title).not.toContain('loftbólur');
      answerCurrentScenario(scenario, true);
      if (scenario.type === 'temperature' && scenario.compound.type === 'gas') {
        const heats = scenario.tempAfter > scenario.tempBefore;
        expect(picture().includes('loftbólur'), scenario.title).toBe(heats);
        if (heats) warmed += 1;
        else cooled += 1;
      }
      fireEvent.click(screen.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));
    }
    expect(warmed).toBeGreaterThan(0);
    expect(cooled).toBeGreaterThan(0);
  });
});
