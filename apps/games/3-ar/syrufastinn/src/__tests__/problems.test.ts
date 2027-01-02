import { describe, it, expect } from 'vitest';

import { APPENDIX_D2_BASES } from '@shared/data/appendix-d';

import { proseText } from '../components/Prose';
import { ANSWERABLE_PAIRS, WEAK_ACIDS } from '../data/acids';
import {
  APPLY_PROBLEMS,
  PRACTICE_PROBLEMS,
  RULE_BREAKING_PROBLEMS,
  APPLY_RULE_BREAKERS,
  EXPLORABLE_ACIDS,
  exploreSeries,
  gradeApply,
} from '../data/problems';
import { percentDissociation, referencePH } from '../engine/grade';
import { KW, kaFromMeasuredPH, solveWeakAcid, solveWeakBase } from '../engine/ka';

/** The pH a question states, as the student reads it. */
const statedPH = (p: { question: string }) =>
  Number(/pH = (\d+,\d+)/.exec(p.question)![1].replace(',', '.'));

describe('the practice set', () => {
  it('is entirely inside the 5 % rule', () => {
    // Part 2 teaches the method. Meeting the exception while still learning the
    // method teaches neither.
    expect(PRACTICE_PROBLEMS.length).toBeGreaterThan(0);
    for (const p of PRACTICE_PROBLEMS) {
      expect(p.approximationValid, p.id).toBe(true);
      expect(p.percentDissociated, p.id).toBeLessThan(5);
    }
  });

  it('spans the range rather than clustering at the comfortable end', () => {
    const pcts = PRACTICE_PROBLEMS.map((p) => p.percentDissociated);
    expect(Math.max(...pcts) - Math.min(...pcts)).toBeGreaterThan(1);
  });

  it('poses one problem per acid, every acid with a pair inside the rule', () => {
    // Decision 106 (b), 2026-10-23. "Five evenly spaced" through the sorted pool
    // gave three ediksýra problems out of five.
    const acids = PRACTICE_PROBLEMS.map((p) => p.acid.id);
    expect(new Set(acids).size, acids.join(', ')).toBe(acids.length);
    const eligible = new Set(
      ANSWERABLE_PAIRS.filter(
        ({ acid, concentration }) => percentDissociation(acid.ka, concentration) < 5
      ).map(({ acid }) => acid.id)
    );
    expect([...acids].sort()).toEqual([...eligible].sort());
  });

  it('runs from the most comfortable margin to the tightest pair in the pool', () => {
    // Decision 106 (a). The comment promised the last problem would be nearly at
    // the line; it was at 2,65 %. Now it is the tightest valid pair, maurasýra at
    // 0,100 M (4,15 %). Ka/C decides α, so two other pairs share that ratio and
    // tie it: compared to a relative 1e-9, not exactly.
    const pcts = PRACTICE_PROBLEMS.map((p) => p.percentDissociated);
    expect([...pcts].sort((a, b) => a - b)).toEqual(pcts);
    const last = PRACTICE_PROBLEMS[PRACTICE_PROBLEMS.length - 1];
    expect(last.acid.id).toBe('maurasyra');
    expect(last.concentration).toBe(0.1);
    const tightest = Math.max(
      ...ANSWERABLE_PAIRS.map(({ acid, concentration }) =>
        percentDissociation(acid.ka, concentration)
      ).filter((pct) => pct < 5)
    );
    expect(Math.abs(last.percentDissociated - tightest) / tightest).toBeLessThan(1e-9);
    expect(last.percentDissociated).toBeGreaterThan(4);
  });

  it('quotes the pH the engine quotes, for every problem', () => {
    for (const p of PRACTICE_PROBLEMS) {
      expect(p.answer, p.id).toBeCloseTo(referencePH(p.acid.ka, p.concentration), 10);
    }
  });
});

