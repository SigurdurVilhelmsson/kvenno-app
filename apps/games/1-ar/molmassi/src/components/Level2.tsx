import { useEffect, useRef, useState } from 'react';

import {
  FeedbackPanel,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  VerdictDetail,
  usePracticeRun,
} from '@shared/components';
import { useEscapeKey } from '@shared/hooks';
import {
  formatDecimal,
  formatScientific,
  revealSpan,
  shuffleArray,
  useArmedSince,
  useIsWide,
  useScreenTop,
} from '@shared/utils';

import { AnswerField } from './AnswerField';
import { atomWord } from '../data/atomWords';
import {
  AVOGADRO,
  COMPOUNDS,
  STANDARD_MOLAR_VOLUME,
  STP_LABEL,
  type Compound,
} from '../data/compounds';
import { parseScientificAnswer } from '../utils/parseAnswer';
import { RELATIVE_TOLERANCE, conversionSlip, distinctSlips, type Slip } from '../utils/slips';

const TOTAL = 10;

export type ConvType =
  | 'mass_to_moles'
  | 'moles_to_mass'
  | 'moles_to_particles'
  | 'particles_to_moles'
  /**
   * Moles of a compound to atoms of one element in it — the step where the
   * subscript in the formula does the work. Harvested from the frozen repo's
   * `avogadro.ts` (`atoms_in_compound`), which is the one conversion of its
   * five that this level did not already ask.
   */
  | 'moles_to_element_atoms'
  /**
   * Moles of a gas to its volume at STP, and back. The third leg of the mole
   * chain: mass, particles, and — for a gas only — volume. Both directions,
   * matching how the mass and particle conversions are already asked.
   */
  | 'moles_to_gas_volume'
  | 'gas_volume_to_moles';

export interface Problem {
  type: ConvType;
  compound: Compound;
  correctAnswer: number;
  /** The unit the answer is in, named beside the field: `mól`, `g`, `L`, `sameindir`, `atóm`. */
  unit: string;
  questionText: string;
  solutionFormula: string;
  solutionSteps: string;
  /** The numbers known mistakes make on this problem, and what each is told on a first try. */
  slips: Slip[];
}

interface Level2Props {
  /** The section's name, as its menu card shows it. */
  title: string;
  onBack: () => void;
  /** Called as the result screen opens. */
  onComplete: (correct: number, total: number) => void;
  /** Whether the student has previously completed this level */
  initialProgress?: boolean;
}

/** The method the level teaches, for a wrong answer no known mistake makes. */
export const CONVERSION_METHOD =
  'Settu upp einingagreiningu: skrifaðu það sem er gefið með einingu sinni og margfaldaðu með umreikningsstuðli þar sem einingin sem á að hverfa er í nefnara.';

/** Why a factor is the wrong way up: the unit that should have cancelled did not. */
const cancels = (unit: string): string =>
  `Einingin ${unit} á að styttast út, svo hún þarf að vera í nefnara stuðulsins.`;

function sigfig(n: number, f: number): number {
  if (n === 0) return 0;
  const mag = 10 ** (f - Math.ceil(Math.log10(Math.abs(n))));
  return Math.round(n * mag) / mag;
}

/**
 * A result as a student reads it: four significant figures, Icelandic decimal
 * comma, and Avogadro-scale values as `1,204 × 10²⁴` — which
 * `parseScientificAnswer` reads back, superscripts and all.
 */
function fmt(n: number): string {
  return Math.abs(n) >= 1e6 ? formatScientific(n, 4) : formatDecimal(sigfig(n, 4));
}

/** The answer as the verdict prints it, with its unit. */
export function answerLabel(problem: Problem): string {
  return `${fmt(problem.correctAnswer)} ${problem.unit}`;
}

/**
 * A molar mass as printed in a worked solution: two decimals, as the intro's
 * `18,02 g/mól` does. The value itself is summed from the atomic masses and
 * carries float noise (HCl is 36.458000000000006), which must not reach the
 * screen; the answer is still graded against the unrounded value.
 */
function fmtMolarMass(M: number): string {
  return formatDecimal(M, 2);
}

function randRange(min: number, max: number, step: number): number {
  return sigfig(min + Math.floor(Math.random() * (Math.round((max - min) / step) + 1)) * step, 3);
}

