import { useEffect, useRef } from 'react';

import {
  ActionButton,
  FeedbackPanel,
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

import { configPuzzles, normalizeConfig } from '../data/electron-configs';
import type { Occupancy } from '../engine/svigrum';
import { hundFilling, rafeindir, readSubshells } from '../utils/electrons';
import { configSlip, unreadableConfig } from '../utils/slips';
import { EnergyLadder } from './EnergyLadder';
import { SubshellBoxes } from './SvigrumViews';

/** The section's name, on its menu card, its bar and its result. */
export const LEVEL2_TITLE = '2. Rafeindaskipan';

interface Level2Props {
  /** Called once, when the result opens, with the run's count. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

/** The order the subshells fill in, as far as the level's elements and the next two rows go. */
const AUFBAU = '1s → 2s → 2p → 3s → 3p → 4s → 3d → 4p → 5s → 4d → 5p';

/**
 * The page's worked example. The level never asks for fluorine, so nothing here is an answer
 * (`example-not-an-answer.test.tsx`).
 */
const EXAMPLE = [
  { subshell: '1s', electrons: 2 },
  { subshell: '2s', electrons: 2 },
  { subshell: '2p', electrons: 5 },
];

const ORBITALS: Record<string, number> = { s: 1, p: 3, d: 5 };

/** Subshells side by side with their electrons in them, filled by Hund's rule. */
function OrbitalRow({ subshells }: { subshells: { subshell: string; electrons: number }[] }) {
  return (
    <div className="flex flex-wrap items-end justify-center gap-x-3 gap-y-2">
      {subshells.map(({ subshell, electrons }) => (
        <SubshellBoxes
          key={subshell}
          small
          label={subshell}
          boxes={hundFilling(electrons, ORBITALS[subshell[1]]) as Occupancy[]}
        />
      ))}
    </div>
  );
}

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

export function Level2({ onComplete, onBack }: Level2Props) {
  // Taught before it is asked: the Aufbau order, Pauli and Hund.
  const [showIntro, setShowIntro] = useKept('Level2.showIntro', true);
  // One item at a time, one second try, then the answer (docs/game-ux-standard.md).
  const run = usePracticeRun(configPuzzles.length);
  const { index, answered, done, correctCount, total } = run;
  const [userInput, setUserInput] = useKept('Level2.userInput', '');
  // Said in place of a verdict where the text typed is not a configuration: no try is used.
  const [invalid, setInvalid] = useKept<string | null>('Level2.invalid', null);
  const [retrying, setRetrying] = useKept('Level2.retrying', false);
  const [round, setRound] = useKept('Level2.round', 0);

  const puzzle = configPuzzles[index];
  // The answer, its explanation and the orbital diagram are printed after a right answer or
  // a second wrong one, never after the first wrong try.
  const final = answered && (run.isRight || run.showAnswer);

  // A screen swap (the teaching page, the questions, the result, a new run) starts at the top
  // with the section's name focused. Each new element brings the card's top back and focuses
  // the element.
  useScreenTop(showIntro ? 'intro' : done ? 'done' : `play-${round}`, { anyWidth: true });
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true });
  const inputRowRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // After Athuga: the answer typed through Næsta if it fits, else the verdict at the top, and
  // focus on the verdict, not on Næsta, so a second Enter lands on nothing (design P3). At
  // any width, so a laptop shows the verdict and the action row together.
  useRevealAfterCommit(
    answered,
    () => ({
      bottom: nextRef.current,
      tops: [inputRowRef.current, feedbackRef.current],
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
      tops: [inputRowRef.current],
      focus: fieldRef.current,
    }),
    { anyWidth: true }
  );

  // The result is recorded when its screen opens: there is no button to "finish" a level.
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
    if (answered || !userInput.trim()) return;
    const right = normalizeConfig(userInput) === normalizeConfig(puzzle.correctConfig);
    // Text that is not a configuration at all is asked for again, not marked wrong.
    if (!right && readSubshells(userInput) === null) {
      setInvalid(unreadableConfig(userInput));
      return;
    }
    setInvalid(null);
    run.check(right);
  });
  const handleRetry = () => {
    afterRetry.mark();
    run.retry();
    setRetrying(true);
  };
  const clearItem = () => {
    setUserInput('');
    setInvalid(null);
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
   * The reason under the verdict. A first wrong try says what is wrong with what was typed
   * (a subshell too full, electrons missing, the order) and keeps the answer back.
   */
  const reason = (): string => {
    if (run.isRight) return puzzle.explanation_is;
    // Read from what the student typed, not from the normalised copy: normalising strips
    // the spaces, and `1s2 2s2` would then read as 22 electrons.
    const slip = configSlip(userInput, puzzle.correctConfig);
    if (!run.showAnswer) return slip;
    return [`Rétt svar: ${puzzle.correctConfig}`, slip, puzzle.explanation_is].join('\n');
  };

  // --- Teaching page ---
  if (showIntro) {
    return (
      <div className={PAGE}>
        <div className="max-w-3xl mx-auto">
          <SectionBar title={LEVEL2_TITLE} onBack={onBack} />
          <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 space-y-4 mb-4 phone:p-3 phone:space-y-3 phone:mb-3">
            <h2 className="text-xl font-bold text-warm-800">Í hvaða röð fyllast svigrúmin?</h2>
            <p className="text-warm-700">
              Rafeindir fara fyrst þangað sem orkan er lægst. Undirhvolfin fyllast því neðan frá og
              1s er neðst. Þetta er <strong>Aufbau-reglan</strong>. Nafnið er þýskt og merkir
              uppbygging.
            </p>
            <EnergyLadder />
            <p className="text-center font-mono text-sm font-semibold text-warm-800">{AUFBAU}</p>

            <InfoBox kind="watch">
              4s fyllist á undan 3d, þótt 4s sé í fjórða hvolfi og 3d í því þriðja. Fjórða hvolf nær
              lengra út, en rafeind í 4s er samt oftar alveg upp við kjarnann en rafeind í 3d.
              Kjarninn togar því meira í hana og orka hennar er lægri.
            </InfoBox>

            <InfoBox heading="Einsetulögmál Paulis" level={3}>
              Í hverju svigrúmi rúmast mest tvær rafeindir og þær hafa gagnstæðan spuna. Rafeind er
              teiknuð sem ör, upp eða niður eftir spunanum: ↑↓. Á máli skammtatalna: engar tvær
              rafeindir í sama atómi hafa allar fjórar tölurnar eins.
            </InfoBox>

            <InfoBox heading="Regla Hunds" level={3}>
              <p>
                Í undirhvolfi með mörg svigrúm fer fyrst ein rafeind í hvert þeirra. Þær parast ekki
                fyrr en öll hafa fengið eina, því að rafeindir hrinda hver annarri frá sér.
              </p>
              <div className="mt-2 flex flex-wrap justify-center gap-x-8 gap-y-2">
                <SubshellBoxes small label="2p" caption="Þrjár rafeindir" boxes={[1, 1, 1]} />
                <SubshellBoxes small label="2p" caption="Fjórar rafeindir" boxes={[2, 1, 1]} />
              </div>
            </InfoBox>

            <InfoBox heading="Dæmi: flúor (F)" level={3}>
              <p className="mb-2">
                Sætistala flúors er 9, svo atómið hefur 9 rafeindir. Tvær fylla 1s og tvær fylla 2s.
                Þá eru fimm eftir og þær fara í 2p.
              </p>
              <OrbitalRow subshells={EXAMPLE} />
              <p className="mt-2">
                Rafeindaskipanin er <strong className="whitespace-nowrap">1s² 2s² 2p⁵</strong>.
                Hávísirinn, litla talan uppi, segir hve margar rafeindir eru í undirhvolfinu.
              </p>
            </InfoBox>

            <InfoBox heading="Skrifaðu svona" level={3}>
              Skrifaðu 1s2 eða 1s², hvort tveggja gengur. Hafðu bil á milli undirhvolfa, til dæmis
              1s2 2s2 2p1 fyrir bór.
            </InfoBox>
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
            title={LEVEL2_TITLE}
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
        <SectionBar title={LEVEL2_TITLE} onBack={onBack} position={{ current: index + 1, total }} />

        <div ref={cardRef} className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 md:p-8 phone:p-3">
          {/* Element display */}
          <div data-item-start className="text-center mb-6 lg:mb-4 phone:mb-3">
            <div className="inline-flex items-center gap-4">
              <div className="bg-teal-100 px-6 py-4 lg:py-2 rounded-xl phone:px-4 phone:py-1.5">
                <div className="text-4xl font-bold text-teal-800 phone:text-3xl">
                  {puzzle.element}
                </div>
                <div className="text-sm text-teal-700">Sætistala {puzzle.atomicNumber}</div>
              </div>
              <div className="text-left">
                <div className="text-lg font-semibold text-warm-800">{puzzle.elementName_is}</div>
                <div className="text-sm text-warm-600">
                  {puzzle.atomicNumber} {rafeindir(puzzle.atomicNumber)}
                </div>
              </div>
            </div>
          </div>

          {/* Aufbau reminder */}
          <div className="bg-blue-50 p-3 rounded-lg mb-6 lg:mb-4 text-sm text-blue-800 phone:p-2 phone:mb-3">
            <strong>Aufbau-röð:</strong> {AUFBAU}
          </div>

          {/* Input. What was typed stays in the field for the second try. */}
          <div ref={inputRowRef} className="mb-6 lg:mb-4 phone:mb-3">
            <label
              htmlFor="config-input"
              className="block text-sm font-medium text-warm-700 mb-2 phone:mb-1"
            >
              Sláðu inn rafeindaskipan (t.d. bór: 1s2 2s2 2p1):
            </label>
            <input
              ref={fieldRef}
              id="config-input"
              type="text"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              placeholder="t.d. 1s2 2s2 2p1"
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="done"
              className="config-input"
              disabled={answered}
              onKeyDown={(e) => {
                if (!isEnterPress(e)) return;
                e.preventDefault();
                handleCheck();
              }}
            />
            <p className="text-xs text-warm-500 mt-1">
              Notaðu tölustafi (1s2) eða hávísa (1s²), hvort tveggja gengur.
            </p>
          </div>

          {!answered && invalid && (
            <p role="alert" className="mb-3 text-sm font-semibold text-amber-800">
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
              canCheck={userInput.trim() !== ''}
              checkRef={checkRef}
            />
          )}

          {/* The verdict: the region focus moves to after Athuga (P3). The panel prints
              `Rétt!` or `Rangt` itself. The orbital diagram shows the answer, so it waits
              for the last verdict. */}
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
              {final && (
                <div className="bg-warm-50 p-4 lg:p-3 rounded-xl mt-4 lg:mt-3 phone:p-3 phone:mt-3">
                  <h3 className="text-sm font-semibold text-warm-700 mb-3 lg:mb-2 text-center phone:mb-2">
                    Svigrúmsmynd
                  </h3>
                  <OrbitalRow
                    subshells={puzzle.orbitalOrder.map((subshell, i) => ({
                      subshell,
                      electrons: puzzle.electronCounts[i],
                    }))}
                  />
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
    </div>
  );
}
