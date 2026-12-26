/**
 * Jafna og mynd: the items, their options and their sentences.
 *
 * Every wrong option is worked out from the slip it stands for, so these hold the data to what
 * the screen promises: an equation that balances, one right option, a first verdict that never
 * gives it, and a picture whose label describes it without naming the formula.
 */
import { describe, expect, it } from 'vitest';

import {
  JAFNA_MYND_ITEMS,
  TEACH,
  atomsOf,
  framesOf,
  optionsOf,
  pickedText,
  pictureLabel,
  questionOf,
  slipText,
  whyText,
  writtenAs,
  type Term,
} from '../data/jafna-mynd';
import { checkBalance } from '../utils/balanceChecker';

const plain = (text: string) => text.replace(/[{}]/g, '');
const equations = JAFNA_MYND_ITEMS.filter(({ kind }) => kind !== 'term');
const molecules = (terms: Term[]) => framesOf(terms.map(({ formula }) => ({ formula, count: 1 })));
const counts = (terms: Term[]) => terms.map(({ count }) => count);

describe('the items', () => {
  it('are two single substances, then six equations asked both ways by turns', () => {
    expect(JAFNA_MYND_ITEMS.map(({ kind }) => kind)).toEqual([
      'term',
      'term',
      'toPicture',
      'toEquation',
      'toPicture',
      'toEquation',
      'toPicture',
      'toEquation',
    ]);
    expect(new Set(JAFNA_MYND_ITEMS.map(({ id }) => id)).size).toBe(JAFNA_MYND_ITEMS.length);
  });

  it.each(equations)('$id is balanced in the smallest whole numbers', ({ sides }) => {
    const { isBalanced, isReduced } = checkBalance(
      molecules(sides.left),
      molecules(sides.right),
      counts(sides.left),
      counts(sides.right)
    );
    expect(isBalanced).toBe(true);
    expect(isReduced).toBe(true);
  });

  it('writes a coefficient of one as no number at all', () => {
    expect(equations.map(({ sides }) => writtenAs(sides))).toEqual([
      'N₂ + 3H₂ → 2NH₃',
      'H₂ + Cl₂ → 2HCl',
      '2CO + O₂ → 2CO₂',
      '2H₂O₂ → 2H₂O + O₂',
      'CH₄ + 2O₂ → CO₂ + 2H₂O',
      'C₂H₄ + 3O₂ → 2CO₂ + 2H₂O',
    ]);
  });
});

describe.each(JAFNA_MYND_ITEMS)('the options of $id', (item) => {
  const options = optionsOf(item);
  const wrong = options.filter(({ slip }) => slip !== null);

  it('are four, each written and drawn differently, one of them right', () => {
    expect(options).toHaveLength(4);
    expect(wrong).toHaveLength(3);
    expect(new Set(options.map(({ sides }) => writtenAs(sides))).size).toBe(4);
    expect(new Set(options.map(({ sides }) => pictureLabel(sides))).size).toBe(4);
    expect(options.find(({ slip }) => slip === null)!.sides).toEqual(item.sides);
  });

  it('draws one frame for each molecule, with the atoms the formula names', () => {
    const { left, right } = item.sides;
    const terms = [...left, ...right];
    const frames = framesOf(terms);
    expect(frames).toHaveLength(terms.reduce((sum, { count }) => sum + count, 0));
    const drawn = frames.reduce(
      (sum, { elements }) => sum + Object.values(elements).reduce((a, b) => a + b, 0),
      0
    );
    expect(drawn).toBe(atomsOf(terms).reduce((sum, { count }) => sum + count, 0));
  });

  it('describes a picture without its formula or a verdict', () => {
    for (const { sides } of options) {
      const label = pictureLabel(sides);
      expect(label).not.toMatch(/[₀-₉]|→|rétt|rangt|ekki/i);
    }
  });

  it('answers a wrong first try with what was picked, never with the answer', () => {
    const answers = [writtenAs(item.sides), pictureLabel(item.sides), plain(whyText(item))];
    for (const option of wrong) {
      const text = plain(slipText(item, option));
      for (const answer of answers) expect(text).not.toContain(answer);
      if (item.kind === 'toEquation') expect(text).toMatch(/á við þessa mynd:$/);
      else expect(text).toContain(`sýnir ${writtenAs(option.sides)}.`);
      // A slip with no sentence of its own would leave a gap where the reason stands.
      expect(text).not.toMatch(/^\s|\s$| {2}/);
      expect(text.match(/[^.:]+[.:]/g)!.length).toBeGreaterThan(1);
    }
  });
});

it('says what the pick was once the answer is out, in each kind of item', () => {
  for (const item of JAFNA_MYND_ITEMS) {
    for (const option of optionsOf(item).filter(({ slip }) => slip !== null)) {
      const text = plain(pickedText(item, option));
      expect(text).toContain(writtenAs(option.sides));
      expect(text.match(/[^.:]+[.:]/g)!.length).toBeGreaterThan(1);
      expect(text).not.toMatch(/mynd:$|^\s|\s$| {2}/);
    }
  }
});

describe('the wrong options', () => {
  // Worked out by hand from the misreading each is named for.
  it.each([
    ['vetni', ['H₆', '6H', '2H₃']],
    ['vatn', ['H₄O₂', '4H + 2O', 'H₄O']],
    ['ammoniak', ['N₂ + H₆ → N₂H₆', 'N₂ + H₂ → NH₃', 'N₂ + 4H₂ → 2NH₃ + H₂']],
    ['vetnisklorid', ['H₂ + Cl₂ → H₂Cl₂', '2H + 2Cl → 2HCl', 'H₂ + Cl₂ → HCl']],
  ])('of %s are the misreadings a student makes', (id, expected) => {
    const item = JAFNA_MYND_ITEMS.find((candidate) => candidate.id === id)!;
    const wrong = optionsOf(item).filter(({ slip }) => slip !== null);
    expect(wrong.map(({ sides }) => writtenAs(sides))).toEqual(expected);
  });
});

describe('the sentences', () => {
  it('ask about the substance by name, and about an equation without printing it', () => {
    expect(plain(questionOf(JAFNA_MYND_ITEMS[0]))).toBe('Hvaða mynd sýnir 3H₂?');
    for (const item of equations) expect(questionOf(item)).not.toContain('→');
  });

  it('explain the right one by the frames, or by the atoms on both sides', () => {
    expect(plain(whyText(JAFNA_MYND_ITEMS[1]))).toContain('2 rammar, hver með 2 H og 1 O.');
    expect(plain(whyText(equations[0]))).toContain('beggja megin: 2 N og 6 H.');
    for (const { sides } of equations) {
      const sorted = (terms: Term[]) =>
        atomsOf(terms).sort((a, b) => a.symbol.localeCompare(b.symbol));
      expect(sorted(sides.left)).toEqual(sorted(sides.right));
    }
  });

  it('teach on an example that is none of the items', () => {
    const asked = JAFNA_MYND_ITEMS.map(({ sides }) => writtenAs(sides));
    expect(asked).not.toContain(writtenAs(TEACH.example));
  });
});
