import { useEffect, useRef, useState } from 'react';

import {
  ExtraMark,
  FeedbackPanel,
  type HintCost,
  HintButton,
  PracticeActions,
  PracticeFrame,
  type PracticeRun,
  ResultScreen,
  SectionBar,
  useRunWithExtras,
} from '@shared/components';
import {
  focusTarget,
  parseStudentNumber,
  revealSpan,
  shuffleArray,
  useArmedSince,
  useIsWide,
  useScreenTop,
  isEnterPress,
} from '@shared/utils';

import { Problem, ProblemType } from '../types';
import { generateUnitProblem, type UnitProblemType } from '../utils/concentration-units';
import { generateProblem } from '../utils/problem-generator';
import {
  checkAnswer,
  diagnoseAnswer,
  formatAnswer,
  matchedSlip,
  validateInput,
} from '../utils/validation';
import { FormulaCard } from './FormulaCard';
import { StepBySolution } from './StepBySolution';

const TITLE = '3. Reikna styrk og þynningu';

/**
 * What a right answer is told when a hint did its work for it (Siggi,
 * 2026-12-23: after a hint that leaves only arithmetic the item is not
 * counted; REVIEW-QUEUE C3 for a hint that states the answer). Every problem's
 * hints run the same way: the formula, then the numbers put into it, then the
 * answer. The first is an ordinary hint and costs nothing.
 */
export const HINT_NOT_COUNTED: Record<2 | 3, string> = {
  2: 'Vísbendingin sýndi útreikninginn, svo svarið telst ekki með.',
  3: 'Síðasta vísbendingin gaf svarið, svo svarið telst ekki með.',
};

/**
 * What the button for the next hint says, by how many are open (Siggi,
 * 2026-12-24: a hint that keeps the answer from counting says so on its
 * button before it opens). The first hint is the formula and costs nothing.
 */
const NEXT_HINT_COSTS: (HintCost | undefined)[] = [undefined, 'arithmetic', 'answer'];

interface Level3Props {
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

interface ProblemSet {
  /** The problems the level counts. */
  taught: Problem[];
  /** Ítarefni: offered after the result, marked, never counted. */
  extras: Problem[];
}

/**
 * Pre-generate one set. Ten counted: 4 easier, 4 harder, each group shuffled,
 * then massaprósenta and mólhlutfall (year-1 plan item 15). One in ppm or ppb
 * follows as Ítarefni (Siggi, 2026-12-24).
 */
function generateAllProblems(): ProblemSet {
  const easyTypes: ProblemType[] = ['molarity', 'dilution', 'molarity', 'dilution'];
  const hardTypes: ProblemType[] = [
    'molarityFromMass',
    'massFromMolarity',
    'mixing',
    'molarityFromMass',
  ];
  const gen = (types: ProblemType[], diff: 'easy' | 'medium') =>
    shuffleArray(types).map((type) => {
      let p = generateProblem(diff);
      while (p.type !== type) p = generateProblem(diff);
      return p;
    });
  const units = shuffleArray<UnitProblemType>(['massPercent', 'moleFraction']).map(
    generateUnitProblem
  );
  return {
    taught: [...gen(easyTypes, 'easy'), ...gen(hardTypes, 'medium'), ...units],
    extras: [generateUnitProblem('ppm')],
  };
}

/**
 * Part 3 — ten calculations in one practice run
 * (`docs/game-ux-standard.md`), ending in `N af M rétt`.
 *
 * A wrong first try says which slip the number came from, where it matches
 * one, and does not give the answer; `Reyna aftur` reopens the field with the
 * number still in it. The answer and the worked solution are shown with a
 * right answer and after a second wrong one. Up to three hints open one at a
 * time above the field. The first, the formula, costs nothing; a right answer
 * checked with the second or the third open is not counted, and its verdict
 * says so (`HINT_NOT_COUNTED`).
 *
 * A problem in ppm or ppb is Ítarefni (Siggi, 2026-12-24): the result offers
 * it, it carries the mark, and it leads back to the same result uncounted. No
 * hint costs anything there, so none of its buttons warns.
 *
 * The formula card is reference: beside the question on a laptop, under it
 * everywhere else.
 */
export function Level3({ onComplete, onBack }: Level3Props) {
  const [problems, setProblems] = useState<ProblemSet>(generateAllProblems);
  const parts = useRunWithExtras(problems.taught.length, problems.extras.length);
  const { showResult, correctCount, total } = parts;
  // Right answers a hint had worked out.
  const [uncounted, setUncounted] = useState(0);
  const counted = correctCount - uncounted;

  // The practice, its result and the Ítarefni problem each replace the screen:
  // it opens at its heading.
  useScreenTop(parts.screenKey, { anyWidth: true });

  // The result is recorded as its screen opens; there is no button to finish.
  // It is the taught problems' result, so coming back from the Ítarefni one
  // records nothing new.
  const taughtDone = showResult || parts.inExtras;
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (taughtDone) report.current(counted, total);
  }, [taughtDone, counted, total]);

  if (showResult) {
    // No pass mark: the level is done once the set is, whatever the count
    // (decision 58 (b)).
    //
    // A new set: the worked solution to every problem in the old one has
    // just been shown, so replaying it would test copying, not calculating.
    return (
      <ResultScreen
        title={TITLE}
        correct={counted}
        total={total}
        onMenu={onBack}
        onAgain={() => {
          setProblems(generateAllProblems());
          setUncounted(0);
          parts.restart();
        }}
        onExtras={parts.openExtras}
      />
    );
  }

  return (
    <Level3Run
      key={parts.screenKey}
      run={parts.run}
      problems={parts.inExtras ? problems.extras : problems.taught}
      extra={parts.inExtras}
      onHintAnswered={() => setUncounted((n) => n + 1)}
      onBack={onBack}
    />
  );
}

