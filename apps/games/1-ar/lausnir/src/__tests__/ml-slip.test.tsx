// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { EXTRAS_OPEN } from '@shared/components';

import { Level3 } from '../components/Level3';
import type { Problem } from '../types';
import { clockPastNextGuard } from './next-guard-clock';
import { FAR_OFF, ML_SLIP, statesMl } from '../utils/validation';

/**
 * Stig 3 asks `Athugaðu hvort þú breyttir mL í L` of an answer 20 to 50 % off
 * only where the problem states a volume in mL (Siggi, 2026-12-24: "the slip
 * shows only on problems that have mL in them"). Until then a mass percentage
 * worked out from grams, and a molarity from moles and litres, were asked the
 * same question, about a step neither has.
 *
 * The level is the real component: every problem of a run is answered 30 % low
 * on its first try and the verdict read.
 */

const generated: Problem[] = [];
vi.mock('../utils/problem-generator', async (importOriginal) => {
  const real = await importOriginal<typeof import('../utils/problem-generator')>();
  return {
    ...real,
    generateProblem: (...args: Parameters<typeof real.generateProblem>) => {
      const p = real.generateProblem(...args);
      generated.push(p);
      return p;
    },
  };
});
vi.mock('../utils/concentration-units', async (importOriginal) => {
  const real = await importOriginal<typeof import('../utils/concentration-units')>();
  return {
    ...real,
    generateUnitProblem: (...args: Parameters<typeof real.generateUnitProblem>) => {
      const p = real.generateUnitProblem(...args);
      generated.push(p);
      return p;
    },
  };
});

afterEach(cleanup);
clockPastNextGuard();

/**
 * Play one run and the Ítarefni problem after it, 30 % low on every first try;
 * what each verdict said, by problem.
 */
function playRun() {
  generated.length = 0;
  const { container } = render(<Level3 onComplete={vi.fn()} onBack={vi.fn()} />);
  const ui = within(container);
  const seen: { problem: Problem; verdict: string }[] = [];
  let extras = false;
  for (;;) {
    if (container.querySelector('[data-result]')) {
      if (extras) break;
      extras = true;
      fireEvent.click(ui.getByRole('button', { name: EXTRAS_OPEN }));
    }
    const question = container.querySelector('[data-item-start] p.text-lg')?.textContent;
    const problem = generated.find((p) => p.question === question)!;
    fireEvent.change(ui.getByRole('textbox'), {
      target: { value: String(Number((problem.answer * 0.7).toPrecision(6))).replace('.', ',') },
    });
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    seen.push({ problem, verdict: container.querySelector('.feedback-panel')?.textContent ?? '' });
    fireEvent.click(ui.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));
  }
  cleanup();
  return seen;
}

describe('Stig 3: the mL and L slip', () => {
  it('is asked only of a problem that states a volume in mL', () => {
    const withMl = new Set<string>();
    const without = new Set<string>();
    for (let run = 0; run < 12; run++) {
      for (const { problem, verdict } of playRun()) {
        expect(verdict).toContain('Rangt');
        // An answer that lands on one of the problem's own wrong routes is told
        // that slip instead; it is not what this test is about.
        if (problem.wrongRoutes?.some((r) => verdict.includes(r.message))) continue;
        if (statesMl(problem.question)) {
          expect(verdict, problem.question).toContain(ML_SLIP);
          withMl.add(problem.type);
        } else {
          expect(verdict, problem.question).not.toMatch(/mL/);
          expect(verdict, problem.question).toContain(FAR_OFF);
          without.add(problem.type);
        }
      }
    }
    // Both kinds were met, and they are the kinds the questions make them.
    expect([...withMl].sort()).toEqual([
      'dilution',
      'massFromMolarity',
      'mixing',
      'molarityFromMass',
    ]);
    expect([...without].sort()).toEqual(['massPercent', 'molarity', 'moleFraction', 'ppm']);
  });

  it('the general line gives away neither the answer nor a number', () => {
    expect(FAR_OFF).not.toMatch(/\d/);
    expect(FAR_OFF).not.toMatch(/mL|\bL\b/);
  });
});
