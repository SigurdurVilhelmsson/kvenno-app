import { useEffect, useLayoutEffect, useRef } from 'react';

import {
  EntryAlert,
  FeedbackPanel,
  OptionList,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  usePracticeRun,
  VerdictDetail,
  repeatIsAsked,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  counted,
  focusTarget,
  printDecimal,
  parseStudentNumber,
  revealSpan,
  useIsWide,
  useScreenTop,
  isEnterPress,
} from '@shared/utils';

import { PROBLEMS } from '../data';
import { LEVEL, levelTitle } from '../levels';
import type { Difficulty, Problem, Spontaneity } from '../types';
import { practiceDeck } from '../utils/deck';
import { formatRounded } from '../utils/format';
import { toggleSign } from '../utils/sign';
import { sumSlip, METHOD_TEXT, SIGN_RULE, SLIP_TEXT, type SumSlip } from '../utils/slips';
import { calculateDeltaG, getSpontaneity, isDeltaGCorrect } from '../utils/thermo-calculations';
import {
  CrossoverNote,
  CrossoverPlace,
  crossoverInRange,
  GraphCard,
  ProblemCard,
  Reference,
  Solution,
  TemperatureControl,
  ThinkAbout,
  VERDICT_WORD,
} from './ProblemParts';
import { TugOfWar, tugTerms } from './TugOfWar';

/**
 * A level, or a Keppnishamur run on it.
 *
 * **A level** is the shared practice loop (`docs/game-ux-standard.md`): every problem of the
 * level once, `Athuga`, a first wrong verdict that says which of the two answers is off and
 * what went wrong without giving either, `Reyna aftur` on the same problem at the same
 * temperature with what was right kept, and the answer printed after a second wrong try. A
 * right second try counts, and the level ends in the shared result.
 *
 * **Keppnishamur** keeps what makes it a timed mode: the clock, points, the streak, one try
 * and the answer with the verdict. It draws its problems at random and has no end, so it has
 * no result screen; the menu keeps its best run.
 *
 * **The temperature.** A level asks at the temperature the slider shows, which starts at the
 * problem's own. From the first check until the answer is out it stays where it was, so the
 * second try is at the question the verdict was about; after that it moves again and the
 * tug of war and the graph follow it. Keppnishamur asks at the problem's own temperature
 * throughout: with the slider free a player could slide to the umbreytingarhitastig and
 * answer 0 and jafnvægi without a sum (mobile-pass decision 109 (c)).
 *
 * **Nothing that shows the answer stands before it.** The value of ΔG°, the tug of war and
 * the graph's point all wait for the answer (decision 109). The substituted line above the
 * field stays as the scaffold: the student does the arithmetic.
 */

interface Props {
  mode: 'learning' | 'challenge';
  difficulty: Difficulty;
  /** A level: called with the count as the result screen opens. */
  onComplete: (correct: number, total: number) => void;
  /** Keppnishamur: the run's points and longest streak, after each right answer. */
  onChallengeAnswer: (score: number, bestStreak: number) => void;
  onBack: () => void;
}

/** Seconds a Keppnishamur problem is open for. */
const CHALLENGE_SECONDS = 90;

const RADIOS: { id: Spontaneity; label: string }[] = [
  { id: 'spontaneous', label: 'Sjálfgengt' },
  { id: 'equilibrium', label: 'Jafnvægi' },
  { id: 'non-spontaneous', label: 'Ekki sjálfgengt' },
];

/**
 * The three as the shared option list takes them, each centred on the label itself. The
 * shared option sets its own text to the left, and a centring class handed to it through
 * `optionClassName` loses to that one in the stylesheet: on a phone, where a column is a
 * little wider than its word, the words sat at the left edge.
 */
const RADIO_OPTIONS = RADIOS.map(({ id, label }) => ({
  id,
  label: <span className="block text-center">{label}</span>,
}));

