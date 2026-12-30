import {
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from 'react';

import {
  FeedbackPanel,
  HintButton,
  PinnedActions,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { useEscapeKey } from '@shared/hooks';
import {
  focusTarget,
  isPhone,
  revealSpan,
  shuffleArray,
  useIsPhone,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import { REACTIONS, type Reaction } from '../data/reactions';
import {
  checkBalance,
  buildUnbalancedDiagnostic,
  diagnoseMisconception,
} from '../utils/balanceChecker';
import { NOT_REDUCED, balancedReason, writeEquation } from '../utils/balanceWords';
import { AtomCounter } from './AtomCounter';
import { EquationEditor } from './EquationEditor';
import { MoleculeTray } from './MoleculeTray';
import { RightEquation } from './RightEquation';

type Difficulty = Reaction['difficulty'];
type HintSource = 'reaction-hint' | 'dynamic-unbalanced';

export interface LevelConfig {
  difficulty: Difficulty;
  /** The section's name, as its menu card says it: "1. Atómin talin". */
  title: string;
  /** The line under that name on the menu card. */
  menuDescription: string;
  /** Tailwind background class for the page gradient, e.g. "from-green-50" */
  bgFrom: string;
  /** Optional teaching intro shown before the first problem (Level 1 only) */
  intro?: ReactNode;
  /** The task, over the equation of every item. */
  instructions: string;
  /**
   * Draws the equation as whole units under the steppers. Part 1 only: the
   * picture is taken away once the count in the atom table carries the idea.
   */
  showTray?: boolean;
  /** Whether hint mode highlights unbalanced elements in the AtomCounter */
  highlightUnbalancedOnHint?: boolean;
  /** How hints are generated — from reaction data or dynamically from balance state */
  hintSource: HintSource;
}

interface LevelProps {
  config: LevelConfig;
  onBack: () => void;
  /** Called once, when the result opens, with the run's count. */
  onComplete: (correct: number, total: number) => void;
}

function selectProblems(difficulty: Difficulty): Reaction[] {
  return shuffleArray(REACTIONS.filter((r) => r.difficulty === difficulty));
}

/**
 * A short portrait phone (the iPhone SE, 375×548): the one layout where the
 * action row is pinned to the bottom of the screen (design §4, P8). Taller
 * portrait phones fit the whole loop without it, and `PinnedActions` never pins
 * in landscape or on desktop.
 */
const SHORT_PORTRAIT_QUERY =
  '(max-width: 639.98px) and (min-height: 501px) and (max-height: 600px)';

function matchesShortPortrait(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia(SHORT_PORTRAIT_QUERY).matches
  );
}

function subscribeShortPortrait(onChange: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }
  const list = window.matchMedia(SHORT_PORTRAIT_QUERY);
  if (typeof list.addEventListener !== 'function') return () => {};
  list.addEventListener('change', onChange);
  return () => list.removeEventListener('change', onChange);
}

function useShortPortraitPhone(): boolean {
  return useSyncExternalStore(subscribeShortPortrait, matchesShortPortrait, () => false);
}

/** The equation without its coefficients, as the student got it. */
const unbalanced = ({ reactants, products }: Reaction) =>
  [reactants, products].map((side) => side.map((m) => m.formula).join(' + ')).join(' → ');

export function Level({ config, onBack, onComplete }: LevelProps) {
  const [showIntro, setShowIntro] = useKept('Level.showIntro', Boolean(config.intro));
  useEscapeKey(onBack, showIntro);
  const [problems, setProblems] = useKept<Reaction[]>('Level.problems', () =>
    selectProblems(config.difficulty)
  );
  // One item at a time, one uncounted second try, then the answer
  // (docs/game-ux-standard.md).
  const run = usePracticeRun(problems.length, { question: (i) => unbalanced(problems[i]) });
  const { index, answered, total, done } = run;
  const [showHint, setShowHint] = useKept('Level.showHint', false);

  const reaction = problems[index];

  // Each new equation starts at the top of the page, as it always has at every
  // width (`anyWidth`), and with the same jump (`instant`): a student who taps
  // Næsta at the foot of the page would otherwise land below the next
  // equation's coefficient buttons. Focus moves to the new equation
  // (`data-item-start`), because the Næsta button that was pressed has unmounted.
  const topRef = useItemTop<HTMLDivElement>(index, { anyWidth: true, gap: 0, instant: true });
  // A screen swap — teaching intro → exercises → result, and a new run —
  // starts at the top too, with the screen's heading focused. Declared after
  // the item hook so that on a new run, where both fire, the heading wins.
  useScreenTop(showIntro ? 'intro' : done ? 'done' : 'play', { anyWidth: true });

  const editorRef = useRef<HTMLDivElement>(null);
  const atomsRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const feedbackBlockRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  // After Athuga, focus moves to the verdict, not to Næsta (a second Enter then
  // does nothing), and on a phone the page shows Næsta together with as much
  // as fits above it: the equation, else the atom table, else the verdict.
  useRevealAfterCommit(answered, () => ({
    bottom: nextRef.current,
    tops: [editorRef.current, atomsRef.current, feedbackRef.current],
    focus: feedbackRef.current,
  }));
  // A desktop window keeps what the old helper did there: the verdict and
  // Næsta brought into view the way `scrollIntoView({ block: 'nearest' })` does.
  useEffect(() => {
    if (answered && !isPhone()) {
      revealSpan(feedbackBlockRef.current, [], { anyWidth: true, gap: 0 });
    }
  }, [answered]);

  // "Reyna aftur" takes the verdict away: focus returns to the equation, not
  // to <body>, and a phone shows it with Athuga below.
  const [retries, setRetries] = useKept('Level.retries', 0);
  const shownRetries = useRef(retries);
  useLayoutEffect(() => {
    if (shownRetries.current === retries) return;
    shownRetries.current = retries;
    revealSpan(checkRef.current, [editorRef.current]);
    focusTarget(editorRef.current);
  }, [retries]);

  // Opening the hint removes the Vísbending button, so focus moves to the hint
  // itself; on a phone the hint opens above the action row, and Athuga is kept
  // on screen with it.
  useRevealAfterCommit(showHint && !answered, () => ({
    bottom: checkRef.current,
    tops: [hintRef.current],
    focus: hintRef.current,
  }));

  const phoneLayout = useIsPhone();
  const pinActions = useShortPortraitPhone();

  const [reactantCoeffs, setReactantCoeffs] = useKept<number[]>('Level.reactantCoeffs', () =>
    reaction.reactants.map(() => 1)
  );
  const [productCoeffs, setProductCoeffs] = useKept<number[]>('Level.productCoeffs', () =>
    reaction.products.map(() => 1)
  );

  const balanceResult = useMemo(
    () => checkBalance(reaction.reactants, reaction.products, reactantCoeffs, productCoeffs),
    [reaction, reactantCoeffs, productCoeffs]
  );

  // The result is recorded when its screen opens: there is no button to
  // "finish" a level.
  const report = useRef(onComplete);
  report.current = onComplete;
  const { correctCount } = run;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  const handleCheck = () => {
    // Balanced is not enough: the convention is the smallest whole numbers, so a
    // doubled set is not yet an answer (B12).
    run.check(balanceResult.isBalanced && balanceResult.isReduced);
  };

  const handleNext = () => {
    const nextReaction = run.nextIndex === null ? undefined : problems[run.nextIndex];
    if (nextReaction) {
      setReactantCoeffs(nextReaction.reactants.map(() => 1));
      setProductCoeffs(nextReaction.products.map(() => 1));
    }
    setShowHint(false);
    run.next();
  };

  // The coefficients stay as the student left them: a second try starts from
  // the attempt, not from nothing.
  const handleRetry = () => {
    run.retry();
    setRetries((n) => n + 1);
  };

  const handleAgain = () => {
    const { fresh, index: from } = run.restart();
    const newProblems = fresh ? selectProblems(config.difficulty) : problems;
    setProblems(newProblems);
    setShowHint(false);
    setReactantCoeffs(newProblems[from].reactants.map(() => 1));
    setProductCoeffs(newProblems[from].products.map(() => 1));
  };

  const hintAvailable = config.hintSource === 'dynamic-unbalanced' || Boolean(reaction.hint);

  const hintText = (): string => {
    if (config.hintSource === 'reaction-hint') return reaction.hint ?? '';
    const unbalanced = balanceResult.elements.filter((e) => !e.balanced);
    // Balanced is not yet correct: handleCheck also requires the lowest whole
    // numbers, so a doubled set must not be waved through to a one-shot Athuga.
    if (unbalanced.length === 0 && !balanceResult.isReduced) {
      return NOT_REDUCED;
    }
    if (unbalanced.length === 0) {
      return 'Efnajafnan lítur út fyrir að vera stillt. Ýttu á Athuga.';
    }
    const el = unbalanced[0];
    const direction =
      el.left < el.right ? 'Hækkaðu stuðul vinstra megin.' : 'Hækkaðu stuðul hægra megin.';
    return `${el.element} er óstillt: ${el.left} vinstra megin, ${el.right} hægra megin. ${direction}`;
  };

  const page = `min-h-screen bg-gradient-to-b ${config.bgFrom} to-white px-3 py-4 sm:p-4 phone:pt-2`;

  // --- Teaching intro ---
  if (showIntro && config.intro) {
    return (
      <div ref={topRef} className={page}>
        <div className="max-w-lg mx-auto">
          <SectionBar title={config.title} onBack={onBack} />
          {config.intro}
          <button
            onClick={() => setShowIntro(false)}
            className="w-full bg-kvenno-orange-600 hover:bg-kvenno-orange-700 text-white font-bold py-3 rounded-xl transition-colors text-lg"
          >
            Byrja
          </button>
        </div>
      </div>
    );
  }

  // --- Result ---
  if (done) {
    return (
      <div ref={topRef} className={`${page} flex items-center justify-center`}>
        <div className="w-full">
          <ResultScreen
            title={config.title}
            correct={correctCount}
            total={total}
            onMenu={onBack}
            onAgain={handleAgain}
          />
        </div>
      </div>
    );
  }

  const hint = showHint && !answered && hintAvailable && (
    <div
      ref={hintRef}
      className="bg-yellow-50 border-2 border-yellow-200 rounded-xl p-4 mb-4 text-sm text-yellow-800 animate-fade-in-up phone:p-3 phone:mb-2"
    >
      <span className="font-bold">Vísbending:</span> {hintText()}
    </div>
  );

  const actions = (
    <PracticeActions
      run={run}
      onCheck={handleCheck}
      onRetry={handleRetry}
      onNext={handleNext}
      checkRef={checkRef}
      nextRef={nextRef}
      secondary={
        !showHint && hintAvailable ? <HintButton onClick={() => setShowHint(true)} /> : undefined
      }
    />
  );

  // The first verdict says what is wrong and keeps the answer back; the second
  // prints it (docs/game-ux-standard.md).
  const answerLine = run.showAnswer ? (
    <RightEquation equation={writeEquation(reaction.reactants, reaction.products)} />
  ) : null;

  // --- Main gameplay ---
  return (
    <div ref={topRef} className={page}>
      {/* A landscape phone is too short for the equation to wrap onto a second
          row of steppers, so give it the width to stay on one. */}
      <div className="max-w-lg mx-auto [@media(max-height:500px)]:max-w-2xl">
        <SectionBar title={config.title} onBack={onBack} position={{ current: index + 1, total }} />

        <p className="mb-3 font-semibold text-warm-800 phone:mb-1.5 phone:text-sm" data-task>
          {config.instructions}
        </p>

        <div
          ref={editorRef}
          data-item-start
          className="mb-4 space-y-2 outline-none phone:mb-2 phone:space-y-1"
        >
          <EquationEditor
            reactants={reaction.reactants}
            products={reaction.products}
            reactantCoeffs={reactantCoeffs}
            productCoeffs={productCoeffs}
            onReactantCoeffChange={(i, v) => {
              if (!answered) {
                const next = [...reactantCoeffs];
                next[i] = v;
                setReactantCoeffs(next);
              }
            }}
            onProductCoeffChange={(i, v) => {
              if (!answered) {
                const next = [...productCoeffs];
                next[i] = v;
                setProductCoeffs(next);
              }
            }}
            disabled={answered}
          />
          {config.showTray && (
            <MoleculeTray
              reactants={reaction.reactants}
              products={reaction.products}
              reactantCoeffs={reactantCoeffs}
              productCoeffs={productCoeffs}
            />
          )}
        </div>

        <div ref={atomsRef} className="mb-4 phone:mb-2">
          <AtomCounter
            elements={balanceResult.elements}
            highlightUnbalanced={config.highlightUnbalancedOnHint && showHint}
          />
        </div>

        {/* On a phone the hint opens above the action row; elsewhere below it. */}
        {phoneLayout && hint}

        {!answered &&
          (pinActions ? (
            // The SE only: after compaction the loop is still a little taller
            // than the screen there, so the row is pinned to its bottom. It
            // holds Athuga and Vísbending only and leaves with them on commit,
            // so it never sits over the feedback.
            <PinnedActions>{actions}</PinnedActions>
          ) : (
            <div className="mb-4 phone:mb-2">{actions}</div>
          ))}

        {!phoneLayout && hint}

        {answered && (
          <div ref={feedbackBlockRef} className="space-y-4 phone:space-y-2">
            {/* The region focus moves to after Athuga. */}
            <div ref={feedbackRef} role="group" tabIndex={-1} aria-label="Niðurstaða">
              <FeedbackPanel
                feedback={{
                  isCorrect: run.isRight,
                  // The panel prints the verdict itself, `Rétt!` or `Rangt`; this is
                  // the reason under it.
                  explanation: run.isRight ? (
                    balancedReason([...reactantCoeffs, ...productCoeffs])
                  ) : (
                    <>
                      {balanceResult.isBalanced
                        ? NOT_REDUCED
                        : buildUnbalancedDiagnostic(balanceResult.elements)}
                      {answerLine}
                    </>
                  ),
                  // Renders outside the collapsible explanation, so it is the one
                  // thing a student who reads nothing else still sees.
                  misconception: diagnoseMisconception(
                    reaction.reactants,
                    reaction.products,
                    reactantCoeffs,
                    productCoeffs,
                    balanceResult
                  ),
                }}
                config={{ showExplanation: true }}
              />
            </div>
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}

export default Level;
