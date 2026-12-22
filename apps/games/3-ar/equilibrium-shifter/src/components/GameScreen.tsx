import { useEffect, useLayoutEffect, useMemo, useRef, useState, type Ref } from 'react';

import {
  FeedbackPanel,
  HintButton,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import {
  focusTarget,
  formatDecimal,
  isPhone,
  revealSpan,
  revealTop,
  useArmedAfter,
  useItemTop,
  useScreenTop,
} from '@shared/utils';

import { MixtureView } from './MixtureView';
import { NumbersPanel } from './NumbersPanel';
import { DirectionChoice, useBeside } from './practice';
import { QKComparison } from './QKComparison';
import { CONSTANTS, STARTING_MIXTURES } from '../data/constants';
import { mixtureFrames } from '../engine/mixture';
import { applyStress, equilibrate } from '../engine/stress';
import type { DifficultyLevel, Equilibrium, GameMode, ShiftDirection, Stress } from '../types';
import { DIRECTION_TEXT, hintTiers, methodHint } from '../utils/hints';
import { calculateShift, getStressDescriptionIs } from '../utils/le-chatelier';
import { drawRun, drawStress, RUN_LENGTH, stressKey } from '../utils/run';

/** Time limit per question in Keppnishamur. */
export const CHALLENGE_SECONDS = 20;

/** The menu is still in the page for this long after a section opens (FadePresence). */
const MENU_FADE_MS = 200;

const QUESTION = 'Hvert mun jafnvægið hliðrast?';

/**
 * ΔH as the student reads it: decimal comma, `kJ/mól`, and útvermið or
 * innvermið only where ΔH has a sign. A ΔH of zero is neither, and one system
 * (the acetic-acid buffer) is stored at exactly zero.
 */
function heatLabel(deltaH: number): string {
  const value = `ΔH = ${formatDecimal(deltaH)} kJ/mól`;
  if (deltaH < 0) return `${value} (Útvermið)`;
  if (deltaH > 0) return `${value} (Innvermið)`;
  return value;
}

/** Keppnishamur's points for a right answer: the difficulty, the streak so far and speed. */
function pointsFor(difficulty: DifficultyLevel, streak: number, timeRemaining: number): number {
  const base = difficulty === 'beginner' ? 10 : difficulty === 'intermediate' ? 20 : 30;
  return base + Math.min(streak * 5, 25) + (timeRemaining > 15 ? 5 : 0);
}

interface ChallengeStats {
  score: number;
  streak: number;
  bestStreak: number;
}

const NEW_ROUND: ChallengeStats = { score: 0, streak: 0, bestStreak: 0 };

export interface GameScreenProps {
  mode: GameMode;
  language: 'is' | 'en' | 'pl';
  /** False once the student has left for the menu, while this screen fades out. */
  active: boolean;
  onBack: () => void;
  /** Lærdómshamur: a counted right answer, which is a finished problem (decision 101 (a)). */
  onSolved: () => void;
  /** Lærdómshamur: the run's result, as its result screen opens. */
  onComplete: (correct: number, total: number) => void;
  /** Keppnishamur: the round's right answers, as its result screen opens. */
  onChallengeComplete: (correct: number) => void;
  /** The screen's root, for App's screen-swap anchoring. */
  rootRef?: Ref<HTMLDivElement>;
}

/**
 * One run of ten questions, in either mode, as `docs/game-ux-standard.md` sets
 * a section screen: the bar, the reaction, the stress, the question with its
 * three answers, `Athuga`, the verdict and the action row.
 *
 * - **Lærdómshamur.** The student puts a stress on the equilibrium and says
 *   which way it shifts. A wrong first try says how to decide and offers
 *   `Reyna aftur` beside `Næsta`; a second wrong try prints the answer. Once
 *   the answer is out the explanation, the Q against K panel, the numbers and
 *   the reasoning are read. `Prófa annað álag` is the next question on the same
 *   equilibrium, `Næsta` the next on a new one, and the run ends in
 *   `N af 10 rétt`. A right answer counts unless the last hint, which states
 *   the answer, was open when it was checked (Siggi, 2026-10-23).
 * - **Keppnishamur** is timed and scored: the game picks the stress, twenty
 *   seconds a question, one try, the answer printed with the verdict, and
 *   points and a streak that belong to the round. The clock stops while a
 *   verdict shows, and nothing moves on by itself.
 */
export function GameScreen({
  mode,
  language,
  active,
  onBack,
  onSolved,
  onComplete,
  onChallengeComplete,
  rootRef,
}: GameScreenProps) {
  const learning = mode === 'learning';
  const run = usePracticeRun(RUN_LENGTH);
  const [order, setOrder] = useState<Equilibrium[]>(() => drawRun());
  /** Which equilibrium of `order` is on screen. A question is one stress on it. */
  const [slot, setSlot] = useState(0);
  const equilibrium = order[slot];
  const [stress, setStress] = useState<Stress | null>(() =>
    learning ? null : drawStress(order[0])
  );
  /** The stresses already asked on this equilibrium, which are not offered again. */
  const [asked, setAsked] = useState<string[]>([]);
  const [picked, setPicked] = useState<ShiftDirection | null>(null);
  const [hintsShown, setHintsShown] = useState(0);
  // The last hint states the answer. Having it open at a check is remembered for the whole
  // question, the second try included.
  const [answerHinted, setAnswerHinted] = useState(false);
  /** Right answers the run does not count, because the last hint had given them. */
  const [uncounted, setUncounted] = useState(0);

  const [timeRemaining, setTimeRemaining] = useState(CHALLENGE_SECONDS);
  const [timedOut, setTimedOut] = useState(false);
  const [stats, setStats] = useState<ChallengeStats>(NEW_ROUND);
  const [lastPoints, setLastPoints] = useState(0);

  const shift = useMemo(
    () => (stress ? calculateShift(equilibrium, stress) : null),
    [equilibrium, stress]
  );
  const answered = run.answered;
  // The answer is on screen with the verdict: always in Keppnishamur, and in Lærdómshamur
  // once the answer is right or the second try was wrong too.
  const answerShown = answered && (!learning || run.isRight || run.showAnswer);
  const hints = stress && shift ? hintTiers(equilibrium, stress, shift) : [];
  const offered = learning ? hints.length : 0;
  const untried = equilibrium.possibleStresses.filter((s) => !asked.includes(stressKey(s)));
  const beside = useBeside();
  const readFirst = learning && !beside;

  // Each new equilibrium brings the top of the screen back when it has gone above it, at
  // any width, as the game always did, and focuses the equation.
  const frameRef = useItemTop<HTMLDivElement>(slot, { anyWidth: true });
  // The result, and a new run from it, start at the top with the heading focused.
  useScreenTop(run.done ? 'done' : 'play', { anyWidth: true });

  const cardRef = useRef<HTMLDivElement>(null);
  const stressHeadingRef = useRef<HTMLHeadingElement>(null);
  const stressBoxRef = useRef<HTMLDivElement>(null);
  const questionRef = useRef<HTMLHeadingElement>(null);
  const choiceRef = useRef<HTMLDivElement>(null);
  const hintsRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  // Lærdómshamur, inside one equilibrium: choosing a stress replaces the list with the
  // question, and "Prófa annað álag" brings the list back. Focus moves to the new heading,
  // since the button pressed has gone. On a phone Athuga comes on screen with as much of
  // the reaction above it as fits, or the card's top comes back for the list.
  const pendingStep = useRef<'question' | 'stress' | null>(null);
  useLayoutEffect(() => {
    const step = pendingStep.current;
    if (!step) return;
    pendingStep.current = null;
    if (step === 'question') {
      revealSpan(checkRef.current, [cardRef.current, stressBoxRef.current, questionRef.current]);
      focusTarget(questionRef.current);
    } else {
      revealTop(cardRef.current);
      focusTarget(stressHeadingRef.current);
    }
  }, [stress]);

  // Keppnishamur opens each question straight on its answers: on a phone Athuga is brought
  // on screen with the reaction above it. The first question waits for the menu's fade,
  // since the menu is still in the page above this screen until then.
  const opened = useRef(false);
  useEffect(() => {
    const first = !opened.current;
    opened.current = true;
    if (learning) return;
    revealSpan(
      checkRef.current,
      [frameRef.current, cardRef.current, stressBoxRef.current],
      first ? { afterExit: MENU_FADE_MS + 50 } : undefined
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new question only
  }, [slot]);

  // After Athuga focus moves to the verdict, never to Næsta, so a second Enter does
  // nothing. Næsta is brought on screen with as much above it as fits. Where the
  // explanation is read before Næsta (one column, the answer out), the verdict is put at
  // the top of the screen and the student reads down.
  useLayoutEffect(() => {
    if (!answered) return;
    focusTarget(feedbackRef.current);
    revealSpan(
      nextRef.current,
      [
        isPhone() ? null : frameRef.current,
        stressBoxRef.current,
        questionRef.current,
        feedbackRef.current,
      ],
      { anyWidth: true }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the refs are stable
  }, [answered, run.attempts]);

  // "Reyna aftur" takes the verdict away: focus returns to the answers, not to <body>.
  const [retries, setRetries] = useState(0);
  const shownRetries = useRef(retries);
  useLayoutEffect(() => {
    if (shownRetries.current === retries) return;
    shownRetries.current = retries;
    revealSpan(checkRef.current, [stressBoxRef.current, questionRef.current]);
    focusTarget(choiceRef.current);
  }, [retries]);

  // A new hint is kept on screen with Athuga on a phone. Opening the last one removes the
  // Vísbending button, so focus moves to the hints.
  const shownHints = useRef(hintsShown);
  useLayoutEffect(() => {
    if (shownHints.current === hintsShown) return;
    const more = hintsShown > shownHints.current;
    shownHints.current = hintsShown;
    if (!more) return;
    revealSpan(checkRef.current, [hintsRef.current]);
    if (hintsShown >= offered) focusTarget(hintsRef.current);
  }, [hintsShown, offered]);

  // Keppnishamur's clock. It runs while a question waits for its answer, and running out
  // is a wrong answer.
  useEffect(() => {
    if (learning || !active || run.done || answered) return;
    if (timeRemaining <= 0) {
      setTimedOut(true);
      setLastPoints(0);
      setStats((s) => ({ ...s, streak: 0 }));
      run.check(false);
      return;
    }
    const id = window.setTimeout(() => setTimeRemaining((t) => t - 1), 1000);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run.check is the latest
  }, [learning, active, run.done, answered, timeRemaining]);

  // The result is recorded as its screen opens.
  const counted = run.correctCount - uncounted;
  const report = useRef({ onComplete, onChallengeComplete });
  report.current = { onComplete, onChallengeComplete };
  useEffect(() => {
    if (!run.done) return;
    if (learning) report.current.onComplete(counted, run.total);
    else report.current.onChallengeComplete(counted);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, as the run ends
  }, [run.done]);

  const armed = useArmedAfter(400, run.armKey);

  const applyStressChoice = (chosen: Stress) => {
    pendingStep.current = 'question';
    setStress(chosen);
  };

  const check = () => {
    if (!shift || !picked || answered) return;
    const right = picked === shift.direction;
    if (learning) {
      const hinted = answerHinted || hintsShown >= hints.length;
      if (hinted) setAnswerHinted(true);
      // A right answer is a finished problem unless the game had given it.
      if (right && hinted) setUncounted((n) => n + 1);
      if (right && !hinted) onSolved();
    } else {
      const points = right ? pointsFor(equilibrium.difficulty, stats.streak, timeRemaining) : 0;
      setLastPoints(points);
      setStats((s) => ({
        score: s.score + points,
        streak: right ? s.streak + 1 : 0,
        bestStreak: right ? Math.max(s.bestStreak, s.streak + 1) : s.bestStreak,
      }));
    }
    run.check(right);
  };

  const retry = () => {
    setPicked(null);
    setRetries((n) => n + 1);
    run.retry();
  };

  /** Clears what belongs to one question. */
  const clearQuestion = () => {
    setPicked(null);
    setHintsShown(0);
    setAnswerHinted(false);
    setTimedOut(false);
    setLastPoints(0);
    setTimeRemaining(CHALLENGE_SECONDS);
  };

  const next = () => {
    const last = run.isLast;
    run.next();
    if (last) return;
    const following = order[slot + 1];
    setSlot(slot + 1);
    setAsked([]);
    setStress(learning ? null : drawStress(following));
    clearQuestion();
  };

  /** The next question, on the same equilibrium. */
  const another = () => {
    if (!stress || run.isLast) return;
    pendingStep.current = 'stress';
    setAsked([...asked, stressKey(stress)]);
    setStress(null);
    clearQuestion();
    run.next();
  };

  const again = () => {
    const fresh = drawRun();
    setOrder(fresh);
    setSlot(0);
    setAsked([]);
    setStress(learning ? null : drawStress(fresh[0]));
    clearQuestion();
    setUncounted(0);
    setStats(NEW_ROUND);
    run.restart();
  };

  const title = learning ? 'Lærdómshamur' : 'Keppnishamur';

  // --- Result ---
  if (run.done) {
    return (
      <div ref={rootRef}>
        <ResultScreen
          title={title}
          correct={counted}
          total={run.total}
          onMenu={onBack}
          onAgain={again}
        >
          {!learning && (
            <p>
              Stig: {stats.score} · Besta röð: {stats.bestStreak}
            </p>
          )}
        </ResultScreen>
      </div>
    );
  }

  const explanation = shift ? (language === 'is' ? shift.explanationIs : shift.explanation) : '';

  // The reason under the verdict: the panel prints `Rétt!` or `Rangt` itself.
  const reason = (): string => {
    if (!shift || !stress) return '';
    const answer = `Rétt svar: ${DIRECTION_TEXT[shift.direction]}.`;
    if (timedOut) return `Tíminn rann út. ${answer}\n${explanation}`;
    if (run.isRight) {
      if (!learning) return `${explanation}\n+${lastPoints} stig`;
      return answerHinted
        ? `${explanation}\nSíðasta vísbendingin gaf svarið, svo svarið telst ekki með.`
        : explanation;
    }
    // A first wrong try: how to decide, and not which way.
    if (!answerShown) return methodHint(equilibrium, stress);
    return `${answer}\n${explanation}`;
  };

  const hintBox = hintsShown > 0 && !answered && (
    <div
      ref={hintsRef}
      className="bg-yellow-50 border-2 border-yellow-200 rounded-xl p-4 mb-4 space-y-2 text-sm text-yellow-900 outline-none phone:p-3 phone:mb-3"
    >
      <h3 className="font-bold">Vísbendingar:</h3>
      {hints.slice(0, hintsShown).map((hint, idx) => (
        <p key={idx}>
          <span className="font-bold">💡 {idx + 1}:</span> {hint}
        </p>
      ))}
    </div>
  );

  const actions = (
    <div className="mb-4 phone:mb-3">
      <PracticeActions
        run={learning ? run : { ...run, canRetry: false }}
        onCheck={check}
        onRetry={retry}
        onNext={next}
        canCheck={picked !== null}
        checkRef={checkRef}
        nextRef={nextRef}
        secondary={
          hintsShown < offered ? (
            <HintButton onClick={() => setHintsShown((n) => n + 1)} />
          ) : undefined
        }
      />
      {/* The game's own control, so grey: the next question stays on this equilibrium. */}
      {learning && answered && !run.isLast && untried.length > 1 && (
        <button
          type="button"
          onClick={armed(another)}
          className="mt-3 w-full rounded-xl bg-warm-200 px-3 py-3 font-bold text-warm-800 transition-colors hover:bg-warm-300 phone:mt-2"
        >
          Prófa annað álag
        </button>
      )}
    </div>
  );

  // What is read once the answer is on screen. Q against K and the numbers come in
  // Lærdómshamur and after a wrong answer in Keppnishamur.
  const withNumbers = learning || !run.isRight;
  const constant = CONSTANTS[equilibrium.id];
  const start = STARTING_MIXTURES[equilibrium.id];
  const outcome =
    stress && constant && start ? applyStress(equilibrium, constant, start, stress) : null;
  const reading = answerShown && shift && stress && (
    <div className="mb-4 space-y-4 phone:mb-3 phone:space-y-3">
      {withNumbers && (
        <QKComparison
          shiftDirection={shift.direction}
          stress={stress}
          isExothermic={equilibrium.thermodynamics.type === 'exothermic'}
          gasMoles={equilibrium.gasMoles}
          animate={true}
        />
      )}

      {/* The same comparison in real numbers, where the system carries a sourced
          constant. The rest show the reasoning and no figures, rather than figures nobody
          can source. */}
      {withNumbers && outcome && constant && (
        <NumbersPanel
          outcome={outcome}
          constant={constant}
          order={[
            ...equilibrium.reactants.map((m) => m.formula),
            ...equilibrium.products.map((m) => m.formula),
          ]}
        />
      )}

      {learning && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 phone:p-3">
          <div className="font-semibold text-blue-900 mb-2 phone:mb-1">Rökstuðningur:</div>
          <ul className="list-disc list-inside space-y-1 text-sm text-blue-900">
            {(language === 'is' ? shift.reasoningIs : shift.reasoning).map((r, idx) => (
              <li key={idx}>{r}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 phone:p-3">
        <div className="font-semibold text-blue-900 mb-2 phone:mb-1">Sameindasjónarhorn:</div>
        <p className="text-sm text-blue-900 italic">
          {language === 'is' ? shift.molecularViewIs : shift.molecularView}
        </p>
      </div>
    </div>
  );

  const mixture = (() => {
    if (!constant || !start) return null;
    const before = equilibrate(equilibrium, constant.value, start);
    if (!before) return null;
    return mixtureFrames(equilibrium, before, outcome, stress);
  })();

  const { deltaH, type } = equilibrium.thermodynamics;
  // A ΔH of zero is neither útvermið nor innvermið, so it gets neither colour nor icon.
  const heat = deltaH === 0 ? 'neutral' : type;
  const shown = answerShown ? shift?.direction : undefined;

  return (
    <div ref={rootRef}>
      <div ref={frameRef} className="max-w-6xl mx-auto scroll-mt-4">
        <SectionBar
          title={title}
          onBack={onBack}
          position={{ current: run.index + 1, total: run.total }}
        />

        {/* The clock, the points and the streak are Keppnishamur's only (decision 1 (b)). */}
        {!learning && (
          <div className="flex flex-wrap gap-2 mb-3 text-sm phone:gap-1.5 phone:mb-2 phone:text-xs">
            <div
              role="timer"
              aria-live={timeRemaining <= 5 ? 'assertive' : 'off'}
              aria-label={`${timeRemaining} sekúndur eftir`}
              className={`px-3 py-2 phone:px-2 phone:py-1 rounded-lg font-bold whitespace-nowrap ${timeRemaining <= 5 ? 'bg-amber-100 text-amber-900' : 'bg-blue-100 text-blue-800'}`}
            >
              ⏱️ {timeRemaining}s
            </div>
            <div className="bg-yellow-50 px-3 py-2 phone:px-2 phone:py-1 rounded-lg border border-yellow-200 font-bold text-yellow-800">
              Stig: {stats.score}
            </div>
            {stats.streak > 0 && (
              <div className="bg-blue-50 px-3 py-2 phone:px-2 phone:py-1 rounded-lg border border-blue-200 font-bold text-blue-800">
                🔥 {stats.streak} í röð
              </div>
            )}
          </div>
        )}

        {/* On a phone the task (stress, question, answers) comes straight after the
            reaction, and the pictures of it follow: CSS order moves only the pictures,
            which hold nothing focusable. On its side and on a laptop the reaction and its
            pictures stand on the left and the task on the right, so the verdict and Næsta
            are on screen with them. */}
        <div
          ref={cardRef}
          className="bg-white rounded-lg shadow-md p-3 sm:p-6 mb-4 phone:flex phone:flex-col phone-land:grid phone-land:grid-cols-2 phone-land:grid-rows-[auto_auto_auto_auto_1fr] phone-land:gap-x-4 lg:grid lg:grid-cols-2 lg:grid-rows-[auto_auto_auto_auto_1fr] lg:gap-x-6"
        >
          {/* The reaction */}
          <div className="text-center mb-6 phone:mb-3 phone-land:col-start-1 phone-land:row-start-1 lg:col-start-1 lg:row-start-1 lg:mb-4">
            <div
              data-item-start
              className="text-2xl sm:text-3xl md:text-4xl lg:text-3xl font-bold text-warm-800 mb-3 phone:text-xl phone:mb-1"
            >
              {equilibrium.equation}
            </div>
            {/* Name and ΔH share a line on a phone when they fit. */}
            <div className="phone:flex phone:flex-wrap phone:items-center phone:justify-center phone:gap-x-2 phone:gap-y-1">
              <div className="text-lg text-warm-600 mb-2 phone:text-sm phone:mb-0">
                {language === 'is' ? equilibrium.nameIs : equilibrium.name}
              </div>
              <div
                className={`thermo-indicator ${heat} phone:gap-1! phone:px-3! phone:py-1! phone:text-sm`}
              >
                {heat === 'exothermic' ? '🔥' : heat === 'endothermic' ? '❄️' : null}
                {heatLabel(deltaH)}
              </div>
            </div>
          </div>

          {/* Side by side at every width: the game is about "left" and "right", so the
              reactants stay on the left and the products on the right. Below md, and
              wherever this row has only half the card, each molecule is an inline-block,
              so a long side wraps between molecules. */}
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-2 items-center mb-6 phone:order-1 phone:mt-4 phone:mb-3 phone-land:col-start-1 phone-land:row-start-2 phone-land:mt-0 lg:col-start-1 lg:row-start-2 lg:mb-4">
            <div
              className={`molecule-container reactants-side ${shown === 'left' ? 'glowing' : ''}`}
            >
              <div className="text-center min-w-0">
                <div className="text-sm text-warm-600 mb-2 font-semibold">Hvarfefni</div>
                <div className="flex flex-wrap gap-2 justify-center">
                  {equilibrium.reactants.map((r, idx) => (
                    <div key={idx} className="molecule">
                      {Array.from({ length: r.coefficient }, (_, i) => (
                        <span key={i} className="inline-block">
                          {r.display}
                        </span>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="text-center">
              <div
                className={`equilibrium-arrows ${shown ? (shown === 'right' ? 'shift-right' : shown === 'left' ? 'shift-left' : 'no-shift') : ''}`}
              >
                ⇌
              </div>
            </div>

            <div
              className={`molecule-container products-side ${shown === 'right' ? 'glowing' : ''}`}
            >
              <div className="text-center min-w-0">
                <div className="text-sm text-warm-600 mb-2 font-semibold">Myndefni</div>
                <div className="flex flex-wrap gap-2 justify-center">
                  {equilibrium.products.map((p, idx) => (
                    <div key={idx} className="molecule">
                      {Array.from({ length: p.coefficient }, (_, i) => (
                        <span key={i} className="inline-block">
                          {p.display}
                        </span>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* The mixture, drawn to scale where the system allows it. Systems that cannot
              be (a weak acid's H⁺ is a hundredth of the acid) or carry no constant show no
              particles, rather than a picture of nothing in particular. The third frame is
              the answer, so it waits for it. */}
          {mixture && (
            <div className="flex justify-center mb-6 phone:order-1 phone:mb-3 phone-land:col-start-1 phone-land:row-start-3 lg:col-start-1 lg:row-start-3 lg:mb-4">
              <MixtureView
                mixture={mixture}
                stress={stress?.type ?? null}
                available={answerShown ? 3 : stress ? 2 : 1}
                inert={outcome?.inert ?? false}
              />
            </div>
          )}

          <div className="bg-warm-50 rounded-lg px-2 py-4 sm:p-4 mb-6 phone:order-1 phone:py-2 phone:mb-0 phone-land:col-start-1 phone-land:row-start-4 lg:col-start-1 lg:row-start-4 lg:mb-0">
            <p className="text-sm text-warm-700 text-center">
              {language === 'is' ? equilibrium.descriptionIs : equilibrium.description}
            </p>
          </div>

          {/* The task: a plain block, so its margins are its own in every layout. */}
          <div className="phone-land:col-start-2 phone-land:row-start-1 phone-land:row-span-5 lg:col-start-2 lg:row-start-1 lg:row-span-5">
            {/* Lærdómshamur: the student puts the stress on. */}
            {learning && !stress && (
              <div>
                <h2
                  ref={stressHeadingRef}
                  className="text-lg font-semibold text-warm-800 mb-3 phone:text-base phone:mb-2"
                >
                  Veldu álag sem þú vilt beita:
                </h2>
                <div className="grid sm:grid-cols-2 gap-3 phone:gap-2">
                  {untried.map((option) => (
                    <button
                      key={stressKey(option)}
                      type="button"
                      onClick={armed(() => applyStressChoice(option))}
                      className="stress-btn"
                    >
                      {getStressDescriptionIs(option)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {stress && shift && (
              <div>
                <div
                  role="status"
                  aria-live="polite"
                  ref={stressBoxRef}
                  className="bg-yellow-50 border-2 border-yellow-300 rounded-lg p-4 mb-4 phone:px-3 phone:py-2 phone:mb-3"
                >
                  <div className="font-semibold text-warm-800 mb-1 phone:mb-0 phone:text-sm">
                    Álag sem beitt er:
                  </div>
                  <div className="text-lg text-warm-700 phone:text-base">
                    {getStressDescriptionIs(stress)}
                  </div>
                </div>

                <h2
                  ref={questionRef}
                  className="text-lg font-semibold text-warm-800 mb-3 phone:text-base phone:mb-2"
                >
                  {QUESTION}
                </h2>
                <div className="mb-4 phone:mb-3">
                  <DirectionChoice
                    label={QUESTION}
                    value={picked}
                    onChange={setPicked}
                    disabled={answered}
                    listRef={choiceRef}
                  />
                </div>

                {hintBox}

                {answered && (
                  <div
                    ref={feedbackRef}
                    role="group"
                    tabIndex={-1}
                    aria-label="Niðurstaða"
                    className="mb-4 outline-none phone:mb-3"
                  >
                    <FeedbackPanel
                      feedback={{ isCorrect: run.isRight, explanation: reason() }}
                      config={{ showExplanation: true }}
                    />
                  </div>
                )}

                {/* In one column Lærdómshamur's explanation is read before Næsta (the
                    reading is the point, phone design §5). Beside the reaction, and in
                    Keppnishamur at every width, Næsta stands under the verdict and the
                    reading below it: a round is played at its own pace, and its verdict
                    has already printed the answer. */}
                {readFirst && reading}
                {actions}
                {!readFirst && reading}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
