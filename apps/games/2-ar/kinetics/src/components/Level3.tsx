import { useEffect, useMemo, useRef, useState } from 'react';

import {
  ActionButton,
  FeedbackPanel,
  HintButton,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { useEscapeKey } from '@shared/hooks';
import { shuffleArray, useItemTop, useRevealAfterCommit, useScreenTop } from '@shared/utils';

import { OptionList, choiceReason } from './OptionList';
import { challenges } from '../data/level3-questions';
import type { MechanismStep } from '../data/level3-questions';
import { keepFormulasWhole } from '../utils/keep-formulas-whole';

/** The section's name, on its menu card, its bar and its result. */
export const LEVEL3_TITLE = 'Stig 3: Hvarfgangur';

interface Level3Props {
  /** Called once, when the result opens, with the run's count. A hint never changes it. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

const PAGE = 'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8';

const getStepStyle = (type: MechanismStep['type']) => {
  switch (type) {
    case 'slow':
      return 'border-red-400 bg-red-50';
    case 'fast':
      return 'border-green-400 bg-green-50';
    case 'equilibrium':
      return 'border-blue-400 bg-blue-50';
    default:
      return 'border-warm-300 bg-white';
  }
};

export function Level3({ onComplete, onBack }: Level3Props) {
  const [showIntro, setShowIntro] = useState(true);
  useEscapeKey(onBack, showIntro);
  // One item at a time, one second try, then the answer (docs/game-ux-standard.md).
  const run = usePracticeRun(challenges.length);
  const { index, answered, done, correctCount, total } = run;
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [retrying, setRetrying] = useState(false);
  // A new run shuffles the options again.
  const [round, setRound] = useState(0);

  const challenge = challenges[index];

  /**
   * The correct option is first in the data on every challenge, so rendering
   * them in order made "pick the top one" a winning strategy that needs no
   * chemistry. Level 1 of this same game already shuffles; Level 3 never did.
   *
   * Memoised on the challenge index so the buttons hold still while the student
   * is reading them, and the ids are reassigned a/b/c/d after shuffling so the
   * visible letters stay in order. That reassignment is why every lookup below
   * has to go through `shuffledOptions` and not `challenge.options` — the id the
   * student clicked no longer identifies the same option in the original array.
   */
  const shuffledOptions = useMemo(() => {
    return shuffleArray(challenge.options).map((option, idx) => ({
      ...option,
      id: String.fromCharCode(97 + idx),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: re-shuffle when the challenge or the run changes
  }, [index, round, challenge.options]);

  /**
   * On a phone, options that are all short (a formula, a formula and a word) sit two by two, so
   * the question, the options and Athuga fit together under the mechanism. The limits keep
   * every word whole in a 320 px column: at most 12 characters an option and 7 a word. The
   * reason for a verdict is in the panel under the list, so the grid holds still after a check.
   */
  const shortOptions = shuffledOptions.every(
    (option) => option.text.length <= 12 && option.text.split(/\s+/).every((w) => w.length <= 7)
  );

  const picked = shuffledOptions.find((opt) => opt.id === selectedAnswer) ?? null;
  // The rule behind the item is printed after a right answer or a second wrong one, never
  // after the first wrong try: that verdict says what is wrong with the choice made.
  const final = answered && (run.isRight || run.showAnswer);

  // A screen swap (teaching page, practice, result, a new run) starts at the top with the
  // section's name focused; each new puzzle brings the card's top back and focuses its title.
  useScreenTop(showIntro ? 'intro' : done ? 'done' : `play-${round}`, { anyWidth: true });
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true });
  const questionRef = useRef<HTMLDivElement>(null);
  const optionsRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const selectedIndex = shuffledOptions.findIndex((opt) => opt.id === selectedAnswer);
  // After Athuga: the question through Næsta if it fits, else the chosen option, else the
  // verdict at the top; focus on the verdict, not on Næsta, so a second Enter lands on nothing
  // (design P3). At any width, so a laptop shows the verdict and the action row together.
  useRevealAfterCommit(
    answered,
    () => ({
      bottom: nextRef.current,
      tops: [
        questionRef.current,
        selectedIndex < 0 ? null : (optionsRef.current?.children[selectedIndex] ?? null),
        feedbackRef.current,
      ],
      focus: feedbackRef.current,
    }),
    { anyWidth: true }
  );
  // Opening the hint replaces its button with the hint: bring the hint through Athuga into
  // view on a phone, and move focus to the hint, not <body> (design §3, hints).
  const hintRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  useRevealAfterCommit(showHint, () => ({
    bottom: checkRef.current,
    tops: [hintRef.current],
    focus: hintRef.current,
  }));
  // "Reyna aftur" takes the verdict away: focus returns to the options, not to <body>.
  useRevealAfterCommit(
    retrying && !answered,
    () => ({
      bottom: checkRef.current,
      tops: [questionRef.current],
      focus: optionsRef.current,
    }),
    { anyWidth: true }
  );

  // The result is recorded when its screen opens: there is no button to "finish" a level.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  const clearItem = () => {
    setSelectedAnswer(null);
    setShowHint(false);
    setRetrying(false);
  };
  const handleCheck = () => {
    if (picked) run.check(picked.correct);
  };
  const handleRetry = () => {
    run.retry();
    setSelectedAnswer(null);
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

  // --- Teaching page ---
  if (showIntro) {
    return (
      <div className={PAGE}>
        <div className="max-w-4xl mx-auto">
          <SectionBar title={LEVEL3_TITLE} onBack={onBack} />
          <div className="bg-white rounded-2xl shadow-2xl p-4 sm:p-6 md:p-8 space-y-5 mb-4 phone:mb-3">
            <h2 className="text-lg font-bold text-warm-800">
              Hvarfgangar og hraðatakmarkandi skref
            </h2>

            <div className="bg-purple-50 border-l-4 border-purple-500 rounded-lg p-4">
              <h3 className="font-bold text-purple-900 mb-2">Hvað er hvarfgangur?</h3>
              <p className="text-warm-700 text-sm leading-relaxed">
                Flest efnahvörf gerast ekki í einu skrefi — þau hafa <strong>hvarfgang</strong> með
                mörgum <strong>grunnhvörfum</strong>. Hvert skref hefur sitt eigið hraðastig.
              </p>
            </div>

            <div className="bg-white border border-warm-200 rounded-lg p-4 space-y-3">
              <h3 className="font-bold text-warm-800">Fjögur lykilhugtök</h3>

              <div className="bg-teal-50 border border-teal-200 rounded-lg p-3 text-sm">
                <p className="font-bold text-teal-800 mb-1">Sameindatala grunnhvarfs</p>
                <p className="text-warm-700">
                  Fjöldi hvarfefnaeinda sem taka þátt í grunnhvarfi: ein í{' '}
                  <strong>einsameindahvarfi</strong>, tvær í <strong>tvísameindahvarfi</strong> og
                  þrjár, sjaldan, í <strong>þrísameindahvarfi</strong>. Hraðalögmál grunnhvarfs má
                  leiða beint út frá jöfnu þess; hraðalögmál heildarhvarfs þarf að mæla.
                </p>
                <p className="font-mono text-xs text-warm-800 mt-1">
                  <span className="whitespace-nowrap">A → myndefni: hraði = k[A]</span> &nbsp;&nbsp;{' '}
                  <span className="whitespace-nowrap">A + B → myndefni: hraði = k[A][B]</span>
                </p>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm">
                <p className="font-bold text-amber-800 mb-1">Milliefni (intermediate)</p>
                <p className="text-warm-700">
                  Tegund sem <strong>myndast í einu skrefi og eyðist í öðru</strong>. Hún kemur ekki
                  fram í heildarjöfnunni og má <strong>ekki</strong> birtast í hraðalögmálinu.
                </p>
                <p className="font-mono text-xs text-warm-800 mt-1">
                  <span className="whitespace-nowrap">Skref 1: A + B → I</span> &nbsp;&nbsp;{' '}
                  <span className="whitespace-nowrap">Skref 2: I + C → D</span> &nbsp;&nbsp;{' '}
                  <span className="whitespace-nowrap">(I = milliefni)</span>
                </p>
              </div>

              <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm">
                <p className="font-bold text-red-800 mb-1">Hraðatakmarkandi skref</p>
                <p className="text-warm-700">
                  <strong>Hægasta skrefið</strong> ákvarðar hraða alls hvarfsins — eins og hægasti
                  hlaupari stýrir hraða boðhlaupsteyma. Hraðalögmálið kemur beint úr hvarfefnum
                  hraðatakmarkandi skrefsins.
                </p>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm">
                <p className="font-bold text-blue-800 mb-1">
                  Hratt jafnvægi{' '}
                  <span className="font-normal">
                    (e. <em>fast equilibrium</em>)
                  </span>
                </p>
                <p className="text-warm-700">
                  Ef hraðatakmarkandi skrefið inniheldur milliefni, notum við jafnvægisfastann úr
                  hröðu skrefinu á undan til að losna við milliefnið í lokajöfnunni.
                </p>
                <p className="font-mono text-xs text-warm-800 mt-1">
                  <span className="whitespace-nowrap">NO + Br₂ ⇌ NOBr₂ (hratt)</span> &nbsp;&nbsp;{' '}
                  <span className="whitespace-nowrap">NOBr₂ + NO → 2NOBr (hægt)</span>
                </p>
                <p className="text-xs text-warm-700 mt-1">
                  {keepFormulasWhole('[NOBr₂] = K[NO][Br₂] → hraði = k[NO]²[Br₂]')}
                </p>
              </div>
            </div>
          </div>
          <div className="flex">
            <ActionButton onClick={() => setShowIntro(false)}>Byrja</ActionButton>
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
            title={LEVEL3_TITLE}
            correct={correctCount}
            total={total}
            onMenu={onBack}
            onAgain={handleAgain}
          />
        </div>
      </div>
    );
  }

  return (
    <div className={PAGE}>
      <div className="max-w-3xl lg:max-w-5xl mx-auto">
        <SectionBar title={LEVEL3_TITLE} onBack={onBack} position={{ current: index + 1, total }} />

        {/* Main content */}
        {/* A laptop, and a phone on its side: the reaction and its mechanism | the question, the
            options, the check and the verdict, so the mechanism stays beside the answer it is
            read for. The two wrappers are display: contents everywhere else. */}
        <div
          ref={cardRef}
          className="bg-white rounded-2xl shadow-2xl p-4 sm:p-6 md:p-8 lg:p-6 phone:p-3 phone-land:grid phone-land:grid-cols-2 phone-land:gap-4 phone-land:items-start lg:grid lg:grid-cols-2 lg:gap-6 lg:items-start"
        >
          <div className="contents phone-land:block lg:block">
            <h2
              data-item-start
              className="text-2xl font-bold text-warm-800 mb-2 phone:text-xl phone:mb-1"
            >
              {challenge.title}
            </h2>
            <p className="text-warm-600 mb-4 phone:text-sm phone:mb-2">{challenge.description}</p>

            {/* Overall reaction */}
            <div className="bg-purple-50 p-4 rounded-xl mb-6 lg:mb-4 phone:px-3 phone:py-2 phone:mb-3">
              <div className="text-sm text-purple-600 mb-1 phone:mb-0">Heildarhvarf:</div>
              <div className="text-center font-mono text-lg sm:text-xl font-bold phone:text-lg">
                {challenge.overallReaction}
              </div>
            </div>

            {/* Mechanism steps */}
            <div className="mb-6 lg:mb-0 phone:mb-3">
              <h3 className="font-bold text-warm-700 mb-3 phone:mb-2">Hvarfgangur:</h3>
              <div className="space-y-3 phone:space-y-2">
                {challenge.mechanism.map((step, idx) => (
                  <div
                    key={idx}
                    className={`p-3 sm:p-4 phone:px-3 phone:py-2 rounded-xl border-2 ${getStepStyle(step.type)}`}
                  >
                    {/* On a phone the step label runs on after its equation where both fit, and
                      wraps under it where they do not, rather than squeezing the equation */}
                    <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between phone:flex-row phone:flex-wrap phone:items-center phone:justify-between phone:gap-x-2 phone:gap-y-1">
                      <div className="font-mono text-base sm:text-lg phone:text-base">
                        {step.equation}
                      </div>
                      {step.label && (
                        <span
                          className={`text-sm font-semibold px-2 py-1 phone:py-0.5 rounded ${
                            step.type === 'slow'
                              ? 'text-red-700 bg-red-100'
                              : step.type === 'fast'
                                ? 'text-green-700 bg-green-100'
                                : 'text-blue-700 bg-blue-100'
                          }`}
                        >
                          {step.label}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="contents phone-land:block lg:block">
            {/* Question */}
            <div
              ref={questionRef}
              className="bg-warm-50 p-4 rounded-xl mb-6 lg:mb-4 phone:p-3 phone:mb-3"
            >
              <div className="font-bold text-warm-800">{challenge.question}</div>
            </div>

            {/* Options. In the grid its gap is the only spacing. */}
            <OptionList
              groupRef={optionsRef}
              options={shuffledOptions}
              selected={selectedAnswer}
              onSelect={setSelectedAnswer}
              disabled={answered}
              label={challenge.question}
              renderText={keepFormulasWhole}
              className={`space-y-3 mb-6 lg:mb-4 phone:mb-3 ${
                shortOptions
                  ? 'phone:grid phone:grid-cols-2 phone:gap-2 phone:space-y-0'
                  : 'phone:space-y-2'
              }`}
            />

            {showHint && !answered && (
              <div
                ref={hintRef}
                className="bg-yellow-50 border border-yellow-200 p-4 rounded-xl mb-4 phone:p-3 phone:mb-3"
              >
                <span className="font-bold text-yellow-800">Vísbending: </span>
                <span className="text-yellow-900">{challenge.hint}</span>
              </div>
            )}

            {/* Athuga and Næsta are separate elements, never one button relabelled: the row
                after a check mounts with the verdict, and ignores a press for 400 ms. */}
            {!answered && (
              <PracticeActions
                run={run}
                onCheck={handleCheck}
                onRetry={handleRetry}
                onNext={handleNext}
                canCheck={picked !== null}
                checkRef={checkRef}
                secondary={!showHint ? <HintButton onClick={() => setShowHint(true)} /> : undefined}
              />
            )}

            {/* The verdict: the region focus moves to after Athuga (P3). The panel prints
                `Rétt!` or `Rangt` itself; under it is the reason for the option chosen. */}
            {answered && picked && (
              <div
                ref={feedbackRef}
                tabIndex={-1}
                role="group"
                aria-label="Niðurstaða"
                className="mb-4 phone:mb-3"
              >
                <FeedbackPanel
                  feedback={{
                    isCorrect: run.isRight,
                    explanation: keepFormulasWhole(
                      choiceReason(picked, shuffledOptions, run.showAnswer)
                    ),
                  }}
                  config={{
                    showExplanation: true,
                    showMisconceptions: false,
                    showRelatedConcepts: false,
                    showNextSteps: false,
                  }}
                />
                {/* The concept states the rule, so it waits for the last verdict. */}
                {final && (
                  <div className="bg-blue-50 p-4 rounded-xl mt-4 phone:p-3 phone:mt-3">
                    <div className="font-bold text-blue-800 mb-2 phone:mb-1">Hugtak:</div>
                    <div className="text-blue-900 text-sm">{challenge.conceptExplanation}</div>
                  </div>
                )}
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

        {/* Legend */}
        <div className="mt-6 bg-white rounded-xl p-4 shadow-sm">
          <h3 className="font-bold text-warm-700 mb-3">Lykilhugtök</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <div className="flex items-center gap-2">
              <span className="w-4 h-4 rounded bg-red-400"></span>
              <span>Hægt skref (hraðatakmarkandi)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-4 h-4 rounded bg-green-400"></span>
              <span>Hratt skref</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-4 h-4 rounded bg-blue-400"></span>
              <span>Jafnvægi</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-4 h-4 rounded bg-purple-400"></span>
              <span>Milliefni</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
