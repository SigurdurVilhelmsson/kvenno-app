import { describe, expect, it } from 'vitest';

import { ACID_EXAMPLE, ACID_REACTIONS, BASE_EXAMPLE, BASE_REACTIONS } from '../data/heildarjofnur';
import {
  balanceHalf,
  chargeOf,
  commonFactor,
  isBalanced,
  onBothSides,
  solve,
  toBasic,
  write,
} from '../engine/heildarjafna';

describe('a half in acid', () => {
  it.each([
    ['NO₃⁻', 'NO₂', 'NO₃⁻ + 2H⁺ + e⁻ → NO₂ + H₂O'],
    ['Cl⁻', 'Cl₂', '2Cl⁻ → Cl₂ + 2e⁻'],
    ['MnO₄⁻', 'Mn²⁺', 'MnO₄⁻ + 8H⁺ + 5e⁻ → Mn²⁺ + 4H₂O'],
    ['Cr₂O₇²⁻', 'Cr³⁺', 'Cr₂O₇²⁻ + 14H⁺ + 6e⁻ → 2Cr³⁺ + 7H₂O'],
    ['SO₂', 'SO₄²⁻', 'SO₂ + 2H₂O → SO₄²⁻ + 4H⁺ + 2e⁻'],
    ['Zn', 'Zn(OH)₄²⁻', 'Zn + 4H₂O → Zn(OH)₄²⁻ + 4H⁺ + 2e⁻'],
    ['NO₃⁻', 'NH₃', 'NO₃⁻ + 9H⁺ + 8e⁻ → NH₃ + 3H₂O'],
    ['BrO₃⁻', 'Br⁻', 'BrO₃⁻ + 6H⁺ + 6e⁻ → Br⁻ + 3H₂O'],
  ])('%s to %s', (from, to, written) => {
    expect(write(balanceHalf({ from, to }))).toBe(written);
  });

  it('reads a charge as written', () => {
    expect(['Na⁺', 'SO₄²⁻', 'Cl₂', 'Cr³⁺', 'Zn(OH)₄²⁻'].map(chargeOf)).toEqual([1, -2, 0, 3, -2]);
  });

  it('refuses a skeleton that is not about one element', () => {
    expect(() => balanceHalf({ from: 'MnO₄⁻', to: 'Cl₂' })).toThrow(RangeError);
    expect(() => balanceHalf({ from: 'H₂O₂', to: 'H₂O' })).toThrow(RangeError);
  });
});

describe('the whole equation', () => {
  it('is the book’s own in its two worked examples', () => {
    expect(write(ACID_EXAMPLE.solved.acid)).toBe('6Fe²⁺ + Cr₂O₇²⁻ + 14H⁺ → 6Fe³⁺ + 2Cr³⁺ + 7H₂O');
    expect(write(BASE_EXAMPLE.solved.acid)).toBe('Cr(OH)₃ + MnO₄⁻ → CrO₄²⁻ + MnO₂ + H₂O + H⁺');
    expect(write(BASE_EXAMPLE.solved.basic)).toBe('Cr(OH)₃ + MnO₄⁻ + OH⁻ → CrO₄²⁻ + MnO₂ + 2H₂O');
  });

  it.each([
    ['kopar', 'Cu + 2NO₃⁻ + 4H⁺ → Cu²⁺ + 2NO₂ + 2H₂O'],
    ['klorgas', '2Cl⁻ + MnO₂ + 4H⁺ → Cl₂ + Mn²⁺ + 2H₂O'],
    ['permanganat', '5SO₂ + 2MnO₄⁻ + 2H₂O → 5SO₄²⁻ + 2Mn²⁺ + 4H⁺'],
  ])('in acid: %s', (id, written) => {
    expect(write(ACID_REACTIONS.find((r) => r.id === id)!.solved.acid)).toBe(written);
  });

  it.each([
    ['sulfit', '3SO₃²⁻ + 2MnO₄⁻ + H₂O → 3SO₄²⁻ + 2MnO₂ + 2OH⁻'],
    ['hnapparafhlada', 'Zn + Ag₂O + H₂O → Zn(OH)₂ + 2Ag'],
    ['nitrat', '4Zn + NO₃⁻ + 6H₂O + 7OH⁻ → 4Zn(OH)₄²⁻ + NH₃'],
  ])('in base: %s', (id, written) => {
    expect(write(BASE_REACTIONS.find((r) => r.id === id)!.solved.basic)).toBe(written);
  });

  it.each([...ACID_REACTIONS, ...BASE_REACTIONS, ACID_EXAMPLE, BASE_EXAMPLE])(
    'balances, reduces and cancels: $id',
    ({ solved }) => {
      for (const equation of [solved.oxidation, solved.reduction, solved.acid, solved.basic]) {
        expect(isBalanced(equation)).toBe(true);
        expect(commonFactor(equation)).toBe(1);
        expect(onBothSides(equation)).toEqual([]);
      }
      expect(solved.acid.left['e⁻'] ?? solved.acid.right['e⁻']).toBeUndefined();
      expect(solved.basic.left['H⁺'] ?? solved.basic.right['H⁺']).toBeUndefined();
    }
  );

  it('refuses two halves that move their electrons the same way', () => {
    expect(() => solve({ from: 'MnO₄⁻', to: 'Mn²⁺' }, { from: 'NO₃⁻', to: 'NO₂' })).toThrow(
      RangeError
    );
  });

  it('moves a half to base too', () => {
    expect(write(toBasic(balanceHalf({ from: 'ClO⁻', to: 'Cl⁻' })))).toBe(
      'ClO⁻ + H₂O + 2e⁻ → Cl⁻ + 2OH⁻'
    );
  });
});
