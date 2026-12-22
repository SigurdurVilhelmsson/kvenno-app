import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import { fillColumn, playBeita, press } from './play';
import { AEFA_ITEMS } from '../components/aefaItems';
import { AefaScreen } from '../components/AefaScreen';
import { BeitaScreen } from '../components/BeitaScreen';
import { KannaScreen } from '../components/KannaScreen';
import { ATOMIC_MASSES, type ElementSymbol } from '../data/elements';
import { COMPOUNDS, MOLECULAR_PROBLEMS } from '../data/problems';

/**
 * What the game says about a student's answer, and about the compound on
 * screen, has to be true of it. Each block here was a sentence that was not:
 *
 *  - Beita built "your n gave …" from a fractional n by rounding each subscript
 *    on its own, but the mass from n rounded once. At n = 1,5 on hydrogen
 *    peroxide it printed the right formula at exactly the measured mass and
 *    called it wrong.
 *  - Kanna named the first element in the formula as the one with "the most
 *    atoms" when two tied — H₂O₂, the compound it opens on, and NaCl.
 *  - Æfa named a column by pasting `súlan` onto its label, which put two of
 *    the three compounds in the wrong case. The name now stands in the line
 *    that opens the next column.
 *
 * A wrong first try is told what went wrong and not the answer
 * (`docs/game-ux-standard.md`); the working comes with a right answer and
 * after a second wrong one.
 */

const SUBSCRIPT_DIGITS = '₀₁₂₃₄₅₆₇₈₉';
const comma = (n: number, dp: number) => n.toFixed(dp).replace('.', ',');

/** `H₃O₃` -> its molar mass, from the same table the game uses. */
function massOf(formula: string): number {
  let total = 0;
  for (const [, symbol, digits] of formula.matchAll(/([A-Z][a-z]?)([₀-₉]*)/g)) {
    const count = digits ? Number([...digits].map((d) => SUBSCRIPT_DIGITS.indexOf(d)).join('')) : 1;
    total += ATOMIC_MASSES[symbol as ElementSymbol] * count;
  }
  return total;
}

clockPastNextGuard();

beforeEach(() => {
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Beita: the line about the student’s own n', () => {
  /**
   * Render Beita on problem `index` and submit `entry`, `tries` times over;
   * the verdict's text.
   */
  function answer(index: number, entry: string, tries = 1): string {
    const { container, unmount } = render(<BeitaScreen onComplete={() => {}} onBack={() => {}} />);
    press(container, 'Byrja');
    playBeita(container, 0, index);
    fireEvent.change(screen.getByLabelText('n ='), { target: { value: entry } });
    press(container, 'Athuga');
    for (let i = 1; i < tries; i++) {
      press(container, 'Reyna aftur');
      press(container, 'Athuga');
    }
    const text = container.querySelector('.feedback-panel')!.textContent ?? '';
    unmount();
    return text;
  }

  const OWN_N = /Þitt n gaf (\S+), sem hefur mólmassa ([\d,]+) g\/mól/;

  it('does not call the right formula wrong when n = 1,5 rounds back onto it', () => {
    const problem = MOLECULAR_PROBLEMS.find((p) => p.id === 'vetnisperoxid-sameind')!;
    const text = answer(MOLECULAR_PROBLEMS.indexOf(problem), '1,5');

    expect(text).toMatch(/Rangt/);
    expect(text).not.toMatch(/Þitt n gaf/);
  });

  it('for every problem and every entry, the formula it names has the mass it prints', () => {
    MOLECULAR_PROBLEMS.forEach((problem, index) => {
      for (const entry of ['1', '3', '1,5', '2,3', '0,5', String(problem.n * 2)]) {
        if (Number(entry.replace(',', '.')) === problem.n) continue;
        const text = answer(index, entry);
        const match = text.match(OWN_N);
        if (!match) continue;
        const [, formula, printed] = match;

        const where = `${problem.name}, n = ${entry}: ${formula}`;
        expect(formula, where).not.toBe(problem.answer);
        expect(printed, where).not.toBe(comma(problem.molarMass, 2));
        expect(printed, where).toBe(comma(massOf(formula), 2));
      }
    });
  });

  it('still explains a whole n that is wrong', () => {
    const text = answer(0, '3');
    expect(text).toMatch(OWN_N);
    expect(text).toContain('Þitt n gaf H₃O₃, sem hefur mólmassa 51,02 g/mól');
  });

  it('never names a formula it cannot write, however large the n', () => {
    // `1e21` parses as a whole number but prints in exponent form. The
    // subscript writer has no glyph for `e` or `+` and drops them, so the line
    // used to read H₁₂₁O₁₂₁ at a mass printed as 1,7007e+22.
    for (const entry of ['1e21', '1000000000000000000000', '1000000']) {
      const text = answer(0, entry);
      expect(text, `n = ${entry}`).not.toMatch(/e\+|undefined|NaN/);
      const match = text.match(OWN_N);
      if (match) expect(match[2], `n = ${entry}: ${match[1]}`).toBe(comma(massOf(match[1]), 2));
    }
  });

  it('builds no formula from a fractional n, and says n is a whole number', () => {
    MOLECULAR_PROBLEMS.forEach((_, index) => {
      for (const entry of ['1,5', '2,3', '0,5']) {
        const text = answer(index, entry);
        expect(text, `problem ${index + 1}, n = ${entry}`).not.toMatch(/Þitt n gaf/);
        expect(text, `problem ${index + 1}, n = ${entry}`).toContain('n er alltaf heil tala');
      }
    });
  });

  it('does not give the answer on a first wrong try, and gives the working on a second', () => {
    MOLECULAR_PROBLEMS.forEach((problem, index) => {
      const first = answer(index, '99');
      expect(first, problem.name).not.toContain('Sameindaformúlan er');
      expect(first, problem.name).not.toContain(`= ${problem.n}.`);

      const second = answer(index, '99', 2);
      expect(second, problem.name).toContain(`Sameindaformúlan er ${problem.answer}.`);
      expect(second, problem.name).toContain(`= ${problem.n}.`);
      expect(second, problem.name).toContain(problem.context);
    });
  });

  it('gives the working with a right answer', () => {
    const problem = MOLECULAR_PROBLEMS[0];
    const text = answer(0, String(problem.n));
    expect(text).toMatch(/Rétt!/);
    expect(text).toContain(`Sameindaformúlan er ${problem.answer}.`);
  });
});

