import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { AefaScreen } from '../components/AefaScreen';
import { BeitaScreen } from '../components/BeitaScreen';
import { BotnfallScreen } from '../components/BotnfallScreen';
import { KannaScreen } from '../components/KannaScreen';
import { mixPicture } from '../components/mix-picture';
import { SkiljaScreen } from '../components/SkiljaScreen';
import * as BOTNFALL from '../data/botnfall';
import { PREDICTION, STEPS } from '../data/naermynd-steps';
import { KANNA_SALTS, saltBy } from '../data/salts';
import {
  formatScientific,
  gradeAnswer,
  kspFromSolubility,
  molarSolubility,
  toTwoFigures,
} from '../engine/ksp';
import { MIX_CONCENTRATIONS, S_WATER, mixAt } from '../engine/naermynd';
import { clockPastNextGuard } from './next-guard-clock';
import {
  AEFA_RUN,
  answer,
  answerBeita,
  BEITA_RUN,
  BEITA_TAUGHT,
  next,
  reachBeita,
  verdictGroup,
} from './play';

/**
 * The clarity review, 2026-12-26: no page prints an answer part 2 asks for later, an answer
 * written as the page asks for it is right, and every line of working follows from the one
 * above it on a calculator.
 */

clockPastNextGuard();

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

const SUPER = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** A printed `1,8 × 10⁻¹⁰` as a number, and as what the student would type. */
function read(mantissa: string, power: string) {
  const exponent = [...power].map((c) => (c === '⁻' ? '-' : String(SUPER.indexOf(c)))).join('');
  return {
    entry: { mantissa, exponent },
    value: Number(`${mantissa.replace(',', '.')}e${exponent}`),
  };
}
const PRINTED = /(\d+(?:,\d+)?)\s*×\s*10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g;
const printedIn = (text: string) => [...text.matchAll(PRINTED)].map((m) => read(m[1], m[2]));

const figures = (text: string) => text.replace(/\s/g, ' ');

/** Every word of a data module, its functions called with numbers. */
function wordsOf(value: unknown): string {
  if (typeof value === 'string') return `${value}\n`;
  if (Array.isArray(value)) return value.map(wordsOf).join('');
  if (value && typeof value === 'object') return Object.values(value).map(wordsOf).join('');
  return '';
}

describe('an answer in part 2', () => {
  it('is right as its two-figure rounding, which is what the page asks for', () => {
    for (const p of AEFA_RUN) {
      const [typed] = printedIn(formatScientific(p.answer));
      expect(gradeAnswer(typed.entry, p.answer).outcome, p.id).toBe('rett');
      // One more in the last figure is not, unless it is within 2 % of the answer.
      const off = toTwoFigures(p.answer) * 1.05;
      const [wrong] = printedIn(formatScientific(off));
      expect(gradeAnswer(wrong.entry, p.answer).outcome, p.id).not.toBe('rett');
    }
  });

  it('from s to Ksp, the printed s gives the stored Ksp', () => {
    for (const p of AEFA_RUN.filter((one) => one.direction === 'sToKsp')) {
      const salt = saltBy(p.formula);
      const [s] = printedIn(formatScientific(molarSolubility(salt), 3));
      const ksp = kspFromSolubility(s.value, salt.x, salt.y);
      expect(formatScientific(ksp), p.id).toBe(formatScientific(salt.ksp));
    }
  });

  it('stands on no page before part 2', () => {
    const pages: [string, string][] = [];
    // Kanna: every salt, in pure water and at every step of the slider.
    const kanna = render(<KannaScreen onComplete={() => {}} onBack={() => {}} />).container;
    const slider = within(kanna).getByRole('slider');
    for (const salt of KANNA_SALTS) {
      fireEvent.click(within(kanna).getByRole('button', { name: salt.formula }));
      for (let step = 0; step <= Number(slider.getAttribute('max')); step++) {
        fireEvent.change(slider, { target: { value: String(step) } });
        pages.push([`Kanna, ${salt.formula}, ${step}`, kanna.textContent ?? '']);
      }
    }
    // Part 1 opens step by step.
    const skilja = render(<SkiljaScreen onComplete={() => {}} onBack={() => {}} />).container;
    for (let n = 0; n < 12; n++) {
      const on = within(skilja).queryByRole('button', { name: /^(Áfram|Næsta skref)$/ });
      if (!on) break;
      fireEvent.click(on);
      pages.push([`part 1, ${n}`, skilja.textContent ?? '']);
    }
    pages.push(['Botnfall', wordsOf(BOTNFALL)]);
    const botnfall = render(<BotnfallScreen onComplete={() => {}} onBack={() => {}} />).container;
    pages.push(['Botnfall, opening', botnfall.textContent ?? '']);
    pages.push(['Nærmynd, prediction', wordsOf(PREDICTION)]);
    for (const step of STEPS) {
      const { container } = render(<div>{step.body}</div>);
      pages.push([
        `Nærmynd, ${step.title}`,
        `${step.equations.join(' ')} ${container.textContent}`,
      ]);
    }

    const problems = AEFA_RUN.filter((p) => p.direction === 'kspToS');
    let numbers = 0;
    for (const [page, text] of pages) {
      for (const { entry, value } of printedIn(text)) {
        numbers++;
        for (const p of problems) {
          expect(
            gradeAnswer(entry, p.answer).outcome,
            `${page}: ${value} answers ${p.id}`
          ).not.toBe('rett');
        }
      }
    }
    expect(numbers).toBeGreaterThan(100);
  });

  it('a salt asked about from s to Ksp is not in Kanna, whose table gives Ksp', () => {
    const listed = KANNA_SALTS.map((s) => s.formula);
    for (const p of AEFA_RUN.filter((one) => one.direction === 'sToKsp')) {
      expect(listed, p.id).not.toContain(p.formula);
    }
  });
});