describe('the apply set', () => {
  it('includes pairs where the 5 % rule fails', () => {
    // A rule that never fires is a rule nobody believes. These are drawn from
    // the pool, not contrived.
    expect(RULE_BREAKING_PROBLEMS.length).toBeGreaterThan(0);
    expect(APPLY_PROBLEMS.some((p) => !p.approximationValid)).toBe(true);
  });

  it('poses one rule-breaking pair per acid, and no more', () => {
    // Siggi's ruling, 2026-09-22. Every acid that breaks the rule anywhere in
    // the pool appears exactly once, so the three still fail by visibly
    // different margins, and the phase is no longer one template twelve times.
    const breakers = APPLY_PROBLEMS.filter((p) => p.id.startsWith('apply-break-'));
    const acids = breakers.map((p) => p.acid!.id);
    expect(new Set(acids).size, acids.join(', ')).toBe(acids.length);
    expect([...new Set(RULE_BREAKING_PROBLEMS.map((p) => p.acid.id))].sort()).toEqual(
      [...acids].sort()
    );
    expect(breakers.length).toBeGreaterThanOrEqual(3);
  });

  it('keeps the most dilute pair of each acid', () => {
    for (const p of APPLY_RULE_BREAKERS) {
      const same = RULE_BREAKING_PROBLEMS.filter((q) => q.acid.id === p.acid.id);
      const widest = Math.max(...same.map((q) => q.percentDissociated));
      expect(p.percentDissociated, p.id).toBe(widest);
    }
  });

  it('marks the approximation wrong on every rule-breaking problem it poses', () => {
    // The reason for "most dilute". Near 5 % the √(Ka·C) answer sits within
    // PH_TOLERANCE of the exact one, so a student who skipped the check would
    // be graded correct and the misconception text would accuse a right answer.
    // Rounded to two decimals, as the answer hint asks, and nudged both ways.
    for (const p of APPLY_PROBLEMS.filter((q) => !q.approximationValid)) {
      const approx = solveWeakAcid(p.acid!.ka, p.concentration).pHApprox;
      for (const typed of [approx, Math.round(approx * 100) / 100]) {
        expect(gradeApply(p, typed), `${p.id} accepts ${typed}`).toBe(false);
      }
    }
  });

  it('asks each kind at least once', () => {
    const kinds = new Set(APPLY_PROBLEMS.map((p) => p.kind));
    expect([...kinds].sort()).toEqual(['basePH', 'ka', 'kb', 'klofnun', 'pH', 'pKa', 'saltPH']);
  });

  it('accepts its own stated answer', () => {
    for (const p of APPLY_PROBLEMS) {
      expect(gradeApply(p, p.answer), p.id).toBe(true);
    }
  });

  it('asks Ka from the pH it actually states, not from the table', () => {
    // The defect this test exists for. A pH to two decimals implies a Ka a little off
    // the acid's table value: 2,87 for 0,100 M ediksýra gave 1,84 × 10⁻⁵ against 1,8 × 10⁻⁵,
    // 2,5 % apart. Storing the tidy table value and grading at 1 % would mark a correct
    // calculation wrong.
    const p = APPLY_PROBLEMS.find((q) => q.id === 'apply-ka')!;
    const implied = kaFromMeasuredPH(statedPH(p), p.concentration);
    expect(p.answer).toBeCloseTo(implied, 12);
    expect(gradeApply(p, implied)).toBe(true);
    // And the table value must still pass, since the student may quote either.
    expect(gradeApply(p, p.acid!.ka)).toBe(true);
    // What the student has on paper, x to the three figures it is printed with, passes too.
    const x = Number((10 ** -statedPH(p)).toPrecision(3));
    expect(gradeApply(p, (x * x) / (p.concentration - x))).toBe(true);
  });

  it('grades a back-calculated Ka loosely enough for the pH it was given', () => {
    // pH to two decimals carries ±0,005, and Ka ∝ [H⁺]², so 2·ln10·0,005 = 2,3 %
    // of spread exists before the student rounds anything. The tolerance has to
    // clear that.
    const p = APPLY_PROBLEMS.find((q) => q.id === 'apply-ka')!;
    expect(p.grading.tolerance).toBeGreaterThan(2 * Math.LN10 * 0.005);
    expect(gradeApply(p, kaFromMeasuredPH(statedPH(p) + 0.005, p.concentration))).toBe(true);
    expect(gradeApply(p, kaFromMeasuredPH(statedPH(p) - 0.005, p.concentration))).toBe(true);
  });

  it('never lets a tolerance admit a trivially wrong answer', () => {
    // B13, generalised. An absolute tolerance on an answer of 0,0011 % accepts a
    // bare 0; a relative one does not. This asserts the property directly rather
    // than trusting the choice of mode.
    for (const p of APPLY_PROBLEMS) {
      expect(gradeApply(p, 0), `${p.id} accepts 0`).toBe(false);
      expect(gradeApply(p, p.answer * 2), `${p.id} accepts double`).toBe(false);
      expect(gradeApply(p, p.answer / 2), `${p.id} accepts half`).toBe(false);
      expect(gradeApply(p, Number.NaN), `${p.id} accepts NaN`).toBe(false);
    }
  });

  it('does not ask the klofnunarhlutfall of a solution an earlier explanation solved', () => {
    // apply-ka's explanation once printed [H⁺] = 1,3 × 10⁻³ M for 0,100 M ediksýra; when
    // apply-klofnun asked about that same solution its answer was 1,3 % by reading.
    const klofnun = APPLY_PROBLEMS.findIndex((q) => q.id === 'apply-klofnun');
    const p = APPLY_PROBLEMS[klofnun];
    for (const earlier of APPLY_PROBLEMS.slice(0, klofnun)) {
      const same = earlier.acid?.id === p.acid?.id && earlier.concentration === p.concentration;
      expect(same, `${earlier.id} explains the solution apply-klofnun asks about`).toBe(false);
    }
  });

  it('divides the x it prints when it states the klofnunarhlutfall', () => {
    // Decision 105 (a). The sentence printed 1,3 × 10⁻³ M for x and then the
    // exact root's 1,33 %, where x / C gives 1,34 %. It is the student's own check,
    // so it divides the approximate x; the graded answer stays the exact α.
    const p = APPLY_PROBLEMS.find((q) => q.id === 'apply-klofnun')!;
    const x = solveWeakAcid(p.acid!.ka, p.concentration).hApprox;
    // Two figures since 2027-01-02, as Ka has (Siggi's ruling).
    const shown = ((x / p.concentration) * 100).toPrecision(2).replace('.', ',');
    expect(proseText(p.explanation)).toContain(`x / C = ${shown} %`);
    expect(p.answer).toBeCloseTo(percentDissociation(p.acid!.ka, p.concentration), 12);
    expect(gradeApply(p, Number(shown.replace(',', '.')))).toBe(true);
  });

  it('names the skipped check on every rule-breaking problem', () => {
    // These are the ones whose wrong answer is diagnosable: a student who
    // substituted √(Ka·C) lands on a specific number, and a verdict on that
    // number can say so. It is the first mistake each of them lists.
    for (const p of APPLY_PROBLEMS.filter((q) => !q.approximationValid)) {
      const s = solveWeakAcid(p.acid!.ka, p.concentration);
      expect(p.slips[0].value, p.id).toBeCloseTo(s.pHApprox, 12);
      expect(p.slips[0].text, p.id).toMatch(/nálgunin/);
    }
  });

  it('writes every number with the Icelandic decimal comma', () => {
    // The repo-wide B9/B10 pass. A worked example printing 2.53 teaches a format
    // the graders reject.
    for (const p of APPLY_PROBLEMS) {
      const text = [p.question, p.explanation, p.method, ...p.slips.map((s) => s.text)].join(' ');
      const withDot = text.match(/\d+\.\d+/g);
      expect(withDot, `${p.id}: ${withDot?.join(', ')}`).toBeNull();
    }
  });

  it('never puts a nominative after a preposition that governs a case', () => {
    // `lausn af própansýra` is not Icelandic — `af` takes the dative, and
    // `samoka basa` takes the genitive. Every question is built from a template,
    // so one careless interpolation puts the wrong case in front of every
    // student. Checked against the pool rather than against a fixed list, so a
    // new acid is covered the day it is added.
    for (const p of APPLY_PROBLEMS) {
      for (const acid of WEAK_ACIDS) {
        const nom = acid.name.toLowerCase();
        expect(p.question, `${p.id} says "af ${nom}"`).not.toContain(`af ${nom} `);
        expect(p.question, `${p.id} says "af ${nom}"`).not.toContain(`af ${nom},`);
        expect(p.question, `${p.id} says "basa ${nom}"`).not.toContain(`basa ${nom}`);
      }
    }
  });

  it('uses the dative of the acid it names, for every rule-breaking pair', () => {
    // The generated half of part 3: one template, every acid over 5 %. HNO₂ and HF
    // decline differently from each other, so this catches a regression the four
    // hand-written problems above would not.
    for (const p of APPLY_PROBLEMS.filter((x) => x.id.startsWith('apply-break-'))) {
      expect(p.question, p.id).toContain(`lausn af ${p.acid!.nameDative} `);
    }
  });

  it('writes a caret only as the mark for a raised exponent', () => {
    // `Prose` raises `^{…}` and takes the caret away; any other caret would reach the student.
    for (const p of APPLY_PROBLEMS) {
      const text = [p.question, p.explanation, p.method, ...p.slips.map((s) => s.text)].join(' ');
      expect(text.replace(/\^\{[^}]*\}/g, ''), p.id).not.toContain('^');
      expect(proseText(text), p.id).not.toMatch(/[{}]/);
    }
  });

  it('poses no solution twice, and not the one part 1 works through', () => {
    // Part 3 asked Ka of 0,100 M ediksýra, which Kanna measures and part 1 solves, and its pH
    // of the acid part 2 had just had at the same concentration.
    const key = (id: string, c: number) => `${id} ${c}`;
    const practice = PRACTICE_PROBLEMS.map((p) => key(p.acid.id, p.concentration));
    const applied = APPLY_PROBLEMS.filter(
      (p) => p.acid && (p.kind === 'pH' || p.kind === 'ka' || p.kind === 'klofnun')
    ).map((p) => key(p.acid!.id, p.concentration));
    const all = [...practice, ...applied];
    expect(new Set(all).size, all.join(', ')).toBe(all.length);
    expect(all).not.toContain(key('ediksyra', 0.1));
  });
});

