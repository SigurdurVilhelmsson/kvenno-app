import { useEffect, useRef } from 'react';

import {
  ActionButton,
  FeedbackPanel,
  HintButton,
  InfoBox,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  useArmedSince,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
  isEnterPress,
} from '@shared/utils';

import { isIon, oxidationRules, problems } from '../data/oxidation-numbers';
import { HINT_GAVE_ANSWER, parseWholeNumber } from '../utils/answers';
import { signed, sumSlip, sumWorked } from '../utils/slips';
import { HalfBox } from './HalfBox';

export { problems } from '../data/oxidation-numbers';

interface Level1Props {
  /**
   * Called once, when the result opens: how many problems were answered right, out of how
   * many. A right second try counts. A right answer given with a hint open that states it
   * does not (REVIEW-QUEUE C3).
   */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

/** What the student typed, as a number: a whole number, or a decimal to be told it is wrong. */
function readNumber(text: string): number {
  const whole = parseWholeNumber(text);
  return Number.isNaN(whole) ? Number(text.trim().replace(',', '.')) : whole;
}

/** The section's name, on its menu card, its bar and its result. */
export const LEVEL1_TITLE = '1. Oxunartölur';

export function Level1({ onComplete, onBack }: Level1Props) {
  const title = LEVEL1_TITLE;
  // Taught before it is asked: what a redox reaction is, then the six rules.
  const [page, setPage] = useKept<0 | 1 | 'practice'>('Level1.page', 0);
  // One item at a time, one second try, then the answer (docs/game-ux-standard.md).
  const run = usePracticeRun(problems.length);
  const { index, answered, done, correctCount, total } = run;
  const [userAnswer, setUserAnswer] = useKept('Level1.userAnswer', '');
  const [showHint, setShowHint] = useKept('Level1.showHint', false);
  // Set only by the hint button, so the hint takes focus when it is asked for.
  const [hintAsked, setHintAsked] = useKept('Level1.hintAsked', false);
  // The right answer on screen was one the open hint had stated: said, and not counted.
  const [gaveAway, setGaveAway] = useKept('Level1.gaveAway', false);
  const [invalid, setInvalid] = useKept('Level1.invalid', false);
  const [retrying, setRetrying] = useKept('Level1.retrying', false);
  const [round, setRound] = useKept('Level1.round', 0);

  const problem = problems[index];

  // A screen swap (a teaching page, the questions, the result, a new run) starts at the top
  // with the section's name focused. Each new question brings the card's top back and
  // focuses the question.
  useScreenTop(page === 'practice' ? (done ? 'done' : `play-${round}`) : `page-${page}`, {
    anyWidth: true,
  });
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true });
  const questionRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // After Athuga: the question through Næsta if it fits, else the verdict at the top, and
  // focus on the verdict, not on Næsta, so a second Enter lands on nothing (design P3).
  useRevealAfterCommit(
    answered,
    () => ({
      bottom: nextRef.current,
      tops: [questionRef.current, feedbackRef.current],
      focus: feedbackRef.current,
    }),
    { anyWidth: true }
  );
  // "Reyna aftur" takes the verdict away: focus returns to the field, which still holds
  // what was typed, to be corrected.
  useRevealAfterCommit(
    retrying && !answered,
    () => ({
      bottom: checkRef.current,
      tops: [questionRef.current],
      focus: fieldRef.current,
    }),
    { anyWidth: true }
  );
  // The hint opens above the field and pushes Athuga down: keep the hint and the button on
  // screen together, and focus the hint (the hint button has unmounted).
  useRevealAfterCommit(
    hintAsked,
    () => ({
      bottom: checkRef.current,
      tops: [questionRef.current, hintRef.current],
      focus: hintRef.current,
    }),
    { anyWidth: true }
  );

  // The result is recorded when its screen opens: there is no button to "finish" a level.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  const value = readNumber(userAnswer);

  // The row under the verdict is a second <PracticeActions>, so its guard against a double
  // press does not reach the Athuga that comes back above it, nor Enter in the field, where
  // focus goes after "Reyna aftur". What was typed stays for the second try, so the screen
  // drops a check within 400 ms of "Reyna aftur" itself: it would spend that try unchanged.
  const afterRetry = useArmedSince();
  const handleCheck = afterRetry.guard(() => {
    if (answered || userAnswer.trim() === '') return;
    // Text that is not a number at all is asked for again, not marked wrong.
    if (!Number.isFinite(value)) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    const right = value === problem.correctAnswer;
    const stated = right && showHint && problem.hintStatesAnswer === true;
    setGaveAway(stated);
    run.check(right, stated);
  });
  const handleRetry = () => {
    afterRetry.mark();
    run.retry();
    setRetrying(true);
    setHintAsked(false);
  };
  const clearItem = () => {
    setUserAnswer('');
    setShowHint(false);
    setHintAsked(false);
    setGaveAway(false);
    setInvalid(false);
    setRetrying(false);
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

  /**
   * The reason under the verdict. A first wrong try prints the sum the answer makes beside
   * the sum it has to make, and keeps the right oxidation number back.
   */
  const reason = (): string => {
    if (run.isRight) {
      const worked = `Oxunartala ${problem.targetElement} í ${problem.compoundDisplay} er ${signed(problem.correctAnswer)}: ${sumWorked(problem)}.`;
      return gaveAway ? `${worked}\n${HINT_GAVE_ANSWER}` : worked;
    }
    if (!run.showAnswer) return sumSlip(problem, value);
    return [`Rétt svar: ${signed(problem.correctAnswer)}`, `Summan: ${sumWorked(problem)}.`].join(
      '\n'
    );
  };

  // --- Teaching page 1: what a redox reaction is ---
  if (page === 0) {
    return (
      <div className={PAGE}>
        <div className="max-w-3xl mx-auto">
          <SectionBar title={title} onBack={onBack} />
          <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 space-y-4 mb-4 phone:p-3 phone:space-y-3 phone:mb-3">
            <h2 className="text-xl font-bold text-warm-800">Hvað eru redox-hvörf?</h2>
            <p className="text-warm-700">
              Redox-hvarf, eða oxunar-afoxunarhvarf, er efnahvarf þar sem rafeindir flytjast frá
              einu efni til annars. Efnið sem tapar rafeindum <strong>oxast</strong> og efnið sem
              tekur við þeim <strong>afoxast</strong>.
            </p>
            <div className="grid grid-cols-2 gap-4 phone:gap-3">
              <HalfBox half="oxun" heading="Oxun">
                Efnið tapar rafeindum. Oxunartalan hækkar.
              </HalfBox>
              <HalfBox half="afoxun" heading="Afoxun">
                Efnið tekur við rafeindum. Oxunartalan lækkar.
              </HalfBox>
            </div>
            <h2 className="text-lg font-bold text-warm-800">Hvað er oxunartala?</h2>
            <p className="text-warm-700">
              Oxunartala frumefnis í efnasambandi er hleðslan sem atóm þess hefðu ef efnasambandið
              væri jónískt. Formerki oxunartölu stendur á undan tölunni, t.d. +2, en formerki
              hleðslu á eftir, t.d. Ca²⁺.
            </p>
            <InfoBox heading="Dæmi: Ca + F₂ → CaF₂">
              <p>Kalsíum fer úr 0 í +2: það tapar rafeindum og oxast.</p>
              <p>Flúor fer úr 0 í −1: það tekur við rafeindum og afoxast.</p>
            </InfoBox>
          </div>
          <div className="flex">
            <ActionButton onClick={() => setPage(1)}>Áfram</ActionButton>
          </div>
        </div>
      </div>
    );
  }

  // --- Teaching page 2: the six rules ---
  if (page === 1) {
    return (
      <div className={PAGE}>
        <div className="max-w-3xl mx-auto">
          <SectionBar title={title} onBack={onBack} />
          <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 space-y-4 mb-4 phone:p-3 phone:space-y-3 phone:mb-3">
            <h2 className="text-xl font-bold text-warm-800">Reglur um oxunartölur</h2>
            <ol className="grid gap-3 md:grid-cols-2">
              {oxidationRules.map((rule) => (
                <li
                  key={rule.id}
                  className="rounded-lg border border-warm-200 bg-warm-50 p-3 text-sm text-warm-700"
                >
                  <div className="text-base font-bold text-warm-800">
                    {rule.id}. {rule.rule}
                  </div>
                  <p className="mt-1">{rule.explanation}</p>
                  <div className="mt-1 text-warm-800">
                    <span className="font-semibold">Dæmi: </span>
                    {rule.example.split('\n').map((line) => (
                      <span key={line} className="block first-of-type:inline">
                        {line}
                      </span>
                    ))}
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="flex">
            <ActionButton onClick={() => setPage('practice')}>Byrja</ActionButton>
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
          />
        </div>
      </div>
    );
  }

  // --- Practice ---
  return (
    <div className={PAGE}>
      <div className="max-w-3xl mx-auto">
        <SectionBar title={title} onBack={onBack} position={{ current: index + 1, total }} />

        <div ref={cardRef} className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 md:p-8 phone:p-3">
          {/* A phone on its side: the question | the hint, the answer and the verdict. */}
          <div className="phone-land:grid phone-land:grid-cols-2 phone-land:gap-4 phone-land:items-start">
            <div
              ref={questionRef}
              data-item-start
              className="bg-warm-50 p-6 lg:p-4 rounded-xl mb-6 lg:mb-4 text-center phone:p-3 phone:mb-3"
            >
              <div className="text-lg text-warm-700 mb-2 phone:mb-1">
                Hver er oxunartala{' '}
                <span className="font-mono text-xl font-bold text-warm-900">
                  {problem.targetElement}
                </span>{' '}
                {isIon(problem) ? 'í þessari jón?' : 'í þessu efnasambandi?'}
              </div>
              <div className="text-4xl font-mono font-bold text-warm-800 phone:text-3xl">
                {problem.compoundDisplay}
              </div>
            </div>

            <div>
              {showHint && (
                <div
                  ref={hintRef}
                  tabIndex={-1}
                  className="bg-yellow-50 p-4 rounded-xl mb-4 border border-yellow-200 focus:outline-none phone:p-3 phone:mb-3"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xl" aria-hidden="true">
                      💡
                    </span>
                    <span className="text-yellow-900">{problem.hint}</span>
                  </div>
                </div>
              )}

              {/* What was typed stays in the field for the second try. */}
              <div className="mb-4 phone:mb-3">
                <div className="flex justify-center">
                  <input
                    ref={fieldRef}
                    type="number"
                    value={userAnswer}
                    onChange={(e) => setUserAnswer(e.target.value)}
                    onKeyDown={(e) => {
                      if (!isEnterPress(e)) return;
                      e.preventDefault();
                      handleCheck();
                    }}
                    enterKeyHint="done"
                    disabled={answered}
                    placeholder="Sláðu inn tölu..."
                    aria-label="Oxunartala"
                    className="text-center text-2xl font-bold w-48 sm:w-40 max-sm:placeholder:text-base max-sm:placeholder:font-normal phone:w-48 phone:placeholder:text-base phone:placeholder:font-normal sm:placeholder:text-base sm:placeholder:font-normal p-3 border-2 border-warm-300 rounded-xl focus:border-kvenno-orange focus:outline-none disabled:bg-warm-100"
                  />
                </div>
                <p className="text-center text-sm text-warm-500 mt-2">
                  Skrifaðu formerkið með ef talan er neikvæð, t.d. −4.
                </p>
              </div>

              {!answered && invalid && (
                <p role="alert" className="mb-3 text-center text-sm font-semibold text-amber-800">
                  Skrifaðu oxunartöluna sem tölu, t.d. −4 eða 1.
                </p>
              )}

              {/* Athuga and Næsta are separate elements, never one button relabelled: the
                  row after a check mounts with the verdict, and ignores a press for 400 ms. */}
              {!answered && (
                <PracticeActions
                  run={run}
                  onCheck={handleCheck}
                  onRetry={handleRetry}
                  onNext={handleNext}
                  canCheck={userAnswer.trim() !== ''}
                  checkRef={checkRef}
                  secondary={
                    showHint ? undefined : (
                      <HintButton
                        // Where the hint states the oxidation number, its button says the
                        // answer will not count, before it opens (Siggi, 2026-12-24).
                        costs={problem.hintStatesAnswer ? 'answer' : undefined}
                        onClick={() => {
                          setShowHint(true);
                          setHintAsked(true);
                        }}
                      />
                    )
                  }
                />
              )}

              {/* The verdict: the region focus moves to after Athuga (P3). The panel prints
                  `Rétt!` or `Rangt` itself. */}
              {answered && (
                <div
                  ref={feedbackRef}
                  tabIndex={-1}
                  role="group"
                  aria-label="Niðurstaða"
                  className="mb-4 focus:outline-none phone:mb-3"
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
            </div>
          </div>
        </div>

        {/* The rules, to look up while answering. */}
        <div className="mt-4 bg-white/70 p-3 sm:p-4 rounded-xl phone:mt-3">
          <h2 className="font-semibold text-warm-700 mb-2">Reglurnar</h2>
          <ul className="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs">
            {oxidationRules.map((rule) => (
              <li key={rule.id} className="bg-white p-2 rounded border border-warm-200">
                {rule.short}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
