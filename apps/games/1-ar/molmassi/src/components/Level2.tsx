import { Fragment, useEffect, useRef } from 'react';

import {
  FeedbackPanel,
  InfoBox,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  VerdictDetail,
  usePracticeRun,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { useEscapeKey } from '@shared/hooks';
import {
  countForm,
  formatDecimal,
  formatScientific,
  revealSpan,
  shuffleArray,
  useArmedSince,
  useIsWide,
  useScreenTop,
} from '@shared/utils';

import { atomWord } from '../data/atomWords';
import {
  AVOGADRO,
  COMPOUNDS,
  STANDARD_MOLAR_VOLUME,
  STP_LABEL,
  type Compound,
} from '../data/compounds';
import {
  COUNT_HELP,
  COUNT_UNREADABLE,
  parseCount,
  parseScientificAnswer,
} from '../utils/parseAnswer';
import {
  RELATIVE_TOLERANCE,
  TOLERANCE_TEXT,
  conversionSlip,
  distinctSlips,
  type Slip,
} from '../utils/slips';
import { AnswerField, ToolButton } from './AnswerField';
import { PeriodicTable } from './PeriodicTable';
import { WorkedText } from './WorkedText';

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
  'Settu upp einingagreiningu: skrifaðu það sem er gefið með einingu sinni og margfaldaðu með umreiknistuðli þar sem einingin sem á að hverfa er í nefnara.';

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
 * A molar mass as printed in a worked solution: the three decimals of the game's atomic masses,
 * as in parts 1 and 3. That is all of it, so the line gives the printed result on a calculator;
 * with two decimals one line in ten was off in its last figure (`worked-lines.test.ts`). The sum
 * itself carries float noise (HCl is 36.458000000000006), which must not reach the screen.
 */
function fmtMolarMass(M: number): string {
  return formatDecimal(M, 3);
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
 * compound, which has none — formula units. Part 3 already said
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
      solutionSteps: `Mólmassi ${c.formula}: ${fmtMolarMass(M)} g/mól\n${formatDecimal(m)} g × (1 mól / ${fmtMolarMass(M)} g) = ${fmt(ans)} mól\nEiningin g styttist út og mól verður eftir.`,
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
            'Þú virðist hafa notað tölu Avogadros. Spurt er um massa og hann fæst með mólmassanum.',
        },
      ]),
      questionText: `Hve mörg grömm eru ${formatDecimal(n)} mól af ${label}?`,
      solutionSteps: `Mólmassi ${c.formula}: ${fmtMolarMass(M)} g/mól\n${formatDecimal(n)} mól × (${fmtMolarMass(M)} g / 1 mól) = ${fmt(ans)} g\nEiningin mól styttist út og g verður eftir.`,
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
            'Þú virðist hafa notað mólmassann. Spurt er um fjölda einda og hann fæst með tölu Avogadros.',
        },
      ]),
      questionText: `Hversu margar ${particles} eru í ${formatDecimal(n)} ${countForm(n, 'móli', 'mólum')} af ${label}?`,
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
          reason: `Þú virðist hafa reiknað fjölda ${unitWord.genitive}. Spurt er um atóm eins frumefnis og formúlan segir hve mörg þau eru í hverri ${unitWord.each}.`,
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
      questionText: `Hversu mörg ${atomWord(element.symbol)} (${element.symbol}) eru í ${formatDecimal(n)} ${countForm(n, 'móli', 'mólum')} af ${label}?`,
      // Each `mól` says what it is a mole of, so that the two that cancel can be told apart.
      solutionSteps: `Í hverri ${c.ionic ? 'formúlueiningu' : 'sameind'} af ${c.formula} eru ${element.count} ${element.symbol}-atóm.\n${formatDecimal(n)} mól ${c.formula} × (${element.count} mól ${element.symbol} / 1 mól ${c.formula}) × (6,022 × 10²³ atóm / 1 mól ${element.symbol}) = ${fmt(ans)} atóm\nEiningarnar mól ${c.formula} og mól ${element.symbol} styttast út.`,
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
              'Þú virðist hafa notað mólmassann. Spurt er um rúmmál gass og það fæst með mólrúmmáli þess.',
          },
        ]),
        questionText: `Hve margir lítrar eru ${formatDecimal(n)} mól af ${label} við ${STP_LABEL}?`,
        solutionSteps: `${formatDecimal(n)} mól × (${formatDecimal(STANDARD_MOLAR_VOLUME)} L / 1 mól) = ${fmt(ans)} L\nEiningin mól styttist út. Stuðullinn 22,4 L/mól gildir aðeins um gas.`,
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
            'Þú virðist hafa notað mólmassann. Hér er gefið rúmmál gass og það tengist mólum með mólrúmmáli þess.',
        },
      ]),
      questionText: `Hversu mörg mól eru í ${formatDecimal(volume)} L af ${label} við ${STP_LABEL}?`,
      solutionSteps: `${formatDecimal(volume)} L × (1 mól / ${formatDecimal(STANDARD_MOLAR_VOLUME)} L) = ${fmt(ans)} mól\nEiningin L styttist út. Stuðullinn 22,4 L/mól gildir aðeins um gas.`,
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
    solutionSteps: `${formatDecimal(coeff)} × 10²³ sameindir × (1 mól / 6,022 × 10²³ sameindir) = ${fmt(ans)} mól\nEiningin sameindir styttist út.`,
  };
}

