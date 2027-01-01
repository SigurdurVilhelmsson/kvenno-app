import { useEffect, useLayoutEffect, useRef, useSyncExternalStore, type Ref } from 'react';

import {
  ActionButton,
  FeedbackPanel,
  HINT_COST_WORDS,
  HintButton,
  InfoBox,
  PracticeActions,
  ResultScreen,
  SectionBar,
  Unbroken,
  usePracticeRun,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  countForm,
  focusTarget,
  formatDecimal,
  isPhone,
  parseStudentNumber,
  revealSpan,
  useArmedAfter,
  useArmedSince,
  useIsPhone,
  useItemTop,
  useScreenTop,
  isEnterPress,
} from '@shared/utils';

import {
  getPracticeDeck,
  getRandomQuestionForLevel,
  levelName,
  levelTitle,
  type Level,
} from '../data';
import { GasLawQuestion, GameMode, GameStats, GasLaw, GAS_LAW_INFO, type Variable } from '../types';
import { deriveAnswer, findSlip, type Slip } from '../utils/derive';
import {
  answerText,
  answerUnit,
  calculateError,
  checkAnswer,
  formatDifference,
  getFormula,
  getVariableNameAccusative,
  hintReveal,
  hintsOffered,
} from '../utils/gas-calculations';
import { FormulaText } from './FormulaText';
import { GivenStates } from './GivenStates';

interface GameScreenProps {
  mode: GameMode;
  level: Level;
  /** False while the screen fades out: the clock and the keyboard shortcuts stop. */
  active: boolean;
  onBack: () => void;
  /** Called once per practice round, as its result opens. */
  onComplete: (correct: number, total: number) => void;
  /** Called after each Keppnishamur answer, with the run's points and longest streak. */
  onChallengeAnswer: (score: number, bestStreak: number) => void;
  /** The screen's root, for App's screen-swap anchoring. */
  rootRef?: Ref<HTMLDivElement>;
}

/**
 * Where the screen lays the view and the answer side by side: from Tailwind's `md` up,
 * and on a phone on its side (`phone-land:grid-cols-2` below). Næsta then sits under the
 * verdict, beside the view, and the worked solution is read under it.
 */
const SIDE_BY_SIDE =
  '(min-width: 768px) and (min-height: 501px), (orientation: landscape) and (max-height: 500px)';

function sideBySide(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(SIDE_BY_SIDE).matches;
}

function onSideBySide(onChange: () => void): () => void {
  if (typeof window.matchMedia !== 'function') return () => {};
  const list = window.matchMedia(SIDE_BY_SIDE);
  list.addEventListener?.('change', onChange);
  return () => list.removeEventListener?.('change', onChange);
}

/** A Keppnishamur run before its first answer: every run starts from 0. */
const NEW_RUN: GameStats = {
  score: 0,
  questionsAnswered: 0,
  correctAnswers: 0,
  streak: 0,
  bestStreak: 0,
  hintsUsed: 0,
};

/** The first verdict on an answer worked with the question's °C in place of kelvin. */
export const CELSIUS_SLIP =
  'Hitastigið var notað í °C. Í gaslögmálunum er T alltaf í kelvinum: K = °C + 273.';

/** What a recognised slip says: what is wrong with the student's own number, never the answer. */
export function slipText(slip: Slip): string {
  switch (slip.kind) {
    case 'celsius':
      return CELSIUS_SLIP;
    case 'answerInCelsius':
      return 'Þetta er hitastigið í °C, en spurt er um það í kelvinum.';
    case 'joule':
      return 'Hér var notað R = 8,314. Sá fasti á við pasköl og rúmmetra, en hér er þrýstingurinn í atm og rúmmálið í L.';
    case 'noR':
      return 'Gasfastann R vantar í útreikninginn.';
    case 'litres':
      return 'Þetta er rúmmálið í L, en spurt er um það í mL.';
    case 'inverted':
      return 'Hlutfallið snýr öfugt. Einangraðu óþekktu stærðina aftur og gættu að því hvað er fyrir ofan strik og hvað er fyrir neðan.';
    case 'leftOut':
      return `${LEFT_OUT[slip.variable ?? 'T']} breytist líka, en sú breyting er ekki með í útreikningnum.`;
  }
}

const LEFT_OUT: Record<Variable, string> = {
  P: 'Þrýstingurinn',
  V: 'Rúmmálið',
  T: 'Hitastigið',
  n: 'Mólfjöldinn',
};

/** The constant with its unit, as the card of the ideal gas law has it: `R = 0,08206 …`. */
const GAS_CONSTANT = GAS_LAW_INFO.ideal.constants.replace('R = ', '');

/** Seconds on the Keppnishamur clock for each question. */
const CHALLENGE_SECONDS = 90;

/** What the check of one answer found. */
interface Verdict {
  isCorrect: boolean;
  /** Wrong, but within 5 % of the answer. */
  nearMiss: boolean;
  /** Within 1 % of the answer. */
  exact: boolean;
  /** `null` when the Keppnishamur clock ran out before a readable answer was given. */
  userAnswer: number | null;
  /** Keppnishamur only. */
  points: number;
  /** The game had printed the answer before this check: a right answer is not counted. */
  revealed: 'solution' | 'hint' | 'arithmetic' | null;
  /** The mistake the wrong number shows, where the game can name it. */
  slip: Slip | null;
}

