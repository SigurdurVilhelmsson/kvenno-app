import { useEffect, useRef } from 'react';

import {
  FeedbackPanel,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  STEP_CHIP,
  SectionBar,
  VerdictDetail,
  usePracticeRun,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  formatDecimal,
  formatScientific,
  parseStudentNumber,
  shuffleArray,
  useArmedSince,
  useIsWide,
  useScreenTop,
} from '@shared/utils';

import { atomWord } from '../data/atomWords';
import { AVOGADRO, COMPOUNDS, type Compound } from '../data/compounds';
import { ELEMENTS } from '../data/elements';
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

const TOTAL_QUESTIONS = 8;

type ProblemType = 'mass-to-particles' | 'particles-to-mass' | 'mass-to-moles-of-atom';

export interface Problem {
  type: ProblemType;
  compound: Compound;
  question: string;
  answer: number;
  unit: string;
  steps: string[];
  /** `sameindir`, or `formúlueiningar` for an ionic compound; names the badge. */
  particles: string;
  /** The numbers known mistakes make on this problem, and what each is told on a first try. */
  slips: Slip[];
}

/** The method the level asks for, for a wrong answer no known mistake makes. */
export const MULTI_STEP_METHOD =
  'Þetta dæmi er í fleiri en einu skrefi: finndu mólmassann, breyttu því sem er gefið í mól og síðan úr mólum í það sem spurt er um.';

/** Why a factor is the wrong way up: the unit that should have cancelled did not. */
const cancels = (unit: string): string =>
  `Einingin ${unit} á að styttast út, svo hún þarf að vera í nefnara stuðulsins.`;

const atomicMass = (symbol: string): number => {
  const element = ELEMENTS.find((e) => e.symbol === symbol);
  if (!element) throw new Error(`Ekkert frumefni með táknið ${symbol} í elements.ts`);
  return element.atomicMass;
};

// --- Compact problem descriptors ---
type Desc =
  | {
      type: 'mass-to-particles';
      formula: string;
      mass: number;
      massLabel: string;
    }
  | {
      type: 'particles-to-mass';
      formula: string;
      count: number;
      countLabel: string;
    }
  | {
      type: 'mass-to-moles-of-atom';
      formula: string;
      mass: number;
      massLabel: string;
      element: string;
      atomCount: number;
    };

export const DESCRIPTORS: Desc[] = [
  // mass -> particles (6). Five of the six were 2 mól, so all five came to
  // 1,20 × 10²⁴, and an answer that never changes can be learned without
  // calculating. Water, CO₂ and NaCl are now 1,5, 2,5 and 3 mól (decision 43 (b)),
  // and O₂ 1 mól, so no two of the six share an answer; the answers are still derived.
  {
    type: 'mass-to-particles',
    formula: 'H\u2082O',
    mass: 27,
    massLabel: '27',
  },
  {
    type: 'mass-to-particles',
    formula: 'CO\u2082',
    mass: 110,
    massLabel: '110',
  },
  {
    type: 'mass-to-particles',
    formula: 'NaCl',
    mass: 175.5,
    massLabel: '175,5',
  },
  {
    type: 'mass-to-particles',
    formula: 'CH\u2084',
    mass: 8,
    massLabel: '8,0',
  },
  {
    type: 'mass-to-particles',
    formula: 'NH\u2083',
    mass: 34,
    massLabel: '34',
  },
  {
    type: 'mass-to-particles',
    formula: 'O\u2082',
    mass: 32,
    massLabel: '32',
  },
  // particles -> mass (4)
  {
    type: 'particles-to-mass',
    formula: 'CO\u2082',
    count: 3.011e23,
    countLabel: '3,011 \u00d7 10\u00b2\u00b3',
  },
  {
    type: 'particles-to-mass',
    formula: 'H\u2082O',
    count: 1.2044e24,
    countLabel: '1,2044 \u00d7 10\u00b2\u2074',
  },
  {
    type: 'particles-to-mass',
    formula: 'HCl',
    count: 6.022e23,
    countLabel: '6,022 \u00d7 10\u00b2\u00b3',
  },
  {
    type: 'particles-to-mass',
    formula: 'NaOH',
    count: 1.8066e24,
    countLabel: '1,8066 \u00d7 10\u00b2\u2074',
  },
  // mass -> moles of atom (5)
  {
    type: 'mass-to-moles-of-atom',
    formula: 'C\u2086H\u2081\u2082O\u2086',
    mass: 180,
    massLabel: '180',
    element: 'O',
    atomCount: 6,
  },
  {
    type: 'mass-to-moles-of-atom',
    formula: 'H\u2082O',
    mass: 90,
    massLabel: '90',
    element: 'H',
    atomCount: 2,
  },
  {
    type: 'mass-to-moles-of-atom',
    formula: 'H\u2082SO\u2084',
    mass: 196,
    massLabel: '196',
    element: 'O',
    atomCount: 4,
  },
  {
    type: 'mass-to-moles-of-atom',
    formula: 'CaCO\u2083',
    mass: 200,
    massLabel: '200',
    element: 'O',
    atomCount: 3,
  },
  {
    type: 'mass-to-moles-of-atom',
    formula: 'C\u2082H\u2085OH',
    mass: 46,
    massLabel: '46',
    element: 'C',
    atomCount: 2,
  },
];

