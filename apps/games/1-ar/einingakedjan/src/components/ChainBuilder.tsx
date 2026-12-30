import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from 'react';

import {
  ActionButton,
  EquationText,
  HintButton,
  PinnedActions,
  PracticeActions,
  ResultScreen,
  SectionBar,
  TaskStrip,
  Verdict,
  VerdictDetail,
} from '@shared/components';
import { useKept, useKeptMemo } from '@shared/hooks';
import { useEscapeKey } from '@shared/hooks';
import {
  PIN_QUERY,
  focusTarget,
  isPhone,
  revealOnDesktop,
  revealSpan,
  shuffleArray,
  useArmedAfter,
  useIsWide,
  useScreenTop,
} from '@shared/utils';

import type { Problem } from '../data/problems';
import { ratioById } from '../data/ratios';
import {
  correctionPrompt,
  predictionOptions,
  solveChain,
  type ChainSlot,
  type FixAction,
} from '../engine/chain';
import { flip, formatAnswer, formatSignature, orient, type Orientation } from '../engine/units';
import { ChainRow } from './ChainRow';
import { PoolCard } from './RatioCard';
import { SolveTrace } from './SolveTrace';
import { UnitsDisplay } from './UnitsDisplay';
import { UnitText } from './UnitText';

/** How long each step of the worked solution stays on screen before the next appears. */
const STEP_REVEAL_MS = 1200;

function subscribePinLayout(onChange: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {};
  const list = window.matchMedia(PIN_QUERY);
  if (typeof list.addEventListener === 'function') {
    list.addEventListener('change', onChange);
    return () => list.removeEventListener('change', onChange);
  }
  list.addListener?.(onChange);
  return () => list.removeListener?.(onChange);
}

const pinLayoutNow = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia(PIN_QUERY).matches;

/**
 * True on a portrait phone (`PIN_QUERY`, the `pin:` variant): the one layout in
 * which the chain can be pinned under the header and the actions to the foot of
 * the screen. There the actions move below the pool in the DOM, so they sit
 * where the finger is and the tab order stays what is seen. False on a desktop,
 * on a phone on its side and in jsdom, where the board is laid out as it always
 * was.
 */
function usePinLayout(): boolean {
  return useSyncExternalStore(subscribePinLayout, pinLayoutNow, () => false);
}

type Mode = 'building' | 'predicting' | 'tracing' | 'correcting' | 'solved';

/** A second way on, beside the orange action (docs/game-ux-standard.md). */
const GREY =
  'min-w-0 rounded-xl bg-warm-200 px-3 py-3 font-bold text-warm-800 transition-colors hover:bg-warm-300';

/** An option of the prediction or of the repair: picked in orange, never right or wrong. */
const optionClasses = (chosen: boolean, hideOnPhone = false) =>
  `min-h-11 rounded-lg border-2 px-3 py-2 text-left text-sm font-semibold transition-colors disabled:cursor-not-allowed sm:text-base ${
    chosen
      ? 'border-kvenno-orange bg-orange-50 text-warm-900'
      : `border-warm-200 bg-white text-warm-700 hover:border-warm-400 disabled:opacity-60 ${
          hideOnPhone ? 'phone:hidden' : ''
        }`
  }`;

/**
 * The verdict panel prints `Rétt!` or `Rangt` itself, so the repair's own
 * opening word is left out of the reason under it. The engine keeps the word:
 * its tests read it to tell which repair it holds to be right.
 */
const withoutVerdictWord = (explanation: string) => explanation.replace(/^(Rétt|Nei)\. /, '');

const nothing = () => {};

interface ChainBuilderProps {
  /** The set's name, as its menu card and its `SectionBar` show it. */
  title: string;
  problems: Problem[];
  /**
   * Ask the student which unit will survive before running the chain.
   *
   * On in the practice set, off in the sets after it. It is what stops the set
   * being beatable by shuffling cards until the chain works, without turning
   * into another thing to type. It is a prediction as every game asks one: an
   * option is picked, `Sjá hvað gerist` runs the chain, and whether it held is
   * said under the outcome. It is never counted.
   */
  predictBeforeSolving: boolean;
  /** Called once, as the result opens: the set is done. */
  onComplete: () => void;
  onBack: () => void;
}

