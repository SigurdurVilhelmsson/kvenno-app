import { useEffect, useMemo, useRef } from 'react';

import {
  ExtraMark,
  FeedbackPanel,
  HintButton,
  PinnedActions,
  PracticeActions,
  ResultScreen,
  SectionBar,
  TaskStrip,
  useRunWithExtras,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  printDecimal,
  usableArea,
  useArmedSince,
  useIsPhone,
  useIsWide,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import type { Equation } from '../data/challenges';
import { PUZZLES } from '../data/puzzles';
import type { Puzzle } from '../data/puzzles';
import {
  firstMismatch,
  formatCoefficient,
  reachesTarget,
  sumEquations,
  type Term,
} from '../utils/equation-math';
import { calculateSum } from '../utils/hess-calculations';
import { cancelledText, mismatchText } from '../utils/sum-text';
import { EnergyPathwayDiagram } from './EnergyPathwayDiagram';

/** The section's name, on its menu card, its bar and its result. */
export const LEVEL2_TITLE = '2. Jöfnur lagðar saman';

/**
 * The first puzzles show the summed equation as it forms, so the student sees what turning
 * and scaling a card does to the sum. From the next puzzle on it is written out only under
 * a verdict, and the student adds the equations up on paper, as in an exam (Siggi,
 * 2026-12-24). The Ítarefni puzzles never show it early.
 */
export const LIVE_SUM_PUZZLES = 2;

/** On the first puzzle after them: what has changed, said once. */
export const SUM_NOW_WAITS =
  'Héðan í frá sést samanlagða jafnan ekki fyrr en þú ýtir á Athuga. Leggðu jöfnurnar saman á blaði á meðan, eins og á prófi.';

/** One side of the summed equation, with the species the verdict points at marked. */
function SumSide({ terms, flagged, tone }: { terms: Term[]; flagged?: string; tone: string }) {
  return (
    <span className={tone}>
      {terms.map((term, i) => (
        <span key={term.formula}>
          {i > 0 && ' + '}
          <span
            data-flagged={term.formula === flagged ? '' : undefined}
            className={
              term.formula === flagged
                ? 'font-bold underline decoration-amber-600 decoration-2 underline-offset-4'
                : undefined
            }
          >
            {formatCoefficient(term.amount)}
            {term.formula}
          </span>
        </span>
      ))}
    </span>
  );
}

// Equation block component
function EquationBlock({
  equation,
  number,
  onReverse,
  onMultiply,
  isSelected,
  onSelect,
  disabled = false,
  dense = false,
}: {
  equation: Equation;
  /** Its place in the list: the hints, the verdicts and the drawing call it `jafna 2`. */
  number: number;
  onReverse: () => void;
  onMultiply: (n: number) => void;
  isSelected: boolean;
  onSelect: () => void;
  /** Closed once the puzzle is solved: the cards stay as they were checked. */
  disabled?: boolean;
  /**
   * In the laptop's column of cards: the equation and its ΔH on the left, Snúa and ×n on
   * the right, so three cards and the action row fit on a 1366 by 768 screen.
   */
  dense?: boolean;
}) {
  const effectiveDeltaH = equation.deltaH * equation.multiplier * (equation.isReversed ? -1 : 1);
  // Brackets only where the whole equation is multiplied: around an equation on its own they
  // say nothing.
  const multiplied = equation.multiplier !== 1;

  const label = `Jafna ${number}: ${equation.step ? `${equation.step}: ` : ''}${equation.isReversed ? equation.products : equation.reactants} → ${equation.isReversed ? equation.reactants : equation.products}, ΔH = ${printDecimal(effectiveDeltaH, 1)} kJ`;

  // The card is a plain group, and choosing it is a real button: the equation and its ΔH.
  // It used to be a role="button" div holding its own Snúa and ×n buttons, which a screen
  // reader cannot present — a button may not contain buttons (docs/REVIEW-QUEUE.md D1). A
  // click anywhere on the card still selects it, as before.
  return (
    <div
      data-equation-card
      role="group"
      aria-label={label}
      onClick={disabled ? undefined : onSelect}
      className={`${dense ? 'flex items-center gap-3 p-3' : 'relative p-4 phone:p-3'} rounded-xl border-3 transition-all ${disabled ? '' : 'cursor-pointer'} ${
        isSelected ? 'ring-4 ring-orange-400/50' : ''
      } ${
        // A changed card is marked in blue. Red and green are a verdict's colours.
        equation.isReversed || equation.multiplier !== 1
          ? 'bg-blue-50 border-blue-300'
          : 'bg-white border-warm-300 hover:border-orange-300'
      }`}
    >
      <span
        aria-hidden="true"
        data-equation-number
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-warm-600 text-xs font-bold text-white ${
          dense ? '' : 'absolute left-2.5 top-2.5'
        }`}
      >
        {number}
      </span>
      <button
        type="button"
        data-equation-select
        aria-pressed={isSelected}
        aria-label={label}
        disabled={disabled}
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        onKeyDown={(e) => {
          if (e.key === 'r' || e.key === 'R') {
            e.preventDefault();
            onReverse();
          }
        }}
        className={`block rounded-lg focus:outline-none focus-visible:ring-4 focus-visible:ring-orange-400/50 ${dense ? 'min-w-0 flex-1' : 'w-full'}`}
      >
        {equation.step && (
          <span className="block text-center text-xs font-semibold text-warm-600 mb-1">
            {equation.step}
          </span>
        )}
        {/* Equation display */}
        <span
          className={`block text-center font-mono ${dense ? 'mb-1' : 'px-7 mb-3 phone:mb-1 phone:px-6'}`}
        >
          {multiplied && (
            <>
              <span className="text-orange-700 font-bold">{equation.multiplier} × </span>(
            </>
          )}
          <span className="text-blue-700">
            {equation.isReversed ? equation.products : equation.reactants}
          </span>
          <span className="mx-2">→</span>
          <span className="text-green-700">
            {equation.isReversed ? equation.reactants : equation.products}
          </span>
          {multiplied && ')'}
        </span>

        {/* ΔH */}
        <span className={`block text-center ${dense ? '' : 'mb-3 phone:mb-2'}`}>
          <span className={`font-bold ${effectiveDeltaH < 0 ? 'text-red-600' : 'text-blue-600'}`}>
            ΔH = {effectiveDeltaH > 0 ? '+' : ''}
            {printDecimal(effectiveDeltaH, 1)} kJ
          </span>
        </span>
      </button>

      {/* Controls */}
      <div
        className={
          dense ? 'flex shrink-0 items-center gap-2' : 'flex flex-wrap justify-center gap-3'
        }
      >
        <button
          type="button"
          disabled={disabled}
          onClick={(e) => {
            e.stopPropagation();
            onReverse();
          }}
          aria-label="Snúa við jöfnu"
          aria-pressed={equation.isReversed}
          className={`px-3 py-1 pointer-coarse:min-h-11 whitespace-nowrap rounded-lg text-sm font-semibold transition-colors ${
            equation.isReversed ? 'bg-blue-600 text-white' : 'bg-warm-200 hover:bg-blue-100'
          }`}
        >
          Snúa við
        </button>

        <div className="flex gap-1" role="group" aria-label="Margfaldari">
          {[1, 2, 3].map((n) => (
            <button
              key={n}
              type="button"
              disabled={disabled}
              onClick={(e) => {
                e.stopPropagation();
                onMultiply(n);
              }}
              aria-label={`Margfalda með ${n}`}
              aria-pressed={equation.multiplier === n}
              className={`w-8 h-8 pointer-coarse:w-11 pointer-coarse:h-11 rounded-lg text-sm font-bold transition-colors ${
                equation.multiplier === n
                  ? 'bg-blue-600 text-white'
                  : 'bg-warm-200 hover:bg-blue-100'
              }`}
            >
              ×{n}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

interface Level2Props {
  /**
   * Called once, when the result opens: how many of the puzzles were solved, out of how
   * many. A puzzle may be checked any number of times; one passed with `Sleppa` is not
   * counted. The hint never changes it.
   */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
  /**
   * One puzzle alone, by its number in the level, the Ítarefni puzzles last (`PUZZLE_ORDER`;
   * 1 is the first): the level opened by an address for a teacher who wants that puzzle on
   * the board (Siggi, 2026-12-24). Nothing is counted or reported, and the visit ends `Lokið`.
   */
  only?: number;
}

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';
/** A grey button of the game's own in the action row: a second way that is not help. */
const GREY =
  'shrink-0 px-4 phone:px-3 py-3 pointer-coarse:min-h-11 whitespace-nowrap rounded-xl bg-warm-200 hover:bg-warm-300 text-warm-800 font-semibold transition-colors';

/**
 * The puzzles the level counts, and the Ítarefni ones that follow its result (Siggi,
 * 2026-12-23: a level counts its taught items only, and a student may stop before the rest).
 */
const TAUGHT_PUZZLES = PUZZLES.filter((p) => !p.extra);
const EXTRA_PUZZLES = PUZZLES.filter((p) => p.extra);
/** The order an address numbers the puzzles in: the level's own, the Ítarefni ones last. */
export const PUZZLE_ORDER = [...TAUGHT_PUZZLES, ...EXTRA_PUZZLES];
const NO_PUZZLES: Puzzle[] = [];

const freshCards = (puzzle: Puzzle): Equation[] =>
  puzzle.availableEquations.map((eq) => ({ ...eq }));

/**
 * Part 2: combine the cards into the target equation. The cards are a control that stays
 * live (`docs/game-ux-standard.md`): only a right combination is committed. A miss is a
 * `Rangt` verdict that names the first thing in the sum that differs from the target and
 * goes when a card changes; the row keeps `Athuga` and has no `Reyna aftur`, since nothing
 * was closed. Once a puzzle has had a miss, the grey `Sleppa` passes it uncounted, so the
 * level still ends `N af M rétt`.
 *
 * The count is over the taught puzzles. The Ítarefni puzzles are opened from the result,
 * each with the mark at its heading, and lead back to the same result uncounted.
 */
export function Level2({ onComplete, onBack, only }: Level2Props) {
  const visit = only !== undefined;
  // The puzzles of this run: the level's, or the one puzzle an address asked for.
  const taught = useMemo(
    () => (only === undefined ? TAUGHT_PUZZLES : [PUZZLE_ORDER[only - 1]]),
    [only]
  );
  const extras = visit ? NO_PUZZLES : EXTRA_PUZZLES;
  const parts = useRunWithExtras(taught.length, extras.length);
  const { run, showResult, correctCount, total } = parts;
  const puzzles = parts.inExtras ? extras : taught;
  const { index } = run;
  const solved = run.answered;
  const [equations, setEquations] = useKept<Equation[]>('Level2.equations', () =>
    freshCards(taught[0])
  );
  const [selectedEquations, setSelectedEquations] = useKept<string[]>(
    'Level2.selectedEquations',
    []
  );
  // A wrong check of the cards as they stand. Changing a card withdraws it.
  const [missed, setMissed] = useKept('Level2.missed', false);
  // Wrong checks of this puzzle so far: after the first, `Sleppa` is offered.
  const [misses, setMisses] = useKept('Level2.misses', 0);
  const [showHint, setShowHint] = useKept('Level2.showHint', false);
  // Set only by the hint button, so the hint takes focus when it is asked for.
  const [hintAsked, setHintAsked] = useKept('Level2.hintAsked', false);
  const phone = useIsPhone();
  const wide = useIsWide();

  const puzzle = puzzles[index];
  const chosen = useMemo(
    () => equations.filter((eq) => selectedEquations.includes(eq.id)),
    [equations, selectedEquations]
  );

  // A screen swap (the puzzles, the result, a new run) starts at the top with the section's
  // name focused. Each new puzzle brings the card's top back and focuses its title.
  useScreenTop(parts.screenKey, { anyWidth: true });
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true, gap: 0, instant: phone });
  const verdictRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  // On a laptop: the column that holds the target, the drawing and the verdict.
  const viewRef = useRef<HTMLDivElement>(null);

  const startPuzzle = (next: Puzzle) => {
    setEquations(freshCards(next));
    setSelectedEquations([]);
    setMissed(false);
    setMisses(0);
    setShowHint(false);
    setHintAsked(false);
  };

  // A verdict belongs to the combination that was checked. Changing the combination
  // afterwards withdraws it, so the student checks again.
  const clearMiss = () => setMissed(false);

  const handleReverse = (id: string) => {
    clearMiss();
    setEquations((prev) =>
      prev.map((eq) => (eq.id === id ? { ...eq, isReversed: !eq.isReversed } : eq))
    );
  };
  const handleMultiply = (id: string, factor: number) => {
    if (equations.find((eq) => eq.id === id)?.multiplier !== factor) clearMiss();
    setEquations((prev) => prev.map((eq) => (eq.id === id ? { ...eq, multiplier: factor } : eq)));
  };
  const toggleSelect = (id: string) => {
    clearMiss();
    setSelectedEquations((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };
  // `Hreinsa`: the cards as the puzzle hands them out. The misses so far stay counted.
  const untouched =
    selectedEquations.length === 0 &&
    equations.every((eq) => !eq.isReversed && eq.multiplier === 1);
  const handleClear = () => {
    setEquations(freshCards(puzzle));
    setSelectedEquations([]);
    setMissed(false);
  };

  // Solved when the chosen equations, as reversed and scaled, add up to the target
  // equation itself. Comparing only the summed ΔH accepted a wrong combination on puzzle 5.
  const isCorrect = reachesTarget(chosen, puzzle.targetEquation);

  // What the chosen cards add up to. In the first two puzzles it follows the cards, as a
  // worked example of what turning and scaling do to a sum. From the third it is written out
  // only under a verdict: a sum that follows the cards tells the student the target is
  // reached before they have checked, as the target line on the energy drawing once did
  // (decisions item 76). That line waits for a solved puzzle in every puzzle.
  // Which puzzles those are goes by the puzzle's place in the level, not by the run's count:
  // a puzzle opened alone by its address shows its sum as it does in the level.
  const place = TAUGHT_PUZZLES.indexOf(puzzle);
  const liveSum = place >= 0 && place < LIVE_SUM_PUZZLES;
  const summed = useMemo(
    () => sumEquations(chosen, puzzle.targetEquation),
    [chosen, puzzle.targetEquation]
  );
  const mismatch = useMemo(
    () => firstMismatch(summed, puzzle.targetEquation),
    [summed, puzzle.targetEquation]
  );

  // `Sleppa` comes into the row beside `Athuga` with the first miss. It ignores a press
  // within 400 ms of a wrong check, so the second tap of a double tap on `Athuga` cannot
  // pass the puzzle unread.
  const afterMiss = useArmedSince();
  const handleCheck = () => {
    if (solved || chosen.length === 0) return;
    if (isCorrect) {
      setMissed(false);
      run.check(true, false, misses > 0);
      return;
    }
    afterMiss.mark();
    setMissed(true);
    setMisses((n) => n + 1);
  };
  const handleNext = () => {
    if (run.nextIndex !== null) startPuzzle(puzzles[run.nextIndex]);
    run.next();
  };
  const handleAgain = () => {
    startPuzzle(taught[parts.restart().index]);
  };
  const handleExtras = () => {
    startPuzzle(extras[0]);
    parts.openExtras();
  };

  const currentSum = calculateSum(chosen);
  const verdictShown = solved || missed;

  // Where the sum stands while it follows the cards. On a laptop it is under the target and
  // stays there when a verdict comes, so nothing in that column moves. Narrower, it is under
  // the cards while the student works and in the verdict once there is one, which a phone
  // shows a screen further down.
  const sumRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<HTMLDivElement>(null);
  const sumFollows = liveSum && chosen.length > 0;
  const sumUnderCards = sumFollows && !wide && !verdictShown;
  // On a phone it can open behind the pinned action row: bring it in with the cards above
  // it, when it first shows and when it comes back after a verdict. A frame later, since the
  // row grows by its status line with the first card and the pins may let go of a small
  // screen. Focus stays on the card: this is a value, not a verdict.
  useRevealAfterCommit(sumUnderCards, () => ({
    bottom: sumRef.current,
    tops: [cardsRef.current, sumRef.current],
    focus: null,
  }));

  // After Athuga: the verdict with the action row under it, and focus on the verdict, never
  // on Næsta (design P3). While the action row is pinned to the bottom of a portrait phone
  // it is already on screen, so only the verdict has to be. On a laptop the verdict is in the
  // column beside the cards, which follows the page: that column down to the verdict's foot.
  useRevealAfterCommit(
    verdictShown,
    () => {
      if (viewRef.current) {
        return {
          bottom: verdictRef.current,
          tops: [viewRef.current, verdictRef.current],
          focus: verdictRef.current,
        };
      }
      const pinned = !!actionsRef.current?.closest('[data-pinned-bottom]');
      return {
        bottom: pinned ? verdictRef.current : (nextRef.current ?? actionsRef.current),
        tops: [verdictRef.current],
        focus: verdictRef.current,
      };
    },
    { anyWidth: true }
  );
  // The hint opens above the action row: bring it into view down to the row (the hint
  // alone while that row is pinned) and focus it, since its button has unmounted.
  useRevealAfterCommit(
    hintAsked,
    () => {
      const pinned = !!actionsRef.current?.closest('[data-pinned-bottom]');
      return {
        bottom: pinned ? hintRef.current : actionsRef.current,
        tops: [hintRef.current],
        focus: hintRef.current,
      };
    },
    { anyWidth: true }
  );

  // The result is recorded when its screen opens: there is no button to "finish" a level.
  // It is the taught puzzles' result, so coming back from the Ítarefni ones records nothing
  // new.
  const taughtDone = showResult || parts.inExtras;
  const report = useRef(onComplete);
  report.current = onComplete;
  // A puzzle opened alone by its address is not the level's run: it reports nothing.
  useEffect(() => {
    if (taughtDone && !visit) report.current(correctCount, total);
  }, [taughtDone, visit, correctCount, total]);

  // Calculate energy pathway steps for the diagram
  const energySteps = useMemo(
    () =>
      chosen.map((eq) => ({
        label: eq.isReversed
          ? `${eq.products} → ${eq.reactants}`
          : `${eq.reactants} → ${eq.products}`,
        deltaH: eq.deltaH * eq.multiplier * (eq.isReversed ? -1 : 1),
        number: equations.indexOf(eq) + 1,
      })),
    [chosen, equations]
  );

  // --- Result ---
  if (showResult) {
    return (
      <div className={`${PAGE} flex items-center justify-center`}>
        <div className="w-full">
          <ResultScreen
            title={LEVEL2_TITLE}
            correct={visit ? undefined : correctCount}
            total={visit ? undefined : total}
            onMenu={onBack}
            onAgain={handleAgain}
            onExtras={parts.extraCount > 0 ? handleExtras : undefined}
          />
        </div>
      </div>
    );
  }

  const hintButton =
    !solved && !showHint ? (
      <HintButton
        onClick={() => {
          setShowHint(true);
          setHintAsked(true);
        }}
      />
    ) : null;

  // --- Practice ---
  const runningDeltaH = (
    <>
      {currentSum > 0 ? '+' : ''}
      {printDecimal(currentSum, 1)} kJ
    </>
  );

  const title = (
    <div className={wide ? 'mb-3' : 'mb-4 phone:mb-3'}>
      <h2 data-item-start className="text-xl font-bold text-warm-800 mb-2 phone:text-lg phone:mb-1">
        {puzzle.title}
        {puzzle.extra && <ExtraMark afterWords className="ml-2 align-middle" />}
      </h2>
      <p className="text-warm-700">{puzzle.description}</p>
      {place === LIVE_SUM_PUZZLES && (
        <p data-sum-now-waits className="mt-2 text-sm text-warm-700 phone:mt-1">
          {SUM_NOW_WAITS}
        </p>
      )}
    </div>
  );

  const targetEquation = (
    <>
      <span className="text-blue-700">{puzzle.targetEquation.reactants}</span>
      <span className="mx-2">→</span>
      <span className="text-green-700">{puzzle.targetEquation.products}</span>
    </>
  );

  const cards = (
    <div ref={cardsRef} className={wide ? 'mb-4' : 'mb-6 phone:mb-3'}>
      <h3 className="text-sm font-semibold text-warm-700 mb-3 phone:mb-2">
        📦 Jöfnur í boði (ýttu á jöfnu til að velja hana):
      </h3>
      <div
        className={
          wide
            ? 'grid grid-cols-1 gap-3'
            : 'grid md:grid-cols-2 lg:grid-cols-1 gap-4 phone:gap-2 phone-land:grid-cols-2'
        }
      >
        {equations.map((eq, i) => (
          <EquationBlock
            key={eq.id}
            equation={eq}
            number={i + 1}
            isSelected={selectedEquations.includes(eq.id)}
            onSelect={() => toggleSelect(eq.id)}
            onReverse={() => handleReverse(eq.id)}
            onMultiply={(n) => handleMultiply(eq.id, n)}
            disabled={solved}
            dense={wide}
          />
        ))}
      </div>
    </div>
  );

  // The cards added as on paper: what stands on both sides is struck out and what is left is
  // the equation they make together. It is a value, never a verdict: only under a wrong
  // check is the term that verdict names underlined. It is drawn in one place at a time.
  const flagged = missed && !solved ? mismatch?.formula : undefined;
  const sumBox = (
    <div
      ref={sumRef}
      data-summed-equation
      className="rounded-lg bg-warm-50 border border-warm-200 px-3 py-2 text-warm-800"
    >
      <div className="text-xs font-semibold text-warm-700">Samanlögð jafna:</div>
      {summed.reactants.length === 0 && summed.products.length === 0 ? (
        <div className="text-sm">Allt styttist út, svo að ekkert er eftir.</div>
      ) : (
        <div className="font-mono text-sm phone:text-xs">
          <SumSide terms={summed.reactants} flagged={flagged} tone="text-blue-700" />
          <span className="mx-2">→</span>
          <SumSide terms={summed.products} flagged={flagged} tone="text-green-700" />
        </div>
      )}
      <div className="mt-0.5 text-xs text-warm-700" data-cancelled>
        {cancelledText(summed.cancelled)}
      </div>
    </div>
  );

  // The verdict: the region focus moves to after Athuga (P3). The panel prints `Rétt!` or
  // `Rangt` itself, and the summed equation stands under it, unless it already stands under
  // the target on a laptop.
  const verdict = verdictShown && (
    <div
      ref={verdictRef}
      tabIndex={-1}
      role="group"
      aria-label="Niðurstaða"
      className={
        wide
          ? 'space-y-3 focus:outline-none'
          : 'mb-4 space-y-3 focus:outline-none phone:mb-3 phone:space-y-2'
      }
    >
      <FeedbackPanel
        key={solved ? 'solved' : `miss-${misses}`}
        feedback={{
          isCorrect: solved,
          explanation: solved ? puzzle.explanation : mismatch ? mismatchText(mismatch) : '',
        }}
        config={{
          showExplanation: true,
          showMisconceptions: false,
          showRelatedConcepts: false,
          showNextSteps: false,
        }}
      />
      {!(sumFollows && wide) && sumBox}
    </div>
  );

  const hintBox = showHint && !solved && (
    <div
      ref={hintRef}
      tabIndex={-1}
      className="bg-yellow-50 border border-yellow-200 p-4 rounded-xl mb-4 focus:outline-none phone:p-3 phone:mb-3"
    >
      <span className="font-bold text-yellow-800">Vísbending: </span>
      <span className="text-yellow-900">{puzzle.hint}</span>
    </div>
  );

  // The action row, pinned to the bottom of a portrait phone with the running ΔH beside the
  // target (P8). Athuga and Næsta are separate elements, and Næsta ignores a press within
  // 400 ms of appearing.
  const actions = (
    <PinnedActions
      status={selectedEquations.length > 0 ? <>Heildar-ΔH: {runningDeltaH}</> : undefined}
    >
      <div ref={actionsRef} className="flex gap-3 phone:gap-2">
        {!solved && (
          <button
            type="button"
            onClick={handleClear}
            aria-disabled={untouched}
            className={`${GREY} aria-disabled:opacity-50 aria-disabled:hover:bg-warm-200`}
          >
            Hreinsa
          </button>
        )}
        <PracticeActions
          run={run}
          onCheck={handleCheck}
          onRetry={() => {}}
          onNext={handleNext}
          canCheck={selectedEquations.length > 0}
          nextRef={nextRef}
          className="flex-1 min-w-0"
          secondary={
            <>
              {wide && hintButton}
              {/* The game's own way past a puzzle that will not come out. Offered after a
                  wrong check, and the puzzle is then not counted. */}
              {misses > 0 && (
                <button type="button" onClick={afterMiss.guard(handleNext)} className={GREY}>
                  Sleppa
                </button>
              )}
            </>
          }
        />
      </div>
    </PinnedActions>
  );

  // On a laptop: the cards with the action row under them | the target, the energy path
  // with the running ΔH in its title row, and the verdict. The right-hand column stays in
  // view while a long list of cards scrolls, and it is kept shorter than a 1366 by 768
  // screen, so the target, what the cards add up to and the verdict are all on screen when
  // a card is turned and when Athuga is pressed. Nothing in the left-hand column moves when
  // the drawing or the verdict comes or goes. In the document the action row follows the
  // verdict, as focus does.
  const room = wide ? usableArea() : null;
  const drawingHeight = room ? Math.max(170, Math.min(260, room.bottom - room.top - 480)) : 0;
  const board = wide ? (
    <div className="grid grid-cols-2 grid-rows-[auto_1fr] items-start gap-x-6">
      <div className="col-start-1 row-start-1">
        {title}
        {cards}
      </div>
      <div ref={viewRef} className="col-start-2 row-start-1 row-span-2 sticky top-4 space-y-3">
        <div className="rounded-xl border-2 border-orange-300 bg-orange-50 px-4 py-2.5">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-sm font-semibold text-orange-800">🎯 Markmiðsjafna:</h3>
            <span className="text-sm font-bold text-orange-700">ΔH = ? kJ (finndu þetta!)</span>
          </div>
          <div className="mt-1 text-center font-mono text-lg">{targetEquation}</div>
        </div>
        {sumFollows && sumBox}
        {/* The target's own ΔH is drawn only once the puzzle is solved: under a miss it
            would hand over the number being looked for. */}
        {selectedEquations.length > 0 && (
          <EnergyPathwayDiagram
            steps={energySteps}
            targetDeltaH={solved ? puzzle.targetDeltaH : null}
            isCorrect={solved}
            dense
            height={drawingHeight}
            aside={
              // The running sum of the chosen cards: a value, never a verdict.
              <span className="text-sm font-semibold text-warm-800">
                Heildar-ΔH:{' '}
                <span className={currentSum < 0 ? 'text-red-700' : 'text-blue-700'}>
                  {runningDeltaH}
                </span>
              </span>
            }
          />
        )}
        {verdict}
      </div>
      <div className="col-start-1 row-start-2">
        {hintBox}
        {actions}
      </div>
    </div>
  ) : (
    <>
      {title}

      {/* Target equation: on a portrait phone it stays pinned under the top edge while the
          student builds toward it (P7). */}
      <TaskStrip>
        <div className="mb-6 p-4 bg-orange-50 rounded-xl border-2 border-orange-300 phone:mb-3 phone:px-3 phone:py-2">
          <h3 className="text-sm font-semibold text-orange-800 mb-2 phone:mb-0 phone:text-xs">
            🎯 Markmiðsjafna:
          </h3>
          <div className="text-center font-mono text-lg phone:text-base">{targetEquation}</div>
          <div className="text-center mt-2 phone:mt-0 phone:text-sm">
            <span className="font-bold text-orange-700">ΔH = ? kJ (finndu þetta!)</span>
          </div>
        </div>
      </TaskStrip>

      {/* Narrower than a laptop everything is one column. The lg: classes are for a wide
          screen at most 500 px tall, which is not `wide`: the equations | the rest. */}
      <div className="contents lg:grid lg:grid-cols-2 lg:gap-6 lg:items-start">
        <div className="contents lg:block">
          {cards}
          {sumUnderCards && <div className="mb-6 phone:mb-3">{sumBox}</div>}
        </div>

        {/* A phone on its side: the energy path | the running ΔH and the actions. The
            wrappers are display:contents everywhere else, so on a portrait phone the pinned
            action bar is still bounded by the whole card, not by a column. */}
        <div
          className={
            selectedEquations.length > 0
              ? 'contents lg:sticky lg:top-4 lg:block phone-land:grid phone-land:grid-cols-2 phone-land:gap-4 phone-land:items-start'
              : 'contents lg:sticky lg:top-4 lg:block'
          }
        >
          <div className="contents phone-land:block">
            {/* Energy Pathway Diagram. The target's own ΔH is drawn only once the puzzle
                is solved: under a miss it would hand over the number being looked for. */}
            {selectedEquations.length > 0 && (
              <div className="mb-6 phone:mb-3">
                <EnergyPathwayDiagram
                  steps={energySteps}
                  targetDeltaH={solved ? puzzle.targetDeltaH : null}
                  isCorrect={solved}
                />
              </div>
            )}
          </div>
          <div className="contents phone-land:block">
            {/* The running sum of the chosen cards: a value, never a verdict. */}
            {selectedEquations.length > 0 && (
              <div className="mb-4 p-4 phone:mb-3 phone:p-3 rounded-xl border-2 bg-warm-100 border-warm-300">
                <h3 className="text-sm font-semibold text-warm-700 mb-2 phone:mb-1">Heildar-ΔH:</h3>
                <div className="text-center">
                  <span
                    className={`text-2xl font-bold ${currentSum < 0 ? 'text-red-600' : 'text-blue-600'}`}
                  >
                    {runningDeltaH}
                  </span>
                </div>
              </div>
            )}

            {verdict}
            {hintBox}

            {/* Narrower than a laptop the bar is Hreinsa, Athuga and Sleppa, with no room
                for a fourth button: the hint has a row of its own above it. */}
            {hintButton && <div className="flex mb-3 phone:mb-2">{hintButton}</div>}

            {actions}
          </div>
        </div>
      </div>
    </>
  );

  // The bar shows the puzzle's place among the level's puzzles, or among the Ítarefni ones,
  // which is also what a puzzle opened alone shows.
  const placed = puzzle.extra ? EXTRA_PUZZLES : TAUGHT_PUZZLES;

  return (
    <div className={PAGE}>
      <div className="max-w-4xl mx-auto lg:max-w-6xl">
        <SectionBar
          title={LEVEL2_TITLE}
          onBack={onBack}
          position={{ current: placed.indexOf(puzzle) + 1, total: placed.length }}
        />

        <div ref={cardRef} className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 phone:p-3">
          {board}
        </div>
      </div>
    </div>
  );
}

export default Level2;