interface Level3RunProps {
  /** The run on screen: over the counted problems, or over the Ítarefni one. */
  run: PracticeRun;
  problems: Problem[];
  extra: boolean;
  /** A right answer to a counted problem that a hint had worked out. */
  onHintAnswered: () => void;
  onBack: () => void;
}

function Level3Run({ run, problems, extra, onHintAnswered, onBack }: Level3RunProps) {
  const { index, answered, total } = run;
  const [input, setInput] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const [hintLevel, setHintLevel] = useState(0);
  // Which hint had worked out the right answer on this problem.
  const [helped, setHelped] = useState<2 | 3 | null>(null);
  const [retries, setRetries] = useState(0);
  const fieldRef = useRef<HTMLInputElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const wide = useIsWide();
  // `Reyna aftur` hands focus back to the field with the answer still in it:
  // a second Enter within 400 ms would check the same answer and spend the
  // second try, as a second tap on the button would but for its own guard.
  const afterRetry = useArmedSince(400);

  // Each hint adds a line above the answer field. A phone keeps the field and
  // Athuga on screen with the new hint. After the third, the button that was
  // pressed is gone, so focus moves to the hints.
  useEffect(() => {
    if (hintLevel === 0) return;
    const id = requestAnimationFrame(() => {
      const actions = cardRef.current?.querySelector<HTMLElement>('[data-practice-actions]');
      revealSpan(actions ?? null, [hintRef.current]);
      if (hintLevel >= 3) focusTarget(hintRef.current);
    });
    return () => cancelAnimationFrame(id);
  }, [hintLevel]);

  const problem = problems[index];
  const known = run.isRight || run.showAnswer;
  const unit = problem.unit ? ` ${problem.unit}` : '';

  const check = () => {
    if (answered) return;
    const v = validateInput(input);
    if (!v.valid) {
      if (v.error) setInputError(v.error);
      return;
    }
    setInputError(null);
    const right = checkAnswer(v.value!, problem.answer);
    if (right && hintLevel >= 2 && !extra) {
      setHelped(hintLevel >= 3 ? 3 : 2);
      onHintAnswered();
    }
    run.check(right);
  };
  const retry = () => {
    afterRetry.mark();
    run.retry();
    setRetries((n) => n + 1);
  };
  const next = () => {
    setInput('');
    setInputError(null);
    setHintLevel(0);
    setHelped(null);
    run.next();
  };

  // The panel prints the verdict itself, `Rétt!` or `Rangt`. A first wrong try
  // is told which slip its number came from, never the answer.
  const slip = answered
    ? diagnoseAnswer(parseStudentNumber(input), problem.answer, problem.wrongRoutes)
    : '';
  // After the last try, a slip it can name; how far off the number was no
  // longer helps once the answer stands beside it.
  const namedSlip = answered
    ? matchedSlip(parseStudentNumber(input), problem.wrongRoutes)
    : undefined;
  const answerLine = `Rétt svar: ${formatAnswer(problem.answer)}${unit}`;
  const rightLine =
    run.isRight && helped ? `${HINT_NOT_COUNTED[helped]}\n${answerLine}` : answerLine;

  const card = (
    <div
      ref={cardRef}
      className="min-w-0 flex-1 rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3"
    >
      <PracticeFrame
        itemKey={String(index)}
        answered={answered}
        retries={retries}
        retryFocus={() => fieldRef.current}
        prompt={
          <>
            <p className="text-sm font-semibold text-warm-500">
              {problem.description}
              {extra && <ExtraMark afterWords className="ml-2 align-middle" />}
            </p>
            <p className="mt-1 text-lg font-medium text-warm-800 phone:text-base">
              {problem.question}
            </p>
          </>
        }
        control={
          <>
            {hintLevel > 0 && (
              <div
                ref={hintRef}
                className="mb-3 rounded-lg border border-yellow-300 bg-yellow-50 p-3 phone:mb-2 phone:p-2"
              >
                {problem.hints.slice(0, hintLevel).map((h, i) => (
                  <p key={i} className="text-sm text-yellow-900">
                    <span className="font-semibold">Vísbending {i + 1}:</span> {h}
                  </p>
                ))}
              </div>
            )}
            <div className="flex items-end gap-2">
              <div className="min-w-0 flex-1">
                <label
                  htmlFor="lausnir-l3-answer"
                  className="mb-1 block text-sm font-semibold text-warm-700"
                >
                  Svar (má muna 2 %):
                </label>
                <input
                  ref={fieldRef}
                  id="lausnir-l3-answer"
                  type="text"
                  inputMode="decimal"
                  value={input}
                  onChange={(e) => {
                    setInput(e.target.value);
                    setInputError(null);
                  }}
                  onKeyDown={(e) => {
                    if (isEnterPress(e)) afterRetry.guard(check)();
                  }}
                  enterKeyHint="done"
                  autoComplete="off"
                  disabled={answered}
                  aria-invalid={inputError ? true : undefined}
                  aria-describedby={inputError ? 'lausnir-l3-error' : undefined}
                  className={`w-full rounded-lg border-2 px-4 py-3 text-center text-lg font-bold outline-none transition-colors disabled:bg-warm-50 ${
                    inputError ? 'border-red-500' : 'border-warm-300 focus:border-kvenno-orange'
                  }`}
                />
              </div>
              {problem.unit && (
                <div className="pb-3 text-lg font-bold text-warm-600">{problem.unit}</div>
              )}
            </div>
            {inputError && (
              <p id="lausnir-l3-error" className="mt-1 text-sm text-red-600">
                {inputError}
              </p>
            )}
          </>
        }
        verdict={
          answered ? (
            <div className="space-y-3 phone:space-y-2">
              <FeedbackPanel
                key={`${index}-${run.attempts}`}
                feedback={{
                  isCorrect: run.isRight,
                  explanation: known ? rightLine : slip,
                  misconception: run.showAnswer ? namedSlip : undefined,
                }}
                config={{
                  showExplanation: true,
                  showMisconceptions: run.showAnswer && namedSlip !== undefined,
                  showRelatedConcepts: false,
                  showNextSteps: false,
                }}
              />
              {known && <StepBySolution problem={problem} />}
            </div>
          ) : null
        }
        actions={
          <PracticeActions
            run={run}
            onCheck={check}
            onRetry={retry}
            onNext={next}
            canCheck={input.trim() !== ''}
            secondary={
              hintLevel < 3 ? (
                <HintButton
                  onClick={() => setHintLevel((h) => Math.min(3, h + 1))}
                  costs={extra ? undefined : NEXT_HINT_COSTS[hintLevel]}
                />
              ) : undefined
            }
          />
        }
      />
    </div>
  );

  return (
    <div className={`mx-auto ${wide ? 'max-w-6xl' : 'max-w-lg'}`}>
      <SectionBar title={TITLE} onBack={onBack} position={{ current: index + 1, total }} />
      {/* One tree at every width, so resizing a window takes no field away
          from under the student: only the classes change. */}
      <div className={wide ? 'flex items-start gap-6' : ''}>
        {card}
        <div className={wide ? 'w-72 shrink-0' : 'mt-4 phone:mt-3'}>
          <FormulaCard extra={extra} />
        </div>
      </div>
    </div>
  );
}

export default Level3;
