import { describe, expect, it } from 'vitest';

import { formatDecimal } from '@shared/utils';

import {
  BASE_ML,
  BOTTLES,
  DILUTION_PREDICTION,
  DILUTION_ROWS,
  FIRST_OF_TASK,
  ITEMS,
  REFERENCE,
  TEACHING,
  TIMES_LESS_H,
  TITRATION_PREDICTION,
  answerOf,
  gradeTyped,
  multiVerdict,
  type ChoiceItem,
  type GrunnurItem,
  type MultiItem,
  type TypedItem,
} from '../data/grunnur';
import {
  NEUTRAL_H,
  P_KW,
  concentrationFromP,
  otherIon,
  otherP,
  pOf,
  strongAcidH,
  strongAcidPH,
  strongBasePH,
  timesMoreH,
} from '../engine/grunnur';
import { matchSlip } from '../engine/slips';

/**
 * "Sýrur, basar og pH", the practice before Ka: the arithmetic, and the three
 * rules its data file promises. No number is typed twice, a first wrong try is
 * never told the answer, and the right option does not keep one place.
 */

const choices = ITEMS.filter((item): item is ChoiceItem => item.kind === 'choice');
const multis = ITEMS.filter((item): item is MultiItem => item.kind === 'multi');
const typed = ITEMS.filter((item): item is TypedItem => item.kind === 'typed');

/** Every sentence a student can read on the screen. */
function sentences(): string[] {
  const out: string[] = [
    DILUTION_PREDICTION.question,
    DILUTION_PREDICTION.explanation,
    ...DILUTION_PREDICTION.options.map((o) => o.label),
    TITRATION_PREDICTION.setup,
    TITRATION_PREDICTION.question,
    TITRATION_PREDICTION.explanation,
    ...TITRATION_PREDICTION.options.map((o) => o.label),
  ];
  for (const blocks of Object.values(TEACHING)) {
    for (const block of blocks) {
      if (block.kind === 'text') out.push(block.text);
      if (block.kind === 'list') out.push(...block.items);
      if (block.kind === 'equation') {
        out.push(...block.lines.filter((l): l is string => typeof l === 'string'));
      }
    }
  }
  for (const item of ITEMS) out.push(...firstTry(item), item.why, answerOf(item));
  return out;
}

/** What an item shows before its answer is out: the question and every first verdict. */
function firstTry(item: GrunnurItem): string[] {
  const out = [item.lead ?? '', item.equation ?? '', item.question];
  if (item.kind === 'choice') out.push(...item.options.flatMap((o) => [o.label, o.look ?? '']));
  if (item.kind === 'multi') {
    out.push(...item.options.map((o) => o.label), item.tooFew, item.tooMany, item.mixed);
  }
  if (item.kind === 'typed') {
    out.push(item.label, item.answerHint, item.method, ...item.slips.map((s) => s.text));
  }
  return out.filter(Boolean);
}

describe('the arithmetic before Ka', () => {
  it('reads water as neutral at pH 7,00 and pH + pOH as 14,00', () => {
    expect(P_KW).toBeCloseTo(14, 10);
    expect(pOf(NEUTRAL_H)).toBeCloseTo(7, 10);
    expect(otherIon(NEUTRAL_H)).toBeCloseTo(NEUTRAL_H, 20);
  });

  it('goes from one ion to the other and back', () => {
    expect(otherIon(2.0e-3)).toBeCloseTo(5.0e-12, 20);
    expect(otherIon(otherIon(2.5e-6))).toBeCloseTo(2.5e-6, 15);
    expect(otherP(otherP(3.52))).toBeCloseTo(3.52, 10);
  });

  it('goes from a concentration to pH and back', () => {
    expect(pOf(3.0e-4)).toBeCloseTo(3.5229, 4);
    expect(concentrationFromP(2.4)).toBeCloseTo(3.981e-3, 6);
    expect(concentrationFromP(pOf(4.2e-5))).toBeCloseTo(4.2e-5, 12);
  });

  it('gives a strong acid its own strength and a strong base the rest of 14', () => {
    expect(strongAcidPH(0.01)).toBeCloseTo(2, 10);
    expect(strongBasePH(0.0125)).toBeCloseTo(12.0969, 4);
    expect(timesMoreH(3, 5)).toBeCloseTo(100, 8);
  });

  it('counts water where the acid is thin, and never crosses 7', () => {
    // At a lab's strength water's share cannot be seen.
    expect(strongAcidH(0.01)).toBeCloseTo(0.01, 10);
    // No acid at all is pure water.
    expect(pOf(strongAcidH(0))).toBeCloseTo(7, 10);
    for (const c of [1e-6, 1e-7, 1e-8, 1e-9, 1e-12]) {
      expect(pOf(strongAcidH(c))).toBeLessThan(7);
    }
    expect(() => pOf(0)).toThrow();
    expect(() => otherIon(-1)).toThrow();
  });
});

