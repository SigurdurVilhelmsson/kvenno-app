import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { formatDecimal, parseStudentNumber } from '@shared/utils';
import { parseFormula } from '@shared/utils/formula';

import { AEFA_ITEMS } from '../components/aefaItems';
import { AefaScreen } from '../components/AefaScreen';
import { BEITA_TAUGHT, combustionSteps } from '../components/beitaItems';
import { SkiljaScreen } from '../components/SkiljaScreen';
import { COMBUSTION_PROBLEMS, solveCombustion } from '../data/combustion';
import { ATOMIC_MASSES, type ElementSymbol } from '../data/elements';
import { COMPOUNDS } from '../data/problems';
import { deriveEmpirical } from '../engine/empirical';
import { clockPastNextGuard } from './next-guard-clock';
import { press } from './play';

/**
 * What the clarity review of 2026-12-26 found here, held in place: the topic's own word is
 * explained, a column that divides by molar masses lists them, and every worked line follows from
 * the numbers printed beside it.
 */

clockPastNextGuard();
afterEach(cleanup);
window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;

/** `0,00394 × 12,011 / 44,009` worked out from left to right, as a calculator does. */
function calculate(line: string): number {
  const [first, ...rest] = line.replace(/ (?:g\/mól|m?g|m?mól)(?= |$)/g, '').split(/ (?=[×/−] )/);
  return rest.reduce((value, part) => {
    const n = parseStudentNumber(part.slice(2));
    if (part[0] === '×') return value * n;
    return part[0] === '/' ? value / n : value - n;
  }, parseStudentNumber(first));
}

describe('a compound’s usual formula', () => {
  it.each(COMPOUNDS.filter((c) => c.written).map((c) => [c.written!, c] as const))(
    '%s holds the atoms the table counts',
    (written, compound) => {
      const counts = Object.fromEntries(parseFormula(written).map((p) => [p.symbol, p.count]));
      expect(counts).toEqual(
        Object.fromEntries(compound.counts.map((c) => [c.element, c.subscript]))
      );
    }
  );

  it('no text about a compound speaks of the method before it is taught, or of an older game', () => {
    for (const { name, context } of COMPOUNDS) {
      expect(context, name).not.toMatch(/reynsluformúl|hlutföll|tvöfald|útgáf|dæmi/i);
    }
  });
});

describe('1. Frá massa að formúlu', () => {
  it('says what a reynsluformúla is, and heads grams with Massi', () => {
    const { container } = render(<SkiljaScreen onComplete={() => {}} onBack={() => {}} />);
    expect(container.textContent).toContain('Reynsluformúla sýnir hlutfall atómanna');
    expect(container.querySelector('thead')!.textContent).toBe('FrumefniMassi');
  });

  it('works each column out in numbers that follow', () => {
    const { container } = render(<SkiljaScreen onComplete={() => {}} onBack={() => {}} />);
    for (let i = 0; i < 3; i++) press(container, 'Áfram');
    const lines = [...container.querySelectorAll('[data-worked]')].map((n) => n.textContent!);
    expect(lines).toHaveLength(3);
    for (const line of lines) {
      const [left, right] = line.replace(/^\w+: /, '').split(' = ');
      const printed = right.replace(' mól', '');
      const decimals = printed.split(',')[1].length;
      expect(formatDecimal(calculate(left), decimals), line).toBe(printed);
    }
  });
});

describe('the molar masses a number is worked out from', () => {
  it('stand on the screen of every column that divides by them', () => {
    const empirical = AEFA_ITEMS.filter((item) => item.part === 'empirical');
    for (const item of empirical) {
      expect(item.columns.filter((c) => c.needsMasses).map((c) => c.key)).toEqual(['moles']);
    }
    const { container } = render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    expect(container.querySelector('[data-molar-masses]')).toBeNull();
    expect(container.textContent).toContain('Vikmörk: ±1 %');
    press(container, 'Beint í reynsluformúluna');
    const shown = container.querySelector('[data-molar-masses]')!.textContent!;
    expect(container.textContent).toContain('Vikmörk: ±2 %');
    for (const el of empirical[0].rows) {
      expect(shown).toContain(`${el} ${formatDecimal(ATOMIC_MASSES[el as ElementSymbol], 3)}`);
    }
  });
});

describe('the worked combustion analyses', () => {
  it.each(COMBUSTION_PROBLEMS.map((p) => [p.name, p] as const))('%s follows', (_name, problem) => {
    const lines = combustionSteps(problem)
      .split('\n')
      .map((line) => line.replace(/^\d\. /, ''));
    const values: Record<string, number> = {};
    for (const line of lines.filter((l) => /^(Massi|Mól) /.test(l))) {
      const [name, left, right] = line.split(' = ');
      const printed = right.replace(/ (m?g|m?mól)$/, '');
      const decimals = printed.split(',')[1].length;
      expect(formatDecimal(calculate(left), decimals), line).toBe(printed);
      values[name] = parseStudentNumber(printed);
    }
    // The table of part 2, from the masses as printed, ends on the formula the line names.
    const { formula } = deriveEmpirical(
      { C: values['Massi C'], H: values['Massi H'] },
      { grams: true }
    );
    expect(lines.find((l) => l.startsWith('Hlutfall'))).toContain(`Reynsluformúlan er ${formula}.`);
    expect(solveCombustion(problem).derivation.formula).toBe(formula);
  });

  it('the page before them does not work out a problem that is asked', () => {
    const asked = BEITA_TAUGHT.flatMap((b) => (b.kind === 'molecular' ? [b.problem.answer] : []));
    expect(asked).not.toContain('C₂H₆');
  });
});
