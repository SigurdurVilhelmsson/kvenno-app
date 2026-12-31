import { useEffect, useRef } from 'react';

import {
  ActionButton,
  ExtraMark,
  FeedbackPanel,
  InfoBox,
  OptionList,
  PracticeActions,
  ResultScreen,
  SectionBar,
  useRunWithExtras,
} from '@shared/components';
import { useKept, useKeptMemo } from '@shared/hooks';
import {
  shuffleArray,
  useArmedAfter,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import { type PeriodicConfigPuzzle, periodicPuzzles } from '../data/periodic-configs';
import { valenceOf } from '../utils/electrons';
import { shorthandSlip } from '../utils/slips';

/** The section's name, on its menu card, its bar and its result. */
export const LEVEL3_TITLE = '3. Lotukerfi og rafeindir';

/**
 * The order for a first-year: the six elements that follow the rule are counted, then Cr and Cu,
 * the two that break it, as Ítarefni. The first-year course leaves the exceptions out (Siggi,
 * 2026-12-25), so nothing before the result names them.
 */
const REGULAR = periodicPuzzles.filter((puzzle) => !puzzle.isException);
const EXCEPTIONS = periodicPuzzles.filter((puzzle) => puzzle.isException);
const NONE: PeriodicConfigPuzzle[] = [];

interface Level3Props {
  /** Called once, when the result opens, with the run's count. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
  /** Opened from the Year 1 list: Cr and Cu come after the result, marked and not counted. */
  exceptionsAsExtras?: boolean;
}

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

/**
 * The noble gas and what comes after it, for the page's worked example. The level never asks for
 * cobalt, so nothing here is an answer (`example-not-an-answer.test.tsx`).
 */
const ARGON = '1s² 2s² 2p⁶ 3s² 3p⁶';
const AFTER_ARGON = '4s² 3d⁷';
const MARKED = 'rounded bg-teal-100 px-1 text-teal-900';

/** The two exceptions, taught before they are asked: on the opening page, or on their own. */
function Exceptions({ extra = false }: { extra?: boolean }) {
  const Heading = extra ? 'h2' : 'h3';
  return (
    <section>
      <Heading className={`mb-2 font-bold text-warm-800 ${extra ? 'text-xl' : ''}`}>
        Tvær undantekningar, króm og kopar
        {extra && <ExtraMark afterWords className="ml-2 align-middle" />}
      </Heading>
      <InfoBox kind="watch">
        <p>
          Króm og kopar fylgja ekki Aufbau-röðinni. Hálffullt eða fullt 3d er sérlega stöðugt, svo
          ein rafeind er í 3d í stað 4s.
        </p>
        <table className="mt-2 w-full max-w-md text-left">
          <thead>
            <tr className="border-b border-amber-300">
              <th scope="col" className="py-1 pr-2 font-semibold">
                Frumefni
              </th>
              <th scope="col" className="py-1 pr-2 font-semibold">
                Röðin gæfi
              </th>
              <th scope="col" className="py-1 font-semibold">
                Rétt er
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-amber-200">
              <td className="py-1 pr-2">Króm (Cr, 24)</td>
              <td className="whitespace-nowrap py-1 pr-2">[Ar] 4s² 3d⁴</td>
              <td className="whitespace-nowrap py-1 font-bold">[Ar] 4s¹ 3d⁵</td>
            </tr>
            <tr>
              <td className="py-1 pr-2">Kopar (Cu, 29)</td>
              <td className="whitespace-nowrap py-1 pr-2">[Ar] 4s² 3d⁹</td>
              <td className="whitespace-nowrap py-1 font-bold">[Ar] 4s¹ 3d¹⁰</td>
            </tr>
          </tbody>
        </table>
      </InfoBox>
    </section>
  );
}

export function Level3({ onComplete, onBack, exceptionsAsExtras = false }: Level3Props) {
  const taught = exceptionsAsExtras ? REGULAR : periodicPuzzles;
  const extras = exceptionsAsExtras ? EXCEPTIONS : NONE;
  // Taught before it is asked: the noble-gas shorthand, and its two exceptions with it or, for
  // a first-year, on a page of their own once the Ítarefni is opened from the result.
  const [showIntro, setShowIntro] = useKept('Level3.showIntro', true);
  const [showExtraPage, setShowExtraPage] = useKept('Level3.showExtraPage', false);
  // One item at a time, one second try, then the answer (docs/game-ux-standard.md).
  const parts = useRunWithExtras(taught.length, extras.length);
  const { run, inExtras, showResult, correctCount, total } = parts;
  const { index, answered } = run;
  const [selectedOption, setSelectedOption] = useKept<string | null>('Level3.selectedOption', null);
  const [retrying, setRetrying] = useKept('Level3.retrying', false);
  const onExtraPage = inExtras && showExtraPage;
  const screen = showIntro ? 'intro' : onExtraPage ? 'extra-page' : parts.screenKey;

  const puzzle = (inExtras ? extras : taught)[index];
  // Derived, not stored: the stored line called bromine's full 3d¹⁰ valence.
  const valence = valenceOf(puzzle.fullShorthand);

  // Shuffle per question, not per render: the order holds while a student reads it and
  // changes only when the question or the run does. The data file is also ordered so the
  // answer is not always first; this stops the pattern creeping back in. An option's id is
  // its own text, and grading compares that against fullShorthand, never an index, so
  // reordering is safe.
  const displayedOptions = useKeptMemo(
    'Level3.displayedOptions',
    () => shuffleArray(puzzle.options),

    [puzzle, parts.screenKey]
  );

  // A screen swap (the teaching page, the questions, the result, a new run) starts at the top
  // with the section's name focused. Each new element brings the card's top back and focuses
  // the element.
  useScreenTop(screen, { anyWidth: true });
  // Byrja stands near where Opna ítarefni was, so a second tap of a double tap is dropped.
  const armedPage = useArmedAfter(400, screen);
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

  // The result is recorded when its screen opens: there is no button to "finish" a level. The
  // Ítarefni leads back to the same result, which is not recorded twice.
  const taughtDone = showResult || inExtras;
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (taughtDone) report.current(correctCount, total);
  }, [taughtDone, correctCount, total]);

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
    parts.restart();
  };
  const handleExtras = () => {
    clearItem();
    setShowExtraPage(true);
    parts.openExtras();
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
      `${puzzle.nobleGasCore} er eðalgasið á undan. Gildisrafeindirnar, þær sem taka þátt í tengjum, eru ${valence.valence}.`,
      valence.core.length > 0
        ? `${valence.core.join(' ')} telst ekki með, því að það er ekki á ysta hvolfinu.`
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
            <h2 className="text-xl font-bold text-warm-800">Þéttað form</h2>
            <p className="text-warm-700">
              Rafeindaskipan þungra frumefna er löng, svo hún er oft skrifuð á þéttuðu formi. Tákn
              eðalgassins á undan frumefninu í lotukerfinu er sett í hornklofa og það stendur fyrir
              allar rafeindir eðalgassins. Á eftir koma aðeins rafeindirnar sem bætast við.
            </p>

            <InfoBox heading="Dæmi: kóbalt (Co)" level={3}>
              <p className="mb-2">
                Sætistala kóbalts er 27. Eðalgasið á undan er argon (Ar), með sætistöluna 18.
              </p>
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-warm-800">
                <dt className="font-semibold">Argon</dt>
                <dd>
                  <span className={MARKED}>{ARGON}</span>
                </dd>
                <dt className="font-semibold">Kóbalt</dt>
                <dd>
                  <span className={MARKED}>{ARGON}</span>{' '}
                  <span className="whitespace-nowrap">{AFTER_ARGON}</span>
                </dd>
                <dt className="font-semibold">Þéttað form</dt>
                <dd className="font-bold">
                  <span className={MARKED}>[Ar]</span>{' '}
                  <span className="whitespace-nowrap">{AFTER_ARGON}</span>
                </dd>
              </dl>
              <p className="mt-2">Litaði hlutinn er sá sami: [Ar] kemur í stað hans.</p>
            </InfoBox>

            {!exceptionsAsExtras && <Exceptions />}
          </div>
          <div className="flex">
            <ActionButton onClick={() => setShowIntro(false)}>Byrja</ActionButton>
          </div>
        </div>
      </div>
    );
  }

  // --- The Ítarefni's own page, read when it is opened from the result ---
  if (onExtraPage) {
    return (
      <div className={PAGE}>
        <div className="max-w-3xl mx-auto">
          <SectionBar title={LEVEL3_TITLE} onBack={onBack} />
          <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 mb-4 phone:p-3 phone:mb-3">
            <Exceptions extra />
          </div>
          <div className="flex">
            <ActionButton onClick={armedPage(() => setShowExtraPage(false))}>Byrja</ActionButton>
          </div>
        </div>
      </div>
    );
  }

  // --- Result ---
  if (showResult) {
    return (
      <div className={`${PAGE} flex items-center justify-center`}>
        <div className="w-full">
          <ResultScreen
            title={LEVEL3_TITLE}
            correct={correctCount}
            total={total}
            onMenu={onBack}
            onAgain={handleAgain}
            onExtras={parts.extraCount > 0 ? handleExtras : undefined}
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
        <SectionBar
          title={LEVEL3_TITLE}
          onBack={onBack}
          position={{ current: index + 1, total: run.total }}
        />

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
                <div className={`text-sm ${markedException ? 'text-amber-700' : 'text-teal-700'}`}>
                  Sætistala {puzzle.atomicNumber}
                </div>
              </div>
              <div className="text-left">
                <div className="text-lg font-semibold text-warm-800">
                  {puzzle.elementName_is}
                  {inExtras && <ExtraMark afterWords className="ml-2 align-middle" />}
                </div>
                {markedException && (
                  <div className="text-xs text-amber-700 font-medium" data-exception-mark>
                    Undantekning
                  </div>
                )}
              </div>
            </div>
          </div>

          <h2
            ref={questionRef}
            className="text-lg font-semibold text-warm-800 mb-4 text-center phone:text-base phone:mb-2"
          >
            Hvaða þéttaða form er rétt?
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
            label="Hvaða þéttaða form er rétt?"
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