describe('the explore series', () => {
  it('offers acids with enough concentrations to show Ka staying put', () => {
    expect(EXPLORABLE_ACIDS.length).toBeGreaterThan(0);
    for (const acid of EXPLORABLE_ACIDS) {
      expect(exploreSeries(acid).length, acid.name).toBeGreaterThanOrEqual(3);
    }
  });

  it('varies pH across the series while Ka does not — the whole discovery', () => {
    for (const acid of EXPLORABLE_ACIDS) {
      const series = exploreSeries(acid);
      const phs = series.map((p) => p.answer);
      expect(new Set(phs.map((v) => v.toFixed(2))).size, acid.name).toBeGreaterThan(1);

      for (const p of series) {
        const { hExact } = solveWeakAcid(acid.ka, p.concentration);
        const recovered = kaFromMeasuredPH(-Math.log10(hExact), p.concentration);
        expect(recovered, `${acid.name} @ ${p.concentration} M`).toBeCloseTo(acid.ka, 12);
      }
    }
  });

  it('sorts the series from concentrated to dilute', () => {
    for (const acid of EXPLORABLE_ACIDS) {
      const cs = exploreSeries(acid).map((p) => p.concentration);
      expect([...cs].sort((a, b) => b - a)).toEqual(cs);
    }
  });
});