/** What a printed line says stands on each side of its equals signs, as numbers. */
function evaluate(side: string): number | null {
  const js = side
    .replace(/ M\b/g, '')
    .replace(/ mL/g, '')
    .replace(PRINTED, (_, m, p) => `(${read(m, p).value})`)
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/(\d) (?=\d{3}\b)/g, '$1')
    .replace(/∛\(/g, 'Math.cbrt(')
    .replace(/√\(/g, 'Math.sqrt(')
    .replace(/\)²/g, ')**2')
    .replace(/\)³/g, ')**3')
    .replace(/[×·]/g, '*');
  if (!/^[\d.e+\-*/() ]*$/.test(js.replace(/Math\.(cbrt|sqrt)/g, ''))) return null;
  return Function(`return ${js}`)() as number;
}

/** Holds one line of working: its last two sides agree to the figures printed last. */
function holds(line: string, where: string): boolean {
  const sides = line.split(' = ').map((side) => side.trim());
  const values = sides.map(evaluate).filter((v): v is number => v !== null);
  if (values.length < 2) return false;
  const last = values[values.length - 1];
  const sum = values[values.length - 2];
  expect(formatScientific(sum), `${where}: ${line}`).toBe(formatScientific(last));
  return true;
}

const linesIn = (group: HTMLElement) =>
  [...group.querySelectorAll('p.font-mono')].map((p) => figures(p.textContent ?? ''));

describe('the working under a verdict follows on a calculator', () => {
  it('in part 2', () => {
    const { container } = render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    for (const p of AEFA_RUN) {
      answer(container, p.answer);
      const checked = linesIn(verdictGroup(container)!).filter((line) => holds(line, p.id));
      expect(checked, p.id).toHaveLength(1);
      next(container);
    }
  });

  it('in part 3, the dilution and Q with it', () => {
    const { container } = render(<BeitaScreen onComplete={() => {}} onBack={() => {}} />);
    BEITA_TAUGHT.forEach(({ problem }, i) => {
      answerBeita(container, i);
      const checked = linesIn(verdictGroup(container)!).filter((line) => holds(line, problem.id));
      // Both ions after mixing, and Q.
      expect(checked, problem.id).toHaveLength(3);
      if (i + 1 < BEITA_TAUGHT.length) next(container);
    });
  });

  it('in the Ítarefni problems, what each salt needs', () => {
    for (let i = BEITA_TAUGHT.length; i < BEITA_RUN.length; i++) {
      const { container } = render(<BeitaScreen onComplete={() => {}} onBack={() => {}} />);
      reachBeita(container, i);
      answerBeita(container, i);
      const item = BEITA_RUN[i];
      if (item.kind !== 'fractional') throw new Error('not an order');
      const checked = linesIn(verdictGroup(container)!).filter((line) =>
        holds(line, item.problem.id)
      );
      expect(checked, item.problem.id).toHaveLength(item.problem.order.length);
    }
  });
});

describe('the mixing scene draws the same ions at every strength', () => {
  it('seven Ag⁺ and seven Cl⁻ in all, some of them in the solid only where Q passes Ksp', () => {
    for (const c of MIX_CONCENTRATIONS) {
      const picture = mixPicture(c);
      const count = (kind: string) => picture.ions.find((g) => g.kind === kind)!.count;
      expect(picture.solid.white + count('Ag'), String(c)).toBe(7);
      expect(picture.solid.white + count('Cl'), String(c)).toBe(7);
      expect(picture.solid.white > 0, String(c)).toBe(mixAt(c).precipitates);
      // Never all of it: the solution over the solid is saturated.
      expect(count('Ag'), String(c)).toBeGreaterThan(0);
      // The share drawn in the solid is the share that comes down, to within one ion.
      const { diluted, precipitates } = mixAt(c);
      const share = precipitates ? 1 - S_WATER / diluted.cation : 0;
      expect(Math.abs(picture.solid.white / 7 - share), String(c)).toBeLessThan(1 / 7);
    }
  });
});