function find(formula: string): Compound {
  const c = COMPOUNDS.find((c) => c.formula === formula);
  if (!c) throw new Error(`Compound ${formula} not found`);
  return c;
}

/**
 * A result to three significant figures, as a student reads it: Icelandic
 * decimal comma, and Avogadro-scale values as `1,20 × 10²⁴` rather than
 * `× 10^24` — which `parseScientificAnswer` reads back, superscripts and all.
 */
function fmtSci(n: number): string {
  if (Math.abs(n) < 1000 && Math.abs(n) >= 0.01) {
    // Three significant figures, trailing zeros kept (`36,0`), as toPrecision.
    return formatDecimal(n, Math.max(0, 2 - Math.floor(Math.log10(Math.abs(n)))));
  }
  return formatScientific(n, 3);
}

/**
 * The moles of the middle step, with the fewest decimals (three at least) from which the last
 * step gives the answer printed after it. 110 g of CO₂ is 2,4995 mól: with 2,499 the line printed
 * reads 1,50 × 10²⁴ on a calculator, where the answer beside it says 1,51.
 */
function middleMoles(moles: number, factor: number, shown: (result: number) => string): string {
  const result = shown(moles * factor);
  const printed = (decimals: number) => formatDecimal(moles, decimals);
  const follows = (decimals: number) =>
    shown(parseStudentNumber(printed(decimals)) * factor) === result;
  return printed([3, 4, 5].find(follows) ?? 6);
}