describe('pKa', () => {
  it('is defined and asked once, graded on −log Ka', async () => {
    const { APPLY_PROBLEMS: problems, gradeApply: grade } = await import('../data/problems');
    const p = problems.find((q) => q.kind === 'pKa')!;
    expect(p.answer).toBeCloseTo(-Math.log10(p.acid!.ka), 12);
    expect(p.answer).toBeCloseTo(3.74, 2);
    expect(grade(p, 3.74)).toBe(true);
    expect(grade(p, -3.74)).toBe(false);
  });
});

describe('weak base and salt', () => {
  const base = APPLY_PROBLEMS.find((q) => q.id === 'apply-base')!;
  const salt = APPLY_PROBLEMS.find((q) => q.id === 'apply-salt')!;
  it('computes both answers from the engine and Appendix D.2', () => {
    const kb = APPENDIX_D2_BASES.ammonia.kb;
    expect(base.answer).toBeCloseTo(solveWeakBase(kb, base.concentration).pHApprox, 12);
    expect(salt.answer).toBeCloseTo(solveWeakAcid(KW / kb, salt.concentration).pHApprox, 12);
  });

  it('puts the base above 7 and the salt of a weak base below it', () => {
    expect(base.answer).toBeGreaterThan(7);
    expect(salt.answer).toBeLessThan(7);
    expect(gradeApply(salt, 7)).toBe(false);
  });

  it('names only mistakes whose number is graded wrong', () => {
    for (const p of [base, salt]) {
      expect(p.slips.length, p.id).toBeGreaterThan(0);
      for (const s of p.slips) expect(gradeApply(p, s.value), `${p.id}: ${s.value}`).toBe(false);
    }
    // The base read as pOH; the salt with Kb for Ka, read as a base, and as neutral.
    expect(base.slips[0].value).toBeCloseTo(14 - base.answer, 12);
    expect(salt.slips.map((s) => s.value)).toContain(7);
    expect(salt.slips).toHaveLength(3);
  });

  it('accepts the answer rounded to two decimals', () => {
    for (const p of [base, salt]) {
      expect(gradeApply(p, Math.round(p.answer * 100) / 100), p.id).toBe(true);
    }
  });
});
