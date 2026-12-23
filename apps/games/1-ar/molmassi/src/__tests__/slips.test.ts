import { describe, expect, it } from 'vitest';

import { formatDecimal, formatScientific } from '@shared/utils';

import { getTolerance } from '../components/Level1';
import {
  CONVERSION_METHOD,
  answerLabel as answerLabel2,
  generateProblem,
  type ConvType,
} from '../components/Level2';
import {
  DESCRIPTORS,
  MULTI_STEP_METHOD,
  answerLabel as answerLabel3,
  buildProblem,
} from '../components/Level3';
import { atomWord } from '../data/atomWords';
import { COMPOUNDS, type Compound } from '../data/compounds';
import { ELEMENTS } from '../data/elements';
import {
  FULL_READING,
  MOLAR_MASS_METHOD,
  POWER_OF_TEN_SLIP,
  RELATIVE_TOLERANCE,
  conversionSlip,
  diagnoseMistake,
  molarMassSlip,
  readFormula,
} from '../utils/slips';

/**
 * What a first wrong answer is told (`docs/game-ux-standard.md`): the mistake
 * its number makes, or the method. Never the answer.
 *
 * The slips are worked out from the answer given, so each is held three ways:
 * the number the mistake makes is told that mistake, the sentence is true of
 * that number, and no sentence prints the answer.
 */

const byFormula = (formula: string) => COMPOUNDS.find((c) => c.formula === formula)!;
const massOf = (symbol: string) => ELEMENTS.find((e) => e.symbol === symbol)!.atomicMass;
const tolerance = (c: Compound) => getTolerance(c.difficulty);

const ALL_TYPES: ConvType[] = [
  'mass_to_moles',
  'moles_to_mass',
  'moles_to_particles',
  'particles_to_moles',
  'moles_to_element_atoms',
  'moles_to_gas_volume',
  'gas_volume_to_moles',
];

/** Every way a number might be printed: no reason may hold any of them. */
function printed(value: number): string[] {
  const forms = new Set<string>();
  for (let places = 0; places <= 3; places++) forms.add(formatDecimal(value, places));
  for (let figures = 2; figures <= 4; figures++) {
    forms.add(formatDecimal(Number(value.toPrecision(figures))));
    forms.add(formatScientific(value, figures));
  }
  // A one- or two-character form (`2`, `12`) is in half the sentences of any
  // language by chance; the longer forms are what would give an answer away.
  return [...forms].filter((form) => form.length >= 3);
}

function expectNoAnswer(reason: string, answer: number, where: string) {
  for (const form of printed(answer)) {
    expect(reason, `${where} prints ${form}`).not.toContain(form);
  }
}

describe('reading a formula as it is written', () => {
  it.each(COMPOUNDS.map((c) => [c.formula, c] as const))(
    '%s — the full reading is the molar mass',
    (_formula, compound) => {
      expect(readFormula(compound.formula, FULL_READING)).toBeCloseTo(compound.molarMass, 6);
    }
  );

  it('reads a bracket, a hydrate and a two-letter symbol', () => {
    const O = massOf('O');
    const H = massOf('H');
    // Ca₃(PO₄)₂ with the bracket's number left out: three Ca, one P, four O.
    expect(readFormula('Ca₃(PO₄)₂', { subscripts: true, groups: false, water: 'all' })).toBeCloseTo(
      3 * massOf('Ca') + massOf('P') + 4 * O,
      6
    );
    // CuSO₄·5H₂O with no water, and with one molecule of it.
    const dry = massOf('Cu') + massOf('S') + 4 * O;
    expect(
      readFormula('CuSO₄·5H₂O', { subscripts: true, groups: true, water: 'none' })
    ).toBeCloseTo(dry, 6);
    expect(readFormula('CuSO₄·5H₂O', { subscripts: true, groups: true, water: 'one' })).toBeCloseTo(
      dry + 2 * H + O,
      6
    );
    // Every symbol once: C, H, C, O, O, H.
    expect(readFormula('CH₃COOH', { subscripts: false, groups: false, water: 'one' })).toBeCloseTo(
      2 * massOf('C') + 2 * H + 2 * O,
      6
    );
  });

  it('refuses a formula it cannot read rather than guess', () => {
    expect(() => readFormula('H₂O!', FULL_READING)).toThrow();
    expect(() => readFormula('Ca(OH₂', FULL_READING)).toThrow();
    expect(() => readFormula('Xx₂', FULL_READING)).toThrow();
  });
});