/** Is this a gas at STP, so that 22,4 L/mól applies to it? */
export function isGas(c: Compound): boolean {
  return c.state === 'gas';
}

/**
 * What one mole of this compound is a mole of: molecules, or — for an ionic
 * compound, which has none — formula units. Stig 3 already said
 * `formúlueiningar` for NaCl; this level asked for the `sameindir` in it.
 */
export function particlesOf(c: Compound): string {
  return c.ionic ? 'formúlueiningar' : 'sameindir';
}

/** Does the formula have an element appearing more than once? */
export function hasRepeatedElement(c: Compound): boolean {
  return c.elements.some((e) => e.count > 1);
}

/** Pre-generate all problems using unique compounds */
export function generateAllProblems(): Problem[] {
  const types: ConvType[] = [
    'mass_to_moles',
    'moles_to_mass',
    'moles_to_particles',
    'particles_to_moles',
    'moles_to_element_atoms',
    'moles_to_gas_volume',
    'gas_volume_to_moles',
  ];

  // `moles_to_element_atoms` is only a question when a subscript is above one:
  // on NaCl or KCl it collapses into the moles-to-molecules question the level
  // already asks, with a step that multiplies by 1. Those slots draw from the
  // compounds that have a real subscript; the rest draw from anything left.
  const shuffled = shuffleArray(COMPOUNDS);
  const used = new Set<string>();
  const take = (predicate: (c: Compound) => boolean): Compound => {
    const compound = shuffled.find((c) => !used.has(c.formula) && predicate(c)) ?? shuffled[0];
    used.add(compound.formula);
    return compound;
  };

  return Array.from({ length: TOTAL }, (_, i) => {
    const type = types[i % types.length];
    // The molar-volume slots must draw a gas: one mole occupies 22,4 L only if
    // it is one. The subscript slot needs a formula with a subscript above one.
    let compound: Compound;
    if (type === 'moles_to_gas_volume' || type === 'gas_volume_to_moles') {
      compound = take(isGas);
    } else if (type === 'moles_to_element_atoms') {
      compound = take(hasRepeatedElement);
    } else {
      compound = take(() => true);
    }
    return generateProblem(compound, type);
  });
}

