import { expect, it } from 'vitest';

import { EDALGOS_ITEMS, ROW, labelOf, matchSlip, nobleOf, rightIons } from '../data/edalgos';

const gasOf = (symbol: string, charge: number) => nobleOf({ symbol, charge });

it('knows which noble gas an ion matches, and which match none', () => {
  expect(gasOf('Li', 1)).toBe('He');
  expect(gasOf('H', -1)).toBe('He');
  expect(gasOf('Sc', 3)).toBe('Ar');
  expect(gasOf('I', -1)).toBe('Xe');
  for (const [symbol, charge] of [
    ['H', 1],
    ['Zn', 2],
    ['Fe', 2],
    ['Ga', 3],
    ['Ag', 1],
  ] as const)
    expect(gasOf(symbol, charge), symbol).toBeNull();
});

const matches = EDALGOS_ITEMS.flatMap((one) => (one.kind === 'match' ? [one.item] : []));
const choices = EDALGOS_ITEMS.flatMap((one) => (one.kind === 'choice' ? [one.item] : []));

it('offers right and wrong ions in every item with tick boxes', () => {
  for (const item of matches) {
    expect(rightIons(item).length, item.id).toBeGreaterThanOrEqual(2);
    expect(item.ions.length - rightIons(item).length, item.id).toBeGreaterThanOrEqual(2);
  }
});

it('never names a missing ion in what a wrong pick is told', () => {
  for (const item of matches) {
    const right = rightIons(item).map(labelOf);
    expect(matchSlip(item, [right[0]])).toContain('þær eru fleiri');
    for (const ion of item.ions.filter((one) => nobleOf(one) !== item.gas)) {
      const said = matchSlip(item, [labelOf(ion)]);
      expect(said.startsWith(labelOf(ion))).toBe(true);
      for (const label of right) expect(said.split(/\s/)).not.toContain(label);
    }
  }
});

it('has one right option in every choice', () => {
  for (const item of choices) expect(item.options.filter(({ correct }) => correct)).toHaveLength(1);
  const odd = choices.find(({ id }) => id === 'ekkert-edalgas')!;
  expect(odd.options.find(({ correct }) => correct)!.text).toBe('Zn²⁺');
  expect(gasOf('S', -2)).toBe('Ar');
  expect(gasOf('Ba', 2)).toBe('Xe');
  expect(gasOf('Se', -2)).toBe('Kr');
});

it('draws five particles with the ten electrons of neon', () => {
  expect(ROW.map(({ electrons }) => electrons)).toEqual([10, 10, 10, 10, 10]);
  expect(ROW.map(({ label }) => label)).toEqual(['O²⁻', 'F⁻', 'Ne', 'Na⁺', 'Mg²⁺']);
});
