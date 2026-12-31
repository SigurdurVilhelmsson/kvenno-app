/** The names typed on the page, and what is said about a check. Everybody here is made up. */
import { describe, expect, it } from 'vitest';

import { answered, partnersIn, type Check, type Names } from '../review/names';

describe('partnersIn', () => {
  it('takes the names apart at a comma, a line end or „og“', () => {
    expect(partnersIn('Prófa Reynisdóttir, Máti Mælisson og Sigrún Ogmundsdóttir')).toEqual([
      'Prófa Reynisdóttir',
      'Máti Mælisson',
      'Sigrún Ogmundsdóttir',
    ]);
    expect(partnersIn('Prófa;Máti\nSýna')).toEqual(['Prófa', 'Máti', 'Sýna']);
    expect(partnersIn(' , ')).toEqual([]);
  });
});

describe('answered', () => {
  const names: Names = {
    author: 'Sýna',
    partners: ['Prófa'],
    hide: ['sýna@dæmi.is'],
    fine: [],
    absent: [],
  };
  const check: Check = {
    found: [
      { kind: 'name', text: 'Kai Chen', around: '' },
      { kind: 'name', text: 'Berg', around: '' },
    ],
    absent: ['Prófa'],
  };

  it('adds the answers to those given before', () => {
    expect(answered(names, check, ['hide', 'fine'])).toEqual({
      ...names,
      hide: ['sýna@dæmi.is', 'Kai Chen'],
      fine: ['Berg'],
      absent: ['Prófa'],
    });
  });

  it('hides what nobody said anything about', () => {
    expect(answered(names, check, []).hide).toEqual(['sýna@dæmi.is', 'Kai Chen', 'Berg']);
  });
});