describe('Stig 1: what a wrong molar mass is told', () => {
  it('names the crystal water left out, or counted once', () => {
    for (const compound of COMPOUNDS.filter((c) => c.formula.includes('·'))) {
      const none = readFormula(compound.formula, { ...FULL_READING, water: 'none' });
      const one = readFormula(compound.formula, { ...FULL_READING, water: 'one' });
      expect(molarMassSlip(compound, none, tolerance(compound)), compound.formula).toContain(
        'sleppt kristalvatninu'
      );
      expect(molarMassSlip(compound, one, tolerance(compound)), compound.formula).toContain(
        'talið kristalvatnið einu sinni'
      );
    }
  });

  it('names the number after a bracket left out', () => {
    const bracketed = COMPOUNDS.filter((c) => c.formula.includes('('));
    expect(bracketed.length).toBeGreaterThan(0);
    for (const compound of bracketed) {
      const value = readFormula(compound.formula, { ...FULL_READING, groups: false });
      expect(molarMassSlip(compound, value, tolerance(compound)), compound.formula).toContain(
        'tölunni á eftir sviganum'
      );
    }
  });

  it('names the subscripts left out, and atomic numbers used for masses', () => {
    const glucose = byFormula('C₆H₁₂O₆');
    const flat = massOf('C') + massOf('H') + massOf('O');
    expect(molarMassSlip(glucose, flat, tolerance(glucose))).toContain(
      'án þess að margfalda með fjölda atóma'
    );
    // 6 × 6 + 12 × 1 + 6 × 8
    expect(molarMassSlip(glucose, 96, tolerance(glucose))).toContain('sætistölur');
  });

  it('names one atom too many or too few with the compound word', () => {
    const acid = byFormula('H₂SO₄');
    expect(molarMassSlip(acid, acid.molarMass + massOf('O'), tolerance(acid))).toBe(
      `Þú virðist hafa talið einu ${atomWord('O')}i of mikið.`
    );
    expect(molarMassSlip(acid, acid.molarMass - massOf('S'), tolerance(acid))).toBe(
      `Þú virðist hafa gleymt einu ${atomWord('S')}i.`
    );
    expect(diagnoseMistake(acid.molarMass + massOf('O'), acid)).toContain('súrefnisatómi');
  });

  it('says an answer just outside the tolerance is close, and gives the tolerance', () => {
    // No hydrogen in it: a miss of a gram or so on a compound with hydrogen
    // reads as one hydrogen atom too many, which is the likelier mistake there.
    const chalk = byFormula('CaCO₃');
    const reason = molarMassSlip(chalk, chalk.molarMass + 1.5 * tolerance(chalk), tolerance(chalk));
    expect(reason).toContain('nálægt en utan vikmarkanna');
    expect(reason).toContain(`±${formatDecimal(tolerance(chalk))} g/mól`);
  });

  it('falls back on the method', () => {
    const water = byFormula('H₂O');
    expect(molarMassSlip(water, 5000, tolerance(water))).toBe(MOLAR_MASS_METHOD);
  });

  it('is never told to a mistake that comes to the molar mass itself', () => {
    // Every symbol of NaCl is there once, so "subscripts left out" is the right answer.
    const salt = byFormula('NaCl');
    expect(
      readFormula(salt.formula, { subscripts: false, groups: false, water: 'one' })
    ).toBeCloseTo(salt.molarMass, 6);
    expect(
      molarMassSlip(salt, salt.molarMass + 3 * tolerance(salt), tolerance(salt))
    ).not.toContain('án þess að margfalda');
  });

  it.each(COMPOUNDS.map((c) => [c.formula, c] as const))(
    '%s — no wrong answer is told the molar mass',
    (_formula, compound) => {
      const M = compound.molarMass;
      const tol = tolerance(compound);
      // Every misreading of the formula, an atom of each element either way,
      // near misses on both sides and numbers nothing explains.
      const wrong = [
        readFormula(compound.formula, { ...FULL_READING, water: 'none' }),
        readFormula(compound.formula, { ...FULL_READING, water: 'one' }),
        readFormula(compound.formula, { ...FULL_READING, groups: false }),
        readFormula(compound.formula, { subscripts: false, groups: false, water: 'one' }),
        ...compound.elements.flatMap((e) => [M + massOf(e.symbol), M - massOf(e.symbol)]),
        M + 1.2 * tol,
        M - 1.2 * tol,
        M * 2,
        M / 2,
        M * 10,
        5000,
        0.5,
      ].filter((value) => value > 0 && Math.abs(value - M) > tol);
      for (const value of wrong) {
        const reason = molarMassSlip(compound, value, tol);
        expect(reason.length, String(value)).toBeGreaterThan(20);
        expectNoAnswer(reason, M, `${compound.formula} at ${value}`);
      }
    }
  );
});