/** Why a parsed answer cannot be graded, or null when it can. */
function answerProblem(userNum: number): string | null {
  if (isNaN(userNum)) return 'Sláðu inn tölu, til dæmis 2,5';
  if (userNum < 0) return 'Svarið getur ekki verið neikvætt';
  if (userNum === 0) return 'Svarið getur ekki verið núll';
  if (userNum > 1_000_000) return 'Svarið er of há tala. Athugaðu einingarnar.';
  return null;
}

/** How long the screen being left stays in the page: `exitDuration` on App's FadePresence. */
const MENU_FADE_MS = 200;

/** Runs `fn` on the first animation frame in which `ready()` holds, giving up after ~10 frames. */
function whenPainted(ready: () => boolean, fn: () => void): () => void {
  let id = 0;
  let tries = 0;
  const tick = () => {
    if (ready()) fn();
    else if (tries++ < 10) id = requestAnimationFrame(tick);
  };
  id = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(id);
}

/** The worked solution, step by step: the same one before an answer, when asked for, and after. */
function Solution({ question }: { question: GasLawQuestion }) {
  return (
    <ol className="space-y-2 text-sm">
      {question.solution.steps.map((step, idx) => (
        <li key={idx} className="flex gap-2">
          <span className="font-bold text-warm-600">{idx + 1}.</span>
          <span className="min-w-0 text-warm-700">
            <FormulaText text={step} />
          </span>
        </li>
      ))}
    </ol>
  );
}

/** A number and its unit, with `P₁ =` before it where it stands there: never split over lines. */
const QUANTITY = /(?:[PVTtn][₁₂] = )?−?\d+(?:,\d+)? (?:atm|mL|L|mól|K|°C|km|m)(?![a-zà-ÿ])/g;

/** The story of a question. */
function Story({ question }: { question: GasLawQuestion }) {
  return (
    <>
      {question.emoji} <Unbroken text={question.scenario_is.replace(QUANTITY, '{$&}')} />
    </>
  );
}

/** A law's name inside a sentence: `lögmál Boyles`, `kjörgaslögmálið`. */
const lawInText = (law: GasLaw) => {
  const name = GAS_LAW_INFO[law].nameIs;
  return name[0].toLowerCase() + name.slice(1);
};

/**
 * One level of Gaslögmál, in either mode, on the shared practice parts
 * (docs/game-ux-standard.md): the section bar, the question, the answer field,
 * `Athuga` with `Vísbending` beside it, the verdict under the field and the
 * action row after it.
 *
 * - **Æfingahamur** plays every question of the level once. A wrong first try
 *   says what is wrong and offers `Reyna aftur` beside `Næsta`; a second wrong
 *   try prints the answer and its worked solution. The round ends in the shared
 *   result screen, `N af M rétt`. A right answer counts unless the game had
 *   printed the answer first: the worked solution was opened, or the last hint,
 *   which states the answer (Siggi, 2026-10-23).
 * - **Keppnishamur** is timed and scored: 90 seconds a question, one try, the
 *   answer printed with the verdict, and points and a streak that belong to the
 *   run. It draws its questions at random and has no end.
 */