export function buildProblem(d: Desc): Problem {
  const c = find(d.formula);
  const M = c.molarMass;
  // Molecules, or formula units for an ionic compound — derived from the
  // compound rather than written beside each problem.
  const particles = c.ionic ? 'formúlueiningar' : 'sameindir';
  if (d.type === 'mass-to-particles') {
    const n = d.mass / M;
    const N = n * AVOGADRO;
    const moles = middleMoles(n, AVOGADRO, fmtSci);
    return {
      type: d.type,
      compound: c,
      question: `Hversu margar ${particles} eru í ${d.massLabel} g af ${c.nameDative} (${c.formula})?`,
      answer: N,
      unit: particles,
      particles,
      slips: distinctSlips(N, [
        {
          value: n,
          reason: `Þú virðist hafa numið staðar við mólin. Spurt er um fjölda ${c.ionic ? 'formúlueininga' : 'sameinda'}, svo eitt skref er eftir.`,
        },
        {
          value: d.mass * AVOGADRO,
          reason: 'Þú virðist hafa sleppt mólmassanum. Massanum þarf fyrst að breyta í mól.',
        },
        {
          value: n / AVOGADRO,
          reason: `Þú virðist hafa deilt með tölu Avogadros í seinna skrefinu. ${cancels('mól')}`,
        },
      ]),
      steps: [
        `Skref 1: Finndu mólmassann\n  ${c.formula}: ${formatDecimal(M, 3)} g/mól`,
        `Skref 2: Breyttu grömmum í mól\n  ${d.massLabel} g × (1 mól / ${formatDecimal(M, 3)} g) = ${moles} mól\n  Einingin g styttist út.`,
        `Skref 3: Breyttu mólum í ${particles}\n  ${moles} mól × (6,022 × 10²³ ${particles} / 1 mól) = ${fmtSci(N)} ${particles}\n  Einingin mól styttist út.`,
      ],
    };
  }
  if (d.type === 'particles-to-mass') {
    const n = d.count / AVOGADRO;
    const m = n * M;
    const moles = middleMoles(n, M, (grams) => formatDecimal(grams, 2));
    return {
      type: d.type,
      compound: c,
      question: `Hvað vega ${d.countLabel} ${particles} af ${c.nameDative} (${c.formula}) í grömmum?`,
      answer: m,
      unit: 'g',
      particles,
      slips: distinctSlips(m, [
        {
          value: n,
          reason:
            'Þú virðist hafa numið staðar við mólin. Spurt er um massa, svo eitt skref er eftir.',
        },
        {
          value: n / M,
          reason: `Þú virðist hafa deilt með mólmassanum í seinna skrefinu. ${cancels('mól')}`,
        },
        {
          value: d.count * M,
          reason: 'Þú virðist hafa sleppt tölu Avogadros. Fjölda einda þarf fyrst að breyta í mól.',
        },
      ]),
      steps: [
        `Skref 1: Finndu mólmassann\n  ${c.formula}: ${formatDecimal(M, 3)} g/mól`,
        `Skref 2: Breyttu fjöldanum í mól\n  ${d.countLabel} ${particles} × (1 mól / 6,022 × 10²³ ${particles}) = ${moles} mól\n  Einingin ${particles} styttist út.`,
        `Skref 3: Breyttu mólum í grömm\n  ${moles} mól × (${formatDecimal(M, 3)} g / 1 mól) = ${formatDecimal(m, 2)} g\n  Einingin mól styttist út.`,
      ],
    };
  }
  // mass-to-moles-of-atom
  const n = d.mass / M;
  const nAtom = n * d.atomCount;
  const moles = middleMoles(n, d.atomCount, (atoms) => formatDecimal(atoms, 2));
  return {
    type: d.type,
    compound: c,
    // `mól af súrefnisatómum`, dative plural, for every element alike: the
    // hydrogen problem said `mól af vetni`, which a student can fairly read as
    // moles of H₂ and so answer half the key.
    question: `Hversu mörg mól af ${atomWord(d.element)}um (${d.element}) eru í ${d.massLabel} g af ${c.nameDative} (${c.formula})?`,
    answer: nAtom,
    unit: 'mól',
    particles,
    slips: distinctSlips(nAtom, [
      {
        value: n,
        reason:
          'Þú virðist hafa reiknað mól af efninu sjálfu. Spurt er um mól af atómum eins frumefnis og formúlan gefur hlutfallið.',
      },
      {
        value: n / d.atomCount,
        reason:
          'Þú virðist hafa deilt með fjölda atómanna í formúlunni. Í hverju móli af efninu eru fleiri mól af atómunum, ekki færri.',
      },
      {
        value: nAtom * AVOGADRO,
        reason:
          'Þú virðist hafa reiknað fjölda atóma. Spurt er um mól, svo tala Avogadros á ekki við hér.',
      },
      {
        value: d.mass / atomicMass(d.element),
        reason:
          'Þú virðist hafa notað atómmassa frumefnisins í stað mólmassa efnisins. Massinn sem er gefinn er massi efnisins alls.',
      },
    ]),
    steps: [
      `Skref 1: Finndu mólmassann\n  ${c.formula}: ${formatDecimal(M, 3)} g/mól`,
      `Skref 2: Breyttu grömmum í mól\n  ${d.massLabel} g × (1 mól / ${formatDecimal(M, 3)} g) = ${moles} mól ${c.formula}\n  Einingin g styttist út.`,
      `Skref 3: Notaðu hlutfallið úr formúlunni\n  Í hverju móli af ${c.formula} eru ${d.atomCount} mól af ${d.element}-atómum.\n  ${moles} mól ${c.formula} × (${d.atomCount} mól ${d.element} / 1 mól ${c.formula}) = ${formatDecimal(nAtom, 2)} mól ${d.element}`,
    ],
  };
}

function withinTolerance(user: number, correct: number): boolean {
  if (correct === 0) return Math.abs(user) < 1e-10;
  return Math.abs(user - correct) / Math.abs(correct) <= RELATIVE_TOLERANCE;
}

/** The answer as the verdict prints it, with its unit. */
export function answerLabel(problem: Problem): string {
  return `${fmtSci(problem.answer)} ${problem.unit}`;
}

/** What is said of an answer in one field that cannot be read. The example is no answer here. */
export const UNREADABLE = 'Þetta er ekki hægt að lesa sem tölu. Skrifaðu tölu, t.d. 12,5.';
/** Nothing this level asks for is zero or less: such an entry is asked for again. */
export const NOT_POSITIVE = 'Svarið þarf að vera stærra en núll.';

const BADGE: Record<ProblemType, (particles: string) => string> = {
  'mass-to-particles': (particles) => `Úr massa í ${particles}`,
  'particles-to-mass': (particles) =>
    `Úr fjölda ${particles === 'sameindir' ? 'sameinda' : 'formúlueininga'} í massa`,
  'mass-to-moles-of-atom': () => 'Úr massa í mól af atómum',
};

interface Level3Props {
  /** The section's name, as its menu card shows it. */
  title: string;
  onBack: () => void;
  /** Called as the result screen opens (`docs/game-ux-standard.md`). */
  onComplete: (correct: number, total: number) => void;
}