/**
 * Is the answer a count of particles? Those are of the size of Avogadro's number and are written
 * in two fields, the digits and a power of ten; every other answer is one plain number.
 */
export function isCount(correctAnswer: number): boolean {
  return Math.abs(correctAnswer) >= 1e6;
}

/** What is said of an answer in one field that cannot be read. */
export const UNREADABLE = 'Þetta er ekki hægt að lesa sem tölu. Skrifaðu tölu, t.d. 2,5.';

function withinTolerance(user: number, correct: number): boolean {
  if (correct === 0) return Math.abs(user) < 0.001;
  return Math.abs(user - correct) / Math.abs(correct) <= RELATIVE_TOLERANCE;
}

/** The three factors of the level, each written one way up: which way it goes is the student's. */
const FACTORS = [
  { between: 'g og mól', factor: 'mólmassi í g / 1 mól' },
  { between: 'eindir og mól', factor: '6,022 × 10²³ eindir / 1 mól' },
  { between: 'gas við STP og mól', factor: `${formatDecimal(STANDARD_MOLAR_VOLUME)} L / 1 mól` },
];

/** Nothing this level asks for is zero or less: such an entry is asked for again. */
export const NOT_POSITIVE = 'Svarið þarf að vera stærra en núll.';

/**
 * Part 2: a teaching page, then ten conversions between grams, moles,
 * particles and litres of gas (`docs/game-ux-standard.md`, the practice loop).
 *
 * A wrong first try is told the slip its number makes (a factor the wrong way
 * up, the wrong constant, a step left out: each problem carries its own
 * `slips`), a power of ten gone astray, or the method. It never gives the
 * answer; the worked line comes with it, after a right answer or a second
 * wrong one. An entry that is no number is asked for again and is not a try.
 */
