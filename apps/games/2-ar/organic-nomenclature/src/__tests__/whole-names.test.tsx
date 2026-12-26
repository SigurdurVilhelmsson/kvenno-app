// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { WholeNames } from '../components/WholeNames';

afterEach(cleanup);

/** The pieces a line may not break inside, and the whole text. */
function read(text: string) {
  const { container } = render(<WholeNames>{text}</WholeNames>);
  return {
    text: container.textContent,
    kept: [...container.querySelectorAll('.whitespace-nowrap')].map((el) => el.textContent),
  };
}

describe('a name with hyphens is kept whole at the end of a line (Siggi, 2026-12-25)', () => {
  it('keeps every numbered name on one line, with the full stop or comma after it', () => {
    const said = 'Rétt nafn er própan-2-ól. Keðjan heitir pent-2-en, ekki 3-metýlbútan.';
    expect(read(said)).toEqual({
      text: said,
      kept: ['própan-2-ól.', 'pent-2-en,', '3-metýlbútan.'],
    });
  });

  it('keeps cis- and trans-names and a list of numbers whole', () => {
    expect(read('Þetta er cis-bút-2-en og hexa-1,4-díen.').kept).toEqual([
      'cis-bút-2-en',
      'hexa-1,4-díen.',
    ]);
  });

  it('keeps an ending on its own whole, and a formula with a bond in it', () => {
    expect(read('Nafnið endar á -ól (ekki -on).').kept).toEqual(['-ól', '-on).']);
    expect(read('Karboxýlsýra (–COOH)').kept).toEqual(['(–COOH)']);
    expect(read('Ketón (C–CO–C)').kept).toEqual(['(C–CO–C)']);
  });

  it('leaves every other word alone, a compound with a hyphen and a number included', () => {
    const said = 'Efnið er alkóhól og OH-hópurinn er á kolefni 2.';
    expect(read(said)).toEqual({ text: said, kept: [] });
  });
});