describe('Kanna: which element has the most atoms', () => {
  it.each(COMPOUNDS.map((c) => [c.name, c] as const))('%s', (name, compound) => {
    render(<KannaScreen onComplete={() => {}} onBack={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name }));
    const note = screen.getByText(
      /Prósentan segir þér ekki fjöldann|Hér fer það saman/
    ).textContent!;

    const most = Math.max(...compound.counts.map((c) => c.subscript));
    const leaders = compound.counts.filter((c) => c.subscript === most).map((c) => c.element);

    const claimed = note.match(/(?:en|: )\s*([A-Z][a-z]?) á (?:bæði .* og )?flestar frumeindirnar/);
    if (claimed) {
      expect(leaders, `${name}: "${note}"`).toEqual([claimed[1]]);
    }
    if (leaders.length > 1) {
      expect(note, name).toContain('jafnmargar frumeindir');
      for (const element of leaders) expect(note, name).toContain(element);
    }
  });

  it('the compound it opens on, H₂O₂, ties H and O', () => {
    render(<KannaScreen onComplete={() => {}} onBack={() => {}} />);
    expect(screen.getByText(/Prósentan segir/).textContent).toContain(
      'en H og O eiga jafnmargar frumeindir.'
    );
  });
});

describe('Æfa: the line that opens the next column names the one just passed', () => {
  it('in the right form for each column that has one after it', () => {
    const { container } = render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    // A percent table, then an empirical one.
    const percent = AEFA_ITEMS[0];
    const empirical = AEFA_ITEMS.find((item) => item.part === 'empirical')!;

    fillColumn(container, percent, 0);
    press(container, 'Athuga');
    expect(container.textContent).toContain('Massasúlan er rétt.');

    press(container, 'Beint í reynsluformúluna');
    for (const [index, heading] of ['Mólsúlan', 'Hlutfallssúlan'].entries()) {
      fillColumn(container, empirical, index);
      press(container, 'Athuga');
      expect(container.textContent).toContain(`${heading} er rétt.`);
    }
    // The line stays while its column is on screen, checked or not: taking it
    // away at Athuga would move the fields. It goes with the compound.
    fillColumn(container, empirical, 2, '0');
    press(container, 'Athuga');
    expect(container.textContent).toContain('Hlutfallssúlan er rétt.');
    press(container, 'Næsta');
    expect(container.textContent).not.toContain('er rétt.');
  });

  it('has a written form for every column that opens another, and none for the last', () => {
    // `Hlutfall` + `súlan` would be `Hlutfallsúlan`: the compound takes the genitive.
    const forms: Record<string, string> = {
      'Massi í 1 mól': 'Massasúlan',
      Mól: 'Mólsúlan',
      Hlutfall: 'Hlutfallssúlan',
    };
    for (const item of AEFA_ITEMS) {
      item.columns.forEach((column, index) => {
        const last = index + 1 === item.columns.length;
        expect(column.heading, `${item.name}: ${column.label}`).toBe(
          last ? undefined : forms[column.label]
        );
      });
    }
  });
});