/**
 * The same three beside the field on a laptop, each no wider than its longest word: at the
 * full size they were wider than the room the field left them, and `Ekki sjálfgengt` stood
 * outside its card.
 */
const RADIO_OPTIONS_BESIDE = RADIOS.map(({ id, label }) => ({
  id,
  label: <span className="mx-auto block w-min text-center text-sm">{label}</span>,
}));

/** Asked again, with no try used, when what is in the ΔG° field is not a number. */
const UNREADABLE = 'Skrifaðu ΔG° sem tölu í kJ/mól, t.d. 5,5 eða −5,5.';

/** The empty field's example. No problem's ΔG° is near it (`examples-are-no-answers.test.ts`). */
export const FIELD_EXAMPLE = '−5,5';

/**
 * Why the answer is what it is, from the two terms at the temperature asked about. It names the
 * verdict, so it is read only once the answer is out.
 */
function termReasoning(problem: Problem, temperature: number): string {
  if (problem.scenario === 1) {
    return 'ΔH° er neikvætt (hvarfið losar varma) og ΔS° er jákvætt (óreiða eykst). Báðir liðirnir stuðla að sjálfgengi og því er hvarfið sjálfgengt við öll hitastig.';
  }
  if (problem.scenario === 2) {
    return 'ΔH° er jákvætt (hvarfið tekur til sín varma) og ΔS° er neikvætt (óreiða minnkar). Báðir liðirnir vinna gegn sjálfgengi og því er hvarfið ekki sjálfgengt við neitt hitastig.';
  }
  const { deltaH, minusTS, deltaG } = tugTerms(problem.deltaH, problem.deltaS, temperature);
  const term = (name: string, value: number) =>
    `${name} = ${value > 0 ? '+' : ''}${formatRounded(value, 1)} kJ/mól`;
  const enthalpy = term('ΔH°', deltaH);
  const entropy = term('−TΔS°', minusTS);
  const heavier =
    getSpontaneity(deltaG, deltaH) === 'equilibrium'
      ? 'vega liðirnir jafnt'
      : `vegur ${Math.abs(deltaH) > Math.abs(minusTS) ? 'ΔH°' : '−TΔS°'} þyngra`;
  const [helps, hinders, range] =
    problem.scenario === 3
      ? [enthalpy, entropy, 'við lágt hitastig en ekki við nógu hátt']
      : [entropy, enthalpy, 'við nógu hátt hitastig en ekki við lágt'];
  return `${helps} stuðlar að sjálfgengi en ${hinders} vinnur gegn því. Við ${temperature} K ${heavier}. Tölugildi liðarins −TΔS° vex með hitastigi og því er hvarfið sjálfgengt ${range}.`;
}

export function GameScreen(props: Props) {
  const { mode, difficulty, onComplete, onBack } = props;
  const [result, setResult] = useKept<number | null>('GameScreen.result', null);
  const [round, setRound] = useKept('GameScreen.round', 0);
  const total = PROBLEMS[difficulty].length;
  // A level plays every problem once, in a shuffled order that a practice of the missed ones keeps.
  const [deck, setDeck] = useKept('GameScreen.deck', () => practiceDeck(PROBLEMS[difficulty]));

  // The result opens at its top with its heading focused, and so does a new round.
  useScreenTop(result !== null ? 'done' : `play-${round}`, { anyWidth: true });

  if (mode === 'learning' && result !== null) {
    return (
      <div className="mx-auto max-w-3xl">
        <ResultScreen
          title={levelTitle(difficulty)}
          correct={result}
          total={total}
          onMenu={onBack}
          onAgain={() => {
            if (!repeatIsAsked()) setDeck(practiceDeck(PROBLEMS[difficulty]));
            setResult(null);
            setRound((n) => n + 1);
          }}
        />
      </div>
    );
  }

  return (
    <Play
      key={round}
      {...props}
      deck={deck}
      onDone={(correct) => {
        setResult(correct);
        onComplete(correct, total);
      }}
    />
  );
}

