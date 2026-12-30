import { useEffect, useRef } from 'react';

import {
  FeedbackPanel,
  OptionList,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  STEP_CHIP,
  VerdictDetail,
  usePracticeRun,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  formatDecimal,
  parseStudentNumber,
  shuffleArray,
  useArmedSince,
  useIsWide,
  useScreenTop,
} from '@shared/utils';

import { YIELD_PROBLEMS, molarMassTable, type YieldProblem } from '../data/yieldProblems';
import {
  isRightMass,
  isRightPercent,
  limitingPickSlip,
  percentSlip,
  theoreticalSlip,
} from '../utils/slips';
import { fourText } from '../utils/worked';
import { AnswerField } from './AnswerField';
import { YieldIntro } from './YieldIntro';
import { YieldWork, type YieldPart } from './YieldWork';

interface Level3Props {
  /** The section's name, as its menu card has it. */
  title: string;
  /** Called when the result opens, with what the run came to. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

/**
 * Part 3 — takmarkandi hvarfefni og heimtur, í grömmum.
 *
 * **Parts 1 and 2 draw molecules; this level weighs them.** That is the book's
 * own progression: `ch04/m68714` introduces the limiting reactant with a
 * picture of sandwiches and then does the whole thing in grams, because a
 * chemist never counts molecules. So the concept is taught visually and
 * applied quantitatively, which is what an Apply phase is for — and it is
 * where Siggi's 2026-08-29 ruling sends this material, there being no Level 4.
 *
 * **The molar masses are printed, deliberately.** Masking them would leave the
 * level answerable only by someone who had memorised a periodic table, which
 * is not what it is assessing. `1-ar/lotukerfid` learnt that the hard way:
 * removing an answer leak there removed the student's only route to the
 * answer, and the route had to be put back on purpose.
 *
 * **One run of fifteen steps** (`docs/game-ux-standard.md`): each problem is
 * three steps that each have an answer, so the bar counts steps and the result
 * is `N af 15 rétt`. Which reactant is limiting has two options and so one
 * try; the two masses typed have two, and a wrong first one is told the
 * mistake its number makes (`utils/slips.ts`), never the answer. What a step
 * found stays on the card for the next step, which needs it. Each step's final
 * verdict brings its own working, and the last one the whole calculation.
 *
 * **One page comes first** (`YieldIntro`): the level asks with three words,
 * fræðilegar heimtur, raunheimtur and prósentuheimtur, and in grams, and
 * nothing before it said what any of them is (clarity review, 2026-12-26).
 */

const TOTAL = YIELD_PROBLEMS.length;
/** Three steps a problem: the limiting reactant, the theoretical yield, the percent yield. */
const STEPS = ['limiting', 'theoretical', 'percent'] as const;
const TOTAL_STEPS = TOTAL * STEPS.length;

const decimals = (value: number, places = 2) => formatDecimal(value, places);

/** Said under the field for an entry that is no number. It is not a try. */
export const UNREADABLE_ANSWER =
  'Ég gat ekki lesið töluna. Skrifaðu hana með kommu, til dæmis 12,5.';
/** Said under the field for zero or less, which no mass or yield here is. It is not a try. */
export const NOT_POSITIVE = 'Svarið er stærra en núll. Skrifaðu tölu, t.d. 12,5.';

const LIMITING_QUESTION = 'Hvort hvarfefnið er takmarkandi?';

/** The parts of the calculation a step's answer brings with it: its own, and all of them last. */
const SHOWN: Record<(typeof STEPS)[number], readonly YieldPart[]> = {
  limiting: ['limiting'],
  theoretical: ['theoretical'],
  percent: ['limiting', 'theoretical', 'percent'],
};

/** The working under a verdict, once the step's answer is out. */
function Worked({ problem, step }: { problem: YieldProblem; step: (typeof STEPS)[number] }) {
  return (
    <div className="space-y-2">
      <VerdictDetail>
        <h2 className="mb-1 font-semibold">Útreikningur</h2>
        <YieldWork work={problem.work} parts={SHOWN[step]} />
      </VerdictDetail>
      {step === 'percent' && <p className="text-sm text-warm-600">{problem.context}</p>}
    </div>
  );
}

export function Level3({ title, onBack, onComplete }: Level3Props) {
  const [problems, setProblems] = useKept('Level3.problems', () => shuffleArray(YIELD_PROBLEMS));
  const run = usePracticeRun(TOTAL_STEPS, {
    group: STEPS.length,
    question: () => `${reaction.equation}. ${question}`,
  });
  const { index, answered, done } = run;
  const problemIndex = Math.floor(index / STEPS.length);
  const stepNumber = (index % STEPS.length) + 1;
  const step = STEPS[stepNumber - 1];
  const problem = problems[problemIndex];
  const { reaction, result, work } = problem;

  const [started, setStarted] = useKept('Level3.started', false);
  const [selected, setSelected] = useKept<string | null>('Level3.selected', null);
  const [input, setInput] = useKept('Level3.input', '');
  // The number the verdict on screen is about.
  const [given, setGiven] = useKept<number | null>('Level3.given', null);
  const [alert, setAlert] = useKept<string | null>('Level3.alert', null);
  const [retries, setRetries] = useKept('Level3.retries', 0);

  const wide = useIsWide();
  const inputRef = useRef<HTMLInputElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // The page before the problems, the problems and the result each open at the
  // top of the page, at every width: the button that brought them has gone.
  useScreenTop(`${started}:${done}`, {
    anyWidth: true,
    focus: started ? undefined : headingRef,
  });

  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(run.correctCount, TOTAL_STEPS);
  }, [done, run.correctCount]);

  // `Reyna aftur` hands focus back to the field with the answer still in it:
  // Enter there within 400 ms would check the same answer again.
  const afterRetry = useArmedSince(400);

  const clearStep = () => {
    setSelected(null);
    setInput('');
    setGiven(null);
    setAlert(null);
  };

  if (!started) {
    return (
      <YieldIntro
        title={title}
        headingRef={headingRef}
        onStart={() => setStarted(true)}
        onBack={onBack}
      />
    );
  }

  // ==================== RESULT ====================
  if (done) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white p-4 phone:p-2">
        <ResultScreen
          title={title}
          correct={run.correctCount}
          total={TOTAL_STEPS}
          onMenu={onBack}
          onAgain={() => {
            if (run.restart().fresh) setProblems(shuffleArray(YIELD_PROBLEMS));
            clearStep();
          }}
        />
      </div>
    );
  }

  // ==================== PRACTICE ====================
  const masses = molarMassTable(problem);
  const theoretical = `${fourText(work.theoreticalGrams)} g`;
  const percent = `${decimals(work.percent, 1)} %`;

  const check = () => {
    if (answered) return;
    if (step === 'limiting') {
      if (selected !== null) run.check(selected === result.limitingFormula);
      return;
    }
    if (!input.trim()) return;
    const value = parseStudentNumber(input);
    if (Number.isNaN(value)) {
      setAlert(UNREADABLE_ANSWER);
      return;
    }
    if (value <= 0) {
      setAlert(NOT_POSITIVE);
      return;
    }
    setAlert(null);
    setGiven(value);
    run.check(
      step === 'theoretical'
        ? isRightMass(value, result.theoreticalGrams)
        : isRightPercent(value, result.percent)
    );
  };

  // The answer is out: after a right answer, or a wrong one with no try left.
  const known = answered && (run.isRight || run.showAnswer || step === 'limiting');
  const feedback = (): { explanation: string; misconception?: string } => {
    if (step === 'limiting') {
      return run.isRight
        ? { explanation: `${result.limitingFormula} klárast fyrst.` }
        : {
            explanation: `Rétt svar: ${result.limitingFormula}.`,
            misconception: limitingPickSlip(problem, selected),
          };
    }
    if (step === 'theoretical') {
      if (run.isRight) {
        return {
          explanation: `Fræðilegar heimtur eru ${theoretical} af ${problem.productFormula}.`,
        };
      }
      return {
        explanation: run.showAnswer
          ? `Rétt svar: ${theoretical}.`
          : theoreticalSlip(problem, given ?? 0),
      };
    }
    if (run.isRight) return { explanation: `Prósentuheimtur eru ${percent}.` };
    return {
      explanation: run.showAnswer ? `Rétt svar: ${percent}.` : percentSlip(problem, given ?? 0),
    };
  };

  const question =
    step === 'limiting'
      ? LIMITING_QUESTION
      : step === 'theoretical'
        ? `Hve mikið af ${problem.productFormula} getur mest myndast (fræðilegar heimtur)?`
        : 'Hve mörg prósent fengust af fræðilegu heimtunum (prósentuheimtur)?';

  const massTile = (formula: string, grams: number) => (
    <div className="rounded-lg border-2 border-warm-200 p-2 text-center sm:p-3">
      <div className="font-mono text-warm-800">{formula}</div>
      <div className="whitespace-nowrap text-lg font-bold text-warm-900 sm:text-xl">
        {decimals(grams)} g
      </div>
    </div>
  );

  // The working, once the step's answer is out: under the verdict on a phone,
  // and on a laptop under the action row, beside the verdict, so both show without a scroll.
  const worked = known ? <Worked problem={problem} step={step} /> : null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white p-4 phone:p-2">
      <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-lg phone-land:max-w-none'}`}>
        <SectionBar
          title={title}
          onBack={onBack}
          position={{ current: index + 1, total: TOTAL_STEPS }}
        />

        <div className="rounded-2xl bg-white p-4 shadow-lg sm:p-6 phone:p-3">
          <PracticeFrame
            itemKey={`${problemIndex}:${step}`}
            answered={answered}
            retries={retries}
            retryFocus={() => inputRef.current}
            prompt={
              <div className="space-y-3 phone:space-y-2">
                {/* Which problem, and which of its steps. Grey, as every chip that names a step. */}
                <span
                  className={`inline-block rounded-full border px-3 py-1 text-xs ${STEP_CHIP.other}`}
                >
                  Dæmi {problemIndex + 1} af {TOTAL} · Skref {stepNumber} af {STEPS.length}
                </span>
                <p
                  id="takmarkandi-l3-equation"
                  className="text-center font-mono text-lg text-warm-800"
                >
                  {reaction.equation}
                </p>
                <div id="takmarkandi-l3-masses" className="grid grid-cols-2 gap-3 phone:gap-2">
                  {massTile(reaction.reactant1.formula, problem.gramsR1)}
                  {massTile(reaction.reactant2.formula, problem.gramsR2)}
                </div>
                {/* The student's route to the answer, printed on purpose. */}
                <div className="rounded-lg bg-warm-50 p-3 text-sm phone:p-2">
                  <p className="mb-1 font-semibold text-warm-700">Mólmassar</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-warm-700">
                    {masses.map((m) => (
                      <span key={m.formula} className="whitespace-nowrap">
                        {m.formula}: {fourText(m.mass)} g/mól
                      </span>
                    ))}
                  </div>
                </div>
                {/* What the steps before this one found: this step works from it. */}
                {step !== 'limiting' && (
                  <div
                    id="takmarkandi-l3-given"
                    className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900 phone:p-2"
                  >
                    {step === 'theoretical' ? (
                      <p>
                        Takmarkandi hvarfefni: <strong>{result.limitingFormula}</strong>
                      </p>
                    ) : (
                      <>
                        <p>
                          Fræðilegar heimtur:{' '}
                          <strong className="whitespace-nowrap">
                            {theoretical} af {problem.productFormula}
                          </strong>
                        </p>
                        <p>
                          Raunheimtur:{' '}
                          <strong className="whitespace-nowrap">
                            {decimals(result.actualGrams)} g af {problem.productFormula}
                          </strong>
                        </p>
                      </>
                    )}
                  </div>
                )}
                <p id="takmarkandi-l3-question" className="font-semibold text-warm-800">
                  {question}
                </p>
              </div>
            }
            control={
              step === 'limiting' ? (
                <OptionList
                  options={[reaction.reactant1, reaction.reactant2].map((r) => ({
                    id: r.formula,
                    label: r.formula,
                  }))}
                  label={LIMITING_QUESTION}
                  selected={selected}
                  onSelect={setSelected}
                  disabled={answered}
                  className="grid-cols-2 gap-3"
                  centered
                  large
                  optionClassName="py-3 font-mono"
                />
              ) : (
                <AnswerField
                  id="takmarkandi-l3-answer"
                  unit={step === 'theoretical' ? 'g' : '%'}
                  value={input}
                  onChange={(value) => {
                    setInput(value);
                    setAlert(null);
                  }}
                  onEnter={afterRetry.guard(check)}
                  inputRef={inputRef}
                  placeholder={step === 'theoretical' ? '0,00' : '0,0'}
                  readOnly={answered}
                  alert={alert}
                />
              )
            }
            verdict={
              answered ? (
                <div className="space-y-3 phone:space-y-2">
                  <FeedbackPanel
                    key={`${index}-${run.attempts}`}
                    feedback={{ isCorrect: run.isRight, ...feedback() }}
                    config={{ showExplanation: true, showMisconceptions: !run.isRight }}
                  />
                  {!wide && worked}
                </div>
              ) : null
            }
            actions={
              <div className="space-y-4">
                <PracticeActions
                  // Two options have no second try: it could only be the other one.
                  run={step === 'limiting' ? { ...run, canRetry: false } : run}
                  onCheck={check}
                  onRetry={() => {
                    afterRetry.mark();
                    run.retry();
                    setRetries((n) => n + 1);
                  }}
                  onNext={() => {
                    clearStep();
                    run.next();
                  }}
                  canCheck={step === 'limiting' ? selected !== null : input.trim() !== ''}
                />
                {wide && worked}
              </div>
            }
          />
        </div>
      </div>
    </div>
  );
}

export default Level3;
