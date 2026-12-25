import { useEffect, useRef, useState } from 'react';

import {
  ActionButton,
  FeedbackPanel,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import {
  useArmedSince,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
  isEnterPress,
} from '@shared/utils';

import { configPuzzles, normalizeConfig } from '../data/electron-configs';
import { hundFilling, rafeindir, readSubshells } from '../utils/electrons';
import { configSlip, unreadableConfig } from '../utils/slips';

/** The section's name, on its menu card, its bar and its result. */
export const LEVEL2_TITLE = 'Stig 2: Rafeindasmíð';

interface Level2Props {
  /** Called once, when the result opens, with the run's count. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

export function Level2({ onComplete, onBack }: Level2Props) {
  // Taught before it is asked: the Aufbau order, Pauli and Hund.
  const [showIntro, setShowIntro] = useState(true);
  // One item at a time, one second try, then the answer (docs/game-ux-standard.md).
  const run = usePracticeRun(configPuzzles.length);
  const { index, answered, done, correctCount, total } = run;
  const [userInput, setUserInput] = useState('');
  // Said in place of a verdict where the text typed is not a configuration: no try is used.
  const [invalid, setInvalid] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [round, setRound] = useState(0);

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

  // Orbital box diagram
  const renderOrbitalDiagram = () => {
    return (
      <div className="flex flex-wrap gap-4 justify-center items-end phone:gap-x-3 phone:gap-y-2">
        {puzzle.orbitalOrder.map((orbital, idx) => {
          const count = puzzle.electronCounts[idx];
          const maxE = puzzle.maxElectrons[idx];
          const numBoxes = maxE <= 2 ? 1 : maxE / 2;

          return (
            <div key={orbital} className="text-center">
              <div className="flex gap-0.5 justify-center mb-1">
                {/* Hund's rule, which this level teaches: one electron in every
                    orbital before any pairs. Filling box by box drew carbon's 2p²
                    as one pair and two empty boxes. */}
                {hundFilling(count, numBoxes).map((electronsInBox, boxIdx) => {
                  const boxClass =
                    electronsInBox === 2
                      ? 'orbital-box filled'
                      : electronsInBox === 1
                        ? 'orbital-box half-filled'
                        : 'orbital-box empty';

                  return (
                    <div key={boxIdx} className={boxClass}>
                      {electronsInBox >= 1 && <span className="text-blue-600 text-sm">↑</span>}
                      {electronsInBox >= 2 && <span className="text-red-600 text-sm">↓</span>}
                      {electronsInBox === 0 && <span className="text-gray-300 text-sm">_</span>}
                    </div>
                  );
                })}
              </div>
              <div className="text-xs font-mono text-warm-600">{orbital}</div>
            </div>
          );
        })}
      </div>
    );
  };

  // --- Teaching page ---
  if (showIntro) {
    return (
      <div className={PAGE}>
        <div className="max-w-3xl mx-auto">
          <SectionBar title={LEVEL2_TITLE} onBack={onBack} />
          <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 space-y-4 mb-4 phone:p-3 phone:space-y-3 phone:mb-3">
            <h2 className="text-xl font-bold text-warm-800">Hvernig fylla á í svigrúm?</h2>
            <p className="text-warm-700">
              Rafeindir fylla svigrúm í ákveðinni röð — frá lægstu orku til hæstu. Þetta kallast{' '}
              <strong>Aufbau-reglan</strong>.
            </p>

            <div className="bg-blue-50 p-4 rounded-lg">
              <h3 className="font-bold text-blue-800 mb-2">Aufbau-röðin</h3>
              <p className="font-mono text-sm text-blue-700 text-center">
                1s → 2s → 2p → 3s → 3p → 4s → 3d → 4p → 5s → ...
              </p>
              <p className="text-xs text-blue-600 mt-2 text-center">
                Athugið: 4s fyllist FYRIR 3d (lægri orka)
              </p>
            </div>

            <div className="bg-indigo-50 p-4 rounded-lg">
              <h3 className="font-bold text-indigo-800 mb-2">Orkuröðun — af hverju 4s &lt; 3d?</h3>
              <div className="my-3 text-xs font-mono">
                <div className="text-right text-indigo-700">
                  <div>5s 5p 4d ────────────</div>
                  <div className="mt-1">4p ────</div>
                  <div className="mt-1">3d ───</div>
                  <div className="mt-1">4s ──</div>
                  <div className="mt-1">3s 3p ──</div>
                  <div className="mt-1">2s 2p ─</div>
                  <div className="mt-1">1s ─</div>
                </div>
                <p className="text-indigo-700 text-center mt-2">↑ hærri orka · neðst = lægri</p>
              </div>
              <p className="text-sm text-indigo-700">
                3d-svigrúmið er <strong>minna ígengt</strong> og meira skýlt fyrir kjarnanum en
                4s-svigrúmið. Því er 4s-orkan aðeins lægri — og rafeindir fylla það fyrst.
              </p>
            </div>

            <div className="bg-purple-50 p-4 rounded-lg">
              <h3 className="font-bold text-purple-800 mb-2">Einsetulögmál Paulis</h3>
              <p className="text-sm text-purple-700">
                Engar tvær rafeindir í sama atómi mega hafa allar fjórar skammtatölur eins — þar með
                er ljóst að í hverju svigrúmi (sömu n, l, m<sub className="text-[0.875em]">l</sub>)
                rúmast að hámarki <strong>tvær rafeindir</strong> með gagnstæðan spuna (m
                <sub className="text-[0.875em]">s</sub> = +½ og −½).
              </p>
            </div>

            <div className="bg-teal-50 p-4 rounded-lg">
              <h3 className="font-bold text-teal-800 mb-2">Dæmi: Súrefni (O, Z=8)</h3>
              <div className="text-sm text-teal-700 font-mono space-y-1">
                <p>1s² → 2 rafeindir (samtals 2 af 8)</p>
                <p>2s² → 2 rafeindir (samtals 4 af 8)</p>
                <p>2p⁴ → 4 rafeindir (samtals 8 af 8) ✓</p>
              </div>
              <p className="text-sm text-teal-700 mt-2">
                Rafeindaskipan: <strong>1s² 2s² 2p⁴</strong>
              </p>
            </div>

            <div className="bg-amber-50 p-4 rounded-lg">
              <h3 className="font-bold text-amber-800 mb-2">Regla Hunds</h3>
              <p className="text-sm text-amber-700">
                Rafeindir dreifast fyrst einar (↑) í öll svigrúm undirhvolfs áður en þær byrja að
                parast (↑↓). Þetta lágmarkar fráhrindingu.
              </p>
            </div>

            <div className="bg-warm-50 p-3 rounded-lg text-sm text-warm-700">
              <strong>Skrifaðu svona:</strong> 1s2 eða 1s² — bæði virka. Hafðu bil milli
              undirhvolfa: 1s2 2s2 2p1 (bór)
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
                <div className="text-sm text-teal-600">Z = {puzzle.atomicNumber}</div>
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
            <strong>Aufbau-röð:</strong> 1s → 2s → 2p → 3s → 3p → 4s → 3d → 4p → 5s → 4d → 5p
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
              Notaðu tölustafi (1s2) eða hávísa (1s²) — bæði virka.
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
                    Svigrúmsmynd:
                  </h3>
                  {renderOrbitalDiagram()}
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