describe('Stig 2: what a wrong conversion is told', () => {
  const problemsOf = (type: ConvType) => COMPOUNDS.map((c) => generateProblem(c, type));

  it.each(ALL_TYPES)(
    '%s — each slip is told to the number it makes, and to no right answer',
    (type) => {
      for (const problem of problemsOf(type)) {
        expect(problem.slips.length, problem.questionText).toBeGreaterThan(0);
        for (const slip of problem.slips) {
          // Far enough from the answer that an answer just wrong is not told it.
          expect(
            Math.abs(slip.value / problem.correctAnswer - 1),
            `${problem.questionText}: ${slip.reason}`
          ).toBeGreaterThan(3 * RELATIVE_TOLERANCE);
          expect(
            conversionSlip(problem.slips, problem.correctAnswer, slip.value, CONVERSION_METHOD)
          ).toBe(slip.reason);
        }
      }
    }
  );

  it.each(ALL_TYPES)('%s — no reason prints the answer', (type) => {
    for (const problem of problemsOf(type)) {
      const answer = problem.correctAnswer;
      const reasons = [
        ...problem.slips.map((slip) => slip.reason),
        conversionSlip(problem.slips, answer, answer * 1000, CONVERSION_METHOD),
        conversionSlip(problem.slips, answer, answer * 1.7, CONVERSION_METHOD),
      ];
      for (const reason of reasons) {
        expectNoAnswer(reason, answer, problem.questionText);
        expect(reason).not.toContain(answerLabel2(problem));
      }
    }
  });

  it('names a factor the wrong way up by the unit that did not cancel', () => {
    const water = byFormula('H₂O');
    const toMoles = generateProblem(water, 'mass_to_moles');
    const upsideDown = toMoles.correctAnswer * water.molarMass ** 2;
    expect(
      conversionSlip(toMoles.slips, toMoles.correctAnswer, upsideDown, CONVERSION_METHOD)
    ).toBe(
      'Þú virðist hafa margfaldað með mólmassanum. Einingin g á að styttast út, svo hún þarf að vera í nefnara stuðulsins.'
    );
  });

  it('tells a count of molecules that atoms were asked for, in the word the compound takes', () => {
    const acid = generateProblem(byFormula('H₂SO₄'), 'moles_to_element_atoms');
    const molecules = acid.correctAnswer / 4;
    expect(conversionSlip(acid.slips, acid.correctAnswer, molecules, CONVERSION_METHOD)).toContain(
      'fjölda sameinda'
    );
    const salt = generateProblem(byFormula('Al₂(SO₄)₃'), 'moles_to_element_atoms');
    expect(
      conversionSlip(salt.slips, salt.correctAnswer, salt.correctAnswer / 12, CONVERSION_METHOD)
    ).toContain('fjölda formúlueininga');
  });

  it('names a power of ten gone astray, and otherwise the method', () => {
    const problem = generateProblem(byFormula('CO₂'), 'moles_to_particles');
    const answer = problem.correctAnswer;
    expect(conversionSlip(problem.slips, answer, answer / 10, CONVERSION_METHOD)).toBe(
      POWER_OF_TEN_SLIP
    );
    expect(conversionSlip(problem.slips, answer, answer * 100, CONVERSION_METHOD)).toBe(
      POWER_OF_TEN_SLIP
    );
    expect(conversionSlip(problem.slips, answer, answer * 1.7, CONVERSION_METHOD)).toBe(
      CONVERSION_METHOD
    );
  });
});