describe('the two predictions', () => {
  it('thins the acid from pH 4,00 towards 7,00', () => {
    expect(DILUTION_ROWS.map((row) => formatDecimal(row.pH, 2))).toEqual([
      '4,00',
      '5,00',
      '6,00',
      '6,79',
      '6,98',
      '7,00',
    ]);
    for (const row of DILUTION_ROWS) expect(row.pH).toBeLessThan(7);
  });

  it('says of the first two dilutions what the table shows of them', () => {
    const rises = DILUTION_ROWS.slice(1).map((row, i) => row.pH - DILUTION_ROWS[i].pH);
    expect(DILUTION_PREDICTION.explanation).toContain('Fyrstu tvær þynningarnar');
    expect(rises[0]).toBeCloseTo(1, 2);
    expect(rises[1]).toBeCloseTo(1, 1);
    expect(rises[2]).toBeLessThan(0.9);
    // Every later one is smaller than the one before it.
    for (let i = 1; i < rises.length; i += 1) expect(rises[i]).toBeLessThan(rises[i - 1]);
  });

  it('needs the same base for the strong acid and the weak one', () => {
    expect(BASE_ML).toBeCloseTo(25, 10);
    const [strong, weak] = TITRATION_PREDICTION.rows;
    expect(strong.base).toBe(weak.base);
    expect(strong.moles).toBe(weak.moles);
    expect(strong.pH).toBe('1,00');
    expect(weak.pH).toBe('2,87');
    expect(TIMES_LESS_H).toBeGreaterThan(70);
    expect(TIMES_LESS_H).toBeLessThan(80);
    expect(TITRATION_PREDICTION.setup).toContain(`${formatDecimal(TIMES_LESS_H, 0)} sinnum`);
  });

  it('names an outcome that is one of its options, at two different places', () => {
    const places = [DILUTION_PREDICTION, TITRATION_PREDICTION].map((p) =>
      p.options.findIndex((o) => o.id === p.outcome)
    );
    expect(places.every((place) => place >= 0)).toBe(true);
    expect(new Set(places).size).toBe(2);
  });
});

describe('the seventeen items', () => {
  it('run in the order of the chapter, each with an id of its own', () => {
    expect(ITEMS).toHaveLength(17);
    expect(ITEMS.map((item) => item.task)).toEqual([
      1, 1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 4,
    ]);
    expect(new Set(ITEMS.map((item) => item.id)).size).toBe(ITEMS.length);
    expect(FIRST_OF_TASK).toEqual({ 1: 0, 2: 5, 3: 8, 4: 13 });
  });

  it('have a reason, and an answer that ends its sentence', () => {
    for (const item of ITEMS) {
      expect(item.why.length, item.id).toBeGreaterThan(20);
      expect(answerOf(item), item.id).toMatch(/[.!?]$/);
    }
  });

  it('have more than two options on every choice, so a second try is worth having', () => {
    for (const item of choices) expect(item.options.length, item.id).toBeGreaterThan(2);
  });

  it('ask a wrong option about itself and leave the right one alone', () => {
    for (const item of choices) {
      const right = item.options.find((o) => o.id === item.right);
      expect(right, item.id).toBeDefined();
      expect(right!.look, item.id).toBeUndefined();
      for (const option of item.options) {
        if (option.id === item.right) continue;
        expect(option.look, `${item.id}/${option.id}`).toBeTruthy();
        // The question about a wrong pick does not hold the right option.
        expect(option.look!.toLowerCase(), `${item.id}/${option.id}`).not.toContain(
          right!.label.toLowerCase()
        );
      }
    }
  });

  it('do not keep the right option in one place', () => {
    const places = choices.map((item) => item.options.findIndex((o) => o.id === item.right));
    const counts = new Map<number, number>();
    for (const place of places) counts.set(place, (counts.get(place) ?? 0) + 1);
    expect(counts.size).toBeGreaterThanOrEqual(3);
    for (const count of counts.values()) expect(count).toBeLessThanOrEqual(choices.length / 2);
    // Nor in a place a student could count on from one item to the next.
    for (let i = 2; i < places.length; i += 1) {
      expect(places[i] === places[i - 1] && places[i] === places[i - 2], `item ${i}`).toBe(false);
    }
  });

  it('tell a set of marks which way it is off, and never which marks', () => {
    for (const item of multis) {
      const ids = item.options.map((o) => o.id);
      for (const id of item.right) expect(ids, item.id).toContain(id);
      expect(item.right.length, item.id).toBeGreaterThan(1);
      expect(item.right.length, item.id).toBeLessThan(item.options.length);
      const wrong = ids.filter((id) => !item.right.includes(id));

      expect(multiVerdict(item, new Set(item.right))).toBeNull();
      expect(multiVerdict(item, new Set(item.right.slice(1)))).toBe(item.tooFew);
      expect(multiVerdict(item, new Set([...item.right, wrong[0]]))).toBe(item.tooMany);
      expect(multiVerdict(item, new Set([...item.right.slice(1), wrong[0]]))).toBe(item.mixed);
      expect(multiVerdict(item, new Set())).toBe(item.tooFew);

      for (const said of [item.tooFew, item.tooMany, item.mixed]) {
        for (const option of item.options) expect(said, item.id).not.toContain(option.label);
      }
    }
  });
});

