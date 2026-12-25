// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import { NAME_TO_FORMULA_ITEMS, NameToFormula } from '../components/NameToFormula';
import { COMPOUNDS } from '../data/compounds';
import {
  ANIONS,
  CATIONS,
  NAME_TO_FORMULA_EXCLUDED,
  formulaOf,
  ionLabel,
  lowestCounts,
  nameToFormulaPool,
  type Ion,
} from '../data/ions';
import { explainVerdict, ionChoices, judgeFormula, nudgeVerdict } from '../utils/nameToFormula';

clockPastNextGuard();
afterEach(cleanup);

/**
 * "Frá nafni til formúlu", year-1 plan item 13's third part. The formulas are
 * derived from the two charges and held to the ones `compounds.ts` stores, so
 * the practice cannot disagree with Stig 3 about any compound both show.
 */

const byName = (name: string) => nameToFormulaPool.find((i) => i.compound.name === name)!;

describe('the pool', () => {
  it('is every simple ionic compound in the game, each spelled by one ion pair', () => {
    const ionic = COMPOUNDS.filter(
      (c) =>
        c.type === 'ionic' &&
        c.category !== 'hýdrat' &&
        !NAME_TO_FORMULA_EXCLUDED.includes(c.formula)
    );
    expect(nameToFormulaPool.map((i) => i.compound)).toEqual(ionic);
    expect(nameToFormulaPool.length).toBe(40);
    for (const { compound, cation, anion } of nameToFormulaPool) {
      expect(formulaOf(cation, anion), compound.name).toBe(compound.formula);
    }
  });

  it('brackets a polyatomic ion only when there is more than one', () => {
    expect(byName('Kalsíumhýdroxíð').compound.formula).toBe('Ca(OH)₂');
    expect(byName('Ammóníumsúlfat').compound.formula).toBe('(NH₄)₂SO₄');
    expect(formulaOf(byName('Kalíumnítrat').cation, byName('Kalíumnítrat').anion)).toBe('KNO₃');
  });

  it('has no ion twice, and labels charges as superscripts', () => {
    const ids = [...CATIONS, ...ANIONS].map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ionLabel(CATIONS.find((i) => i.id === 'fe3')!)).toBe('Fe³⁺');
    expect(ionLabel(ANIONS.find((i) => i.id === 'po4')!)).toBe('PO₄³⁻');
    expect(ionLabel(CATIONS.find((i) => i.id === 'na')!)).toBe('Na⁺');
  });
});