export function GameScreen({
  mode,
  level,
  active,
  onBack,
  onComplete,
  onChallengeAnswer,
  rootRef,
}: GameScreenProps) {
  const practice = mode === 'practice';
  const [deck, setDeck] = useKept<GasLawQuestion[]>('GameScreen.deck', () =>
    practice ? getPracticeDeck(level) : []
  );
  // Practice only: one item at a time, one second try, then the answer.
  const run = usePracticeRun(deck.length);
  const [drawn, setDrawn] = useKept<GasLawQuestion | null>('GameScreen.drawn', () =>
    practice ? null : getRandomQuestionForLevel(level)
  );
  /** How many Keppnishamur questions have been drawn after the first. */
  const [draws, setDraws] = useKept('GameScreen.draws', 0);
  const question = practice ? deck[Math.min(run.index, deck.length - 1)] : drawn!;

  const [userAnswer, setUserAnswer] = useKept('GameScreen.userAnswer', '');
  const [hintsShown, setHintsShown] = useKept('GameScreen.hintsShown', 0);
  const [showSolution, setShowSolution] = useKept('GameScreen.showSolution', false);
  // The worked solution prints the answer. Opening it before a check is remembered for
  // the whole question, second try included.
  const [solutionSeen, setSolutionSeen] = useKept('GameScreen.solutionSeen', false);
  const [validationError, setValidationError] = useKept<string | null>(
    'GameScreen.validationError',
    null
  );
  const [verdict, setVerdict] = useKept<Verdict | null>('GameScreen.verdict', null);

  // Levels 2 and 3 hold several laws, so a practice question opens on "which law?".
  const hasLawStep = practice && level !== 1;
  const [lawStep, setLawStep] = useKept('GameScreen.lawStep', hasLawStep);
  const [selectedLaw, setSelectedLaw] = useKept<GasLaw | null>('GameScreen.selectedLaw', null);
  const [lawTries, setLawTries] = useKept('GameScreen.lawTries', 0);
  const [lawWrong, setLawWrong] = useKept('GameScreen.lawWrong', false);
  const [lawRight, setLawRight] = useKept('GameScreen.lawRight', false);

  const [timeRemaining, setTimeRemaining] = useKept('GameScreen.timeRemaining', CHALLENGE_SECONDS);
  const [stats, setStats] = useKept<GameStats>('GameScreen.stats', NEW_RUN);

  const answered = verdict !== null;
  const offered = hintsOffered(question, mode);
  /** What the open hints have given away: the answer, or everything but the arithmetic. */
  const hinted = hintReveal(question, hintsShown);
  /**
   * What the next hint would give away. Its button says so before it is opened, since a
   * right answer after it is not counted.
   */
  const nextHint = hintReveal(question, hintsShown + 1);
  // The answer is on screen with the verdict: always in Keppnishamur, and in practice once
  // the answer is right or the second try was wrong too.
  const answerShown = answered && (!practice || verdict.isCorrect || run.showAnswer);

  const phoneLayout = useIsPhone();
  const beside = useSyncExternalStore(onSideBySide, sideBySide, () => false);

  const frameRef = useItemTop<HTMLDivElement>(practice ? run.index : draws, {
    anyWidth: true,
    gap: 0,
    instant: true,
  });
  // The round's result, and a new round from it, start at the top with the heading focused.
  useScreenTop(run.done ? 'done' : 'play', { anyWidth: true });

  const scenarioRef = useRef<HTMLDivElement>(null);
  const questionRef = useRef<HTMLHeadingElement>(null);
  const answerCardRef = useRef<HTMLDivElement>(null);
  const answerHeadingRef = useRef<HTMLHeadingElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const hintsRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const lawChoicesRef = useRef<HTMLDivElement>(null);
  const lawFeedbackRef = useRef<HTMLDivElement>(null);
  const lawActionsRef = useRef<HTMLDivElement>(null);

  // After Athuga focus moves to the verdict, never to Næsta, so a second Enter does
  // nothing. Næsta is brought on screen with as much above it as fits: the whole
  // question from the section bar down, else from the question, the answer card or the
  // verdict. Where even the verdict and Næsta do not fit together (a worked solution
  // read before Næsta), the verdict is put at the top and the student reads down.
  const attempts = practice ? run.attempts : answered ? 1 : 0;
  useLayoutEffect(() => {
    if (!answered) return;
    focusTarget(feedbackRef.current);
    revealSpan(
      nextRef.current,
      [
        isPhone() ? null : frameRef.current,
        scenarioRef.current,
        answerCardRef.current,
        feedbackRef.current,
      ],
      { anyWidth: true }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the refs are stable
  }, [answered, attempts]);

  // "Reyna aftur" takes the verdict away: focus returns to the answer card's heading, not
  // to <body> and not to the field, so a phone does not open its keyboard unasked.
  const [retries, setRetries] = useKept('GameScreen.retries', 0);
  const shownRetries = useRef(retries);
  useLayoutEffect(() => {
    if (shownRetries.current === retries) return;
    shownRetries.current = retries;
    revealSpan(checkRef.current, [scenarioRef.current, answerCardRef.current]);
    focusTarget(answerHeadingRef.current);
  }, [retries]);

  // A new hint is kept on screen with Athuga on a phone. Opening the last one removes
  // the Vísbending button, so focus moves to the hints.
  const shownHints = useRef(hintsShown);
  useLayoutEffect(() => {
    if (shownHints.current === hintsShown) return;
    const opened = hintsShown > shownHints.current;
    shownHints.current = hintsShown;
    if (!opened) return;
    revealSpan(checkRef.current, [hintsRef.current]);
    if (hintsShown >= offered) focusTarget(hintsRef.current);
  }, [hintsShown, offered]);

  // A wrong law: the verdict opens between the choices and the row, and focus moves to it.
  // The row is brought on screen with the choices above it where they fit, else with the
  // verdict, at any width: on a 1366 by 768 laptop the row opens below the fold.
  useLayoutEffect(() => {
    if (!lawWrong) return;
    focusTarget(lawFeedbackRef.current);
    revealSpan(lawActionsRef.current, [lawChoicesRef.current, lawFeedbackRef.current], {
      anyWidth: true,
    });
  }, [lawWrong, lawTries]);

  // A question that opens straight on its answer (part 1, and Keppnishamur there): on a
  // phone Athuga is brought on screen with as much above it as fits. On most phones that
  // is the whole screen from the bar down and nothing moves. On a small one (375 by 548)
  // the bar is scrolled away, so the question, its data, the field and Athuga share the
  // screen; a question too long for that opens from its first line.
  // The first question waits for the menu to finish fading out (200 ms): until then the
  // menu is still in the page above this screen, and every position is off by its height.
  const item = practice ? run.index : draws;
  const opened = useRef(false);
  useEffect(() => {
    const first = !opened.current;
    opened.current = true;
    if (lawStep) return;
    revealSpan(
      checkRef.current,
      [frameRef.current, scenarioRef.current, questionRef.current],
      first ? { afterExit: MENU_FADE_MS + 50 } : undefined
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new item only; the law step has its own effect below
  }, [item]);

  // Law step → solve step: the law card leaves and the solve section opens in its place.
  // On a phone the question, its data and Athuga are brought on screen together where they
  // fit, else the question from its first line; focus goes to the answer card's heading,
  // never to the field.
  const shownLawStep = useRef(lawStep);
  useEffect(() => {
    const from = shownLawStep.current;
    shownLawStep.current = lawStep;
    if (!from || lawStep) return;
    return whenPainted(
      () => !!checkRef.current,
      () => {
        revealSpan(checkRef.current, [scenarioRef.current, questionRef.current]);
        focusTarget(answerHeadingRef.current);
      }
    );
  }, [lawStep]);

  // The result is recorded when its screen opens: there is no button to "finish" a level.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (practice && run.done) report.current(run.correctCount, run.total);
  }, [practice, run.done, run.correctCount, run.total]);

  /** Everything one question holds, cleared for the next. */
  const clearQuestion = () => {
    setUserAnswer('');
    setHintsShown(0);
    shownHints.current = 0;
    setShowSolution(false);
    setSolutionSeen(false);
    setValidationError(null);
    setVerdict(null);
    setLawStep(hasLawStep);
    setSelectedLaw(null);
    setLawTries(0);
    setLawWrong(false);
    setLawRight(false);
    setTimeRemaining(CHALLENGE_SECONDS);
  };

  /** End the question. `null` means the time ran out before a readable answer was given. */
  const finish = (userNum: number | null) => {
    let isCorrect = false;
    let nearMiss = false;
    let exact = false;
    let points = 0;
    if (userNum !== null) {
      isCorrect = checkAnswer(userNum, question.answer, question.tolerance);
      // The printed answer is rounded to the figures of its data. A student who types
      // what the calculator shows is as exact as one who types the rounded number.
      const error = Math.min(
        calculateError(userNum, question.answer),
        calculateError(userNum, deriveAnswer(question))
      );
      exact = isCorrect && error < 1;
      nearMiss = !isCorrect && error < 5;
      if (isCorrect && !practice) {
        points = exact ? 150 : 100;
        if (timeRemaining > 60) points += 50;
      }
    }
    const revealed = !practice
      ? null
      : solutionSeen
        ? 'solution'
        : hinted === 'answer'
          ? 'hint'
          : hinted;
    const slip = userNum !== null && !isCorrect ? findSlip(question, userNum) : null;
    if (practice) {
      run.check(isCorrect, revealed !== null);
    } else {
      const next: GameStats = {
        questionsAnswered: stats.questionsAnswered + 1,
        correctAnswers: isCorrect ? stats.correctAnswers + 1 : stats.correctAnswers,
        streak: isCorrect ? stats.streak + 1 : 0,
        bestStreak: isCorrect ? Math.max(stats.bestStreak, stats.streak + 1) : stats.bestStreak,
        score: stats.score + points,
        hintsUsed: stats.hintsUsed + hintsShown,
      };
      setStats(next);
      onChallengeAnswer(next.score, next.bestStreak);
    }
    setVerdict({
      isCorrect,
      nearMiss,
      exact,
      userAnswer: userNum,
      points,
      revealed,
      slip,
    });
    setValidationError(null);
    setShowSolution(false);
  };

  const check = () => {
    if (answered || lawStep) return;
    const userNum = parseStudentNumber(userAnswer);
    const problem = answerProblem(userNum);
    if (problem) {
      setValidationError(problem);
      return;
    }
    finish(userNum);
  };

  // The clock runs only while a Keppnishamur question is open, and running out ends the
  // question once: it grades what is in the field if it can be read, and otherwise
  // records the question as unanswered.
  useEffect(() => {
    if (practice || !active || answered) return;
    if (timeRemaining > 0) {
      const timer = setTimeout(() => setTimeRemaining(timeRemaining - 1), 1000);
      return () => clearTimeout(timer);
    }
    const userNum = parseStudentNumber(userAnswer);
    finish(answerProblem(userNum) ? null : userNum);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: only the clock and the question's state drive it
  }, [practice, active, answered, timeRemaining]);

  const getHint = () => {
    if (answered || lawStep || hintsShown >= offered) return;
    setHintsShown(hintsShown + 1);
  };

  /** Open or close the worked solution; opening it before answering is remembered. */
  const toggleSolution = () => {
    if (!practice || answered || lawStep) return;
    if (!showSolution) setSolutionSeen(true);
    setShowSolution(!showSolution);
  };

  // The second try keeps what was typed, so a slip in rounding or units is mended rather
  // than typed again. The field gets focus back with that answer in it, so the second
  // Enter of a double press must not check it again and spend the second try: Enter is
  // dropped for 400 ms after `Reyna aftur`, as a press on the button is.
  const afterRetry = useArmedSince(400);
  const keyCheck = afterRetry.guard(check);
  const retry = () => {
    afterRetry.mark();
    run.retry();
    setVerdict(null);
    setRetries((n) => n + 1);
  };

  const next = () => {
    clearQuestion();
    if (practice) run.next();
    else {
      setDrawn(getRandomQuestionForLevel(level));
      setDraws((n) => n + 1);
    }
  };

  const again = () => {
    clearQuestion();
    if (run.restart().fresh) setDeck(getPracticeDeck(level));
  };

  const checkLaw = () => {
    if (!selectedLaw) return;
    if (selectedLaw === question.gasLaw) {
      setLawRight(true);
      setLawStep(false);
      return;
    }
    setLawTries((n) => n + 1);
    setLawWrong(true);
  };

  const lawArmed = useArmedAfter(400, `${practice ? run.index : draws}:${lawTries}:${lawWrong}`);

  // The window listener reads the handlers through a ref, so it always sees this render's
  // state: a closure refreshed only on a keystroke graded with a stale clock.
  const keys = useRef({ check: keyCheck, getHint, toggleSolution, active, done: run.done });
  useLayoutEffect(() => {
    keys.current = { check: keyCheck, getHint, toggleSolution, active, done: run.done };
  });
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const current = keys.current;
      if (!current.active || current.done || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target instanceof Element ? e.target : null;
      // A key typed into the answer field belongs to the field: H and S are letters there,
      // and Enter submits through the field's own handler.
      if (target?.closest('input, textarea, select')) return;
      if (isEnterPress(e)) {
        // Enter on a focused button or link is that control's own action.
        if (target?.closest('button, a')) return;
        e.preventDefault();
        current.check();
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        current.getHint();
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        current.toggleSolution();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const title = practice ? levelTitle(level) : `Keppnishamur: ${levelName(level)}`;
  const difficultyChip = (extra: string) => (
    <div
      className={`px-3 py-2 phone:px-2 phone:py-1 rounded-lg border shrink-0 ${
        question.difficulty === 'Auðvelt'
          ? 'bg-green-50 border-green-200 text-green-800'
          : question.difficulty === 'Miðlungs'
            ? 'bg-yellow-50 border-yellow-200 text-yellow-800'
            : 'bg-red-50 border-red-200 text-red-800'
      } ${extra}`}
    >
      <span className="font-bold">{question.difficulty}</span>
    </div>
  );
  const page = 'min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100';

  // --- Result ---
  if (practice && run.done) {
    return (
      <div ref={rootRef}>
        <div className={`${page} flex items-center justify-center px-3 py-4`}>
          <div className="w-full">
            <ResultScreen
              title={title}
              correct={run.correctCount}
              total={run.total}
              onMenu={onBack}
              onAgain={again}
            />
          </div>
        </div>
      </div>
    );
  }

  const unit = answerUnit(question);
  /** What is asked for, as the data panel writes it: `V`, or `V₂` where there are two states. */
  const asked = question.second ? `${question.find}₂` : question.find;
  const lawInfo = GAS_LAW_INFO[question.gasLaw];
  const pickedInfo = selectedLaw ? GAS_LAW_INFO[selectedLaw] : null;
  /** The second wrong pick prints the law; the first says only why the pick does not fit. */
  const lawPrinted = lawWrong && lawTries >= 2;
  const lawReason = lawPrinted
    ? `Hér gildir ${lawInText(question.gasLaw)}: ${lawInfo.formula}. ${lawInfo.description}.`
    : `${
        pickedInfo && pickedInfo.id !== 'ideal'
          ? `${pickedInfo.nameIs} gildir þegar ${pickedInfo.constants}. `
          : 'Kjörgaslögmálið lýsir gasi í einu ástandi, en hér eru tvö: fyrir og eftir. '
      }Skoðaðu hvaða stærðir breytast í verkefninu og hverjar eru fastar.`;

  // The reason under the verdict: the panel prints `Rétt!` or `Rangt` itself.
  const reason = (): string => {
    if (!verdict) return '';
    if (verdict.userAnswer === null) return 'Tíminn rann út!';
    if (verdict.isCorrect) {
      const praise = verdict.exact ? 'Svarið er mjög nákvæmt.' : 'Svarið er innan vikmarka.';
      if (verdict.revealed === 'solution')
        return `${praise}\nLausnin var opin þegar þú svaraðir, svo svarið telst ekki með.`;
      if (verdict.revealed === 'hint')
        return `${praise}\nSíðasta vísbendingin gaf svarið, svo svarið telst ekki með.`;
      if (verdict.revealed === 'arithmetic')
        return `${praise}\nVísbendingin sýndi útreikninginn, svo svarið telst ekki með.`;
      return praise;
    }
    // A slip the game can name says what is wrong with the student's own number, never
    // the answer (Siggi, 2026-12-23).
    const what = verdict.slip
      ? slipText(verdict.slip)
      : verdict.nearMiss
        ? 'Næstum rétt, en utan vikmarka.'
        : 'Farðu aftur yfir útreikningana.';
    return answerShown ? `${what} Rétt svar er ${answerText(question)} ${unit}.` : what;
  };

  const hints = hintsShown > 0 && !answered && (
    <div
      ref={hintsRef}
      className="bg-yellow-50 border-2 border-yellow-200 rounded-xl p-4 mb-4 space-y-2 text-sm text-yellow-900 outline-none phone:p-3 phone:mb-2.5"
    >
      <h3 className="font-bold">Vísbendingar:</h3>
      {question.hints.slice(0, hintsShown).map((hint, idx) => (
        <p key={idx}>
          <span className="font-bold">💡 {idx + 1}:</span> <FormulaText text={hint} />
        </p>
      ))}
    </div>
  );

  const actions = (
    <PracticeActions
      run={
        practice
          ? run
          : {
              answered,
              canRetry: false,
              isLast: false,
              armKey: `${draws}:${answered}`,
            }
      }
      onCheck={check}
      onRetry={retry}
      onNext={next}
      checkRef={checkRef}
      nextRef={nextRef}
      secondary={
        hintsShown < offered ? (
          <HintButton onClick={getHint} costs={nextHint ?? undefined} />
        ) : undefined
      }
    />
  );

  // What is read once the answer is on screen: the worked solution, why the law holds
  // and, in Keppnishamur, the run so far.
  const reading = answerShown && (
    <div className="space-y-4 phone:space-y-3">
      <InfoBox heading="Lausnin skref fyrir skref" level={3}>
        <Solution question={question} />
      </InfoBox>

      <InfoBox heading={`Af hverju gildir ${lawInText(question.gasLaw)}?`} level={3}>
        {lawInfo.principleIs}
      </InfoBox>

      {/* Árangur is Keppnishamur's only: this run's points and streak (decision 1 (b)). */}
      {!practice && (
        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200 phone:p-2.5">
          <h3 className="font-bold text-blue-900 mb-2 phone:mb-1 phone:text-sm">Árangur:</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center text-sm phone:min-[360px]:grid-cols-4 phone:gap-1 phone:text-xs">
            <div>
              <div className="text-2xl font-bold text-yellow-700 phone:text-lg">{stats.score}</div>
              <div className="text-warm-600">Stig</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-green-700 phone:text-lg">
                {stats.correctAnswers}/{stats.questionsAnswered}
              </div>
              <div className="text-warm-600">Rétt</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-600 phone:text-lg">{stats.streak}</div>
              <div className="text-warm-600">Rétt í röð</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-purple-600 phone:text-lg">
                {stats.bestStreak}
              </div>
              <div className="text-warm-600">Flest rétt í röð</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div ref={rootRef}>
      <div ref={frameRef} className={page}>
        <main className="max-w-5xl mx-auto px-3 py-4 sm:px-4 sm:py-6 phone:py-2">
          <SectionBar
            title={title}
            onBack={onBack}
            position={practice ? { current: run.index + 1, total: run.total } : undefined}
          />

          <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6 phone:p-3">
            {/* The clock, the run and the difficulty: compacted on a phone, never hidden
                (design §4). The points and the streak are Keppnishamur's only: a practice
                round keeps no running score (mobile-pass decision 1 (b)). In practice the row
                holds the difficulty alone, so on a phone it rides in the first card's heading
                row instead, and the field and Athuga stay on a small screen. */}
            <div
              className={`flex flex-wrap gap-2 sm:gap-3 mb-4 text-sm phone:gap-1.5 phone:mb-2.5 phone:text-xs ${practice ? 'phone:hidden' : ''}`}
            >
              {!practice && (
                <>
                  <div
                    role="timer"
                    aria-live={timeRemaining < 10 ? 'assertive' : 'off'}
                    aria-label={`${timeRemaining} ${countForm(timeRemaining, 'sekúnda', 'sekúndur')} eftir${timeRemaining < 30 ? ', stutt eftir' : ''}`}
                    className={`px-3 py-2 phone:px-2 phone:py-1 rounded-lg font-bold whitespace-nowrap ${timeRemaining < 30 ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'}`}
                  >
                    ⏱️ {timeRemaining < 30 ? '⚠️ ' : ''}
                    {timeRemaining} s
                  </div>
                  <div className="bg-yellow-50 px-3 py-2 phone:px-2 phone:py-1 rounded-lg border border-yellow-200">
                    <span className="font-bold text-yellow-800">🏆 {stats.score} stig</span>
                  </div>
                  <div className="bg-green-50 px-3 py-2 phone:px-2 phone:py-1 rounded-lg border border-green-200">
                    <span className="font-bold text-green-800">
                      ✓ {stats.correctAnswers} af {stats.questionsAnswered} rétt
                    </span>
                  </div>
                  <div className="bg-blue-50 px-3 py-2 phone:px-2 phone:py-1 rounded-lg border border-blue-200">
                    <span className="font-bold text-blue-800">🔥 {stats.streak} í röð</span>
                  </div>
                </>
              )}
              {difficultyChip('phone:hidden')}
            </div>

            {/* The law step, practice on parts 2 and 3: which law fits, before any number. A
                wrong pick is tried again; a second wrong pick is told the law. It is not
                counted: the round counts the answers. */}
            {lawStep && (
              <div className="mb-6 phone:mb-3">
                <div className="bg-gradient-to-r from-indigo-50 to-purple-50 p-4 sm:p-6 rounded-xl border-2 border-indigo-200 phone:p-2">
                  <div className="mb-4 flex items-center justify-between gap-2 phone:mb-2">
                    <h2 className="text-lg font-bold text-indigo-900 flex items-center gap-2 phone:text-base">
                      <span className="text-2xl phone:text-lg" aria-hidden="true">
                        📚
                      </span>{' '}
                      Skref 1 af 2: Hvaða lögmál á við?
                    </h2>
                    {difficultyChip('hidden phone:block text-xs')}
                  </div>

                  <div className="bg-white p-3 rounded-lg border border-warm-200 mb-4 phone:p-2 phone:mb-2">
                    <h3 data-item-start className="font-bold text-warm-800 mb-1 phone:mb-0">
                      <Story question={question} />
                    </h3>
                  </div>

                  <div className="mb-4 max-w-md phone:mb-2">
                    <GivenStates question={question} />
                  </div>

                  {/* Two law cards a row on a portrait phone from 360 px (one below, where a
                      law's name would break mid-word), three on its side. */}
                  <div
                    ref={lawChoicesRef}
                    role="group"
                    aria-label="Lögmálin"
                    tabIndex={-1}
                    className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 mb-4 outline-none phone:min-[360px]:grid-cols-2 phone:gap-1.5 phone:mb-2 phone-land:grid-cols-3"
                  >
                    {Object.entries(GAS_LAW_INFO).map(([law, info]) => (
                      <button
                        key={law}
                        type="button"
                        aria-pressed={selectedLaw === law}
                        disabled={lawWrong}
                        onClick={() => setSelectedLaw(law as GasLaw)}
                        className={`p-3 phone:px-1.5 phone:py-2 rounded-lg border-2 transition-all text-left disabled:cursor-not-allowed ${
                          selectedLaw === law
                            ? 'border-indigo-500 bg-indigo-50'
                            : 'border-warm-200 hover:border-indigo-300 bg-white'
                        }`}
                      >
                        <div className="font-semibold text-sm text-warm-800 phone:text-[0.8125rem]">
                          {info.nameIs}
                        </div>
                        {/* A phone column is too narrow for the longest formula on one line;
                            it breaks at its spaces, never inside a term. */}
                        <div className="font-mono text-xs text-indigo-700 whitespace-nowrap phone:whitespace-normal">
                          {info.formula}
                        </div>
                        <div className="text-xs text-warm-600 mt-1 phone:mt-0.5">
                          {info.constants}
                        </div>
                      </button>
                    ))}
                  </div>

                  {lawWrong && (
                    <div
                      ref={lawFeedbackRef}
                      id="gas-law-law-verdict"
                      role="group"
                      tabIndex={-1}
                      aria-label="Niðurstaða"
                      className="mb-4 outline-none phone:mb-2"
                    >
                      <FeedbackPanel
                        feedback={{ isCorrect: false, explanation: lawReason }}
                        config={{ showExplanation: true }}
                      />
                    </div>
                  )}

                  <div ref={lawActionsRef} className="flex gap-3 phone:gap-2">
                    {!lawWrong ? (
                      <>
                        <ActionButton key="law-check" onClick={checkLaw} disabled={!selectedLaw}>
                          Athuga
                        </ActionButton>
                        <button
                          type="button"
                          onClick={() => setLawStep(false)}
                          className="px-4 py-3 bg-warm-200 text-warm-800 rounded-xl hover:bg-warm-300 transition-colors font-semibold text-sm whitespace-nowrap"
                        >
                          Sleppa
                        </button>
                      </>
                    ) : lawPrinted ? (
                      <ActionButton key="law-on" onClick={lawArmed(() => setLawStep(false))}>
                        Áfram
                      </ActionButton>
                    ) : (
                      <ActionButton
                        key="law-retry"
                        kind="help"
                        onClick={lawArmed(() => {
                          setLawWrong(false);
                          setSelectedLaw(null);
                          focusTarget(lawChoicesRef.current);
                        })}
                      >
                        Reyna aftur
                      </ActionButton>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* On a portrait phone the two columns flatten into one, in the order the
                question is played: the question, its data, the law, the answer with its
                verdict and action row, then the reminder. Only the blocks with nothing to
                focus (question, data, reminder) are moved with `order`; the rest keep DOM
                order. On its side the phone gets the two columns
                back. While the law is still being chosen, this whole section is the next
                step and is not there, so the question stands on the screen once. */}
            {!lawStep && (
              <div className="grid md:grid-cols-2 gap-6 phone:grid-cols-1 phone:gap-2.5 phone-land:grid-cols-2">
                {/* Left: the question and the view of it */}
                <div className="min-w-0 phone:contents phone-land:flex phone-land:flex-col phone-land:gap-2.5">
                  <div
                    ref={scenarioRef}
                    className="bg-warm-50 p-4 rounded-lg border border-warm-200 mb-4 phone:px-3 phone:py-2 phone:mb-0 phone:-order-2"
                  >
                    <h2
                      ref={questionRef}
                      data-item-start
                      className="font-bold text-warm-800 phone:mb-0"
                    >
                      <Story question={question} />
                    </h2>
                  </div>

                  <div className="bg-blue-50 p-4 rounded-lg border border-blue-200 phone:px-2.5 phone:py-2 phone:-order-1">
                    <div className="mb-2 flex items-center justify-between gap-2 phone:mb-1">
                      <h3 className="font-bold text-blue-900">Gefnar upplýsingar</h3>
                      {difficultyChip('hidden phone:block text-xs')}
                    </div>
                    <GivenStates question={question} answered={answerShown} drawn />
                    {question.gasLaw === 'ideal' && (
                      <p className="mt-2 whitespace-nowrap text-sm text-warm-800 phone:mt-1 phone:text-xs">
                        Gasfastinn: R = {GAS_CONSTANT}
                      </p>
                    )}
                  </div>
                </div>

                {/* Right: the answer, its verdict and the action row */}
                <div className="min-w-0 phone:contents phone-land:flex phone-land:flex-col phone-land:gap-2.5">
                  {practice && (
                    <div className="bg-indigo-50 p-3 rounded-lg border border-indigo-200 mb-4 phone:p-2 phone:mb-0">
                      {lawRight && (
                        <p className="text-sm font-semibold text-green-700 mb-1">
                          Rétt lögmál. Reiknaðu nú svarið.
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-2 text-sm phone:gap-x-1.5 phone:gap-y-0.5">
                        <span className="text-indigo-700 font-semibold">📚 Lögmál:</span>
                        <span className="font-mono bg-white px-2 py-1 rounded text-indigo-800 whitespace-nowrap phone:px-1.5 phone:py-0.5">
                          {lawInfo.formula}
                        </span>
                        <span className="text-warm-600 phone:text-xs">({lawInfo.nameIs})</span>
                      </div>
                    </div>
                  )}

                  <div
                    ref={answerCardRef}
                    className="bg-orange-50 p-4 rounded-lg border-2 border-orange-200 mb-4 phone:p-3 phone:mb-0"
                  >
                    <h3
                      ref={answerHeadingRef}
                      className="font-bold text-orange-900 mb-2 flex flex-wrap items-baseline justify-between gap-x-3 md:block phone:mb-1.5"
                    >
                      <label htmlFor="gas-law-answer">
                        Finndu {getVariableNameAccusative(question.find)} ({asked}):
                      </label>
                      {/* In the one-column layout the timer at the top of the page is scrolled
                        out of sight by the time the student reaches this field, so it is
                        repeated here. The role="timer" chip above stays the one screen
                        readers announce. */}
                      {!practice && (
                        <span
                          aria-hidden="true"
                          className={`md:hidden whitespace-nowrap ${timeRemaining < 30 ? 'text-red-800' : 'text-blue-800'}`}
                        >
                          ⏱️ {timeRemaining < 30 ? '⚠️ ' : ''}
                          {timeRemaining} s
                        </span>
                      )}
                    </h3>
                    <div className="flex gap-2">
                      <input
                        id="gas-law-answer"
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        value={userAnswer}
                        onChange={(e) => setUserAnswer(e.target.value)}
                        placeholder="Sláðu inn svar..."
                        className="flex-1 px-4 py-3 phone:py-2 rounded-lg border-2 border-warm-300 focus:border-orange-500 focus:outline-none text-lg disabled:bg-warm-100 disabled:cursor-not-allowed"
                        onKeyDown={(e) => {
                          if (!isEnterPress(e)) return;
                          e.preventDefault();
                          keyCheck();
                        }}
                        enterKeyHint="done"
                        disabled={answered}
                        aria-label={`Svar fyrir ${getVariableNameAccusative(question.find)} í einingunni ${unit}`}
                      />
                      <div className="bg-white px-4 py-3 phone:py-2 rounded-lg border-2 border-warm-300 font-bold text-warm-700 shrink-0">
                        {unit}
                      </div>
                    </div>
                    {validationError && (
                      <div
                        className="mt-2 text-sm text-red-700 font-medium"
                        role="alert"
                        data-validation
                      >
                        {validationError}
                      </div>
                    )}
                  </div>

                  {!answered && (
                    <>
                      {/* On a phone the hints open above the action row; elsewhere below it. */}
                      {phoneLayout && hints}
                      <div className="mb-4 phone:mb-0">{actions}</div>
                      {!phoneLayout && hints}

                      {/* Opening the solution keeps the answer from counting, so the button says
                        so first, in a costly hint's words (Siggi, 2026-12-25). */}
                      {practice && (
                        <div className="bg-warm-50 p-4 rounded-lg border border-warm-200 phone:p-3">
                          <button
                            type="button"
                            onClick={toggleSolution}
                            aria-expanded={showSolution}
                            className="w-full px-3 py-2 bg-warm-200 text-warm-800 rounded-lg hover:bg-warm-300 transition font-bold text-sm pointer-coarse:min-h-11"
                          >
                            {showSolution ? (
                              'Fela lausn'
                            ) : (
                              <>
                                Sýna lausn{' '}
                                <span className="block text-xs font-normal">
                                  {HINT_COST_WORDS.answer.warning}
                                </span>
                              </>
                            )}
                          </button>
                          {showSolution && (
                            <div className="mt-3">
                              <Solution question={question} />
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  )}

                  {answered && (
                    <div className="space-y-4 phone:space-y-3">
                      {/* The region focus moves to after Athuga. */}
                      <div
                        ref={feedbackRef}
                        id="gas-law-verdict"
                        data-feedback-verdict
                        role="group"
                        tabIndex={-1}
                        aria-label="Niðurstaða"
                        className="space-y-4 outline-none phone:space-y-3"
                      >
                        <FeedbackPanel
                          feedback={{ isCorrect: verdict.isCorrect, explanation: reason() }}
                          config={{ showExplanation: true }}
                        />
                        {!practice && verdict.isCorrect && (
                          <p className="text-xl font-bold text-yellow-700 text-center phone:text-base">
                            +{verdict.points} stig
                          </p>
                        )}
                        {!practice && stats.questionsAnswered === 15 && (
                          <div className="bg-gradient-to-r from-yellow-100 to-amber-100 border-2 border-yellow-400 rounded-xl p-4 text-center phone:p-3">
                            <p className="font-bold text-yellow-800 text-lg">
                              Þú hefur lokið Gaslögmálum!
                            </p>
                            <p className="text-yellow-700 text-sm">
                              15 spurningum svarað. Haltu áfram ef þú vilt fleiri stig.
                            </p>
                          </div>
                        )}
                        {answerShown && (
                          <>
                            {/* The two answers side by side, as one comparison row. */}
                            <div className="grid grid-cols-2 gap-4 phone:gap-2">
                              <div className="bg-blue-50 p-3 rounded-lg border border-blue-200 min-w-0 phone:p-2.5">
                                <h3 className="font-bold text-blue-900 mb-1 text-sm phone:mb-0.5">
                                  Svarið þitt:
                                </h3>
                                <p className="text-xl font-bold text-blue-800 phone:text-lg">
                                  {verdict.userAnswer === null
                                    ? '—'
                                    : `${formatDecimal(verdict.userAnswer)} ${unit}`}
                                </p>
                              </div>
                              <div className="bg-warm-50 p-3 rounded-lg border border-warm-300 min-w-0 phone:p-2.5">
                                <h3 className="font-bold text-warm-800 mb-1 text-sm phone:mb-0.5">
                                  Rétt svar:
                                </h3>
                                <p className="text-xl font-bold text-warm-900 phone:text-lg">
                                  {answerText(question)} {unit}
                                </p>
                              </div>
                            </div>
                            {!verdict.isCorrect && verdict.userAnswer !== null && (
                              <p className="text-sm text-warm-700">
                                <span className="font-bold">Mismunur:</span>{' '}
                                <span>
                                  {formatDifference(verdict.userAnswer, question.answer)} {unit} frá
                                  réttu svari
                                </span>
                              </p>
                            )}
                          </>
                        )}
                        {/* In one column the worked solution is read before Næsta (design
                          §5); side by side, Næsta stays beside the view, with the solution
                          under it. */}
                        {!beside && reading}
                      </div>
                      {actions}
                      {beside && reading}
                    </div>
                  )}

                  {question.gasLaw === 'ideal' && (
                    <div className="mt-4 bg-warm-50 p-3 rounded-lg border border-warm-200 text-xs phone:mt-0 phone:order-2">
                      <p className="font-bold text-warm-700 mb-1">
                        Upprifjun: PV = nRT á fjóra vegu
                      </p>
                      <ul className="flex flex-wrap gap-x-4 text-warm-600">
                        {(['P', 'V', 'T', 'n'] as const).map((variable) => (
                          <li key={variable} className="whitespace-nowrap">
                            {getFormula(variable)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
