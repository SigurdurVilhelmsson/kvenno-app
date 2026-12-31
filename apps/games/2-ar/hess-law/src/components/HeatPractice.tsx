/**
 * Problems answered with one number, behind a teaching page: the screen Varmamælingar, Frá
 * grömmum í kJ and Tengjaorka share. The page comes first, then the problems on the shared practice loop
 * (`docs/game-ux-standard.md`): answer, `Athuga`, one second try, then the answer, ending
 * `N af M rétt`. A first wrong try names the slip behind the number where the problem knows
 * it, and the relation to go back to where it does not; the last verdict shows the worked
 * solution.
 */

import { useEffect, useRef, type ReactNode } from 'react';

import {
  ActionButton,
  FeedbackPanel,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  DECIMAL_INPUT_PROPS,
  parseStudentNumber,
  useArmedSince,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
  isEnterPress,
} from '@shared/utils';

import type { HeatProblem, HeatSlip } from '../data/heat-problem';
import { within } from '../engine/varmi';
import { toggleSign } from '../utils/sign';
import { heatMethod } from '../utils/slips';

interface Props {
  /** The section's name, on its bar and its result. */
  title: string;
  problems: readonly HeatProblem[];
  /** The boxes of the teaching page, read before the problems and again from `Skýring`. */
  teaching: ReactNode;
  /** One or two sentences under the count: what the problems come down to. */
  summary: string;
  /**
   * Called once, when the result opens: how many of the problems were answered right, out
   * of how many. A right second try counts.
   */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

/** What the menu hands a section: where its count goes, and the way back. */
export type HeatSectionProps = Pick<Props, 'onComplete' | 'onBack'>;

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

/** The slip a wrong answer matches, if any. */
export function matchSlip(value: number, slips: readonly HeatSlip[]): HeatSlip | null {
  return slips.find((s) => within(value, s.value)) ?? null;
}

export function HeatPractice({ title, problems, teaching, summary, onComplete, onBack }: Props) {
  // Taught before it is asked; the Skýring link under the problems leads back here.
  const [phase, setPhase] = useKept<'skilja' | 'aefa'>('HeatPractice.phase', 'skilja');
  // Opened again from `Skýring`, the page leads back to a problem already begun.
  const [begun, setBegun] = useKept('HeatPractice.begun', false);
  // One problem at a time, one second try, then the answer (docs/game-ux-standard.md).
  const run = usePracticeRun(problems.length);
  const { index, answered, done, correctCount, total } = run;
  const [typed, setTyped] = useKept('HeatPractice.typed', '');
  // Said in place of a verdict where the text typed is not a number: no try is used.
  const [invalid, setInvalid] = useKept<string | null>('HeatPractice.invalid', null);
  const [retrying, setRetrying] = useKept('HeatPractice.retrying', false);
  const [round, setRound] = useKept('HeatPractice.round', 0);

  const problem = problems[Math.min(index, problems.length - 1)];
  const value = parseStudentNumber(typed.replace(/^\+/, '').replace(/^−/, '-'));

  // A screen swap (the teaching page, the problems, the result, a new run) starts at the top
  // with the section's name focused. Each new problem brings the card's top back and focuses
  // its name.
  useScreenTop(phase === 'skilja' ? 'skilja' : done ? 'done' : `aefa-${round}`, {
    anyWidth: true,
  });
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true });
  const questionRef = useRef<HTMLDivElement>(null);
  const answerRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const verdictRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // After Athuga: the question through Næsta if it fits, else the answer, else the verdict
  // at the top, and focus on the verdict, not on Næsta (design P3).
  useRevealAfterCommit(
    answered,
    () => ({
      bottom: nextRef.current,
      tops: [questionRef.current, answerRef.current, verdictRef.current],
      focus: verdictRef.current,
    }),
    { anyWidth: true }
  );
  // "Reyna aftur" takes the verdict away: focus returns to the field, which still holds what
  // was typed.
  useRevealAfterCommit(
    retrying && !answered,
    () => ({
      bottom: checkRef.current,
      tops: [questionRef.current],
      focus: fieldRef.current,
    }),
    { anyWidth: true }
  );

  // The result is recorded when its screen opens: there is no button to "finish" the practice.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  // The row under the verdict is a second <PracticeActions>, so its guard against a double
  // press does not reach the Athuga that comes back above it, nor Enter in the field, where
  // focus goes after "Reyna aftur". What was typed stays for the second try, so the screen
  // drops a check within 400 ms of "Reyna aftur" itself: it would spend that try unchanged.
  const afterRetry = useArmedSince();
  const handleCheck = afterRetry.guard(() => {
    if (answered || typed.trim() === '') return;
    // Text that is not a number is asked for again, not marked wrong.
    if (!Number.isFinite(value)) {
      setInvalid(`Skrifaðu svarið sem tölu í ${problem.unit}, t.d. −2,5.`);
      return;
    }
    setInvalid(null);
    run.check(within(value, problem.answer));
  });
  const clearItem = () => {
    setTyped('');
    setInvalid(null);
    setRetrying(false);
  };
  const handleRetry = () => {
    afterRetry.mark();
    run.retry();
    setRetrying(true);
  };
  const handleNext = () => {
    clearItem();
    run.next();
  };
  const handleAgain = () => {
    clearItem();
    setRound((n) => n + 1);
    run.restart();
  };

  /** The reason under the verdict. The first wrong one says what is wrong, not the answer. */
  const reason = (): string => {
    const worked = [...problem.steps.map((step, i) => `${i + 1}. ${step}`), problem.source].join(
      '\n'
    );
    if (run.isRight) return worked;
    const slip = matchSlip(value, problem.slips)?.text ?? null;
    if (!run.showAnswer) return slip ?? heatMethod(problem.topic);
    return [`Rétt svar: ${problem.answerText} ${problem.unit}`, slip, worked]
      .filter(Boolean)
      .join('\n');
  };

  // --- Teaching page ---
  if (phase === 'skilja') {
    return (
      <div className={PAGE}>
        <div className="mx-auto max-w-3xl">
          <SectionBar title={title} onBack={onBack} />
          <div className="mb-4 space-y-5 rounded-xl bg-white p-4 shadow-lg sm:p-6 md:p-8 phone:mb-3 phone:space-y-3 phone:p-3">
            {teaching}
          </div>
          <div className="flex">
            <ActionButton
              onClick={() => {
                setBegun(true);
                setPhase('aefa');
              }}
            >
              {begun ? 'Áfram' : 'Byrja'}
            </ActionButton>
          </div>
        </div>
      </div>
    );
  }

  // --- Result ---
  if (done) {
    return (
      <div className={`${PAGE} flex items-center justify-center`}>
        <div className="w-full">
          <ResultScreen
            title={title}
            correct={correctCount}
            total={total}
            onMenu={onBack}
            onAgain={handleAgain}
          >
            {summary}
          </ResultScreen>
        </div>
      </div>
    );
  }

  // --- Practice ---
  return (
    <div className={PAGE}>
      <div className="mx-auto max-w-3xl">
        <SectionBar title={title} onBack={onBack} position={{ current: index + 1, total }} />
        <div ref={cardRef} className="space-y-3 rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3">
          <div ref={questionRef} className="space-y-2">
            <h2 data-item-start className="text-lg font-bold text-warm-800">
              {problem.name}
            </h2>
            <p className="text-sm text-warm-700">{problem.setting}</p>
            <ul className="space-y-0.5 font-mono text-sm text-warm-900">
              {problem.given.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <p className="font-semibold text-warm-900">{problem.question}</p>
          </div>

          {/* What was typed stays in the field for the second try. */}
          <div ref={answerRef} className="flex items-center gap-2">
            <input
              ref={fieldRef}
              {...DECIMAL_INPUT_PROPS}
              autoComplete="off"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (!isEnterPress(e)) return;
                e.preventDefault();
                handleCheck();
              }}
              enterKeyHint="done"
              disabled={answered}
              aria-label={`Svar í ${problem.unit}`}
              className="w-36 min-w-0 rounded-lg border-2 border-warm-300 px-3 py-2 text-center font-mono text-lg focus:border-kvenno-orange focus:outline-none disabled:bg-warm-100"
            />
            {/* The decimal keypad has no minus key on an iPhone. Touch screens only, as in part 3. */}
            <button
              type="button"
              onClick={() => setTyped(toggleSign(typed))}
              disabled={answered}
              aria-label="Skipta um formerki"
              className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-warm-300 bg-white font-mono text-lg text-warm-700 disabled:opacity-50 pointer-coarse:inline-flex"
            >
              ±
            </button>
            <span className="font-mono text-warm-700">{problem.unit}</span>
          </div>

          {!answered && invalid && (
            <p role="alert" className="text-sm font-semibold text-amber-800">
              {invalid}
            </p>
          )}

          {/* Athuga and Næsta are separate elements, never one button relabelled: the row
              after a check mounts with the verdict, and ignores a press for 400 ms. */}
          {!answered && (
            <PracticeActions
              run={run}
              onCheck={handleCheck}
              onRetry={handleRetry}
              onNext={handleNext}
              canCheck={typed.trim() !== ''}
              checkRef={checkRef}
            />
          )}

          {/* The verdict: the region focus moves to after Athuga (P3). The panel prints
              `Rétt!` or `Rangt` itself. */}
          {answered && (
            <div
              ref={verdictRef}
              role="group"
              tabIndex={-1}
              aria-label="Niðurstaða"
              className="focus:outline-none"
            >
              <FeedbackPanel
                feedback={{ isCorrect: run.isRight, explanation: reason() }}
                config={{
                  showExplanation: true,
                  showMisconceptions: false,
                  showRelatedConcepts: false,
                  showNextSteps: false,
                }}
              />
            </div>
          )}

          {answered && (
            <PracticeActions
              run={run}
              onCheck={handleCheck}
              onRetry={handleRetry}
              onNext={handleNext}
              nextRef={nextRef}
            />
          )}

          <div className="text-center">
            <button
              type="button"
              onClick={() => setPhase('skilja')}
              className="text-sm text-teal-700 underline pointer-coarse:-my-3 pointer-coarse:py-3"
            >
              Skýring
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
