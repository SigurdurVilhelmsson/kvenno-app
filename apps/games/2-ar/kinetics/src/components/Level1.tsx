import { useEffect, useMemo, useRef, useState } from 'react';

import {
  ActionButton,
  FeedbackPanel,
  HintButton,
  OptionList,
  PracticeActions,
  ResultScreen,
  SectionBar,
  choiceReason,
  usePracticeRun,
} from '@shared/components';
import { shuffleArray, useItemTop, useRevealAfterCommit, useScreenTop } from '@shared/utils';

import { challenges, shownHint } from '../data/level1-questions';
import { CatalystEffectDemo } from './CatalystEffectDemo';
import { CollisionDemo } from './CollisionDemo';
import { MaxwellBoltzmann } from './MaxwellBoltzmann';

/** The section's name, on its menu card, its bar and its result. */
export const LEVEL1_TITLE = 'Stig 1: Hraðahugtök';

// Misconceptions for kinetics concepts. Each one states the rule, so it is
// shown only once the answer is printed (a second wrong try).
const MISCONCEPTIONS: Record<number, string> = {
  1: 'Hvarfhraði = Δ[styrk]/Δtími. Mundu að deila, ekki margfalda!',
  2: 'Í 1. stigs hvörfum tvöfaldast hraðinn þegar styrkur tvöfaldast. Í 2. stigs hvörfum fjórfaldast hann.',
  3: 'Hitastig breytir EKKI virkjunarorku (Ea). Það eykur hlutfall sameinda sem hafa E ≥ Ea.',
  4: 'Hvatar lækka Ea með öðrum hvarfgangi - þeir hita EKKI hvörfin upp.',
  5: 'Yfirborð skiptir máli vegna fjölda árekstrarstaða, ekki efnaformúlu eða massa.',
  6: 'Ekki nóg að árekstur hafi orku - stefna skiptir líka máli!',
};

