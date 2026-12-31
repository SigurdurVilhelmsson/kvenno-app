/** The `names` field of a request. Everybody here is made up. */
import { describe, expect, it } from 'vitest';

import { readNames } from '../../lab-reports/names-form.js';

const user = (name?: string) => ({ oid: 'o', name }) as Parameters<typeof readNames>[1];
const read = (form: unknown, name?: string, teacher = false) =>
  readNames(JSON.stringify(form), user(name), teacher);

describe('readNames', () => {
  it('takes the author and the partners, in the order they were typed', () => {
    const names = read({
      author: ' Sýna  Dæmisdóttir ',
      partners: ['Prófa Reynisdóttir', 'Máti'],
    })!;
    expect(names.expected).toEqual([
      { label: 'Höfundur', names: ['Sýna Dæmisdóttir'] },
      { label: 'Félagi 1', names: ['Prófa Reynisdóttir'] },
      { label: 'Félagi 2', names: ['Máti'] },
    ]);
    expect(names.hiding.people).toEqual(names.expected);
    expect(names.absent.size).toBe(0);
  });

  it('adds the name a student is signed in with, whatever the student typed', () => {
    const names = read({ author: 'Sýna' }, 'Sýna Líf Dæmisdóttir')!;
    expect(names.expected[0].names).toEqual(['Sýna', 'Sýna Líf Dæmisdóttir']);
  });

  it('takes no part of the account’s name that is the school’s', () => {
    const names = read({ author: 'Sýna' }, 'Sýna Dæmisdóttir - Nemandi Kvennó')!;
    expect(names.expected[0].names[1]).toBe('Sýna Dæmisdóttir');
    // The page fills the author's field in from the account.
    const filled = read({ author: 'Sýna Dæmisdóttir (Nemandi)' })!;
    expect(filled.expected[0].names).toEqual(['Sýna Dæmisdóttir']);
    expect(read({ author: 'Nemandi' })).toBeUndefined();
  });

  it('hides a teacher’s own name as a teacher’s, since the report is somebody else’s', () => {
    const names = read({ author: 'Sýna Dæmisdóttir' }, 'Kenna Kennsludóttir', true)!;
    expect(names.expected).toEqual([{ label: 'Höfundur', names: ['Sýna Dæmisdóttir'] }]);
    expect(names.hiding.people.at(-1)).toEqual({
      label: 'Kennari',
      names: ['Kenna Kennsludóttir'],
    });
  });

  it('keeps what the student has answered for', () => {
    const names = read({
      author: 'Sýna',
      partners: ['Prófa'],
      hide: ['Kai Chen'],
      fine: ['Berg'],
      absent: ['Prófa', 'Enginn'],
    })!;
    expect(names.hiding.also).toEqual(['Kai Chen']);
    expect(names.hiding.fine).toEqual(['Berg']);
    expect([...names.absent]).toEqual(['Félagi 1']);
  });

  it.each([
    ['no author', {}],
    ['an empty author', { author: '  ' }],
    ['an author with no letters', { author: '123' }],
    ['a partner with no letters', { author: 'Sýna', partners: ['-'] }],
    ['partners that are no list', { author: 'Sýna', partners: 'Prófa' }],
    ['a name that is no text', { author: 'Sýna', partners: [1] }],
    ['more partners than a bench holds', { author: 'Sýna', partners: Array(9).fill('Prófa') }],
    ['a name longer than a name', { author: 'Sýna'.repeat(40) }],
    ['more answers than a report has questions', { author: 'Sýna', hide: Array(101).fill('Kai') }],
  ])('refuses %s', (_what, form) => {
    expect(read(form)).toBeUndefined();
  });

  it('refuses a field that is missing or no JSON', () => {
    expect(readNames(undefined, user(), false)).toBeUndefined();
    expect(readNames('Sýna Dæmisdóttir', user(), false)).toBeUndefined();
    expect(readNames('null', user(), false)).toBeUndefined();
    expect(readNames('"Sýna"', user(), false)).toBeUndefined();
  });
});
