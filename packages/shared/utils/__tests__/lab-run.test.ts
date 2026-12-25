import { describe, expect, it } from 'vitest';

import {
  ask,
  choiceReason,
  coarse,
  COMMA,
  fixed,
  judgeAll,
  judgeTarget,
  near,
  RIGHT,
  same,
  share,
  shifted,
  SLIP_TOLERANCE,
  typedDecimals,
  UNREADABLE,
  wrong,
  type Target,
} from '../labRun';

/**
 * How a lab screen marks a typed number (`LabRun` in the shared Practice parts). The rules
 * are Siggi's of 2026-12-23: a first verdict says what is wrong with the student's own
 * number and never prints the answer; an entry that cannot be read, or one rounded too far
 * to mark, is asked again and spends no try.
 */

/** 0,0194 g printed as 0,019: the worksheet's own sum, with one slip a student makes. */
const RAW = 0.019436;
const PRINTED = fixed(RAW, 3);
const SLIP = { value: 19.436, text: 'Rúmmálið var notað í mL.' };
const TARGET: Target = {
  raw: RAW,
  printed: PRINTED,
  accepts: share(RAW, PRINTED, 0.02),
  coarse: 'Skráðu massann með tveimur markverðum stöfum.',
  slips: [SLIP],
  general: 'Reiknaðu fyrst mólin og síðan massann.',
};

describe('printing', () => {
  it('prints a value with its decimals and a comma', () => {
    expect(fixed(0.019436, 3)).toEqual({ value: 0.019436, decimals: 3, text: '0,019' });
    expect(fixed(404.02, 2).text).toBe('404,02');
    expect(fixed(83.3, 0).text).toBe('83');
  });
});

describe('the comparisons', () => {
  it('near is a share of the target, and never true of what is no number', () => {
    expect(near(102, 100, 0.02)).toBe(true);
    expect(near(98, 100, 0.02)).toBe(true);
    expect(near(102.1, 100, 0.02)).toBe(false);
    expect(near(NaN, 100, 0.02)).toBe(false);
    expect(near(Infinity, 100, 0.02)).toBe(false);
    // A share of a negative target is still a width, not a negative one.
    expect(near(-101, -100, 0.02)).toBe(true);
  });

  it('same takes the printed value: half a last printed digit either side of the worked one', () => {
    // The printed 0,019 is 2,2 % under the worked 0,019436, outside a share of 2 %.
    expect(near(0.019, RAW, 0.02)).toBe(false);
    expect(same(0.019, PRINTED)).toBe(true);
    expect(same(0.0194, PRINTED)).toBe(true);
    // The band is as wide above the worked value as the printed value lies below it.
    expect(same(RAW + 0.0005, PRINTED)).toBe(true);
    expect(same(RAW - 0.0005, PRINTED)).toBe(true);
    expect(same(0.02, PRINTED)).toBe(false);
    expect(same(0.0189, PRINTED)).toBe(false);
    expect(same(NaN, PRINTED)).toBe(false);
  });

  it('shifted is the right digits with the comma one or two places off', () => {
    for (const factor of [10, 100, 0.1, 0.01]) {
      expect(shifted(RAW * factor, RAW, SLIP_TOLERANCE), String(factor)).toBe(true);
    }
    expect(shifted(RAW, RAW, SLIP_TOLERANCE)).toBe(false);
    expect(shifted(RAW * 1000, RAW, SLIP_TOLERANCE)).toBe(false);
    expect(shifted(RAW * 2, RAW, SLIP_TOLERANCE)).toBe(false);
  });

  it('reads the decimals of a plain number, with a comma or a full stop', () => {
    expect(typedDecimals('0,019')).toBe(3);
    expect(typedDecimals('0.02')).toBe(2);
    expect(typedDecimals('8')).toBe(0);
    expect(typedDecimals(' 12,50 ')).toBe(2);
    expect(typedDecimals('−0,5')).toBe(1);
    expect(typedDecimals('1,9 × 10⁻²')).toBeNull();
    expect(typedDecimals('abc')).toBeNull();
    expect(typedDecimals('')).toBeNull();
  });

  it('calls a right value coarse only when it is rounded further than the screen prints', () => {
    expect(coarse('0,02', 0.02, RAW, PRINTED)).toBe(true);
    // As many decimals as the screen prints: marked, not asked again.
    expect(coarse('0,019', 0.019, RAW, PRINTED)).toBe(false);
    expect(coarse('0,020', 0.02, RAW, PRINTED)).toBe(false);
    // Rounded further, but not from the right value.
    expect(coarse('0,03', 0.03, RAW, PRINTED)).toBe(false);
    // Rounded all the way to nothing says nothing.
    expect(coarse('0', 0, RAW, PRINTED)).toBe(false);
    expect(coarse('0,0', 0, RAW, PRINTED)).toBe(false);
  });
});