describe('Stig 3: what a wrong multi-step answer is told', () => {
  const problems = DESCRIPTORS.map(buildProblem);

  it('gives every problem slips, each told to the number it makes', () => {
    for (const problem of problems) {
      expect(problem.slips.length, problem.question).toBeGreaterThanOrEqual(2);
      for (const slip of problem.slips) {
        expect(
          Math.abs(slip.value / problem.answer - 1),
          `${problem.question}: ${slip.reason}`
        ).toBeGreaterThan(3 * RELATIVE_TOLERANCE);
        expect(conversionSlip(problem.slips, problem.answer, slip.value, MULTI_STEP_METHOD)).toBe(
          slip.reason
        );
      }
    }
  });

  it('tells an answer that stopped at the moles that a step is left', () => {
    const water = problems.find(
      (p) => p.type === 'mass-to-particles' && p.question.includes('(H₂O)')
    )!;
    // 27 g of water is 1,5 mól.
    expect(conversionSlip(water.slips, water.answer, 1.5, MULTI_STEP_METHOD)).toBe(
      'Þú virðist hafa numið staðar við mólin. Spurt er um fjölda sameinda, svo eitt skref er eftir.'
    );
    const salt = problems.find(
      (p) => p.type === 'mass-to-particles' && p.question.includes('(NaCl)')
    )!;
    expect(conversionSlip(salt.slips, salt.answer, 3, MULTI_STEP_METHOD)).toContain(
      'fjölda formúlueininga'
    );
  });

  it('tells moles of the compound that moles of one element’s atoms were asked for', () => {
    const glucose = problems.find(
      (p) => p.type === 'mass-to-moles-of-atom' && p.question.includes('(C₆H₁₂O₆)')
    )!;
    // 180 g of glucose is one mole of it, and six of oxygen atoms.
    expect(
      conversionSlip(glucose.slips, glucose.answer, glucose.answer / 6, MULTI_STEP_METHOD)
    ).toContain('mól af efninu sjálfu');
    expect(
      conversionSlip(glucose.slips, glucose.answer, 180 / massOf('O'), MULTI_STEP_METHOD)
    ).toContain('atómmassa frumefnisins');
  });

  it('prints the answer in no reason', () => {
    for (const problem of problems) {
      const reasons = [
        ...problem.slips.map((slip) => slip.reason),
        conversionSlip(problem.slips, problem.answer, problem.answer * 1.7, MULTI_STEP_METHOD),
        conversionSlip(problem.slips, problem.answer, problem.answer * 1000, MULTI_STEP_METHOD),
      ];
      for (const reason of reasons) {
        expectNoAnswer(reason, problem.answer, problem.question);
        expect(reason).not.toContain(answerLabel3(problem));
      }
    }
  });
});