export function ChainBuilder({
  title,
  problems,
  predictBeforeSolving,
  onComplete,
  onBack,
}: ChainBuilderProps) {
  const [index, setIndex] = useKept('ChainBuilder.index', 0);
  const [slots, setSlots] = useKept<ChainSlot[]>('ChainBuilder.slots', []);
  const [mode, setMode] = useKept<Mode>('ChainBuilder.mode', 'building');
  const [revealed, setRevealed] = useKept('ChainBuilder.revealed', 0);
  const [showHint, setShowHint] = useKept('ChainBuilder.showHint', false);
  /** The option picked, which can still be changed. */
  const [prediction, setPrediction] = useKept<string | null>('ChainBuilder.prediction', null);
  /** The prediction as committed with `Sjá hvað gerist`, and whether it held. */
  const [predicted, setPredicted] = useKept<{ label: string; held: boolean } | null>(
    'ChainBuilder.predicted',
    null
  );
  const [chosenFix, setChosenFix] = useKept<FixAction | null>('ChainBuilder.chosenFix', null);
  const [fixChecked, setFixChecked] = useKept('ChainBuilder.fixChecked', false);
  const [done, setDone] = useKept('ChainBuilder.done', false);

  const problem = problems[index];
  const figures = problem.answerFigures ?? 3;

  const pinLayout = usePinLayout();
  const wide = useIsWide();
  const ids = useId();
  const domId = (part: string) => `${ids}-${part}`;

  const scenarioRef = useRef<HTMLDivElement>(null);
  const chainBoxRef = useRef<HTMLDivElement>(null);
  const chainHeadingRef = useRef<HTMLHeadingElement>(null);
  const chainRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const predictActionsRef = useRef<HTMLDivElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);
  const outcomeRef = useRef<HTMLDivElement>(null);
  const verdictRef = useRef<HTMLDivElement>(null);
  const nextRowRef = useRef<HTMLDivElement>(null);
  const fixQuestionRef = useRef<HTMLParagraphElement>(null);
  const fixVerdictRef = useRef<HTMLDivElement>(null);
  const fixActionsRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);

  // Shuffled once per problem: position in the pool must not hint at the answer.
  const pool = useKeptMemo(
    'ChainBuilder.pool',
    () => shuffleArray(problem.poolIds.map(ratioById)),

    [problem.id]
  );

  const result = useMemo(
    () => solveChain(problem.start, slots, [...pool], problem.target),
    [problem, slots, pool]
  );

  const predictions = useKeptMemo(
    'ChainBuilder.predictions',
    () =>
      mode === 'predicting'
        ? shuffleArray(predictionOptions(problem.start, slots, [...pool], problem.target))
        : [],
    [mode, problem, slots, pool]
  );

  // Shuffled once per prompt, for the same reason as the pool: correctionPrompt
  // lists the options in a fixed order per branch, so in that order a student could
  // learn which place to tap without reading any of them.
  const prompt = useKeptMemo(
    'ChainBuilder.prompt',
    () => {
      if (mode !== 'correcting') return null;
      const built = correctionPrompt(result, problem.target, [...pool]);
      return built && { ...built, options: shuffleArray(built.options) };
    },
    [mode, result, problem.target, pool]
  );

  /** Back to an empty board on the same problem. An open hint stays open. */
  const resetProblem = useCallback(() => {
    setSlots([]);
    setMode('building');
    setRevealed(0);
    setPrediction(null);
    setPredicted(null);
    setChosenFix(null);
    setFixChecked(false);
  }, [setChosenFix, setFixChecked, setMode, setPredicted, setPrediction, setRevealed, setSlots]);

  // Escape backs out one layer at a time: out of the worked solution first, and
  // only out of the set itself once the student is back at the board.
  const handleEscape = useCallback(() => {
    if (done || mode === 'building') {
      onBack();
      return;
    }
    setMode('building');
    setRevealed(0);
    setPrediction(null);
    setPredicted(null);
    setChosenFix(null);
    setFixChecked(false);
  }, [
    done,
    mode,
    onBack,
    setChosenFix,
    setFixChecked,
    setMode,
    setPredicted,
    setPrediction,
    setRevealed,
  ]);

  useEscapeKey(handleEscape);

  // Reveal the worked solution one step at a time, then settle into the outcome.
  useEffect(() => {
    if (mode !== 'tracing') return undefined;

    if (revealed >= result.steps.length) {
      const settle = setTimeout(
        () => setMode(result.status === 'solved' ? 'solved' : 'correcting'),
        600
      );
      return () => clearTimeout(settle);
    }

    const tick = setTimeout(() => setRevealed((r) => r + 1), STEP_REVEAL_MS);
    return () => clearTimeout(tick);
  }, [mode, revealed, result, setMode, setRevealed]);

  // Every change below lands away from the finger that caused it on a phone,
  // where the board is several screens tall. On a phone the shared helpers in
  // `@shared/utils` bring in as much of what the student needs as fits — never
  // just the button — and focus moves to what changed, since most of these
  // taps unmount the button pressed (design P2, P3). A desktop window keeps the
  // game's old reveals exactly (`revealOnDesktop`), and focus moves there too.

  /** What the screen shows: a problem by its place in the set, or the result. */
  const problemKey = done ? 'done' : index;

  // A new problem replaces the statement at the top of the page: start there,
  // at any width, as the game always did, with focus on the new problem. The
  // result replaces the whole screen, and focus goes to its heading.
  useScreenTop(problemKey, { anyWidth: true, focus: scenarioRef });

  // The failed step of the worked solution, for the correction's reveal.
  const failedStepEl = () =>
    result.failedSlot === undefined
      ? null
      : (panelRef.current?.querySelectorAll('ol > li')[result.failedSlot + 1] ?? null);

  // A pool card is added to the chain. On a portrait phone the chain is pinned
  // under the header, where the new card is already on screen (ChainRow scrolls
  // it in sideways); where it is not pinned, the least move that shows the
  // chain. A desktop window keeps the old reveal of the card and the buttons.
  const shownSlotCount = useRef(slots.length);
  useEffect(() => {
    const added = slots.length > shownSlotCount.current;
    shownSlotCount.current = slots.length;
    if (!added || mode !== 'building') return;
    if (isPhone()) {
      const row = chainRef.current;
      if (row && !row.closest('[data-pinned-top]')) revealSpan(row);
      return;
    }
    const placed = chainRef.current?.querySelectorAll('[data-slot]');
    revealOnDesktop(placed?.[placed.length - 1], actionsRef.current);
  }, [slots.length, mode]);

  // The board is swapped for the prediction, the worked solution or its outcome,
  // and back again. "Næsta" also returns to the board, and so does "Æfa aftur"
  // on the result, but there the new statement at the top of the page is what
  // to show, and useScreenTop above has done it.
  const shownMode = useRef(mode);
  const modeProblem = useRef(problemKey);
  useEffect(() => {
    const sameProblem = modeProblem.current === problemKey;
    modeProblem.current = problemKey;
    if (shownMode.current === mode) return;
    const from = shownMode.current;
    shownMode.current = mode;
    if (!sameProblem) return;
    const phone = isPhone();
    const trace = () => panelRef.current?.querySelector<HTMLElement>('ol') ?? null;
    if (mode === 'building') {
      // Back from the worked solution: the chain, with focus on its heading.
      if (phone) revealSpan(chainRef.current, [chainHeadingRef.current]);
      else revealOnDesktop(chainBoxRef.current);
      focusTarget(chainHeadingRef.current);
    } else if (mode === 'predicting') {
      // The question down to "Sjá hvað gerist", so the pick and the button
      // that follows it are on screen together.
      if (phone) revealSpan(predictActionsRef.current, [panelRef.current]);
      else revealOnDesktop(panelRef.current);
      focusTarget(panelRef.current);
    } else if (mode === 'tracing') {
      if (phone) revealSpan(skipRef.current ?? trace(), [panelRef.current]);
      else revealOnDesktop(panelRef.current);
      focusTarget(trace());
    } else if (from === 'tracing' || from === 'predicting') {
      // The worked solution settled into its outcome: the verdict and what to
      // do next, with the step that broke the chain above them where it fits.
      // Focus goes to the verdict, never to the button under it.
      if (phone) {
        const lastStep = panelRef.current?.querySelector('ol > li:last-child') ?? null;
        // The correction: the step that broke the chain and the repairs on
        // offer together where they fit (design §4).
        if (mode === 'solved') revealSpan(nextRowRef.current, [lastStep, outcomeRef.current]);
        else revealSpan(fixActionsRef.current, [failedStepEl(), outcomeRef.current]);
      } else revealOnDesktop(outcomeRef.current);
      focusTarget(verdictRef.current);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, problemKey]);

  // The worked solution grows downwards one step at a time.
  useEffect(() => {
    if (mode !== 'tracing' || revealed === 0) return;
    const shown = panelRef.current?.querySelectorAll('ol > li');
    const last = shown?.[shown.length - 1];
    if (isPhone()) revealSpan(skipRef.current ?? last, [last]);
    else revealOnDesktop(last);
  }, [mode, revealed]);

  // The repair is checked: its verdict and the button that follows, with the
  // step that broke the chain above them where it fits. "Reyna aftur" takes the
  // verdict away again and returns focus to the question.
  const shownFixChecked = useRef(fixChecked);
  useEffect(() => {
    const before = shownFixChecked.current;
    shownFixChecked.current = fixChecked;
    if (before === fixChecked || mode !== 'correcting') return;
    if (fixChecked) {
      const verdict = fixVerdictRef.current;
      if (isPhone()) {
        revealSpan(fixActionsRef.current, [failedStepEl(), fixQuestionRef.current, verdict]);
      } else revealOnDesktop(verdict, fixActionsRef.current);
      focusTarget(verdict);
      return;
    }
    if (isPhone()) revealSpan(fixActionsRef.current, [fixQuestionRef.current]);
    focusTarget(fixQuestionRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fixChecked]);

  // The hint opens away from the button: on a desktop and a phone on its side
  // below the buttons, which are usually at the bottom edge of the screen when
  // tapped; on a portrait phone just above the pinned buttons, under the pool.
  // Its button goes once it is open, so focus moves to the hint itself.
  useEffect(() => {
    if (!showHint) return;
    if (isPhone()) revealSpan(hintRef.current);
    else revealOnDesktop(hintRef.current);
    focusTarget(hintRef.current);
  }, [showHint]);

  // The button that follows each commit ignores a press within 400 ms of
  // appearing, so the second tap of a double tap cannot skip what the first one
  // brought up (design P3). The prediction's options and the repairs are
  // guarded too, and so is "Sýna öll skrefin strax": each appears where
  // "Athuga" or the last button was. The repair's own row changes with its
  // check: "Áfram" or "Reyna aftur" comes where its "Athuga" stood.
  const armedMode = useArmedAfter(400, `${index}:${mode}`);
  const armedFix = useArmedAfter(400, fixChecked);

  // The board's own controls are guarded the same way once the student has
  // left it and come back, by "Áfram" under a repair or
  // "Næsta". On a portrait phone the pinned bar is at the foot of the screen,
  // where those buttons were, so without this the second tap of a double tap
  // landed on "Athuga" and ran the chain just repaired before it was read. Not
  // before the first change: the board the set opens on has nothing to skip.
  const boardReturned = useRef(false);
  const boardKey = useRef(`${index}:${mode}`);
  useLayoutEffect(() => {
    const key = `${index}:${mode}`;
    if (boardKey.current !== key) boardReturned.current = true;
    boardKey.current = key;
  }, [index, mode]);
  const armedBoard =
    <A extends unknown[]>(fn: (...args: A) => void) =>
    (...args: A) =>
      boardReturned.current ? armedMode(fn)(...args) : fn(...args);

  // "Hreinsa keðjuna" and a card's ✕ unmount the button just pressed: keep
  // focus in the chain, on its heading, rather than let it fall to <body>.
  const refocusChain = useRef(false);
  const keepFocusInChain = () => {
    refocusChain.current = true;
  };
  useLayoutEffect(() => {
    if (!refocusChain.current) return;
    refocusChain.current = false;
    const active = document.activeElement;
    if (!active || active === document.body) focusTarget(chainHeadingRef.current);
  }, [slots]);

  const addRatio = (id: string) => {
    setSlots((current) => [...current, { equivalenceId: id, orientation: 'forward' }]);
  };

  const flipSlot = (position: number) => {
    setSlots((current) =>
      current.map((slot, i) =>
        i === position ? { ...slot, orientation: flip(slot.orientation) } : slot
      )
    );
  };

  const removeSlot = (position: number) => {
    setSlots((current) => current.filter((_, i) => i !== position));
  };

  const startSolving = () => {
    setChosenFix(null);
    setFixChecked(false);
    setRevealed(0);
    setPrediction(null);
    setPredicted(null);
    setMode(predictBeforeSolving ? 'predicting' : 'tracing');
  };

  const commitPrediction = () => {
    if (prediction === null) return;
    const held = predictions.find((o) => o.label === prediction)?.correct ?? false;
    setPredicted({ label: prediction, held });
    setMode('tracing');
  };

  const applyFix = (action: FixAction) => {
    if (action === 'flip' && result.failedSlot !== undefined) flipSlot(result.failedSlot);
    if (action === 'remove') {
      // A broken step is the one to remove; a clean chain that took a wrong turn
      // loses its last card (decision 61 (a)).
      removeSlot(result.failedSlot ?? slots.length - 1);
    }
    // 'addStep' needs no edit — the student goes back and lengthens the chain.
    setMode('building');
    setRevealed(0);
    setChosenFix(null);
    setFixChecked(false);
  };

  const nextProblem = () => {
    setShowHint(false);
    if (index + 1 >= problems.length) {
      // The set is recorded as its result opens; there is no button to finish it.
      onComplete();
      setDone(true);
      return;
    }
    setIndex(index + 1);
    resetProblem();
  };

  const again = () => {
    setDone(false);
    setIndex(0);
    resetProblem();
  };

  const orientedSlots = slots.map((slot) => ({
    slot,
    ratio: orient(ratioById(slot.equivalenceId), slot.orientation as Orientation),
  }));

  const chosenOption = prompt?.options.find((o) => o.id === chosenFix) ?? null;

  const fixReason = chosenOption ? withoutVerdictWord(chosenOption.explanation) : '';

  // Whether the prediction held, said under the outcome in the neutral blue of
  // every prediction: the chain is what was predicted, so a prediction can hold
  // for a chain that fails.
  const ended = formatSignature(result.final);
  const predictionLine = predicted && (
    <VerdictDetail>
      <p className="font-bold">{predicted.held ? 'Spáin stóðst' : 'Spáin stóðst ekki'}</p>
      <p className="mt-1">
        <UnitText
          text={
            predicted.held
              ? `Keðjan endar í einingunni ${ended}, eins og þú spáðir${result.status === 'solved' ? '' : ', en það er ekki markið'}.`
              : `Þú spáðir einingunni ${predicted.label}, en keðjan endar í einingunni ${ended}.`
          }
        />
      </p>
    </VerdictDetail>
  );

  const orientedRatios = orientedSlots.map(({ ratio }, position) => ({
    key: `${ratio.equivalence.id}-${position}`,
    ratio,
  }));

  // The board's row: `Athuga` runs the chain, and `Vísbending` stands beside it
  // until the hint is open, as in every practice. The chain is the answer and
  // stays live, so the row never holds `Reyna aftur` or `Næsta`.
  const boardActions = (
    <PracticeActions
      run={{ answered: false, canRetry: false, isLast: false, armKey: `${index}:board` }}
      onCheck={armedBoard(startSolving)}
      onRetry={nothing}
      onNext={nothing}
      canCheck={slots.length > 0}
      secondary={
        !showHint && problem.hint ? (
          <HintButton onClick={armedBoard(() => setShowHint(true))} />
        ) : undefined
      }
    />
  );
  const hint = showHint && (
    <p
      ref={hintRef}
      data-chain-hint
      className="fade-in mt-3 rounded-lg border border-yellow-300 bg-yellow-50 p-3 text-sm text-yellow-900 phone:mt-2 phone:p-2"
    >
      <strong>Vísbending:</strong> {problem.hint}
    </p>
  );

  const poolContent = (
    <>
      <h3 className="mb-1 font-semibold text-warm-800">Hlutföll í boði</h3>
      <p className="mb-3 text-sm text-warm-600 phone:mb-2">
        Ýttu á spjald til að setja það í keðjuna og snúðu því þar við ef þarf. Ekki þarf að nota öll
        spjöldin.
      </p>
      {/* On a phone two cards to a row where they fit; a card whose text is
          wider than half the row takes the whole row rather than break a unit
          apart. */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 phone:flex phone:flex-wrap phone:gap-2">
        {pool.map((equivalence) => (
          <PoolCard
            key={equivalence.id}
            equivalence={equivalence}
            className="phone:flex-[1_1_9rem]"
            onAdd={armedBoard(() => addRatio(equivalence.id))}
          />
        ))}
      </div>
    </>
  );

  if (done) {
    return <ResultScreen title={title} onMenu={onBack} onAgain={again} />;
  }

  const isLast = index + 1 >= problems.length;

  return (
    <div className="mx-auto max-w-5xl">
      <SectionBar
        title={title}
        onBack={onBack}
        position={{ current: index + 1, total: problems.length }}
      />

      {/* Scenario */}
      <div
        ref={scenarioRef}
        data-item-start
        className="mb-4 rounded-xl bg-white p-5 shadow-sm phone:mb-3 phone:p-3"
      >
        <div className="flex gap-3 sm:gap-4">
          <span className="text-3xl sm:text-4xl phone:text-2xl" aria-hidden="true">
            {problem.icon}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-warm-800">{problem.context}</p>
            <p className="mt-3 text-warm-800 phone:mt-2">
              <strong>Finndu {problem.goal}.</strong>
            </p>
            {/* Stacked on a phone, where the two chips never fit on one line and the
                arrow was left dangling at the end of the first. */}
            <div className="mt-3 flex flex-col items-start gap-2 text-sm sm:flex-row sm:flex-wrap sm:items-center sm:gap-3 phone:mt-2 phone:gap-1">
              <span className="rounded-lg bg-warm-100 px-3 py-1.5 phone:py-1">
                Þú ert með:{' '}
                <UnitsDisplay quantity={problem.start} valueLabel={problem.startLabel} />
              </span>
              <span
                aria-hidden="true"
                className="ml-4 rotate-90 text-warm-500 sm:ml-0 sm:rotate-0 phone:leading-none"
              >
                →
              </span>
              <span className="rounded-lg bg-orange-100 px-3 py-1.5 text-orange-900 phone:py-1">
                Markið: <UnitText text={formatSignature(problem.target)} />
              </span>
            </div>
            {problem.equation && (
              <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 font-mono text-sm text-amber-900 phone:mt-2 phone:py-1.5">
                <EquationText equation={problem.equation} />
              </p>
            )}
          </div>
        </div>
      </div>

      {mode === 'building' && (
        // On a phone on its side the chain and the pool sit side by side, so a
        // card and what it did are on screen together. Plain blocks elsewhere.
        <div className="phone-land:grid phone-land:grid-cols-2 phone-land:items-start phone-land:gap-3">
          {/* The chain under construction. On a portrait phone this card holds
              the pool as well, so the chain can stay pinned under the bar
              while the student picks from the pool below it, and the actions
              stay pinned at the foot of the screen (design §4, P7, P8): both
              stick only inside the card that holds them. */}
          <div
            ref={chainBoxRef}
            role="group"
            aria-labelledby={domId('chain')}
            className="mb-4 rounded-xl bg-white p-5 shadow-sm phone:mb-3 phone:p-3 phone-land:mb-0"
          >
            {/* "Hreinsa keðjuna" is a second way, not an answer: grey, and out
                of the action row, which has room for two buttons on a phone. */}
            <div className="mb-3 flex items-center justify-between gap-3 phone:mb-2">
              <h3 ref={chainHeadingRef} id={domId('chain')} className="font-semibold text-warm-800">
                Keðjan
              </h3>
              {slots.length > 0 && (
                <button
                  type="button"
                  onClick={armedBoard(() => {
                    setSlots([]);
                    keepFocusInChain();
                  })}
                  className="-my-1 rounded-lg bg-warm-200 px-3 py-1 text-sm font-semibold text-warm-800 transition-colors hover:bg-warm-300 pointer-coarse:-my-3 pointer-coarse:py-3"
                >
                  Hreinsa keðjuna
                </button>
              )}
            </div>
            <TaskStrip pinnedClassName="pin:-mx-3 pin:px-3 pin:py-2">
              <ChainRow
                rowRef={chainRef}
                start={problem.start}
                startLabel={problem.startLabel}
                ratios={orientedRatios}
                markSlots
                className="flex-wrap"
                onFlip={armedBoard(flipSlot)}
                onRemove={armedBoard((position: number) => {
                  removeSlot(position);
                  keepFocusInChain();
                })}
                empty={
                  <p className="flex items-center text-sm text-warm-500 phone:min-w-0">
                    Ýttu á hlutfall til að byrja keðjuna.
                  </p>
                }
              />
            </TaskStrip>

            {pinLayout ? (
              <>
                <div className="mt-4 border-t border-warm-200 pt-3">{poolContent}</div>
                {hint}
                <PinnedActions pinnedClassName="pin:-mx-3 pin:px-3">
                  <div ref={actionsRef} className="mt-3 [[data-pinned-bottom]>&]:mt-0">
                    {boardActions}
                  </div>
                </PinnedActions>
              </>
            ) : (
              <>
                <div ref={actionsRef} className="mt-4 phone:mt-3">
                  {boardActions}
                </div>
                {hint}
              </>
            )}
          </div>

          {/* The pool */}
          {!pinLayout && (
            <div className="rounded-xl bg-white p-5 shadow-sm phone:p-3">{poolContent}</div>
          )}
        </div>
      )}

      {mode === 'predicting' && (
        <div
          ref={panelRef}
          role="group"
          aria-labelledby={domId('predict')}
          className="fade-in rounded-xl bg-white p-5 shadow-sm phone:p-3"
        >
          <div className="text-xs font-semibold uppercase tracking-wide text-kvenno-orange-700">
            Spá
          </div>
          {/* The chain the question is about. Read-only: once the options are on
              screen it is too late to change it. */}
          <ChainRow
            groupLabel="Keðjan"
            start={problem.start}
            startLabel={problem.startLabel}
            ratios={orientedRatios}
            className="mt-2 flex-wrap rounded-lg bg-warm-50 p-3 phone:p-2"
          />
          <p id={domId('predict')} className="mt-3 font-semibold text-warm-800 phone:mt-2">
            Horfðu á keðjuna sem þú byggðir. Hvaða eining stendur eftir þegar allt hefur styst út?
          </p>
          <div
            role="radiogroup"
            aria-labelledby={domId('predict')}
            className="mt-3 grid gap-2 sm:grid-cols-2 phone:mt-2"
          >
            {predictions.map((option) => {
              const chosen = prediction === option.label;
              return (
                <button
                  key={option.label}
                  type="button"
                  role="radio"
                  aria-checked={chosen}
                  onClick={armedMode(() => setPrediction(option.label))}
                  className={optionClasses(chosen)}
                >
                  <UnitText text={option.label} />
                </button>
              );
            })}
          </div>
          <div ref={predictActionsRef} className="mt-4 flex phone:mt-3">
            <ActionButton
              key="see"
              disabled={prediction === null}
              onClick={armedMode(commitPrediction)}
            >
              Sjá hvað gerist
            </ActionButton>
          </div>
        </div>
      )}

      {(mode === 'tracing' || mode === 'correcting' || mode === 'solved') && (
        // On a laptop the worked solution is on the left and its outcome on the
        // right, as a bench shows its view beside its controls, so the verdict
        // and the button under it need no scrolling past the steps.
        <div
          ref={panelRef}
          className={`rounded-xl bg-warm-50 p-5 shadow-sm phone:p-3 ${
            wide ? 'grid grid-cols-[3fr_2fr] items-start gap-5' : ''
          }`}
        >
          <SolveTrace
            start={problem.start}
            startLabel={problem.startLabel}
            steps={result.steps}
            revealed={mode === 'tracing' ? revealed : result.steps.length}
            failedStep={result.failedSlot}
          />

          <div className={wide ? '' : 'mt-4 phone:mt-3'}>
            {mode === 'tracing' && revealed < result.steps.length && (
              <button
                key="skip"
                ref={skipRef}
                type="button"
                onClick={armedMode(() => {
                  setRevealed(result.steps.length);
                  // The button goes; keep focus in the worked solution.
                  focusTarget(panelRef.current?.querySelector<HTMLElement>('ol'));
                })}
                className={`${GREY} text-sm`}
              >
                Sýna öll skrefin strax
              </button>
            )}

            {mode === 'solved' && (
              <div ref={outcomeRef} data-outcome className="fade-in space-y-3 phone:space-y-2">
                <Verdict
                  groupRef={verdictRef}
                  right
                  reason="Keðjan gengur upp. Allar einingar styttust út nema markið."
                >
                  <VerdictDetail>
                    <p className="text-base">
                      Svar:{' '}
                      <UnitsDisplay
                        quantity={result.final}
                        valueLabel={formatAnswer(result.final.value, figures)}
                        className="font-bold"
                      />
                    </p>
                    <p>Námundað að {figures === 4 ? 'fjórum' : 'þremur'} markverðum stöfum.</p>
                    <p className="mt-2">
                      <strong>Af hverju skiptir þetta máli?</strong> {problem.why}
                    </p>
                  </VerdictDetail>
                  {predictionLine}
                </Verdict>
                <div ref={nextRowRef}>
                  <PracticeActions
                    run={{
                      answered: true,
                      canRetry: false,
                      isLast,
                      armKey: `${index}:solved`,
                    }}
                    onCheck={nothing}
                    onRetry={nothing}
                    onNext={nextProblem}
                  />
                </div>
              </div>
            )}

            {mode === 'correcting' && prompt && (
              // A chain that fails is not closed: the student says how to
              // repair it, and that step must be right before the board comes
              // back, so its row has "Reyna aftur" and no "Næsta".
              <div ref={outcomeRef} data-outcome className="fade-in space-y-3 phone:space-y-2">
                {/* One verdict panel at a time: once the repair has been
                    checked, what went wrong stays as a plain blue line. */}
                {fixChecked ? (
                  <VerdictDetail>
                    <UnitText text={prompt.problem} />
                  </VerdictDetail>
                ) : (
                  <Verdict
                    groupRef={verdictRef}
                    right={false}
                    reason={prompt.problem}
                    reasonView={<UnitText text={prompt.problem} />}
                  />
                )}
                {predictionLine}

                <div className="rounded-xl bg-white p-4 shadow-sm phone:p-3">
                  <p
                    ref={fixQuestionRef}
                    id={domId('fix-question')}
                    className="font-semibold text-warm-800"
                  >
                    {prompt.question}
                  </p>
                  <div
                    role="radiogroup"
                    aria-labelledby={domId('fix-question')}
                    className="mt-3 grid gap-2 phone:mt-2"
                  >
                    {prompt.options.map((option) => {
                      const chosen = chosenFix === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          role="radio"
                          aria-checked={chosen}
                          disabled={fixChecked}
                          onClick={armedMode(() => setChosenFix(option.id))}
                          // Once it is checked a phone keeps only the repair
                          // picked, so its verdict and the button fit under it.
                          className={optionClasses(chosen, fixChecked)}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {fixChecked && chosenOption && (
                  <Verdict
                    groupRef={fixVerdictRef}
                    right={chosenOption.correct}
                    reason={fixReason}
                    reasonView={<UnitText text={fixReason} />}
                  />
                )}

                <div ref={fixActionsRef} className="flex gap-3 phone:gap-2">
                  {!fixChecked ? (
                    <ActionButton
                      key="check"
                      disabled={chosenFix === null}
                      onClick={armedFix(() => setFixChecked(true))}
                    >
                      Athuga
                    </ActionButton>
                  ) : chosenOption?.correct ? (
                    // The repair is made for the student and the board comes
                    // back; a chain that is too short comes back as it was.
                    <ActionButton key="apply" onClick={armedFix(() => applyFix(chosenOption.id))}>
                      Áfram
                    </ActionButton>
                  ) : (
                    <ActionButton
                      key="retry"
                      kind="help"
                      onClick={armedFix(() => {
                        setFixChecked(false);
                        setChosenFix(null);
                      })}
                    >
                      Reyna aftur
                    </ActionButton>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
