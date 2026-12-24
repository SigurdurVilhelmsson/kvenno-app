import { useEffect, useMemo, useRef, useState } from 'react';

import {
  ActionButton,
  FeedbackPanel,
  OptionList,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { shuffleArray, useItemTop, useRevealAfterCommit, useScreenTop } from '@shared/utils';

import { periodicPuzzles } from '../data/periodic-configs';
import { valenceOf } from '../utils/electrons';
import { shorthandSlip } from '../utils/slips';

/** The section's name, on its menu card, its bar and its result. */
export const LEVEL3_TITLE = 'Stig 3: Lotukerfi og rafeindir';

interface Level3Props {
  /** Called once, when the result opens, with the run's count. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

export function Level3({ onComplete, onBack }: Level3Props) {
  // Taught before it is asked: the noble-gas shorthand and its two exceptions.
  const [showIntro, setShowIntro] = useState(true);
  // One item at a time, one second try, then the answer (docs/game-ux-standard.md).
  const run = usePracticeRun(periodicPuzzles.length);
  const { index, answered, done, correctCount, total } = run;
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  // A new run shuffles the options again.
  const [round, setRound] = useState(0);

  const puzzle = periodicPuzzles[index];
  // Derived, not stored: the stored line called bromine's full 3d¹⁰ valence.
  const valence = valenceOf(puzzle.fullShorthand);

  // Shuffle per question, not per render: the order holds while a student reads it and
  // changes only when the question or the run does. The data file is also ordered so the
  // answer is not always first; this stops the pattern creeping back in. An option's id is
  // its own text, and grading compares that against fullShorthand, never an index, so
  // reordering is safe.
  const displayedOptions = useMemo(
    () => shuffleArray(puzzle.options),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: re-shuffle when the question or the run changes
    [puzzle, round]
  );

  // A screen swap (the teaching page, the questions, the result, a new run) starts at the top
  // with the section's name focused. Each new element brings the card's top back and focuses
  // the element.
  useScreenTop(showIntro ? 'intro' : done ? 'done' : `play-${round}`, { anyWidth: true });
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true });
  const questionRef = useRef<HTMLHeadingElement>(null);
  const optionsRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // After Athuga: the question through Næsta if it fits (else the chosen option, else the
  // verdict at the top), and focus on the verdict, not on Næsta, so a second Enter lands on
  // nothing (design P3). At any width, so a laptop shows the verdict and the action row.
  useRevealAfterCommit(
    answered,
    () => {
      const chosen = selectedOption === null ? -1 : displayedOptions.indexOf(selectedOption);
      return {
        bottom: nextRef.current,
        tops: [
          questionRef.current,
          chosen < 0 ? null : (optionsRef.current?.children[chosen] ?? null),
          feedbackRef.current,
        ],
        focus: feedbackRef.current,
      };
    },
    { anyWidth: true }
  );
  // "Reyna aftur" takes the verdict away: focus returns to the options, not to <body>, and
  // the question shows with Athuga below it.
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

  const handleCheck = () => {
    if (selectedOption !== null) run.check(selectedOption === puzzle.fullShorthand);
  };
  const clearItem = () => {
    setSelectedOption(null);
    setRetrying(false);
  };
  const handleRetry = () => {
    run.retry();
    setSelectedOption(null);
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

  /**
   * The reason under the verdict. A first wrong try says what is wrong with the shorthand
   * chosen, worked out from it (`shorthandSlip`), and keeps the answer back. The last
   * verdict adds the answer, why an exception is one, and which electrons are valence.
   */
  const reason = (): string => {
    const slip =
      run.isRight || selectedOption === null ? null : shorthandSlip(selectedOption, puzzle);
    if (!run.isRight && !run.showAnswer) return slip ?? '';
    return [
      slip,
      run.isRight ? null : `Rétt svar: ${puzzle.fullShorthand}`,
      puzzle.isException ? puzzle.exceptionExplanation_is : null,
      `Eðalgasgrunnur: ${puzzle.nobleGasCore}, Gildisrafeindir: ${valence.valence}`,
      valence.core.length > 0
        ? `${valence.core.join(' ')} er alveg fyllt og telst til kjarnarafeinda, ekki gildisrafeinda.`
        : null,
    ]
      .filter(Boolean)
      .join('\n');
  };

  // --- Teaching page ---
  if (showIntro) {
    return (
      <div className={PAGE}>
        <div className="max-w-3xl mx-auto">
          <SectionBar title={LEVEL3_TITLE} onBack={onBack} />
          <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 space-y-4 mb-4 phone:p-3 phone:space-y-3 phone:mb-3">
            <h2 className="text-xl font-bold text-warm-800">Eðalgasstytting</h2>
            <p className="text-warm-700">
              Í stað þess að skrifa alla rafeindaskipanina frá 1s² getum við notað
              <strong> eðalgasstyttingu</strong> — byrjum á eðalgasinu á undan frumefninu í
              lotukerfinu og skrifum aðeins rafeindirnar sem bætast við eftir það.
            </p>

            <div className="bg-blue-50 p-4 rounded-lg">
              <h3 className="font-bold text-blue-800 mb-2">Dæmi: Járn (Fe, Z=26)</h3>
              <div className="text-sm text-blue-700 space-y-1">
                <p>Full rafeindaskipan: 1s² 2s² 2p⁶ 3s² 3p⁶ 4s² 3d⁶</p>
                <p>Eðalgasið á undan: Argon (Ar, Z=18) = 1s² 2s² 2p⁶ 3s² 3p⁶</p>
                <p>
                  Stytting: <strong className="text-lg">[Ar] 4s² 3d⁶</strong>
                </p>
              </div>
            </div>

            <div className="bg-amber-50 border-2 border-amber-200 p-4 rounded-lg">
              <h3 className="font-bold text-amber-800 mb-2">⚠️ Undantekningar</h3>
              <p className="text-sm text-amber-700 mb-2">
                Sumir d-blokkarmálmar hafa óvænta rafeindaskipan vegna stöðugleika hálf- eða
                fullfyllts d-undirhvolfs:
              </p>
              <div className="text-sm text-amber-700 font-mono space-y-1">
                <p>
                  <strong>Cr (Z=24):</strong> [Ar] 4s¹ 3d⁵ (EKKI 4s² 3d⁴) — hálffyllt d
                </p>
                <p>
                  <strong>Cu (Z=29):</strong> [Ar] 4s¹ 3d¹⁰ (EKKI 4s² 3d⁹) — fullfyllt d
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

  // Cr and Cu are marked as exceptions only once the last verdict is out (Siggi, 2026-12-24).
  // Above an open question the mark, and the amber card with it, told the student which rule
  // the answer breaks before the first try, and a first wrong verdict then said it again.
  const markedException = puzzle.isException && answered && (run.isRight || run.showAnswer);

  return (
    <div className={PAGE}>
      <div className="max-w-3xl mx-auto">
        <SectionBar title={LEVEL3_TITLE} onBack={onBack} position={{ current: index + 1, total }} />

        <div ref={cardRef} className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 md:p-8 phone:p-3">
          {/* Element display */}
          <div data-item-start className="text-center mb-6 lg:mb-4 phone:mb-2">
            <div className="inline-flex items-center gap-4">
              <div
                className={`px-6 py-4 lg:py-2 rounded-xl phone:px-4 phone:py-1.5 ${markedException ? 'bg-amber-100' : 'bg-teal-100'}`}
              >
                <div
                  className={`text-4xl font-bold phone:text-3xl ${markedException ? 'text-amber-800' : 'text-teal-800'}`}
                >
                  {puzzle.element}
                </div>
                <div className={`text-sm ${markedException ? 'text-amber-600' : 'text-teal-600'}`}>
                  Z = {puzzle.atomicNumber}
                </div>
              </div>
              <div className="text-left">
                <div className="text-lg font-semibold text-warm-800">{puzzle.elementName_is}</div>
                {markedException && (
                  <div className="text-xs text-amber-600 font-medium" data-exception-mark>
                    ⚠️ Undantekning
                  </div>
                )}
              </div>
            </div>
          </div>

          <h2
            ref={questionRef}
            className="text-lg font-semibold text-warm-800 mb-4 text-center phone:text-base phone:mb-2"
          >
            Hvaða eðalgasstytting er rétt?
          </h2>

          {/* A phone on its side sets the options two to a row: the longest,
              '[Ar] 4s² 3d¹⁰ 4p⁶ 5s²', fits half the width on one line. So does a laptop,
              where four rows would push the verdict off the screen. */}
          <OptionList
            groupRef={optionsRef}
            options={displayedOptions.map((option) => ({
              id: option,
              label: <span className="font-mono whitespace-nowrap">{option}</span>,
            }))}
            selected={selectedOption}
            onSelect={setSelectedOption}
            disabled={answered}
            label="Hvaða eðalgasstytting er rétt?"
            className="mb-6 lg:mb-4 lg:grid-cols-2 phone:mb-3 phone-land:grid-cols-2"
          />

          {!answered && (
            <PracticeActions
              run={run}
              onCheck={handleCheck}
              onRetry={handleRetry}
              onNext={handleNext}
              canCheck={selectedOption !== null}
              checkRef={checkRef}
            />
          )}

          {/* The verdict: the region focus moves to after Athuga (P3). The panel prints
              `Rétt!` or `Rangt` itself; under it is the reason for the option chosen. */}
          {answered && (
            <div
              ref={feedbackRef}
              tabIndex={-1}
              role="group"
              aria-label="Niðurstaða"
              className="mb-4 phone:mb-3"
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
  );
}