/** Which of the two answers the last check found right. */
interface Parts {
  deltaG: boolean;
  verdict: boolean;
}

function Play({
  mode,
  difficulty,
  deck,
  onChallengeAnswer,
  onBack,
  onDone,
}: Props & { deck: Problem[]; onDone: (correct: number) => void }) {
  const practice = mode === 'learning';
  const wide = useIsWide();
  const pool = PROBLEMS[difficulty];

  // A level plays its deck; Keppnishamur draws at random.
  const run = usePracticeRun(deck.length);
  const draw = () => pool[Math.floor(Math.random() * pool.length)];
  const [drawn, setDrawn] = useKept<Problem>('Play.drawn', draw);
  const [draws, setDraws] = useKept('Play.draws', 0);
  const problem = practice ? deck[run.index] : drawn;

  const [temperature, setTemperature] = useKept('Play.temperature', problem.defaultTemp);
  /** The temperature the answer was checked at, from the first check on. */
  const [gradedTemp, setGradedTemp] = useKept<number | null>('Play.gradedTemp', null);
  const [typed, setTyped] = useKept('Play.typed', '');
  const [pick, setPick] = useKept<Spontaneity | ''>('Play.pick', '');
  const [parts, setParts] = useKept<Parts | null>('Play.parts', null);
  const [slip, setSlip] = useKept<SumSlip | null>('Play.slip', null);
  // An entry that is not a number is not a try: the field stays open.
  const [unreadable, setUnreadable] = useKept('Play.unreadable', false);
  const [refusals, setRefusals] = useKept('Play.refusals', 0);
  const [retries, setRetries] = useKept('Play.retries', 0);

  // Keppnishamur's own state: one try, a clock, and the run's points and streak.
  const [timed, setTimed] = useKept('Play.timed', {
    answered: false,
    right: false,
    timedOut: false,
  });
  const [timeLeft, setTimeLeft] = useKept('Play.timeLeft', CHALLENGE_SECONDS);
  const [stats, setStats] = useKept('Play.stats', { score: 0, streak: 0, bestStreak: 0 });
  const [points, setPoints] = useKept('Play.points', 0);

  const answered = practice ? run.answered : timed.answered;
  const isRight = practice ? run.isRight : timed.right;
  /** The answer is out: right, or printed. */
  const final = answered && (practice ? run.isRight || run.showAnswer : true);
  /** The second try of a level: what was right stays, and so does the temperature. */
  const secondTry = practice && !answered && run.attempts > 0;

  const askedTemp = gradedTemp ?? temperature;
  const answerG = calculateDeltaG(problem.deltaH, problem.deltaS, askedTemp);
  const answerVerdict = getSpontaneity(answerG, problem.deltaH);

  const rootRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const radiosRef = useRef<HTMLDivElement>(null);
  const answerRef = useRef<HTMLDivElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);

  // The section opens at the top of its page. On a small phone that can leave Athuga a few
  // pixels under the screen, so the first problem is then moved by the least that shows it
  // whole (after the screen has been put at its top). On the smallest phones the card and
  // Athuga are taller than the screen: then it is shown from the problem's name down, and
  // only the card's two labels are above the screen.
  useEffect(() => {
    const prompt = rootRef.current?.querySelector('[data-item-start]') ?? null;
    const name = rootRef.current?.querySelector('#problem-display h2') ?? null;
    revealSpan(checkRef.current, [prompt, name]);
  }, []);

  // The message about an entry that cannot be read opens between the fields and Athuga: a
  // phone keeps both on screen, and focus goes back to the field.
  const shownRefusals = useRef(refusals);
  useLayoutEffect(() => {
    if (shownRefusals.current === refusals) return;
    shownRefusals.current = refusals;
    revealSpan(checkRef.current, [answerRef.current, alertRef.current]);
    focusTarget(fieldRef.current);
  }, [refusals]);

  /** A right answer in Keppnishamur scores 100 and 10 more for each one before it in a row. */
  const finishTimed = (right: boolean, timedOut: boolean) => {
    if (right) {
      const earned = 100 + stats.streak * 10;
      const streak = stats.streak + 1;
      const next = {
        score: stats.score + earned,
        streak,
        bestStreak: Math.max(stats.bestStreak, streak),
      };
      setStats(next);
      setPoints(earned);
      onChallengeAnswer(next.score, next.bestStreak);
    } else {
      setStats({ ...stats, streak: 0 });
    }
    setTimed({ answered: true, right, timedOut });
  };

  const check = () => {
    if (answered || typed.trim() === '' || pick === '') return;
    const value = parseStudentNumber(typed);
    if (!Number.isFinite(value)) {
      setUnreadable(true);
      setRefusals((n) => n + 1);
      return;
    }
    setUnreadable(false);
    const next: Parts = {
      deltaG: isDeltaGCorrect(typed, answerG),
      verdict: pick === answerVerdict,
    };
    setParts(next);
    setSlip(next.deltaG ? null : sumSlip(value, problem.deltaH, problem.deltaS, askedTemp));
    setGradedTemp(askedTemp);
    const right = next.deltaG && next.verdict;
    if (practice) run.check(right);
    else finishTimed(right, false);
  };

  // The clock runs only while a Keppnishamur problem is open. Running out is a wrong answer
  // whose reason says so; it does not move on.
  useEffect(() => {
    if (practice || timed.answered) return;
    if (timeLeft > 0) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    }
    setParts({ deltaG: false, verdict: false });
    setSlip(null);
    setUnreadable(false);
    setGradedTemp(temperature);
    finishTimed(false, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: only the clock and the problem's state drive it
  }, [practice, timed.answered, timeLeft]);

  // What was typed stays, to be corrected; a wrong choice is cleared, to be made again.
  const retry = () => {
    run.retry();
    setRetries((n) => n + 1);
    if (parts && !parts.verdict) setPick('');
  };

  const open = (next: Problem) => {
    setTemperature(next.defaultTemp);
    setGradedTemp(null);
    setTyped('');
    setPick('');
    setParts(null);
    setSlip(null);
    setUnreadable(false);
  };

  const next = () => {
    if (practice) {
      if (run.nextIndex === null) {
        onDone(run.correctCount);
        return;
      }
      open(deck[run.nextIndex]);
      run.next();
      return;
    }
    const drawnNext = draw();
    setDrawn(drawnNext);
    setDraws((n) => n + 1);
    setTimed({ answered: false, right: false, timedOut: false });
    setTimeLeft(CHALLENGE_SECONDS);
    open(drawnNext);
  };

  // The panel prints `Rétt!` or `Rangt`; this is the reason under it. A first wrong try is
  // told which of the two answers is off and what went wrong, never the answer.
  const reason = (): string => {
    if (isRight || !parts) return '';
    const answer = `Rétt svar: ΔG° = ${formatRounded(answerG, 1)} kJ/mól, ${VERDICT_WORD[answerVerdict]}.`;
    const why = termReasoning(problem, askedTemp);
    if (timed.timedOut) return `Tíminn rann út. ${answer} ${why}`;
    const which = parts.deltaG
      ? 'ΔG° er rétt en sjálfgengið ekki.'
      : parts.verdict
        ? 'Sjálfgengið er rétt en ΔG° ekki.'
        : 'Hvorki ΔG° né sjálfgengið er rétt.';
    if (final) return `${which} ${answer} ${why}`;
    const how = parts.deltaG ? SIGN_RULE : slip ? SLIP_TEXT[slip] : METHOD_TEXT;
    return `${which} ${how}`;
  };

  // What is locked: everything while a verdict shows, and on a second try what was right.
  const fieldLocked = answered || (secondTry && parts?.deltaG === true);
  const radiosLocked = answered || (secondTry && parts?.verdict === true);
  const item = practice ? `p${run.index}` : `c${draws}`;

  const chips = !practice && (
    <div className="flex flex-wrap items-center gap-1.5 text-sm phone:text-xs">
      <span
        role="timer"
        aria-live={timeLeft < 10 ? 'assertive' : 'off'}
        aria-label={`${counted(timeLeft, 'sekúnda', 'sekúndur')} eftir${timeLeft < 20 ? ', stutt eftir' : ''}`}
        className={`whitespace-nowrap rounded-lg px-2 py-1 font-bold tabular-nums ${
          timeLeft < 20 ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'
        }`}
      >
        ⏱️ {timeLeft} s
      </span>
      <span
        aria-label={`${stats.score} stig`}
        className="whitespace-nowrap rounded-lg border border-yellow-200 bg-yellow-50 px-2 py-1 font-bold text-yellow-800"
      >
        🏆 {stats.score} stig
      </span>
      <span
        aria-label={`${stats.streak} rétt í röð`}
        className="whitespace-nowrap rounded-lg border border-blue-200 bg-blue-50 px-2 py-1 font-bold text-blue-800"
      >
        🔥 {stats.streak} í röð
      </span>
    </div>
  );

  const answerCard = (
    <div ref={answerRef} className="rounded-xl border-2 border-warm-200 bg-white p-4 phone:p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 phone:mb-1.5">
        {/* The numbers in place, with ΔS° already in kJ/(mól·K): the scaffold, which stands
            before the answer (mobile-pass decision 109 (c)). The sum is the student's, and the
            field under it finishes the line. */}
        <p data-thermo-setup className="font-mono text-sm text-warm-800">
          ΔG° = ({printDecimal(problem.deltaH)}) − ({askedTemp})(
          {printDecimal(problem.deltaS / 1000)})
        </p>
        {chips}
      </div>

      {/* On a laptop the field and the three words share a row where the card has room for
          both, and stand one above the other in a narrow window. */}
      <div className={wide ? 'flex flex-wrap items-center gap-x-4 gap-y-2' : 'space-y-2'}>
        <div className={`flex items-center gap-2 ${wide ? 'flex-[999_1_10rem]' : ''}`}>
          <span aria-hidden="true" className="font-mono text-sm text-warm-800">
            =
          </span>
          <input
            ref={fieldRef}
            id="thermo-delta-g"
            aria-label={`ΔG° við ${askedTemp} K í kJ/mól`}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            enterKeyHint="done"
            value={typed}
            disabled={fieldLocked}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => {
              if (!isEnterPress(e)) return;
              e.preventDefault();
              checkRef.current?.click();
            }}
            className="w-full min-w-0 rounded-lg border-2 border-warm-300 px-3 py-2 focus:border-orange-500 focus:outline-none disabled:bg-warm-100"
            placeholder={`t.d. ${FIELD_EXAMPLE}`}
          />
          <span className="whitespace-nowrap text-sm text-warm-700">kJ/mól</span>
          {/* The decimal keypad has no minus key on an iPhone, and most ΔG° answers here
              are negative. Touch screens only; a desktop keyboard has one. */}
          <button
            type="button"
            onClick={() => setTyped(toggleSign(typed))}
            disabled={fieldLocked}
            aria-label="Skipta um formerki"
            className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-warm-300 bg-white font-mono text-lg text-warm-700 disabled:opacity-60 pointer-coarse:inline-flex"
          >
            ±
          </button>
        </div>

        {/* Columns as wide as their words: three equal ones break `Sjálfgengt` inside the
            word on a 360 px phone. */}
        <OptionList
          groupRef={radiosRef}
          label="Sjálfgengi"
          options={wide ? RADIO_OPTIONS_BESIDE : RADIO_OPTIONS}
          selected={pick === '' ? null : pick}
          onSelect={(id) => setPick(id as Spontaneity)}
          disabled={radiosLocked}
          className={`grid-cols-[auto_auto_auto] phone:gap-1.5 ${wide ? 'flex-[1_0_auto]' : ''}`}
          optionClassName="game-btn leading-tight phone:px-1 phone:text-[13px]"
        />
      </div>
    </div>
  );

  // On a laptop the umbreytingarhitastig stands under the problem, where the column has room,
  // and the graph alone beside it; on a phone it stays under the graph, below the answer.
  const graph = (
    <GraphCard problem={problem} temperature={temperature} showPoint={final} compact={wide}>
      {!wide && <CrossoverNote problem={problem} className="mt-2" />}
    </GraphCard>
  );

  return (
    <div ref={rootRef} className="mx-auto max-w-6xl">
      <SectionBar
        title={practice ? levelTitle(difficulty) : `Keppnishamur: ${LEVEL[difficulty].name}`}
        onBack={onBack}
        position={practice ? { current: run.index + 1, total: run.total } : undefined}
      />

      <div className="rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3">
        <PracticeFrame
          itemKey={item}
          answered={answered}
          retries={retries}
          retryFocus={() =>
            parts?.deltaG
              ? (radiosRef.current?.querySelector<HTMLElement>('[role="radio"]') ?? null)
              : fieldRef.current
          }
          prompt={
            <div className="space-y-3">
              <ProblemCard problem={problem}>
                {/* In a level the temperature is the student's to choose until the first check.
                    In Keppnishamur it is given, so there is no slider to show. */}
                {practice ? (
                  <TemperatureControl
                    temperature={temperature}
                    onChange={setTemperature}
                    disabled={gradedTemp !== null && !final}
                    note="Læst frá fyrsta svari þar til lausnin birtist."
                  />
                ) : (
                  <TemperatureControl temperature={temperature} />
                )}
              </ProblemCard>
              {wide && <CrossoverNote problem={problem} />}
            </div>
          }
          control={
            <div className="space-y-3">
              {wide && graph}
              {answerCard}
              {!answered && unreadable && (
                <EntryAlert
                  alertRef={alertRef}
                  reason="olaesilegt"
                  empty={UNREADABLE}
                  unreadable={UNREADABLE}
                />
              )}
            </div>
          }
          verdict={
            answered ? (
              <div className="space-y-3">
                <FeedbackPanel
                  key={`${item}-${practice ? run.attempts : 0}`}
                  feedback={{ isCorrect: isRight, explanation: reason() }}
                  config={{ showExplanation: true }}
                />
                {!practice && isRight && (
                  <p className="text-center text-xl font-bold text-yellow-700 phone:text-base">
                    +{points} stig
                  </p>
                )}
                {/* The two terms and their sum show ΔG° itself, so they wait for the answer;
                    in a level they then follow the slider. */}
                {final && (
                  <>
                    <TugOfWar
                      deltaH={problem.deltaH}
                      deltaS={problem.deltaS}
                      temperature={temperature}
                    />
                    {(practice || crossoverInRange(problem) !== null) && (
                      <VerdictDetail>
                        <CrossoverPlace problem={problem} temperature={temperature} />
                        {practice && <p>Dragðu sleðann til að sjá hvernig ΔG° breytist.</p>}
                      </VerdictDetail>
                    )}
                  </>
                )}
              </div>
            ) : null
          }
          actions={
            <PracticeActions
              run={
                practice
                  ? run
                  : { answered, canRetry: false, isLast: false, armKey: `${draws}:${answered}` }
              }
              onCheck={check}
              onRetry={retry}
              onNext={next}
              canCheck={typed.trim() !== '' && pick !== ''}
              checkRef={checkRef}
            />
          }
        />
      </div>

      {/* Read by scrolling: the thought for level 3, the graph where it has no room beside
          the answer, the worked solution once the answer is out, and the reference cards. */}
      <div className="mt-4 space-y-4 phone:mt-3 phone:space-y-3">
        <ThinkAbout problem={problem} />
        {!wide && graph}
        {final && <Solution problem={problem} temperature={askedTemp} />}
        <Reference problem={problem} />
      </div>
    </div>
  );
}