export function Level2({ title, onBack, onComplete, initialProgress }: Level2Props) {
  const [showIntro, setShowIntro] = useKept('Level2.showIntro', !initialProgress);
  useEscapeKey(onBack, showIntro);
  const [problems, setProblems] = useKept<Problem[]>('Level2.problems', generateAllProblems);
  const run = usePracticeRun(TOTAL, { question: (i) => problems[i].questionText });
  const { index, answered, done } = run;
  const problem = problems[index];
  const count = isCount(problem.correctAnswer);

  const [input, setInput] = useKept('Level2.input', '');
  // The power of ten beside the digits, where the answer is a count of particles.
  const [power, setPower] = useKept('Level2.power', '');
  const [showPT, setShowPT] = useKept('Level2.showPT', false);
  // The number the verdict on screen is about.
  const [given, setGiven] = useKept<number | null>('Level2.given', null);
  const [alert, setAlert] = useKept<string | null>('Level2.alert', null);
  const [retries, setRetries] = useKept('Level2.retries', 0);

  const wide = useIsWide();
  const inputRef = useRef<HTMLInputElement>(null);
  const tableButtonRef = useRef<HTMLDivElement>(null);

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
    const value = count ? parseCount(input, power) : parseScientificAnswer(input);
    if (value === null) {
      setAlert(count ? COUNT_UNREADABLE : UNREADABLE);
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
    setPower('');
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
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-warm-800">Hvað er mól?</h2>
              <p className="text-warm-700">
                Eitt mól er 6,022 × 10²³ eindir, jafnmargar og atómin í 12 g af kolefni-12. Talan
                heitir <strong>tala Avogadros</strong>.
              </p>
              <p className="text-warm-700">
                Í vatni eru eindirnar sameindir. Í salti eru þær formúlueiningar: ein formúlueining
                af NaCl er eitt Na⁺ og eitt Cl⁻.
              </p>
            </div>

            {/* Three key relationships */}
            <div className="space-y-3">
              <h3 className="text-lg font-bold text-warm-800">Þrjár jöfnur</h3>
              <InfoBox>
                <ul className="space-y-2 text-center font-mono text-warm-800">
                  <li>massi (g) ÷ mólmassi (g/mól) = fjöldi móla</li>
                  <li>fjöldi móla × 6,022 × 10²³ = fjöldi einda</li>
                  <li>fjöldi móla × {formatDecimal(STANDARD_MOLAR_VOLUME)} L/mól = rúmmál gass</li>
                </ul>
              </InfoBox>
              <InfoBox kind="watch">
                <p>
                  Síðasta jafnan gildir aðeins um gas og aðeins við STP. Það eru staðalaðstæður: 0
                  °C og 1 atm þrýstingur. Eitt mól af hvaða gasi sem er tekur þá sama rúmmál, því
                  sameindirnar eru svo langt hver frá annarri að stærð þeirra skiptir ekki máli.
                  Eitt mól af salti eða vatni gerir það ekki.
                </p>
              </InfoBox>
            </div>

            {/* How big Avogadro's number actually is. Harvested with the
                problems: the level named the number and moved straight to
                arithmetic with it, which teaches it as a symbol rather than a
                quantity. */}
            <InfoBox heading="Hversu stór er tala Avogadros?" level={3}>
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  Ef þú teldir eina milljón atóma á sekúndu tæki það um 19 milljarða ára að telja
                  eitt mól. Það er lengri tími en aldur alheimsins.
                </li>
                <li>Eitt mól af borðtenniskúlum myndi hylja alla jörðina í um 60 km þykku lagi.</li>
                <li>
                  Í einu glasi af vatni (250 mL) eru um 8 × 10²⁴ sameindir, eða meira en tíu mól.
                </li>
              </ul>
            </InfoBox>

            {/* A worked conversion, set up as every worked line after an answer is. */}
            <InfoBox heading="Dæmi: Hversu mörg mól eru í 9,01 g af vatni?" level={3}>
              <p>Mólmassi H₂O: 18,02 g/mól</p>
              <p className="my-1 font-mono text-warm-800">
                9,01 g × (1 mól / 18,02 g) <span className="whitespace-nowrap">= 0,500 mól</span>
              </p>
              <p>Einingin g styttist út og mól verður eftir.</p>
            </InfoBox>

            <button
              type="button"
              onClick={() => setShowIntro(false)}
              className="w-full rounded-xl bg-kvenno-orange-600 px-3 py-3 font-bold text-white transition-colors hover:bg-kvenno-orange-700"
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
            if (run.restart().fresh) setProblems(generateAllProblems());
            clearItem();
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
        Umreiknistuðlar
      </h2>
      <dl className="mx-auto grid w-fit grid-cols-[auto_auto] items-baseline gap-x-4 gap-y-1 text-sm text-warm-700 phone:gap-x-3 phone:text-xs">
        {FACTORS.map(({ between, factor }) => (
          <Fragment key={between}>
            <dt>{between}</dt>
            <dd className="whitespace-nowrap font-mono font-bold phone:font-sans">{factor}</dd>
          </Fragment>
        ))}
      </dl>
      <p className="mt-2 text-balance text-center text-xs text-warm-600 phone:mt-1">
        Hverjum stuðli má snúa við: einingin sem á að hverfa fer í nefnara.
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
                tolerance={TOLERANCE_TEXT}
                value={input}
                onChange={(value) => {
                  setInput(value);
                  setAlert(null);
                }}
                onEnter={afterRetry.guard(check)}
                inputRef={inputRef}
                power={
                  count
                    ? {
                        value: power,
                        onChange: (value) => {
                          setPower(value);
                          setAlert(null);
                        },
                      }
                    : undefined
                }
                readOnly={answered}
                alert={alert}
                help={count ? COUNT_HELP : undefined}
              >
                {/* On every item, since knowing which one needs a molar mass is part of it. */}
                <div ref={tableButtonRef}>
                  <ToolButton onClick={() => setShowPT(true)}>Lotukerfið</ToolButton>
                </div>
              </AnswerField>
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
                      <h2 className="mb-1 font-semibold">Útreikningur</h2>
                      {/* The steps end on a line of their own saying which unit cancels. */}
                      <p className="whitespace-pre-line font-mono">
                        <WorkedText text={problem.solutionSteps} />
                      </p>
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

      {/* The table is the game's own tool: it opens over the page and closes
          back to the button that opened it. */}
      {showPT && (
        <PeriodicTable
          onClose={() => {
            setShowPT(false);
            tableButtonRef.current?.querySelector('button')?.focus();
          }}
          // One item asks about molecules of nothing in particular.
          {...(problem.type === 'particles_to_moles'
            ? {}
            : {
                highlightElements: problem.compound.elements.map((e) => e.symbol),
                highlightLabel: problem.compound.formula,
              })}
        />
      )}
    </div>
  );
}

export default Level2;