export function generateProblem(c: Compound, type: ConvType): Problem {
  const M = c.molarMass;
  // Every template puts this after `af`, which takes the dative.
  const label = `${c.nameDative} (${c.formula})`;

  if (type === 'mass_to_moles') {
    const m = randRange(5, 500, 5);
    const ans = m / M;
    return {
      type,
      compound: c,
      correctAnswer: ans,
      unit: 'mól',
      slips: distinctSlips(ans, [
        {
          value: m * M,
          reason: `Þú virðist hafa margfaldað með mólmassanum. ${cancels('g')}`,
        },
        {
          value: M / m,
          reason:
            'Þú virðist hafa deilt mólmassanum með massanum. Byrjaðu á massanum sem er gefinn.',
        },
      ]),
      questionText: `Hversu mörg mól eru í ${formatDecimal(m)} g af ${label}?`,
      solutionFormula: 'Einingagreining: g × (1 mól / g) → mól',
      solutionSteps: `${formatDecimal(m)} g × (1 mól / ${fmtMolarMass(M)} g) = ${fmt(ans)} mól\nEiningin g styttist út og mól verður eftir.`,
    };
  }
  if (type === 'moles_to_mass') {
    const n = randRange(0.1, 5.0, 0.1);
    const ans = n * M;
    return {
      type,
      compound: c,
      correctAnswer: ans,
      unit: 'g',
      slips: distinctSlips(ans, [
        {
          value: n / M,
          reason: `Þú virðist hafa deilt með mólmassanum. ${cancels('mól')}`,
        },
        {
          value: n * AVOGADRO,
          reason:
            'Þú virðist hafa notað tölu Avogadros. Spurt er um massa, og hann fæst með mólmassanum.',
        },
      ]),
      questionText: `Hvað vega ${formatDecimal(n)} mól af ${label} í grömmum?`,
      solutionFormula: 'Einingagreining: mól × (g / 1 mól) → g',
      solutionSteps: `${formatDecimal(n)} mól × (${fmtMolarMass(M)} g / 1 mól) = ${fmt(ans)} g\nEiningin mól styttist út og g verður eftir.`,
    };
  }
  if (type === 'moles_to_particles') {
    const n = randRange(0.1, 5.0, 0.1);
    const ans = n * AVOGADRO;
    const particles = particlesOf(c);
    return {
      type,
      compound: c,
      correctAnswer: ans,
      unit: particles,
      slips: distinctSlips(ans, [
        {
          value: n / AVOGADRO,
          reason: `Þú virðist hafa deilt með tölu Avogadros. ${cancels('mól')}`,
        },
        {
          value: n * M,
          reason:
            'Þú virðist hafa notað mólmassann. Spurt er um fjölda einda, og hann fæst með tölu Avogadros.',
        },
      ]),
      questionText: `Hversu margar ${particles} eru í ${formatDecimal(n)} mól af ${label}?`,
      solutionFormula: `Einingagreining: mól × (${particles} / 1 mól) → ${particles}`,
      solutionSteps: `${formatDecimal(n)} mól × (6,022 × 10²³ ${particles} / 1 mól) = ${fmt(ans)} ${particles}\nEiningin mól styttist út.`,
    };
  }
  if (type === 'moles_to_element_atoms') {
    // Only a question when a subscript is above one. On a flat formula like
    // NaCl this collapses into the moles-to-molecules question with a step
    // that multiplies by 1, so ask that one outright instead.
    // `generateAllProblems` only ever sends a compound with a real subscript.
    if (!hasRepeatedElement(c)) return generateProblem(c, 'moles_to_particles');

    // The element with the largest subscript, so the multiplication is the
    // point of the question.
    const element = [...c.elements].sort((a, b) => b.count - a.count)[0];
    const n = randRange(0.1, 5.0, 0.1);
    const ans = n * element.count * AVOGADRO;
    // `fjölda sameinda`, `í hverri sameind`, `fleiri en sameindirnar`: the cases a sentence needs.
    const unitWord = c.ionic
      ? { genitive: 'formúlueininga', each: 'formúlueiningu', definite: 'formúlueiningarnar' }
      : { genitive: 'sameinda', each: 'sameind', definite: 'sameindirnar' };
    return {
      type,
      compound: c,
      correctAnswer: ans,
      unit: 'atóm',
      slips: distinctSlips(ans, [
        {
          value: n * AVOGADRO,
          reason: `Þú virðist hafa reiknað fjölda ${unitWord.genitive}. Spurt er um atóm eins frumefnis, og formúlan segir hve mörg þau eru í hverri ${unitWord.each}.`,
        },
        {
          value: n * element.count,
          reason:
            'Þú virðist hafa reiknað mól af atómunum. Spurt er um fjölda atóma, svo skrefið með tölu Avogadros er eftir.',
        },
        {
          value: (n * AVOGADRO) / element.count,
          reason: `Þú virðist hafa deilt með fjölda atómanna í formúlunni. Atómin eru fleiri en ${unitWord.definite}, ekki færri.`,
        },
      ]),
      questionText: `Hversu mörg ${atomWord(element.symbol)} (${element.symbol}) eru í ${formatDecimal(n)} mól af ${label}?`,
      // The first factor turns moles of compound into moles of the element, as
      // the worked line below does. It used to put atoms over moles there too,
      // which leaves atoms squared over moles once the second factor is applied.
      solutionFormula: 'Einingagreining: mól × (mól af frumefninu / 1 mól) × (atóm / 1 mól) → atóm',
      solutionSteps: `Í hverri ${c.ionic ? 'formúlueiningu' : 'sameind'} af ${c.formula} eru ${element.count} ${element.symbol}-atóm.\n${formatDecimal(n)} mól × (${element.count} mól ${element.symbol} / 1 mól ${c.formula}) × (6,022 × 10²³ atóm / 1 mól) = ${fmt(ans)} atóm\nEiningin mól styttist út tvisvar.`,
    };
  }

  if (type === 'moles_to_gas_volume' || type === 'gas_volume_to_moles') {
    // Never asked about a solid or a liquid: `generateAllProblems` only sends a
    // gas, and a pool that somehow held none would ask the mass question rather
    // than claim 22,4 L for a spoonful of salt.
    if (!isGas(c)) return generateProblem(c, 'mass_to_moles');

    if (type === 'moles_to_gas_volume') {
      const n = randRange(0.1, 5.0, 0.1);
      const ans = n * STANDARD_MOLAR_VOLUME;
      return {
        type,
        compound: c,
        correctAnswer: ans,
        unit: 'L',
        slips: distinctSlips(ans, [
          {
            value: n / STANDARD_MOLAR_VOLUME,
            reason: `Þú virðist hafa deilt með mólrúmmáli gassins. ${cancels('mól')}`,
          },
          {
            value: n * M,
            reason:
              'Þú virðist hafa notað mólmassann. Spurt er um rúmmál gass, og það fæst með mólrúmmáli þess.',
          },
        ]),
        questionText: `Hvaða rúmmál taka ${formatDecimal(n)} mól af ${label} við ${STP_LABEL}?`,
        solutionFormula: 'Einingagreining: mól × (L / 1 mól) → L',
        solutionSteps: `${formatDecimal(n)} mól × (${formatDecimal(STANDARD_MOLAR_VOLUME)} L / 1 mól) = ${fmt(ans)} L\nEiningin mól styttist út. Þetta gildir aðeins um gas — 22,4 L/mól segir ekkert um fast efni eða vökva.`,
      };
    }

    const volume = randRange(2, 60, 2);
    const ans = volume / STANDARD_MOLAR_VOLUME;
    return {
      type,
      compound: c,
      correctAnswer: ans,
      unit: 'mól',
      slips: distinctSlips(ans, [
        {
          value: volume * STANDARD_MOLAR_VOLUME,
          reason: `Þú virðist hafa margfaldað með mólrúmmáli gassins. ${cancels('L')}`,
        },
        {
          value: volume / M,
          reason:
            'Þú virðist hafa notað mólmassann. Hér er gefið rúmmál gass, og það tengist mólum með mólrúmmáli þess.',
        },
      ]),
      questionText: `Hversu mörg mól eru í ${formatDecimal(volume)} L af ${label} við ${STP_LABEL}?`,
      solutionFormula: 'Einingagreining: L × (1 mól / L) → mól',
      solutionSteps: `${formatDecimal(volume)} L × (1 mól / ${formatDecimal(STANDARD_MOLAR_VOLUME)} L) = ${fmt(ans)} mól\nEiningin L styttist út. Þetta gildir aðeins um gas.`,
    };
  }

  // particles_to_moles
  const coeff = randRange(0.5, 9.0, 0.5);
  const ans = (coeff * 1e23) / AVOGADRO;
  return {
    type: 'particles_to_moles',
    compound: c,
    correctAnswer: ans,
    unit: 'mól',
    slips: distinctSlips(ans, [
      {
        value: coeff * 1e23 * AVOGADRO,
        reason:
          'Þú virðist hafa margfaldað með tölu Avogadros. Sameindirnar eiga að styttast út, svo þær þurfa að vera í nefnara stuðulsins.',
      },
      {
        value: AVOGADRO / (coeff * 1e23),
        reason:
          'Þú virðist hafa deilt tölu Avogadros með fjölda sameindanna. Byrjaðu á fjöldanum sem er gefinn.',
      },
    ]),
    questionText: `Hversu mörg mól eru ${formatDecimal(coeff)} × 10²³ sameindir?`,
    solutionFormula: 'Einingagreining: sameindir × (1 mól / sameindir) → mól',
    solutionSteps: `${formatDecimal(coeff)} × 10²³ sameindir × (1 mól / 6,022 × 10²³ sameindir) = ${fmt(ans)} mól\nEiningin sameindir styttist út.`,
  };
}