interface Level1Props {
  /** Called once, when the result opens, with the run's count. A hint never changes it. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

const PAGE = 'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8';

/**
 * The demo whose captions state a question's answer, by the question's id: the energy panel's
 * `Hærra hitastig → fleiri sameindir með nóga orku` answers question 3, the catalyst demo's
 * `Hvati lækkar virkjunarorku (Ea)…` question 4 and the collision demo's `Agnir þurfa næga
 * orku … og rétta stefnu` question 6. Those captions wait for the item's last verdict (Siggi,
 * 2026-12-24): a demo is neither a hint nor a verdict, and it is on screen throughout. The
 * pictures, their sliders and their numbers stay, except the catalyst demo's: its diagram draws
 * the lower Ea that question 4 asks about, so on that question the whole demo opens with the
 * last verdict (Siggi, 2026-12-25).
 */
export const CAPTIONS_STATE_ANSWER: Readonly<Record<number, 'energy' | 'catalyst' | 'collision'>> =
  { 3: 'energy', 4: 'catalyst', 6: 'collision' };

/** What stands in the catalyst demo's place while question 4 is open. */
export const CATALYST_DEMO_WAITS = 'Myndin opnast þegar þú hefur svarað spurningunni.';

export function Level1({ onComplete, onBack }: Level1Props) {
  // Taught before it is asked: what a rate is and what changes it.
  const [showIntro, setShowIntro] = useState(true);
  // One item at a time, one second try, then the answer (docs/game-ux-standard.md).
  const run = usePracticeRun(challenges.length);
  const { index, answered, done, correctCount, total } = run;
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [retrying, setRetrying] = useState(false);
  // A new run shuffles the options again.
  const [round, setRound] = useState(0);

  // Shared state for visualizations
  const [temperature, setTemperature] = useState(350);
  const [activationEnergy, setActivationEnergy] = useState(40);

  const challenge = challenges[index];

  // Shuffle options for current challenge - memoize to keep stable during challenge
  const shuffledOptions = useMemo(() => {
    if (!challenge.options) return [];
    const shuffled = shuffleArray(challenge.options);
    // Assign new sequential IDs (a, b, c, d) after shuffling
    return shuffled.map((opt, idx) => ({
      ...opt,
      id: String.fromCharCode(97 + idx), // 'a', 'b', 'c', 'd'
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: re-shuffle when the challenge or the run changes
  }, [index, round, challenge.options]);

  const picked = shuffledOptions.find((opt) => opt.id === selectedAnswer) ?? null;
  // The rule behind the item is printed after a right answer or a second wrong one, never
  // after the first wrong try: that verdict says what is wrong with the choice made.
  const final = answered && (run.isRight || run.showAnswer);
  // The demo whose captions would answer the open question, if any.
  const heldBack = final ? undefined : CAPTIONS_STATE_ANSWER[challenge.id];

  // A screen swap (teaching page, practice, result, a new run) starts at the top
  // with the section's name focused. Each new question brings the card's top
  // back and focuses its title.
  useScreenTop(showIntro ? 'intro' : done ? 'done' : `play-${round}`, { anyWidth: true });
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true });
  const questionRef = useRef<HTMLParagraphElement>(null);
  const optionsRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const selectedIndex = shuffledOptions.findIndex((opt) => opt.id === selectedAnswer);
  // After Athuga: the question through Næsta if it fits (else the chosen option, else the
  // feedback at the top, which is the usual case on a phone: the student reads down to Næsta),
  // and focus on the feedback, not on Næsta, so a second Enter lands on nothing (design P3).
  // At any width, so a laptop shows the verdict and the action row together.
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
  // "Reyna aftur" takes the verdict away: focus returns to the options, not to
  // <body>, and the question shows with Athuga below it.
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
        <div className="max-w-3xl mx-auto">
          <SectionBar title={LEVEL1_TITLE} onBack={onBack} />
          <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 phone:p-3 space-y-4 mb-4 phone:mb-3">
            <h2 className="text-xl font-bold text-warm-800">Hvað er hvarfhraði?</h2>
            <p className="text-warm-700">
              <strong>Hvarfhraði</strong> (e. <em>reaction rate</em>) lýsir því hversu hratt
              hvarfefni breytast í myndefni. Hraðinn ákvarðast af mörgum þáttum: styrk hvarfefna,
              hitastigi, hvata og yfirborðsflatarmáli.
            </p>
            <div className="bg-teal-50 p-3 rounded-lg border border-teal-200 space-y-2">
              <p className="text-sm text-teal-800 font-mono text-center">
                hraði = −Δ[hvarfefni]/Δt = +Δ[myndefni]/Δt
              </p>
              <p className="text-sm text-teal-800 font-mono text-center">
                hraði = k[A]<sup>m</sup>[B]<sup>n</sup>
              </p>
              <p className="text-xs text-warm-600 text-center">
                þar sem k = hraðafasti, m og n = veldisvísar (stig efnahvarfsins)
              </p>
            </div>

            <h3 className="font-bold text-warm-700">Þættir sem hafa áhrif á hvarfhraða</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              <div className="bg-blue-50 p-3 rounded-lg text-center">
                <div className="text-2xl mb-1" aria-hidden="true">
                  🧪
                </div>
                <div className="font-bold text-blue-800">Styrkur</div>
                <div className="text-blue-600 text-xs">Hærri → hraðari</div>
              </div>
              <div className="bg-red-50 p-3 rounded-lg text-center">
                <div className="text-2xl mb-1" aria-hidden="true">
                  🌡️
                </div>
                <div className="font-bold text-red-800">Hitastig</div>
                <div className="text-red-600 text-xs">Hærra → hraðari</div>
              </div>
              <div className="bg-green-50 p-3 rounded-lg text-center">
                <div className="text-2xl mb-1" aria-hidden="true">
                  ⚗️
                </div>
                <div className="font-bold text-green-800">Hvati</div>
                <div className="text-green-600 text-xs">Lækkar Ea</div>
              </div>
              <div className="bg-purple-50 p-3 rounded-lg text-center">
                <div className="text-2xl mb-1" aria-hidden="true">
                  🔬
                </div>
                <div className="font-bold text-purple-800">Yfirborð</div>
                <div className="text-purple-600 text-xs">Meira → hraðari</div>
              </div>
            </div>
            <p className="text-sm text-warm-700">
              Árekstrartíðni ákvarðar hversu oft sameindir mætast. En aðeins brot þeirra hefur nóga
              orku og rétta stefnu.
            </p>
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
            title={LEVEL1_TITLE}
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
      <div className="max-w-3xl mx-auto">
        <SectionBar title={LEVEL1_TITLE} onBack={onBack} position={{ current: index + 1, total }} />

        {/* Main content */}
        {/* A phone on its side: the question | the options and Athuga, and after a check the
            feedback across both columns below them, where it reads in half the height. The
            wrappers are display: contents everywhere else, so nothing else moves. */}
        <div
          ref={cardRef}
          className="bg-white rounded-2xl shadow-2xl p-4 sm:p-6 md:p-8 phone:p-3 phone-land:grid phone-land:grid-cols-2 phone-land:gap-4 phone-land:items-start"
        >
          <div className="contents phone-land:block">
            <h2
              data-item-start
              className="text-xl min-[360px]:text-2xl font-bold text-blue-800 mb-2 phone:text-xl phone:mb-1"
            >
              {challenge.title}
            </h2>
            <p ref={questionRef} className="text-warm-700 text-lg mb-6 phone:text-base phone:mb-3">
              {challenge.question}
            </p>
          </div>

          <div className="contents phone-land:block">
            {/* Multiple choice options */}
            {challenge.type === 'multiple_choice' && shuffledOptions.length > 0 && (
              <OptionList
                groupRef={optionsRef}
                options={shuffledOptions.map(({ id, text }) => ({ id, label: text }))}
                selected={selectedAnswer}
                onSelect={setSelectedAnswer}
                disabled={answered}
                label={challenge.question}
                className="mb-6 phone:mb-3"
              />
            )}

            {showHint && !answered && (
              <div
                ref={hintRef}
                className="bg-yellow-50 border border-yellow-200 p-4 rounded-xl mb-4 phone:p-3 phone:mb-3"
              >
                <span className="font-bold text-yellow-800">Vísbending: </span>
                <span className="text-yellow-900">{shownHint(challenge)}</span>
              </div>
            )}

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
          </div>

          <div
            className={answered ? 'contents phone-land:block phone-land:col-span-2' : 'contents'}
          >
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
                    explanation: choiceReason(picked, shuffledOptions, run.showAnswer),
                    misconception: run.showAnswer ? MISCONCEPTIONS[challenge.id] : undefined,
                  }}
                  config={{
                    showExplanation: true,
                    showMisconceptions: run.showAnswer,
                    showRelatedConcepts: false,
                    showNextSteps: false,
                  }}
                />
                {/* The concept states the rule, so it waits for the last verdict. */}
                {final && (
                  <div className="bg-blue-50 p-4 rounded-xl mt-4 phone:p-3 phone:mt-3">
                    <div className="font-bold text-blue-800 mb-2">Hugtak:</div>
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

        {/* Interactive Visualizations */}
        <div className="mt-6 bg-white rounded-xl p-3 sm:p-4 shadow-sm">
          <h3 className="font-bold text-warm-700 mb-4">Gagnvirk hermun</h3>

          {/* Shared Controls */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 p-3 bg-warm-50 rounded-lg">
            <div>
              <label className="flex items-center justify-between text-sm text-warm-600 mb-1">
                <span className="flex items-center gap-1">
                  <span>🌡️</span> Hitastig
                </span>
                <span className="font-mono font-bold text-blue-600">{temperature} K</span>
              </label>
              <input
                type="range"
                min="250"
                max="500"
                step="10"
                value={temperature}
                onChange={(e) => setTemperature(Number(e.target.value))}
                aria-label="Hitastig í Kelvin"
                aria-valuetext={`${temperature} Kelvin (250 til 500)`}
                className="w-full h-2 bg-warm-200 rounded-lg appearance-none cursor-pointer accent-blue-500 pointer-coarse:h-11 pointer-coarse:rounded-none pointer-coarse:bg-transparent pointer-coarse:bg-[linear-gradient(var(--color-warm-200),var(--color-warm-200))] pointer-coarse:bg-[length:100%_8px] pointer-coarse:bg-center pointer-coarse:bg-no-repeat"
              />
              <div className="flex justify-between text-xs text-warm-400 mt-1">
                <span>250 K</span>
                <span>500 K</span>
              </div>
            </div>

            <div>
              <label className="flex items-center justify-between text-sm text-warm-600 mb-1">
                <span className="flex items-center gap-1">
                  <span>⚡</span> Virkjunarorka (Ea)
                </span>
                <span className="font-mono font-bold text-red-600">{activationEnergy} kJ/mól</span>
              </label>
              <input
                type="range"
                min="20"
                max="80"
                step="5"
                value={activationEnergy}
                onChange={(e) => setActivationEnergy(Number(e.target.value))}
                aria-label="Virkjunarorka í kJ/mól"
                aria-valuetext={`${activationEnergy} kJ á mól (20 til 80)`}
                className="w-full h-2 bg-warm-200 rounded-lg appearance-none cursor-pointer accent-red-500 pointer-coarse:h-11 pointer-coarse:rounded-none pointer-coarse:bg-transparent pointer-coarse:bg-[linear-gradient(var(--color-warm-200),var(--color-warm-200))] pointer-coarse:bg-[length:100%_8px] pointer-coarse:bg-center pointer-coarse:bg-no-repeat"
              />
              <div className="flex justify-between text-xs text-warm-400 mt-1">
                <span>20 kJ/mól</span>
                <span>80 kJ/mól</span>
              </div>
            </div>
          </div>

          {/* Side-by-side visualizations */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <MaxwellBoltzmann
              temperature={temperature}
              activationEnergy={activationEnergy}
              captions={heldBack !== 'energy'}
            />
            <CollisionDemo
              temperature={temperature}
              activationEnergy={activationEnergy}
              showLabels={true}
              captions={heldBack !== 'collision'}
            />
          </div>

          {/* Connection explanation */}
          <div className="mt-3 text-center text-xs text-warm-500 bg-blue-50 p-2 rounded">
            Prófaðu að breyta hitastigi og sjáðu hvernig bæði orkudreifingin og árekstrartíðnin
            breytast!
          </div>

          {/* Catalyst Effect Demo */}
          <div className="mt-4">
            {heldBack === 'catalyst' ? (
              <div className="rounded-xl border border-warm-200 bg-warm-50 p-4 text-center">
                <h3 className="text-sm font-bold text-warm-700">Hvataáhrif</h3>
                <p className="mt-1 text-sm text-warm-600">{CATALYST_DEMO_WAITS}</p>
              </div>
            ) : (
              <CatalystEffectDemo
                temperature={temperature}
                baseActivationEnergy={activationEnergy}
                catalyzedActivationEnergy={Math.max(20, activationEnergy - 25)}
                interactive={true}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
