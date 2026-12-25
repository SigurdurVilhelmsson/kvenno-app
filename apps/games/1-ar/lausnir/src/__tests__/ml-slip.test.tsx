// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { EXTRAS_OPEN } from '@shared/components';
import { formatDecimal } from '@shared/utils';

import { Level3 } from '../components/Level3';
import type { Problem } from '../types';
import { FAR_OFF, ML_SLIP } from '../utils/validation';
import { clockPastNextGuard } from './next-guard-clock';

/**
 * Stig 3 tells an answer 20 to 50 % off `Talsvert frá …`, on every problem
 * (Siggi, 2026-12-25). It used to ask `Athugaðu hvort þú breyttir mL í L`
 * there, but leaving that step out puts an answer off by a factor of 1000. The
 * question is asked of that answer now, on the two kinds of problem that have
 * the step: in a dilution and a mixing the mL cancel.
 *
 * The level is the real component: every problem of a run is answered wrong on
 * its first try and the verdict read.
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
 * Play one run and the Ítarefni problem after it, answering each problem with
 * `factor` times its answer; what each verdict said, by problem. An answer the
 * field refuses as too high is no try, so that problem is answered 30 % low and
 * left out.
 */
function playRun(factor: (problem: Problem) => number) {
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
    const answerWith = (value: number) => {
      const typed = formatDecimal(Number(value.toPrecision(6)), 12).replace(/,?0+$/, '');
      fireEvent.change(ui.getByRole('textbox'), { target: { value: typed } });
      fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
      return container.querySelector('.feedback-panel')?.textContent ?? '';
    };
    const verdict = answerWith(problem.answer * factor(problem));
    if (verdict) seen.push({ problem, verdict });
    else answerWith(problem.answer * 0.7);
    fireEvent.click(ui.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));
  }
  cleanup();
  return seen;
}

/** The step the question is about: one more or one fewer division by 1000. */
const MISSED_STEP: Partial<Record<Problem['type'], number>> = {
  molarityFromMass: 1 / 1000,
  massFromMolarity: 1000,
};

describe('Stig 3: the mL and L slip', () => {
  it('an answer 30 % off gets the general line on every kind of problem', () => {
    const met = new Set<string>();
    for (let run = 0; run < 12; run++) {
      for (const { problem, verdict } of playRun(() => 0.7)) {
        expect(verdict).toContain('Rangt');
        expect(verdict, problem.question).not.toContain(ML_SLIP);
        // An answer that lands on one of the problem's own wrong routes is told
        // that slip instead; it is not what this test is about.
        if (problem.wrongRoutes?.some((r) => verdict.includes(r.message))) continue;
        expect(verdict, problem.question).toContain(FAR_OFF);
        met.add(problem.type);
      }
    }
    expect([...met].sort()).toEqual([
      'dilution',
      'massFromMolarity',
      'massPercent',
      'mixing',
      'molarity',
      'molarityFromMass',
      'moleFraction',
      'ppm',
    ]);
  });

  it('a missed mL to L step is asked about, and only where the problem has one', () => {
    const asked = new Set<string>();
    for (let run = 0; run < 12; run++) {
      for (const { problem, verdict } of playRun((p) => MISSED_STEP[p.type] ?? 1 / 1000)) {
        if (MISSED_STEP[problem.type]) {
          expect(verdict, problem.question).toContain(ML_SLIP);
          asked.add(problem.type);
        } else {
          expect(verdict, problem.question).not.toContain(ML_SLIP);
        }
      }
    }
    expect(asked).toContain('molarityFromMass');
  });

  it('the general line gives away neither the answer nor a number', () => {
    expect(FAR_OFF).not.toMatch(/\d/);
    expect(FAR_OFF).not.toMatch(/mL|\bL\b/);
  });
});