/**
 * The keyboard a phone should open for an answer. Molecule and atom counts are
 * Avogadro-scale, and a decimal keypad has no `e`, `×` or `^` to write them with,
 * so those questions get the full keyboard; everything else keeps the keypad.
 * `parseScientificAnswer` reads `2,5e20` and `2,5 x 10^20` alike.
 */
export function answerInputMode(correctAnswer: number): 'decimal' | 'text' {
  return Math.abs(correctAnswer) >= 1e6 ? 'text' : 'decimal';
}

/**
 * What to say when an answer cannot be read. The keyboard decides which: on the
 * full keyboard the likely slip is a half-written power of ten.
 *
 * The notation example is deliberately far below any count this level asks
 * for (the smallest is 0,1 mól, 6,0 × 10²²): an example that is an answer is
 * an answer leak, which is what Stig 3's `1,2e24` was.
 */
export function unreadableAnswerMessage(mode: 'decimal' | 'text'): string {
  return mode === 'text'
    ? 'Ógilt gildi. Notaðu t.d. 2,5e20 eða 2,5 × 10^20'
    : 'Ógilt gildi. Skrifaðu tölu, t.d. 2,5';
}

function withinTolerance(user: number, correct: number): boolean {
  if (correct === 0) return Math.abs(user) < 0.001;
  return Math.abs(user - correct) / Math.abs(correct) <= RELATIVE_TOLERANCE;
}