describe('the typed items', () => {
  it('accept their own answer, also as it is printed', () => {
    for (const item of typed) {
      expect(gradeTyped(item, item.answer), item.id).toBe(true);
      const printed = item.scientific
        ? Number(item.answer.toPrecision(2))
        : Number(item.answer.toFixed(2));
      expect(gradeTyped(item, printed), item.id).toBe(true);
    }
  });

  it('reject nothing, double, half, a minus sign and what is no number', () => {
    for (const item of typed) {
      for (const value of [0, item.answer * 2, item.answer / 2, -item.answer, NaN, Infinity]) {
        expect(gradeTyped(item, value), `${item.id}: ${value}`).toBe(false);
      }
    }
  });

  it('know each slip as that slip, and never as the answer', () => {
    for (const item of typed) {
      for (const slip of item.slips) {
        expect(Number.isFinite(slip.value), `${item.id}: ${slip.text}`).toBe(true);
        expect(gradeTyped(item, slip.value), `${item.id}: ${slip.text}`).toBe(false);
        expect(matchSlip(slip.value, item.slips), `${item.id}: ${slip.text}`).toBe(slip);
      }
      // The answer itself is no slip.
      expect(matchSlip(item.answer, item.slips), item.id).toBeNull();
    }
  });

  it('print the numbers the engine gives', () => {
    const byId = Object.fromEntries(typed.map((item) => [item.id, item]));
    expect(byId['oh-ur-h'].answerText).toBe('5,0 × 10⁻¹² M');
    expect(byId['ph-ur-h'].answerText).toBe('3,52');
    expect(byId['h-ur-ph'].answerText).toBe('4,0 × 10⁻³ M');
    expect(byId['oh-ur-ph'].answerText).toBe('1 × 10⁻⁸ M');
    expect(byId['ph-saltsyru'].answerText).toBe('2,00');
    expect(byId['ph-koh'].answerText).toBe('12,10');
  });
});

describe('what a first wrong try is told', () => {
  it('never holds the answer of its item', () => {
    for (const item of typed) {
      const number = item.answerText.replace(/ M$/, '');
      for (const said of [item.method, ...item.slips.map((s) => s.text)]) {
        expect(said, item.id).not.toContain(number);
      }
    }
    for (const item of choices) {
      const right = item.options.find((o) => o.id === item.right)!.label;
      for (const option of item.options) {
        if (option.look) expect(option.look, item.id).not.toContain(right);
      }
    }
  });
});

describe('the four solutions of the last choice of marks', () => {
  it('give a strong acid the pH of its strength and a weak one more', () => {
    for (const b of BOTTLES) {
      const full = -Math.log10(b.concentration);
      if (b.strong) expect(b.pH, b.id).toBeCloseTo(full, 10);
      else expect(b.pH, b.id).toBeGreaterThan(full + 1);
    }
  });

  it('hold a weak acid that is more acidic than a strong one, as the reason says', () => {
    const thinStrong = BOTTLES.find((b) => b.id === 'saltsyra-thunn')!;
    const strongWeak = BOTTLES.find((b) => b.id === 'ediksyra-megn')!;
    expect(strongWeak.pH).toBeLessThan(thinStrong.pH);
    // And each mark can be told from the numbers on the option alone.
    expect(BOTTLES.filter((b) => b.strong)).toHaveLength(2);
  });
});

describe('the words', () => {
  it('write H⁺, never the hydronium ion', () => {
    for (const said of sentences()) expect(said).not.toMatch(/H₃O/);
  });

  it("name the worksheet's word for a samoka basi once", () => {
    const hits = sentences().filter((said) => said.includes('tilsvarandi'));
    expect(hits).toHaveLength(1);
  });

  it('keep samoka undeclined', () => {
    for (const said of sentences()) expect(said).not.toMatch(/samok[iuö]/i);
  });

  it('print every decimal with a comma', () => {
    for (const said of sentences()) expect(said, said).not.toMatch(/\d\.\d/);
  });

  it('show the scale on the page that teaches it, and the formulas above the items', () => {
    expect(TEACHING[3].some((block) => block.kind === 'scale')).toBe(true);
    expect(TEACHING[1].some((block) => block.kind === 'scale')).toBe(false);
    expect(REFERENCE[1]).toHaveLength(0);
    expect(REFERENCE[2]).toHaveLength(1);
    expect(REFERENCE[3]).toHaveLength(4);
    expect(REFERENCE[4]).toBe(REFERENCE[3]);
  });
});