const deal = (): Problem[] => shuffleArray(DESCRIPTORS.map(buildProblem)).slice(0, TOTAL_QUESTIONS);

/**
 * Part 3: eight problems of two or three steps, with no teaching page
 * (`docs/game-ux-standard.md`, the practice loop).
 *
 * A wrong first try is told the slip its number makes (stopping at the moles,
 * a step left out, the element's mass for the compound's: each problem carries
 * its own `slips`), a power of ten gone astray, or the method. It never gives
 * the answer; the worked steps come with it, after a right answer or a second
 * wrong one. An entry that is no number is asked for again and is not a try.
 */
export function Level3({ title, onBack, onComplete }: Level3Props) {
  const [problems, setProblems] = useKept('Level3.problems', deal);
  const run = usePracticeRun(TOTAL_QUESTIONS);
  const { index, answered, done } = run;
  const p = problems[index];

  const count = p.type === 'mass-to-particles';

  const [input, setInput] = useKept('Level3.input', '');
  // The power of ten beside the digits, where the answer is a count of particles.
  const [power, setPower] = useKept('Level3.power', '');
  // The number the verdict on screen is about.
  const [given, setGiven] = useKept<number | null>('Level3.given', null);
  const [alert, setAlert] = useKept<string | null>('Level3.alert', null);
  const [showPT, setShowPT] = useKept('Level3.showPT', false);
  const [retries, setRetries] = useKept('Level3.retries', 0);

  const wide = useIsWide();
  const inputRef = useRef<HTMLInputElement>(null);
  const tableButtonRef = useRef<HTMLDivElement>(null);

  // The result, and a new run from it, open at the top with the heading
  // focused, at every width.
  useScreenTop(done, { anyWidth: true });

  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(run.correctCount, TOTAL_QUESTIONS);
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
    run.check(withinTolerance(value, p.answer));
  };

  const clearItem = () => {
    setInput('');
    setPower('');
    setGiven(null);
    setAlert(null);
  };

  if (done) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white p-4 phone:p-2">
        <ResultScreen
          title={title}
          correct={run.correctCount}
          total={TOTAL_QUESTIONS}
          onMenu={onBack}
          onAgain={() => {
            if (run.restart().fresh) setProblems(deal());
            clearItem();
          }}
        />
      </div>
    );
  }

  // The answer is out: after a right answer, or a second wrong one.
  const known = run.isRight || run.showAnswer;
  const explanation = !answered
    ? ''
    : known
      ? `${run.isRight ? 'Svarið er' : 'Rétt svar er'} ${answerLabel(p)}.`
      : conversionSlip(p.slips, p.answer, given ?? 0, MULTI_STEP_METHOD);

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white p-4 phone:p-2">
      <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-lg phone-land:max-w-none'}`}>
        <SectionBar
          title={title}
          onBack={onBack}
          position={{ current: index + 1, total: TOTAL_QUESTIONS }}
        />

        <div className="rounded-2xl bg-white p-4 shadow-lg sm:p-6 phone:p-3">
          <PracticeFrame
            itemKey={String(index)}
            answered={answered}
            retries={retries}
            retryFocus={() => inputRef.current}
            prompt={
              <div className="space-y-3 phone:space-y-2">
                {/* Which way the problem goes. Grey, as every chip that names a task. */}
                <span
                  className={`inline-block rounded-full border px-3 py-1 text-xs ${STEP_CHIP.other}`}
                >
                  {BADGE[p.type](p.particles)}
                </span>
                <p id="molmassi-l3-question" className="text-lg font-semibold text-warm-800">
                  {p.question}
                </p>
                <p className="text-sm text-warm-600">Skrifaðu aðeins lokasvarið.</p>
              </div>
            }
            control={
              <AnswerField
                id="molmassi-l3-answer"
                unit={p.unit}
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
                  {/* The worked steps state the answer, so they come with it. */}
                  {known && (
                    <VerdictDetail>
                      <h2 className="mb-2 font-semibold">Útreikningur</h2>
                      <div className="space-y-2">
                        {p.steps.map((step, i) => (
                          <div
                            key={i}
                            className="rounded-lg border border-blue-100 bg-white p-3 phone:p-2"
                          >
                            <pre className="whitespace-pre-wrap font-sans text-sm text-warm-700">
                              <WorkedText text={step} />
                            </pre>
                          </div>
                        ))}
                      </div>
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
          highlightElements={p.compound.elements.map((e) => e.symbol)}
          highlightLabel={p.compound.formula}
        />
      )}
    </div>
  );
}

export default Level3;