/** Nothing this level asks for is zero or less: such an entry is asked for again. */
export const NOT_POSITIVE = 'Svarið þarf að vera stærra en núll.';

/** How to write a power of ten, under the field of an Avogadro-scale answer. */
export const NOTATION_HELP = 'Hægt að nota vísisrithátt: 2,5e20, 2,5 × 10^20, eða venjulega tölu';

/**
 * Stig 2: a teaching page, then ten conversions between grams, moles,
 * particles and litres of gas (`docs/game-ux-standard.md`, the practice loop).
 *
 * A wrong first try is told the slip its number makes (a factor the wrong way
 * up, the wrong constant, a step left out: each problem carries its own
 * `slips`), a power of ten gone astray, or the method. It never gives the
 * answer; the worked line comes with it, after a right answer or a second
 * wrong one. An entry that is no number is asked for again and is not a try.
 */
export function Level2({ title, onBack, onComplete, initialProgress }: Level2Props) {
  const [showIntro, setShowIntro] = useState(!initialProgress);
  useEscapeKey(onBack, showIntro);
  const [problems, setProblems] = useState<Problem[]>(generateAllProblems);
  const run = usePracticeRun(TOTAL);
  const { index, answered, done } = run;
  const problem = problems[index];
  const inputMode = answerInputMode(problem.correctAnswer);

  const [input, setInput] = useState('');
  // The number the verdict on screen is about.
  const [given, setGiven] = useState<number | null>(null);
  const [alert, setAlert] = useState<string | null>(null);
  const [retries, setRetries] = useState(0);

  const wide = useIsWide();
  const inputRef = useRef<HTMLInputElement>(null);

  // The teaching page, the practice and the result each open at the top with
  // the heading focused, at every width.
  useScreenTop(`${showIntro}:${done}`, { anyWidth: true });

  // The first item opens with the page at its top. Under a question of three
  // lines the foot of a small phone then falls across Athuga, so a frame later
  // the page moves by the least that shows the whole card. A frame later,
  // because the screen's own move to the top comes after a child's effect.
  // Every later item is the frame's to show.
  const cardRef = useRef<HTMLDivElement>(null);
  const practising = !showIntro && !done;
  useEffect(() => {
    if (!practising) return;
    const frame = requestAnimationFrame(() => revealSpan(cardRef.current, [cardRef.current]));
    return () => cancelAnimationFrame(frame);
  }, [practising]);

  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(run.correctCount, TOTAL);
  }, [done, run.correctCount]);

  // `Reyna aftur` hands focus back to the field with the answer still in it:
  // Enter there within 400 ms would check the same answer again.
  const afterRetry = useArmedSince(400);

  const check = () => {
    if (answered || !input.trim()) return;
    const value = parseScientificAnswer(input);
    if (value === null) {
      // Half a power of ten (`3,5 × 10`) is refused rather than graded as 3,5.
      setAlert(unreadableAnswerMessage(inputMode));
      return;
    }
    if (value <= 0) {
      setAlert(NOT_POSITIVE);
      return;
    }
    setAlert(null);
    setGiven(value);
    run.check(withinTolerance(value, problem.correctAnswer));
  };

  const clearItem = () => {
    setInput('');
    setGiven(null);
    setAlert(null);
  };

  // ==================== TEACHING ====================
  if (showIntro) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white p-4 phone:p-2">
        <div className="max-w-lg mx-auto">
          <SectionBar title={title} onBack={onBack} />

          <div className="bg-white rounded-xl shadow-lg p-6 space-y-5 phone:p-4 phone:space-y-4">
            {/* What is a mole? */}
            <div>
              <h2 className="text-xl font-bold text-warm-800 mb-2">Hvað er mól?</h2>
              <p className="text-warm-700">
                Eitt mól er 6,022 × 10²³ eindir — jafn margar og atóm í 12 g af kolefni-12. Þetta er{' '}
                <strong>tala Avogadros</strong>.
              </p>
            </div>

            {/* Three key relationships */}
            <div>
              <h3 className="text-lg font-bold text-warm-800 mb-3">Fjögur lykilsambönd</h3>
              <div className="space-y-3">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <p className="font-mono text-blue-800 text-center">
                    massi (g) ÷ mólmassi (g/mól) = fjöldi móla
                  </p>
                </div>
                <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
                  <p className="font-mono text-purple-800 text-center">
                    fjöldi móla × 6,022 × 10²³ = fjöldi einda
                  </p>
                </div>
                <div className="bg-teal-50 border border-teal-200 rounded-lg p-3">
                  <p className="font-mono text-teal-800 text-center">
                    fjöldi móla × {formatDecimal(STANDARD_MOLAR_VOLUME)} L/mól = rúmmál{' '}
                    <strong>gass</strong>
                  </p>
                  <p className="text-xs text-teal-700 text-center mt-2">
                    Aðeins við {STP_LABEL} — og aðeins fyrir gas. Eitt mól af hvaða gasi sem er
                    tekur sama rúmmál, því sameindirnar eru svo langt hver frá annarri að stærð
                    þeirra skiptir ekki máli. Eitt mól af salti eða vatni gerir það ekki.
                  </p>
                </div>
                <div className="bg-warm-50 border border-warm-200 rounded-lg p-3 text-sm text-warm-700 text-center">
                  Þetta er bara margföldun og deiling — sama einingagreining og í Stigi 1.
                </div>
              </div>
            </div>

            {/* How big Avogadro's number actually is. Harvested with the
                problems: the level named the number and moved straight to
                arithmetic with it, which teaches it as a symbol rather than a
                quantity. */}
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
              <h3 className="font-bold text-amber-800 mb-2">Hversu stór er þessi tala?</h3>
              <ul className="text-sm text-amber-900 space-y-2 list-disc list-inside">
                <li>
                  Ef þú teldir eina milljón atóma á sekúndu tæki það um{' '}
                  <strong>19 milljarða ára</strong> að telja eitt mól — meira en aldur alheimsins.
                </li>
                <li>
                  Eitt mól af borðtenniskúlum myndi hylja alla jörðina í um{' '}
                  <strong>60 km þykku lagi</strong>.
                </li>
                <li>
                  Í einu glasi af vatni (250 mL) eru um <strong>8 × 10²⁴ sameindir</strong> — meira
                  en tíu mól.
                </li>
              </ul>
            </div>

            {/* Worked example */}
            <div className="bg-teal-50 border-2 border-teal-200 rounded-xl p-4">
              <h3 className="font-bold text-teal-800 mb-2">Dæmi: Vatn (H₂O)</h3>
              <p className="text-teal-700 text-sm mb-3">
                Mólmassi vatns er 18,02 g/mól. Það þýðir að 18,02 g af vatni er nákvæmlega 1 mól.
              </p>
              <div className="bg-white rounded-lg p-3 space-y-2">
                <p className="text-sm text-warm-700">
                  <strong>Spurning:</strong> Hversu margar vatnssameindir eru í 1 móli?
                </p>
                <p className="font-mono text-warm-800 text-center text-sm">
                  1 mól × 6,022 × 10²³ = 6,022 × 10²³ sameindir
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowIntro(false)}
              className="w-full rounded-xl bg-kvenno-orange px-3 py-3 font-bold text-white transition-colors hover:bg-kvenno-orange-600"
            >
              Byrja
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==================== RESULT ====================
  if (done) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white p-4 phone:p-2">
        <ResultScreen
          title={title}
          correct={run.correctCount}
          total={TOTAL}
          onMenu={onBack}
          onAgain={() => {
            setProblems(generateAllProblems());
            clearItem();
            run.restart();
          }}
        />
      </div>
    );
  }

  // ==================== PRACTICE ====================
  // The answer is out: after a right answer, or a second wrong one.
  const known = run.isRight || run.showAnswer;
  const explanation = !answered
    ? ''
    : known
      ? `${run.isRight ? 'Svarið er' : 'Rétt svar er'} ${answerLabel(problem)}.`
      : conversionSlip(problem.slips, problem.correctAnswer, given ?? 0, CONVERSION_METHOD);

  const question = (
    <p id="molmassi-l2-question" className="text-lg font-medium text-warm-800">
      {problem.questionText}
    </p>
  );
  // The conversion factors: a scaffold, so they stay beside the question.
  const factors = (
    <div className="rounded-xl border border-warm-200 bg-warm-50 p-3 phone:p-2">
      <h2 className="mb-2 text-center text-xs font-normal text-warm-600 phone:mb-1">
        Einingagreining — umreikningsstuðlar
      </h2>
      <div className="space-y-1 text-center font-mono text-sm text-warm-700">
        <div>
          g → mól: margfaldaðu með{' '}
          <span className="whitespace-nowrap font-bold">(1 mól / M g)</span>
        </div>
        <div>
          mól → g: margfaldaðu með{' '}
          <span className="whitespace-nowrap font-bold">(M g / 1 mól)</span>
        </div>
        <div>
          mól → sameindir: margfaldaðu með{' '}
          <span className="whitespace-nowrap font-bold">(6,022×10²³ / 1 mól)</span>
        </div>
        <div>
          mól → L af gasi við STP: margfaldaðu með{' '}
          <span className="whitespace-nowrap font-bold">
            ({formatDecimal(STANDARD_MOLAR_VOLUME)} L / 1 mól)
          </span>
        </div>
      </div>
      <p className="mt-2 text-center text-xs text-warm-600 phone:mt-1">
        M = mólmassi (g/mól) — einingin sem á að hverfa fer í nefnara
      </p>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white p-4 phone:p-2">
      <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-lg phone-land:max-w-none'}`}>
        <SectionBar title={title} onBack={onBack} position={{ current: index + 1, total: TOTAL }} />

        <div ref={cardRef} className="rounded-2xl bg-white p-4 shadow-lg sm:p-6 phone:p-3">
          <PracticeFrame
            itemKey={String(index)}
            answered={answered}
            retries={retries}
            retryFocus={() => inputRef.current}
            prompt={
              <div className="space-y-3 phone:space-y-2">
                {/* In one column the question stands against the field, with the
                    conversion factors above it: a phone's keyboard leaves room
                    for the question, the field and the foot of the card. On a
                    laptop the question is read first. */}
                {wide && question}
                {factors}
                {!wide && question}
              </div>
            }
            control={
              <AnswerField
                id="molmassi-l2-answer"
                unit={problem.unit}
                value={input}
                onChange={(value) => {
                  setInput(value);
                  setAlert(null);
                }}
                onEnter={afterRetry.guard(check)}
                inputRef={inputRef}
                inputMode={inputMode}
                placeholder={inputMode === 'text' ? 't.d. 2,5e20' : ''}
                readOnly={answered}
                alert={alert}
                help={inputMode === 'text' ? NOTATION_HELP : undefined}
              />
            }
            verdict={
              answered ? (
                <div className="space-y-3 phone:space-y-2">
                  <FeedbackPanel
                    key={`${index}-${run.attempts}`}
                    feedback={{ isCorrect: run.isRight, explanation }}
                    config={{ showExplanation: true }}
                  />
                  {/* The worked line states the answer, so it comes with it. */}
                  {known && (
                    <VerdictDetail>
                      <p className="mb-1 font-semibold">Útreikningur:</p>
                      <p className="font-mono">{problem.solutionFormula}</p>
                      {/* The steps end on a line of their own saying which unit cancels. */}
                      <p className="whitespace-pre-line font-mono">{problem.solutionSteps}</p>
                    </VerdictDetail>
                  )}
                </div>
              ) : null
            }
            actions={
              <PracticeActions
                run={run}
                onCheck={check}
                onRetry={() => {
                  afterRetry.mark();
                  run.retry();
                  setRetries((n) => n + 1);
                }}
                onNext={() => {
                  clearItem();
                  run.next();
                }}
                canCheck={input.trim() !== ''}
              />
            }
          />
        </div>
      </div>
    </div>
  );
}

export default Level2;