describe('grading', () => {
  const item = byName('Járn(III)oxíð');
  const fe2 = CATIONS.find((i) => i.id === 'fe2')!;

  it('marks the lowest whole numbers right and names the first thing wrong otherwise', () => {
    const { cation, anion } = item;
    expect(lowestCounts(cation, anion)).toEqual({ cation: 2, anion: 3 });
    expect(judgeFormula(item, cation, anion, 2, 3)).toBe('right');
    expect(judgeFormula(item, fe2, anion, 1, 1)).toBe('cation');
    expect(judgeFormula(item, cation, ANIONS[0], 2, 3)).toBe('anion');
    expect(judgeFormula(item, cation, anion, 1, 1)).toBe('charge');
    expect(judgeFormula(item, cation, anion, 4, 6)).toBe('lowest');
  });

  it('reads the Roman numeral back as the charge once the answer is out', () => {
    expect(explainVerdict('cation', item, 1, 1)).toMatch(/Rómverska talan.*Fe³⁺/);
    expect(explainVerdict('charge', item, 1, 1)).toMatch(
      /samtals \+1.*2 × \(\+3\) \+ 3 × \(−2\) = 0/
    );
  });

  // A wrong first try is told what is wrong, and has a second try coming: the
  // sentence names neither the ion nor the counts nor the formula.
  it('a first wrong try is never told the ion, the counts or the formula', () => {
    for (const each of nameToFormulaPool) {
      const { cation, anion } = each;
      const answer = formulaOf(cation, anion);
      for (const verdict of ['cation', 'anion', 'charge', 'lowest'] as const) {
        const said = nudgeVerdict(verdict, each, 1, 1);
        expect(said.length, `${each.compound.name}: ${verdict}`).toBeGreaterThan(20);
        expect(said, `${each.compound.name}: ${verdict}`).not.toContain(ionLabel(cation));
        expect(said, `${each.compound.name}: ${verdict}`).not.toContain(ionLabel(anion));
        expect(said, `${each.compound.name}: ${verdict}`).not.toMatch(/\d ×/);
        // NaCl and the like are their own name's letters; look for the formula
        // only where it carries a subscript or a bracket.
        if (/[₀-₉(]/.test(answer)) expect(said).not.toContain(answer);
      }
    }
    expect(nudgeVerdict('charge', item, 1, 1)).toMatch(/samtals \+1/);
    expect(nudgeVerdict('cation', item, 1, 1)).toContain('rómverska talan');
  });

  it('offers the same metal at its other charge beside the right one', () => {
    for (let n = 0; n < 20; n++) {
      const ids = ionChoices(item.cation).map((i) => i.id);
      expect(ids).toHaveLength(4);
      expect(ids).toContain('fe3');
      expect(ids).toContain('fe2');
    }
  });
});

describe('the screen', () => {
  const group = (name: string) => screen.getByRole('radiogroup', { name });
  const name = () =>
    document.querySelector('[data-item-start] .font-bold + .font-bold')!.textContent!;
  const pickIons = (cation: Ion, anion: Ion) => {
    fireEvent.click(
      within(group('Katjón (jákvæð jón):')).getByRole('radio', { name: ionLabel(cation) })
    );
    fireEvent.click(
      within(group('Anjón (neikvæð jón):')).getByRole('radio', { name: ionLabel(anion) })
    );
  };
  const plus = (ion: Ion, n: number) => {
    for (let i = 0; i < n; i++)
      fireEvent.click(screen.getByRole('button', { name: `Fleiri ${ionLabel(ion)}` }));
  };
  const press = (label: string | RegExp) =>
    fireEvent.click(screen.getByRole('button', { name: label }));
  const verdict = () => screen.getByRole('group', { name: 'Niðurstaða' }).textContent ?? '';
  const result = () => document.querySelector('[data-result]')?.textContent;

  it('can be played to a perfect count', () => {
    const onComplete = vi.fn();
    render(<NameToFormula onComplete={onComplete} onBack={vi.fn()} />);
    for (let q = 0; q < NAME_TO_FORMULA_ITEMS; q++) {
      const { cation, anion } = byName(name());
      const counts = lowestCounts(cation, anion);
      pickIons(cation, anion);
      plus(cation, counts.cation - 1);
      plus(anion, counts.anion - 1);
      expect(screen.getByText(/Heildarhleðsla: 0/)).toBeTruthy();
      press('Athuga');
      expect(verdict()).toContain('Rétt!');
      expect(verdict()).toContain(formulaOf(cation, anion));
      press(/^(Næsta|Sjá niðurstöður)$/);
    }
    expect(result()).toBe(`${NAME_TO_FORMULA_ITEMS} af ${NAME_TO_FORMULA_ITEMS} rétt`);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(NAME_TO_FORMULA_ITEMS, NAME_TO_FORMULA_ITEMS);
  });

  it('counts a right formula at the second try, and prints it only after a second wrong one', () => {
    const onComplete = vi.fn();
    render(<NameToFormula onComplete={onComplete} onBack={vi.fn()} />);
    for (let q = 0; q < NAME_TO_FORMULA_ITEMS; q++) {
      const { cation, anion } = byName(name());
      const counts = lowestCounts(cation, anion);
      const answer = formulaOf(cation, anion);
      pickIons(cation, anion);
      // One anion too many: the charges cannot cancel.
      plus(cation, counts.cation - 1);
      plus(anion, counts.anion);
      press('Athuga');
      expect(verdict()).toContain('Rangt');
      expect(verdict()).toContain('Hleðslurnar eru samtals');
      expect(verdict()).not.toContain('Rétt formúla');
      press('Reyna aftur');
      // What was set is kept for the second try.
      expect(
        within(group('Katjón (jákvæð jón):'))
          .getByRole('radio', { name: ionLabel(cation) })
          .getAttribute('aria-checked')
      ).toBe('true');
      if (q === 0) {
        // Wrong again: now the formula is printed, and the item is over.
        press('Athuga');
        expect(verdict()).toContain(`Rétt formúla: ${answer}`);
        expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
      } else {
        fireEvent.click(screen.getByRole('button', { name: `Færri ${ionLabel(anion)}` }));
        press('Athuga');
        expect(verdict()).toContain('Rétt!');
      }
      press(/^(Næsta|Sjá niðurstöður)$/);
    }
    expect(onComplete).toHaveBeenCalledWith(NAME_TO_FORMULA_ITEMS - 1, NAME_TO_FORMULA_ITEMS);
  });

  it('Hreinsa empties what was set', () => {
    render(<NameToFormula onComplete={vi.fn()} onBack={vi.fn()} />);
    const { cation, anion } = byName(name());
    pickIons(cation, anion);
    press('Hreinsa');
    expect(screen.queryAllByRole('radio', { checked: true })).toHaveLength(0);
    expect(screen.getByRole('button', { name: 'Athuga' })).toHaveProperty('disabled', true);
  });

  // A button that disables itself under the finger drops keyboard focus to the
  // page (seen in Chromium), so at its limit it only says it is off.
  it('a count at its limit keeps its button and the focus', () => {
    render(<NameToFormula onComplete={vi.fn()} onBack={vi.fn()} />);
    const { cation, anion } = byName(name());
    pickIons(cation, anion);
    for (const [label, limit] of [
      [`Fleiri ${ionLabel(cation)}`, '4'],
      [`Færri ${ionLabel(cation)}`, '1'],
    ]) {
      const step = screen.getByRole<HTMLButtonElement>('button', { name: label });
      const count = () => step.parentElement!.querySelector('[aria-live]')!.textContent;
      step.focus();
      expect(step.getAttribute('aria-disabled')).toBe('false');
      for (let i = 0; i < 6; i++) fireEvent.click(step);
      expect(count()).toBe(limit);
      expect(step.getAttribute('aria-disabled')).toBe('true');
      expect(step.disabled).toBe(false);
      expect(document.activeElement).toBe(step);
    }
  });

  it('Hreinsa keeps the focus once there is nothing left to empty', () => {
    render(<NameToFormula onComplete={vi.fn()} onBack={vi.fn()} />);
    const { cation, anion } = byName(name());
    pickIons(cation, anion);
    const empty = screen.getByRole<HTMLButtonElement>('button', { name: 'Hreinsa' });
    empty.focus();
    fireEvent.click(empty);
    expect(empty.getAttribute('aria-disabled')).toBe('true');
    expect(empty.disabled).toBe(false);
    expect(document.activeElement).toBe(empty);
  });
});