describe('the verdict on one typed number', () => {
  it('takes the worked value, the printed value and a figure more', () => {
    for (const entry of ['0,019', '0,0194', '0,01944', '0.0194', ' 0,0194 ']) {
      expect(judgeTarget(TARGET, entry), entry).toBe(RIGHT);
    }
  });

  it('asks again, with no try spent, for what it cannot read', () => {
    for (const entry of ['', '   ', 'abc', 'tíu', '--', '1,5,2', '1,9 × 10⁻²', '0,01-0,02']) {
      const verdict = judgeTarget(TARGET, entry);
      expect(verdict, entry).toEqual(ask(UNREADABLE));
      expect(verdict.ask, entry).toBe(true);
      expect(verdict.right, entry).toBe(false);
    }
  });

  it('reads a number with its unit after it as the number', () => {
    // The shared parser's rule since 2026-10-23: `4,64 g` is 4,64.
    expect(judgeTarget(TARGET, '0,0194 g')).toBe(RIGHT);
    expect(judgeTarget(TARGET, '19,4 g')).toEqual(wrong(SLIP.text));
  });

  it('asks again, with no try spent, for a right value rounded too far', () => {
    const verdict = judgeTarget(TARGET, '0,02');
    expect(verdict).toEqual(ask(TARGET.coarse));
    expect(verdict.ask).toBe(true);
  });

  it('names the slip a number is, and spends the try', () => {
    for (const entry of ['19,4', '19,436', '19,5']) {
      const verdict = judgeTarget(TARGET, entry);
      expect(verdict, entry).toEqual(wrong(SLIP.text));
      expect(verdict.ask, entry).toBeUndefined();
    }
  });

  it('says the comma is misplaced where the digits are right', () => {
    for (const entry of ['0,194', '1,94', '0,00194', '0,000194']) {
      expect(judgeTarget(TARGET, entry), entry).toEqual(wrong(COMMA));
    }
  });

  it('gives the general hint where it cannot say what went wrong', () => {
    for (const entry of ['0,05', '7', '0,03', '123']) {
      expect(judgeTarget(TARGET, entry), entry).toEqual(wrong(TARGET.general));
    }
  });

  it('never calls nothing, double, half or no number right', () => {
    for (const value of [0, RAW * 2, RAW / 2, -RAW, NaN, Infinity]) {
      expect(TARGET.accepts(value), String(value)).toBe(false);
    }
    for (const entry of ['0', '0,039', '0,0097', '-0,0194']) {
      expect(judgeTarget(TARGET, entry).right, entry).toBe(false);
    }
  });

  it('never prints the answer in a hint', () => {
    const entries = ['', 'abc', '0,02', '19,4', '0,194', '0,05', '0', '7'];
    for (const entry of entries) {
      const { hint } = judgeTarget(TARGET, entry);
      expect(hint, entry).not.toContain(PRINTED.text);
      expect(hint, entry).not.toContain('0,0194');
    }
  });
});

describe('the verdict on several typed numbers at once', () => {
  const miss = wrong('Þetta eru mólin.');
  const other = wrong('Annað.');
  const again = ask(UNREADABLE);

  it('is right only when every field is', () => {
    expect(judgeAll([RIGHT, RIGHT])).toBe(RIGHT);
    expect(judgeAll([])).toBe(RIGHT);
    expect(judgeAll([RIGHT, miss]).right).toBe(false);
  });

  it('takes the first field that is not right', () => {
    expect(judgeAll([RIGHT, miss, other])).toBe(miss);
    expect(judgeAll([other, miss])).toBe(other);
  });

  it('spends nothing where one field is asked again, wherever it stands', () => {
    expect(judgeAll([miss, again])).toBe(again);
    expect(judgeAll([again, miss])).toBe(again);
    expect(judgeAll([RIGHT, again, RIGHT])).toBe(again);
  });
});

describe('the reason under a choice', () => {
  const item = {
    options: [
      { id: 'a', text: 'A', correct: true },
      { id: 'b', text: 'B', correct: false, look: 'Skoðaðu B.' },
      { id: 'c', text: 'C', correct: false },
    ],
    look: 'Skoðaðu aftur.',
    answer: 'Svarið er A, því …',
  };

  it('gives a right pick the explanation', () => {
    expect(choiceReason(item, 'a', false)).toBe(item.answer);
  });

  it('gives a first wrong pick what to look at, its own line before the item’s', () => {
    expect(choiceReason(item, 'b', false)).toBe('Skoðaðu B.');
    expect(choiceReason(item, 'c', false)).toBe('Skoðaðu aftur.');
    expect(choiceReason(item, 'b', false)).not.toContain(item.answer);
  });

  it('gives the explanation once the answer is shown', () => {
    expect(choiceReason(item, 'b', true)).toBe(item.answer);
    expect(choiceReason(item, 'c', true)).toBe(item.answer);
  });

  it('says nothing where no option was picked, or the item has no line', () => {
    expect(choiceReason(item, '', false)).toBe('');
    expect(choiceReason(item, 'x', true)).toBe('');
    expect(choiceReason({ options: item.options, answer: item.answer }, 'c', false)).toBe('');
  });
});
