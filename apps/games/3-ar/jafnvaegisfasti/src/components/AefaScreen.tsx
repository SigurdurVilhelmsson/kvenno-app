import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';

import {
  ActionButton,
  PracticeActions,
  ResultScreen,
  SectionBar,
  TaskStrip,
  Unbroken,
  usePracticeRun,
  useRunRecord,
  firstTries,
  joinRecords,
  leaveRecord,
  secondTries,
  type RunRecord,
  NEW_NUMBERS_NOTE,
  useVersions,
  versionAt,
} from '@shared/components';
import {
  activeProducts,
  activeReactants,
  applyCoupledSteps,
  equationOf,
  kcExpression,
  omittedFromK,
  R_GAS,
  sameEquation,
  type CoupledStep,
  type Direction,
} from '@shared/engine/equilibrium';
import { useKept } from '@shared/hooks';
import {
  focusTarget,
  formatDecimal,
  gradeScientific,
  isPhone,
  revealSpan,
  revealTop,
  useArmedAfter,
  useArmedSince,
  useCommitReveal,
  useIsPhone,
  useItemStart,
  useRevealTopOnDesktop,
  useScreenTop,
  type GradeOutcome,
  type InvalidReason,
} from '@shared/utils';

import { COUPLED_PROBLEMS } from '../data/coupled';
import {
  DIRECTION_PROBLEMS,
  DIRECTION_ROUNDS,
  EXPRESSION_PROBLEMS,
  KP_PROBLEMS,
  kpSlip,
  type KpSlip,
} from '../data/problems';
import {
  deltaNLine,
  given,
  kelvinLine,
  kpLine,
  quotientLine,
  routeLine,
  written,
  writtenEntry,
  writtenK,
} from '../engine/written';
import { CHIP, Detail, EntryAlert, OptionList, useRetryFocus, Verdict } from './practice';
import { ScientificInput } from './ScientificInput';

/**
 * Part 2 — four skills, in the order the book teaches them, as one counted
 * section (`docs/game-ux-standard.md`).
 *
 * 1. Write the expression. Graded by having the student pick which species are
 *    in it, not by typing it: the exponents come from the equation and the only
 *    decision a student actually makes is which terms belong at all.
 * 2. Predict the direction from Q against K.
 * 3. Convert Kc to Kp.
 * 4. Build an equation out of coupled ones, and carry K through with it.
 *
 * **One section, four tasks.** The bar counts the items of all four together
 * and the section ends in one result, `N af M rétt`. The chips under the bar
 * are the game's own way to open a task out of order; a task's last item goes
 * on to the next task without a result, and the last task left opens the
 * result.
 *
 * **Every item follows the practice loop**: Athuga, and after a wrong first try
 * a reason that does not give the answer, with "Reyna aftur" beside the way on.
 * A right second try counts; a second wrong one prints the answer.
 *
 * The fourth task has two steps, and the first is graded **structurally**: the
 * operations the student picks are applied for real and the result compared
 * with the target equation, rather than checked against a stored list of
 * correct choices. So a route nobody anticipated is still marked right if it
 * lands on the target, and the number in step two is the one their own
 * operations produced. The equation has to stand before the constant opens, so
 * a second wrong try sets the operations for the student, and the item then
 * does not count.
 *
 * The third uses two fields for mantissa and power of ten, for the reason
 * `@shared/utils` explains: Kp here runs from 10⁻⁵ to 10², a single box cannot
 * take that range, and splitting them separates "right digits, wrong power"
 * from "wrong digits". The exponent is signed, and the decimal keypad a phone
 * raises for it has no minus key on an iPhone, so `ScientificInput` carries a
 * sign button on touch screens. Naming the numeric input type in this comment
 * would fail `decimal-input.test.ts`, which scans source without telling a use
 * from a mention.
 *
 * **On a phone** (the vertical-scroll pass, design §4): after every check the
 * problem, the answer, the verdict and the action row are brought in together
 * where they fit, and focus moves to the verdict, never to a button, so a
 * second Enter or tap cannot skip it. The buttons a check brings in also ignore
 * a press within 400 ms of appearing. A new problem opens at its start with
 * focus on it. A desktop window keeps the scrolling the game's own helper did
 * (`utils/desktopReveal.ts`).
 */

interface Props {
  /** Called as the result screen opens, with the count over all four tasks. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

type Task = 'expression' | 'direction' | 'kp' | 'coupled';

const TASKS: { id: Task; label: string; count: number }[] = [
  { id: 'expression', label: 'Skrifa stæðuna', count: EXPRESSION_PROBLEMS.length },
  { id: 'direction', label: 'Spá fyrir um stefnu', count: DIRECTION_PROBLEMS.length },
  { id: 'kp', label: 'Kc yfir í Kp', count: KP_PROBLEMS.length },
  { id: 'coupled', label: 'Tengd jafnvægi', count: COUPLED_PROBLEMS.length },
];

/** Every item of the section, over the four tasks. */
export const AEFA_TOTAL = TASKS.reduce((sum, t) => sum + t.count, 0);

/** How many items stand before a task's first. */
function offsetOf(task: Task): number {
  let before = 0;
  for (const t of TASKS) {
    if (t.id === task) break;
    before += t.count;
  }
  return before;
}

interface TaskProps {
  /** Every other task has a result, so this one's last item opens the result. */
  closes: boolean;
  /** The item now open, from 0, for the bar. */
  onItem: (index: number) => void;
  onDone: (record: RunRecord) => void;
}

/**
 * Around a problem and its answer: on a phone held sideways, the problem beside
 * the answer. A plain block anywhere else, so a desktop window lays out as
 * before.
 */
const SIDE_BY_SIDE =
  'phone-land:grid phone-land:grid-cols-2 phone-land:items-start phone-land:gap-4';

const PROBLEM_CARD =
  'mb-4 rounded-xl border-2 border-warm-200 bg-warm-50 p-4 sm:p-5 phone:mb-3 phone:p-3';

/** A chip or toggle the student has switched on: the choice in orange, as on every screen. */
const CHOSEN = 'border-kvenno-orange bg-orange-50 font-semibold text-warm-900';
const NOT_CHOSEN = 'border-warm-300 bg-white text-warm-700';

/** Right answers in the tasks finished so far. */
const correctIn = (results: Partial<Record<Task, RunRecord>>) =>
  TASKS.reduce((sum, t) => {
    const record = results[t.id];
    return record ? sum + firstTries(record) + secondTries(record) : sum;
  }, 0);

export function AefaScreen({ onComplete, onBack }: Props) {
  const [task, setTask] = useKept<Task>('AefaScreen.task', 'expression');
  const [item, setItem] = useKept('AefaScreen.item', 0);
  const [results, setResults] = useKept<Partial<Record<Task, RunRecord>>>('AefaScreen.results', {});
  const [finished, setFinished] = useKept('AefaScreen.finished', false);
  // "Æfa aftur" starts every task from its first item.
  const [round, setRound] = useKept('AefaScreen.round', 0);
  const tabsRef = useRef<HTMLDivElement>(null);
  const shownTask = useRef(task);
  // The number strip exists only on a phone.
  const phone = useIsPhone();

  // Finishing a task switches to the next one from the foot of the card; on a
  // phone the chips that say which task is now open are a screen above. They
  // are brought back with the new task's first problem, down to its Athuga
  // where that fits; on a small phone a tall first problem is shown from its
  // own top instead, so Athuga is on screen and the chips are a short scroll
  // up. The button pressed to finish is gone, so focus goes to the new task's
  // first problem; a chip the student chose keeps its focus.
  useLayoutEffect(() => {
    if (shownTask.current === task) return;
    shownTask.current = task;
    const start = document.querySelector<HTMLElement>('main [data-item-start]');
    const actions = document.querySelector('main [data-practice-actions]');
    if (actions) revealSpan(actions, [tabsRef.current, start]);
    else revealTop(tabsRef.current);
    const active = document.activeElement;
    if (!active || active === document.body || !active.isConnected) focusTarget(start);
  }, [task]);
  // A desktop window keeps what the game's own helper did there.
  useRevealTopOnDesktop(tabsRef, task);
  // The result opens at its top, with focus on its heading.
  useScreenTop(finished ? 'done' : `play-${round}`, { anyWidth: true });

  const open = (which: Task) => {
    if (which === task) return;
    setTask(which);
    setItem(0);
  };

  const finish = (which: Task, record: RunRecord) => {
    const next = { ...results, [which]: record };
    setResults(next);
    const remaining = TASKS.find((t) => next[t.id] === undefined);
    if (remaining) {
      setTask(remaining.id);
      setItem(0);
      return;
    }
    leaveRecord(joinRecords(TASKS.map((t) => next[t.id]!)));
    onComplete(correctIn(next), AEFA_TOTAL);
    setFinished(true);
  };

  const again = () => {
    setResults({});
    setTask('expression');
    setItem(0);
    setFinished(false);
    setRound((n) => n + 1);
  };

  if (finished) {
    return (
      <ResultScreen
        title="2. Kc, Kp og hvarfstuðullinn Q"
        correct={correctIn(results)}
        total={AEFA_TOTAL}
        onMenu={onBack}
        onAgain={again}
        repeats={false}
      >
        <p className="mt-4 text-sm text-warm-700">{NEW_NUMBERS_NOTE}</p>
      </ResultScreen>
    );
  }

  const taskProps = (which: Task): TaskProps => ({
    closes: TASKS.every((t) => t.id === which || results[t.id] !== undefined),
    onItem: setItem,
    onDone: (record) => finish(which, record),
  });

  return (
    <div className="mx-auto max-w-3xl">
      <SectionBar
        title="2. Kc, Kp og hvarfstuðullinn Q"
        onBack={onBack}
        position={{ current: offsetOf(task) + item + 1, total: AEFA_TOTAL }}
      />
      <div className="rounded-lg bg-white p-4 shadow-md sm:p-6 md:p-8 phone:p-3">
        {/* The four tasks. On a phone the chips are a number strip, as part 1's
            steps are: the open task keeps its label and the others show their
            number, their label kept for a screen reader (the number is hidden
            from it, so each chip's name is its label). Four labels wrap to
            three rows on a phone and push every problem a sixth of the screen
            down. */}
        <div ref={tabsRef} className="mb-6 flex flex-wrap gap-2 phone:mb-2 phone:gap-1.5">
          {TASKS.map((t, i) => {
            const isOpen = task === t.id;
            return (
              <button
                key={t.id}
                type="button"
                aria-current={isOpen ? 'step' : undefined}
                onClick={() => open(t.id)}
                className={`rounded-full border px-3 py-1.5 text-sm transition-colors pointer-coarse:min-h-11 pointer-coarse:min-w-11 sm:px-4 phone:px-2.5 ${
                  isOpen ? CHIP.open : `${CHIP.other} hover:bg-warm-100`
                }`}
              >
                {phone ? (
                  <>
                    <span aria-hidden="true">
                      {i + 1}
                      {isOpen && '. '}
                    </span>
                    <span className={isOpen ? undefined : 'sr-only'}>{t.label}</span>
                  </>
                ) : (
                  t.label
                )}
                {results[t.id] !== undefined && <span className="ml-1.5 phone:ml-1">✓</span>}
              </button>
            );
          })}
        </div>

        {task === 'expression' && <ExpressionTask key={round} {...taskProps('expression')} />}
        {task === 'direction' && <DirectionTask key={round} {...taskProps('direction')} />}
        {task === 'kp' && <KpTask key={round} {...taskProps('kp')} />}
        {task === 'coupled' && <CoupledTask key={round} {...taskProps('coupled')} />}
      </div>
    </div>
  );
}

const EXPRESSION_QUESTION = 'Veldu öll efnin sem eiga heima í jafnvægisstæðunni.';

/** What the letter after a formula says. Shown where the item has more than gases in it. */
const PHASE_KEY = '(g) gas · (aq) uppleyst í vatni · (s) fast efni · (l) hreinn vökvi';

/** What a wrong first choice is told: which way it is wrong, and the rule, not the answer. */
const EXPRESSION_WRONG = {
  missing: 'Það vantar efni í stæðuna. Öll gös og leyst efni eiga heima í henni.',
  extra:
    'Ekki eiga öll efnin sem þú valdir heima í stæðunni. Föst efni og hreinir vökvar eru ekki í henni.',
  both: 'Sumt vantar og sumt sem þú valdir á ekki heima í stæðunni. Gös og leyst efni eru í henni, föst efni og hreinir vökvar ekki.',
};

/** Pick the species that belong in K. The exponents follow from the equation. */
function ExpressionTask({ closes, onItem, onDone }: TaskProps) {
  const run = usePracticeRun(EXPRESSION_PROBLEMS.length, { counted: false });
  const [picked, setPicked] = useKept<string[]>('ExpressionTask.picked', []);
  const [checks, setChecks] = useKept('ExpressionTask.checks', 0);
  const [retries, setRetries] = useKept('ExpressionTask.retries', 0);
  const problemRef = useRef<HTMLDivElement>(null);
  const choiceRef = useRef<HTMLDivElement>(null);
  const afterRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const rootRef = useItemStart<HTMLDivElement>(run.index);
  useCommitReveal(checks, () => ({
    bottom: nextRef.current,
    tops: [problemRef.current, choiceRef.current, feedbackRef.current],
    focus: feedbackRef.current,
    desktop: afterRef.current,
  }));
  useRetryFocus(retries, () => ({
    bottom: checkRef.current,
    tops: [problemRef.current, choiceRef.current],
    focus: choiceRef.current,
  }));

  const problem = EXPRESSION_PROBLEMS[run.index];
  const species = useMemo(
    () => [...problem.reaction.reactants, ...problem.reaction.products],
    [problem]
  );
  const inK = useMemo(
    () => [...activeReactants(problem.reaction), ...activeProducts(problem.reaction)],
    [problem]
  );
  const key = (s: (typeof species)[number]) => `${s.formula}-${s.phase}`;
  const correct = inK.map(key);
  const missing = correct.some((c) => !picked.includes(c));
  const extra = picked.some((p) => !correct.includes(p));
  const omitted = omittedFromK(problem.reaction);

  const check = () => {
    if (run.answered) return;
    run.check(!missing && !extra);
    setChecks((n) => n + 1);
  };

  // The picks stay, so the student changes the one that was wrong.
  const retry = () => {
    run.retry();
    setRetries((n) => n + 1);
  };

  const next = () => {
    if (run.isLast) {
      onDone(run.record);
      return;
    }
    run.next();
    onItem(run.index + 1);
    setPicked([]);
  };

  const revealed = run.answered && (run.isRight || run.showAnswer);
  const reason = run.isRight
    ? problem.point
    : run.showAnswer
      ? `Rétt svar: ${inK.map((s) => `${s.formula} (${s.phase})`).join(', ')}. ${problem.point}`
      : missing && extra
        ? EXPRESSION_WRONG.both
        : missing
          ? EXPRESSION_WRONG.missing
          : EXPRESSION_WRONG.extra;

  return (
    <div ref={rootRef}>
      <div className={SIDE_BY_SIDE}>
        <div ref={problemRef} data-item-start className={PROBLEM_CARD}>
          <p className="mb-2 font-mono text-lg text-warm-800 phone:mb-1">
            {equationOf(problem.reaction)}
          </p>
          <p className="text-sm text-warm-700">{EXPRESSION_QUESTION}</p>
          <p className="mt-1 text-xs text-warm-600">{PHASE_KEY}</p>
        </div>

        <div>
          <div
            ref={choiceRef}
            role="group"
            tabIndex={-1}
            aria-label={EXPRESSION_QUESTION}
            className="mb-4 flex flex-wrap gap-2 outline-none phone:mb-3"
          >
            {species.map((s) => {
              const k = key(s);
              const on = picked.includes(k);
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={on}
                  disabled={run.answered}
                  onClick={() => setPicked(on ? picked.filter((p) => p !== k) : [...picked, k])}
                  className={`rounded-lg border-2 px-4 py-2 font-mono transition-colors disabled:cursor-not-allowed ${
                    on ? CHOSEN : `${NOT_CHOSEN} hover:border-warm-400`
                  }`}
                >
                  {s.formula}
                  <span className="ml-1 text-xs">({s.phase})</span>
                </button>
              );
            })}
          </div>

          <div ref={afterRef}>
            {run.answered && (
              <Verdict
                groupRef={feedbackRef}
                right={run.isRight}
                reason={reason}
                className="mb-4 phone:mb-3"
              >
                {revealed && (
                  <Detail>
                    <p className="font-mono">{kcExpression(problem.reaction)}</p>
                    {omitted.length > 0 && (
                      <p className="mt-1">
                        Ekki í stæðunni:{' '}
                        {omitted
                          .map(
                            (s) =>
                              `${s.formula} (${s.phase === 's' ? 'fast efni' : 'hreinn vökvi'})`
                          )
                          .join(', ')}
                        .
                      </p>
                    )}
                  </Detail>
                )}
              </Verdict>
            )}
            <PracticeActions
              run={{ ...run, isLast: run.isLast && closes }}
              onCheck={check}
              onRetry={retry}
              onNext={next}
              canCheck={picked.length > 0}
              checkRef={checkRef}
              nextRef={nextRef}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

const DIRECTION_LABEL: Record<Direction, string> = {
  afram: 'Áfram (til hægri)',
  afturabak: 'Afturábak (til vinstri)',
  jafnvaegi: 'Blandan er þegar í jafnvægi',
};

const DIRECTION_QUESTION = 'Í hvaða átt gengur hvarfið?';

/** What the choice would need to be true, without saying which way it is. */
const DIRECTION_WRONG: Record<Direction, string> = {
  afram: 'Þú valdir áfram. Þá þyrfti Q að vera minna en K.',
  afturabak: 'Þú valdir afturábak. Þá þyrfti Q að vera stærra en K.',
  jafnvaegi: 'Þú valdir jafnvægi. Þá þyrfti Q að vera jafnt K.',
};

/** How Q stands to K when the reaction runs this way. */
const DIRECTION_SIGN: Record<Direction, string> = { afram: '<', afturabak: '>', jafnvaegi: '=' };

const DIRECTIONS: Direction[] = ['afram', 'afturabak', 'jafnvaegi'];

function DirectionTask({ closes, onItem, onDone }: TaskProps) {
  const run = usePracticeRun(DIRECTION_PROBLEMS.length, { counted: false });
  const [choice, setChoice] = useKept<Direction | null>('DirectionTask.choice', null);
  const [checks, setChecks] = useKept('DirectionTask.checks', 0);
  const [retries, setRetries] = useKept('DirectionTask.retries', 0);
  const problemRef = useRef<HTMLDivElement>(null);
  const choiceRef = useRef<HTMLDivElement>(null);
  const afterRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const rootRef = useItemStart<HTMLDivElement>(run.index);
  useCommitReveal(checks, () => ({
    bottom: nextRef.current,
    tops: [problemRef.current, choiceRef.current, feedbackRef.current],
    focus: feedbackRef.current,
    desktop: afterRef.current,
  }));
  useRetryFocus(retries, () => ({
    bottom: checkRef.current,
    tops: [problemRef.current, choiceRef.current],
    focus: choiceRef.current,
  }));

  const { round } = useVersions('stefna', run.answered, run.repeating);
  const problem = versionAt(DIRECTION_ROUNDS, round)[run.index];

  const check = () => {
    if (run.answered || choice === null) return;
    run.check(choice === problem.direction);
    setChecks((n) => n + 1);
  };

  const retry = () => {
    run.retry();
    setChoice(null);
    setRetries((n) => n + 1);
  };

  const next = () => {
    if (run.isLast) {
      onDone(run.record);
      return;
    }
    run.next();
    onItem(run.index + 1);
    setChoice(null);
  };

  const revealed = run.answered && (run.isRight || run.showAnswer);
  const reason = run.isRight
    ? problem.context
    : run.showAnswer
      ? `Rétt svar: ${DIRECTION_LABEL[problem.direction]}. ${problem.context}`
      : `${choice ? DIRECTION_WRONG[choice] : ''} Reiknaðu Q úr styrkjunum og berðu það saman við K.`;

  return (
    <div ref={rootRef}>
      <div className={SIDE_BY_SIDE}>
        <div ref={problemRef} data-item-start className={PROBLEM_CARD}>
          <p className="mb-2 font-mono text-warm-800 phone:mb-1">{equationOf(problem.reaction)}</p>
          <p className="mb-3 font-mono text-sm text-warm-700 phone:mb-2">
            <Unbroken
              text={`{K = ${writtenK(problem.k)}} {við ${problem.reaction.constant!.temperatureC} °C}`}
            />
          </p>
          <dl className="grid grid-cols-1 gap-x-4 gap-y-1 font-mono text-sm text-warm-700 min-[360px]:grid-cols-2 sm:gap-x-6">
            {Object.entries(problem.amounts).map(([formula, value]) => (
              <div key={formula} className="flex justify-between gap-2">
                <dt>[{formula}]</dt>
                <dd className="whitespace-nowrap">{given(value)} M</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-sm text-warm-600 phone:mt-2">{DIRECTION_QUESTION}</p>
        </div>

        <div>
          <OptionList
            listRef={choiceRef}
            label={DIRECTION_QUESTION}
            options={DIRECTIONS.map((id) => ({ id, label: DIRECTION_LABEL[id] }))}
            value={choice}
            onChange={setChoice}
            disabled={run.answered}
            className="mb-4 phone:mb-3"
          />

          <div ref={afterRef}>
            {run.answered && (
              <Verdict
                groupRef={feedbackRef}
                right={run.isRight}
                reason={reason}
                className="mb-4 phone:mb-3"
              >
                {revealed && (
                  <Detail>
                    <div className="space-y-1 font-mono">
                      <p>{kcExpression(problem.reaction).replace('Kc', 'Q')}</p>
                      <p>
                        <Unbroken
                          text={quotientLine(problem.reaction, problem.amounts, problem.q)}
                        />
                      </p>
                      <p>
                        {written(problem.q, 3)} {DIRECTION_SIGN[problem.direction]}{' '}
                        {writtenK(problem.k)}, svo Q {DIRECTION_SIGN[problem.direction]} K
                      </p>
                    </div>
                  </Detail>
                )}
              </Verdict>
            )}
            <PracticeActions
              run={{ ...run, isLast: run.isLast && closes }}
              onCheck={check}
              onRetry={retry}
              onNext={next}
              canCheck={choice !== null}
              checkRef={checkRef}
              nextRef={nextRef}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

type WrongOutcome = Exclude<GradeOutcome, 'rett' | 'ogilt'>;

const KP_WRONG: Record<WrongOutcome, string> = {
  veldisvisir:
    'Tölustafirnir stemma en veldisvísirinn ekki. Athugaðu formerkið á honum og hvar komman stendur.',
  tolustafir: 'Veldisvísirinn stemmir en talan ekki. Reiknaðu (R·T) aftur.',
  baedi: 'Hvorki talan né veldisvísirinn stemmir. Byrjaðu á Δn og settu svo (R·T) í það veldi.',
};

// A slip that can be read off the value outranks the generic message for its outcome.
const KP_SLIP: Record<KpSlip, string> = {
  formerki:
    'Þetta fæst með öfugu formerki á Δn. Δn er mól af gasi í myndefnum mínus mól af gasi í hvarfefnum.',
  celsius:
    'Þetta fæst ef hitastigið er haft í °C. Í R·T á hitastigið að vera í kelvin: T = t + 273,15.',
};

const KP_EMPTY = 'Fylltu í báða reitina: tölu og veldisvísi, t.d. 2,8 og −3.';

function KpTask({ closes, onItem, onDone }: TaskProps) {
  const run = usePracticeRun(KP_PROBLEMS.length, { counted: false });
  const [mantissa, setMantissa] = useKept('KpTask.mantissa', '');
  const [exponent, setExponent] = useKept('KpTask.exponent', '');
  const [outcome, setOutcome] = useKept<WrongOutcome | null>('KpTask.outcome', null);
  const [slip, setSlip] = useKept<KpSlip | null>('KpTask.slip', null);
  // An empty or unreadable check is not a try: the fields stay open and the
  // message asks for what is missing.
  const [invalid, setInvalid] = useKept<InvalidReason | null>('KpTask.invalid', null);
  // Counts every check, so a repeated empty check still brings its message
  // into view.
  const [checks, setChecks] = useKept('KpTask.checks', 0);
  const [retries, setRetries] = useKept('KpTask.retries', 0);
  const problemRef = useRef<HTMLDivElement>(null);
  const answerRef = useRef<HTMLDivElement>(null);
  const afterRef = useRef<HTMLDivElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const problem = KP_PROBLEMS[run.index];

  const rootRef = useItemStart<HTMLDivElement>(run.index);
  // An empty check brings its message in under the fields and leaves focus in
  // them, so the student can do what it asks; a graded one moves focus to the
  // verdict.
  useCommitReveal(checks, () =>
    run.answered
      ? {
          bottom: nextRef.current,
          tops: [problemRef.current, answerRef.current, feedbackRef.current],
          focus: feedbackRef.current,
          desktop: afterRef.current,
        }
      : {
          bottom: checkRef.current,
          tops: [answerRef.current, alertRef.current],
          focus: null,
          desktop: afterRef.current,
        }
  );
  useRetryFocus(retries, () => ({
    bottom: checkRef.current,
    tops: [problemRef.current, answerRef.current],
    focus: answerRef.current?.querySelector('input') ?? null,
  }));

  const check = () => {
    if (run.answered) return;
    const result = gradeScientific({ mantissa, exponent }, problem.kp);
    setChecks((n) => n + 1);
    if (result.outcome === 'ogilt') {
      setInvalid(result.reason ?? 'tomt');
      return;
    }
    setInvalid(null);
    setOutcome(result.outcome === 'rett' ? null : result.outcome);
    setSlip(result.outcome === 'rett' ? null : kpSlip(problem, result.value));
    run.check(result.outcome === 'rett');
  };

  // What was typed stays, so the student corrects it. Focus returns to the
  // fields with that entry in them, so Enter is dropped for 400 ms after
  // "Reyna aftur", as a press on the button is: quick presses of the key must
  // not check the same entry again and spend the second try.
  const afterRetry = useArmedSince(400);
  const retry = () => {
    afterRetry.mark();
    run.retry();
    setRetries((n) => n + 1);
  };

  const next = () => {
    if (run.isLast) {
      onDone(run.record);
      return;
    }
    run.next();
    onItem(run.index + 1);
    setMantissa('');
    setExponent('');
    setOutcome(null);
    setSlip(null);
    setInvalid(null);
  };

  const revealed = run.answered && (run.isRight || run.showAnswer);
  const reason = run.isRight
    ? ''
    : run.showAnswer
      ? `${slip ? `${KP_SLIP[slip]} ` : ''}Rétt svar: Kp = ${writtenEntry(problem.kp, 3)}.`
      : slip
        ? KP_SLIP[slip]
        : outcome
          ? KP_WRONG[outcome]
          : '';

  return (
    <div ref={rootRef}>
      <div className={SIDE_BY_SIDE}>
        <div ref={problemRef} data-item-start className={PROBLEM_CARD}>
          <p className="mb-2 font-mono text-warm-800 phone:mb-1">{equationOf(problem.reaction)}</p>
          <p className="font-mono text-sm text-warm-700">
            <Unbroken text={`{Kc = ${writtenK(problem.kc)}} {við ${problem.temperatureC} °C}`} />
          </p>
          <p className="mt-3 text-sm text-warm-600 phone:mt-2">
            Hvert er Kp? Notaðu Kp = Kc · (R·T)
            <sup className="pointer-coarse:text-[12px]">Δn</sup> með R = {formatDecimal(R_GAS)} og
            hitastigið í kelvin.
          </p>
        </div>

        <div>
          <div ref={answerRef} className="mb-4 phone:mb-3">
            <p
              aria-hidden="true"
              className="mb-2 block text-sm font-semibold text-warm-700 phone:mb-1"
            >
              Kp
            </p>
            <ScientificInput
              label="Kp"
              mantissa={mantissa}
              exponent={exponent}
              onMantissaChange={setMantissa}
              onExponentChange={setExponent}
              mantissaPlaceholder="2,8"
              exponentPlaceholder="−3"
              disabled={run.answered}
              onSubmit={afterRetry.guard(check)}
            />
            <p className="mt-2 text-xs text-warm-500 phone:mt-1">
              Dæmi: <Unbroken text="{2,8 × 10⁻³}" /> er skrifað sem 2,8 og −3.
            </p>
          </div>

          <div ref={afterRef}>
            {!run.answered && invalid && (
              <EntryAlert alertRef={alertRef} reason={invalid} empty={KP_EMPTY} />
            )}
            {run.answered && (
              <Verdict
                groupRef={feedbackRef}
                right={run.isRight}
                reason={reason}
                className="mb-4 phone:mb-3"
              >
                {revealed && (
                  <Detail>
                    <div className="space-y-1 font-mono">
                      <p>{deltaNLine(problem.reaction)}</p>
                      <p>{kelvinLine(problem.temperatureC)}</p>
                      <p>
                        <Unbroken
                          text={kpLine(problem.reaction, problem.kc, problem.temperatureC)}
                        />
                      </p>
                    </div>
                    {problem.deltaN === 0 && (
                      <p className="mt-1">Δn er núll, svo (R·T)⁰ = 1 og Kp er sama talan og Kc.</p>
                    )}
                  </Detail>
                )}
              </Verdict>
            )}
            <PracticeActions
              run={{ ...run, isLast: run.isLast && closes }}
              onCheck={check}
              onRetry={retry}
              onNext={next}
              checkRef={checkRef}
              nextRef={nextRef}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/** The factors the screen offers, as the power K goes to. */
const POWER_NAME: Record<number, string> = { 2: 'annað', 3: 'þriðja' };

interface Choice {
  reversed: boolean;
  factor: number;
}

/** Where the equation stands: being set, checked and wrong, right, or set by the game. */
type Shape = 'open' | 'wrong' | 'right' | 'shown';

const SHAPE_WRONG =
  'Þessi jafna er ekki markjafnan enn. Berðu saman hlið fyrir hlið: hvaða efni eiga að standa vinstra megin og með hvaða stuðlum?';

/** With two equations to add, a species the target does not have must cancel. */
const SHAPE_WRONG_CANCEL =
  ' Efni sem er ekki í markjöfnunni þarf að standa beggja vegna með sama stuðli, svo það styttist út.';

const CONSTANT_WRONG: Record<WrongOutcome, string> = {
  veldisvisir:
    'Tölustafirnir stemma en veldisvísirinn ekki. Athugaðu formerkið á honum og hvar komman stendur.',
  tolustafir: 'Veldisvísirinn stemmir en talan ekki. Farðu yfir aðgerðirnar eina í einu.',
  baedi: 'Hvorki talan né veldisvísirinn stemmir enn. Farðu yfir aðgerðirnar eina í einu.',
};

const CONSTANT_EMPTY =
  'Fylltu í báða reitina: tölu og veldisvísi. Tala eins og 5,0 er skrifuð sem 5,0 og 0.';

/**
 * The operations chosen for one given, as one line, for a phone once they are
 * locked (design P10): the button row it replaces takes two rows there. The
 * words are the buttons' own.
 */
function chosenOperations(choice: Choice): string | null {
  const parts = [
    choice.reversed ? 'Snúa við' : null,
    choice.factor > 1 ? `Margfalda með ${choice.factor}` : null,
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : null;
}

/**
 * Build the target equation out of the given ones, then carry K through.
 *
 * **Step one is graded by doing it, not by comparison with a stored answer.**
 * The chosen operations are applied through the same engine the data uses, and
 * the equation that comes out is compared with the target. That is what lets
 * the feedback say which side is wrong rather than only that something is.
 *
 * **Two steps, each checked with Athuga.** The equation has to stand before
 * the constant opens, so a wrong equation has "Reyna aftur" and no way on. A
 * second wrong one sets the operations the data found, so the student still
 * works out K (mobile-pass decision 95, which used a link for this). The
 * constant is the item's last step and takes the practice loop's row. The item
 * counts when the student's own equation was right and the constant was right
 * before it was printed.
 *
 * **On a portrait phone the target and the equation being built stay pinned
 * together** under the header while the student works on the givens below
 * (`TaskStrip`, design P7): the comparison is the task, and unpinned the two
 * are never on screen at once. On any phone the built equation sits directly
 * under the target; on a desktop window it keeps its place under the givens.
 * Once the equation is right the strip unpins — the constant is typed, and
 * nothing is pinned over a keyboard — and on a phone each given's buttons fold
 * into one line naming what was chosen.
 */
function CoupledTask({ closes, onItem, onDone }: TaskProps) {
  const [index, setIndex] = useKept('CoupledTask.index', 0);
  const [choices, setChoices] = useKept<Choice[]>('CoupledTask.choices', []);
  const [shape, setShape] = useKept<Shape>('CoupledTask.shape', 'open');
  const [shapeTries, setShapeTries] = useKept('CoupledTask.shapeTries', 0);
  const [mantissa, setMantissa] = useKept('CoupledTask.mantissa', '');
  const [exponent, setExponent] = useKept('CoupledTask.exponent', '');
  // The verdict on the constant that is on screen, and how often it was tried.
  const [constant, setConstant] = useKept<GradeOutcome | null>('CoupledTask.constant', null);
  const [constantTries, setConstantTries] = useKept('CoupledTask.constantTries', 0);
  const [invalid, setInvalid] = useKept<InvalidReason | null>('CoupledTask.invalid', null);
  const notes = useRunRecord(COUPLED_PROBLEMS.length, { counted: false });
  // Counts every check, so feedback is brought into view on a repeat check
  // with the same outcome as well as on a new one.
  const [checks, setChecks] = useKept('CoupledTask.checks', 0);
  const [retries, setRetries] = useKept('CoupledTask.retries', 0);
  const phone = useIsPhone();
  const targetRef = useRef<HTMLDivElement>(null);
  const givensRef = useRef<HTMLDivElement>(null);
  const afterRef = useRef<HTMLDivElement>(null);
  const shapeRef = useRef<HTMLDivElement>(null);
  const shapeActionsRef = useRef<HTMLDivElement>(null);
  const inputRowRef = useRef<HTMLDivElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const constantRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const building = shape === 'open' || shape === 'wrong';
  const constantRight = constant === 'rett';
  const printed = constant !== null && !constantRight && constantTries >= 2;
  const last = index + 1 >= COUPLED_PROBLEMS.length;

  const rootRef = useItemStart<HTMLDivElement>(index);
  useCommitReveal(checks, () => {
    const desktop = afterRef.current;
    if (shape === 'wrong') {
      // The equation is not the target yet: its verdict, with "Reyna aftur".
      return {
        bottom: shapeActionsRef.current,
        tops: [givensRef.current, shapeRef.current],
        focus: shapeRef.current,
        desktop,
      };
    }
    if (constant !== null) {
      return {
        bottom: nextRef.current,
        tops: [inputRowRef.current, constantRef.current],
        focus: constantRef.current,
        desktop,
      };
    }
    if (invalid) {
      return {
        bottom: checkRef.current,
        tops: [inputRowRef.current, alertRef.current],
        focus: null,
        desktop,
      };
    }
    // The equation stands and the constant is next. When the student's own
    // equation matched, a phone goes straight to the number field, with the
    // givens' constants above it (design P10); a desktop window goes to the
    // verdict, so no field lights up with a focus ring. When the game set the
    // operations, focus goes to the verdict that says so, at every width.
    const field = inputRowRef.current?.querySelector('input') ?? null;
    return {
      bottom: checkRef.current,
      tops: [targetRef.current, givensRef.current, shapeRef.current],
      focus: shape === 'right' && isPhone() && field ? field : shapeRef.current,
      desktop,
    };
  });
  useRetryFocus(retries, () =>
    building
      ? {
          bottom: shapeActionsRef.current,
          tops: [givensRef.current],
          focus: givensRef.current?.querySelector('button') ?? null,
        }
      : {
          bottom: checkRef.current,
          tops: [shapeRef.current, inputRowRef.current],
          focus: inputRowRef.current?.querySelector('input') ?? null,
        }
  );
  // A double tap on the equation's Athuga must not press what it brings in
  // under the finger: "Reyna aftur", or the constant's own Athuga. Nor one on
  // Næsta the next equation's Athuga, which would check it untouched.
  const armed = useArmedAfter(400, `${index}:${shape}:${checks}`);
  // Nor may a double tap on "Reyna aftur" press the Athuga that comes back in
  // its place: the operations are kept, so it would spend the second try.
  const afterRetry = useArmedSince(400);

  const problem = COUPLED_PROBLEMS[index];
  const answer = problem.result.constant!.value;

  const current = useMemo(
    () => problem.givens.map((_, i) => choices[i] ?? { reversed: false, factor: 1 }),
    [problem, choices]
  );

  const composed = useMemo(() => {
    const steps: CoupledStep[] = problem.givens.map((reaction, i) => ({
      reaction,
      reversed: current[i].reversed,
      factor: current[i].factor,
    }));
    return applyCoupledSteps(steps, 'tilraun', 'tilraun');
  }, [problem, current]);

  const set = (i: number, patch: Partial<Choice>) => {
    const next = problem.givens.map((_, j) => ({ ...current[j] }));
    next[i] = { ...next[i], ...patch };
    setChoices(next);
  };

  const checkOperations = () => {
    if (shape !== 'open') return;
    const tries = shapeTries + 1;
    setShapeTries(tries);
    if (sameEquation(composed, problem.target)) setShape('right');
    else if (tries >= 2) {
      // The second wrong try: the operations the data found, and on to K.
      setChoices(problem.route.map(({ reversed, factor }) => ({ reversed, factor })));
      setShape('shown');
    } else setShape('wrong');
    if (!sameEquation(composed, problem.target)) notes.note(index, { right: false });
    setChecks((n) => n + 1);
  };

  // The operations stay as they were set, so the student changes one.
  const retryOperations = () => {
    afterRetry.mark();
    setShape('open');
    setRetries((n) => n + 1);
  };

  const checkConstant = () => {
    if (building || constant !== null) return;
    const graded = gradeScientific({ mantissa, exponent }, answer, 0.03);
    setChecks((n) => n + 1);
    if (graded.outcome === 'ogilt') {
      setInvalid(graded.reason ?? 'tomt');
      return;
    }
    setInvalid(null);
    setConstant(graded.outcome);
    setConstantTries((n) => n + 1);
    notes.note(index, {
      right: graded.outcome === 'rett' && shape === 'right',
      tried: notes.record.items[index] !== undefined,
    });
  };

  // The entry stays and focus returns to it, so Enter is dropped for 400 ms
  // here too.
  const retryConstant = () => {
    afterRetry.mark();
    setConstant(null);
    setRetries((n) => n + 1);
  };

  const next = () => {
    if (last) {
      onDone(notes.record);
      return;
    }
    setIndex(index + 1);
    onItem(index + 1);
    setChoices([]);
    setShape('open');
    setShapeTries(0);
    setMantissa('');
    setExponent('');
    setConstant(null);
    setConstantTries(0);
    setInvalid(null);
  };

  const folded = phone && !building;

  // What carrying K through means for the operations now set, a sentence for each.
  const factors = [...new Set(current.map((c) => c.factor).filter((n) => n > 1))];
  const rules = [
    current.some((c) => c.reversed) && 'Fyrir jöfnu sem var snúið við notarðu 1/K.',
    ...factors.map(
      (n) => `Fyrir jöfnu sem var margfölduð með ${n} fer K í ${POWER_NAME[n]} veldi.`
    ),
    problem.givens.length > 1 && 'Jöfnurnar voru lagðar saman, svo tölurnar margfaldast.',
  ]
    .filter(Boolean)
    .join(' ');

  // The equation being built. On a phone it sits under the target, pinned with
  // it; on a desktop window it keeps its place under the givens, in the DOM as
  // well as on screen, so the reading order there is what it was. It holds
  // nothing focusable, so neither place changes the tab order.
  const composedBox: ReactNode = (
    <div className="mb-4 rounded-xl border-2 border-dashed border-warm-300 p-4 phone:mb-2 phone:px-3 phone:py-1.5">
      <p className="mb-1 text-xs font-semibold text-warm-600 phone:mb-0">
        {problem.givens.length > 1 ? 'Summa jafnanna' : 'Jafnan eins og hún er núna'}
      </p>
      <p className="font-mono text-warm-800">{equationOf(composed)}</p>
    </div>
  );

  const strip: ReactNode = (
    <>
      {/* On a phone the heading and the temperature share a line above the
          equation (the equation takes `order` last; nothing here is
          focusable), so the pinned strip stays inside its height budget. */}
      <div
        ref={targetRef}
        data-item-start
        className="mb-4 rounded-xl border-2 border-warm-300 bg-warm-50 p-5 phone:mb-1.5 phone:flex phone:flex-wrap phone:items-baseline phone:gap-x-2 phone:px-3 phone:py-1.5"
      >
        <p className="mb-1 text-sm font-semibold text-warm-800 phone:mb-0 phone:text-xs">
          Markjafnan: finndu K fyrir hana
        </p>
        <p className="font-mono text-lg text-warm-900 phone:order-last phone:w-full phone:text-base">
          {equationOf(problem.target)}
        </p>
        <p className="mt-1 text-sm text-warm-600 phone:mt-0 phone:text-xs">
          við {problem.result.constant!.temperatureC} °C
        </p>
      </div>
      {phone && composedBox}
    </>
  );

  return (
    <div ref={rootRef}>
      {/* A column, so the pinned strip stays stuck until the student reaches
          the check below the givens. Its children carry only bottom margins,
          so it lays them out exactly as the page flow did. */}
      <div className="flex flex-col">
        {building ? <TaskStrip>{strip}</TaskStrip> : strip}

        <div ref={givensRef}>
          {building && (
            <p className="mb-2 text-sm text-warm-700">
              {problem.givens.length > 1
                ? 'Breyttu jöfnunum svo summa þeirra verði markjafnan.'
                : 'Breyttu þessari jöfnu í markjöfnuna.'}
            </p>
          )}
          {problem.givens.map((start, i) => {
            const summary = chosenOperations(current[i]);
            return (
              <div
                key={start.id}
                className="mb-3 rounded-xl border-2 border-warm-200 bg-warm-50 p-3 sm:p-4 phone:mb-2 phone:py-2"
              >
                <p className="font-mono text-sm text-warm-800">{equationOf(start)}</p>
                <p className={`font-mono text-sm text-warm-700 ${folded ? '' : 'mb-3 phone:mb-2'}`}>
                  <Unbroken
                    text={`{K = ${writtenK(start.constant!.value)}} {við ${start.constant!.temperatureC} °C}`}
                  />
                </p>
                {folded ? (
                  summary && <p className="text-sm font-semibold text-warm-800">{summary}</p>
                ) : (
                  // Grouped so that on a phone "Margfalda með" wraps together
                  // with its own buttons, and the three buttons wrap as one
                  // row, instead of the label being stranded at the end of a
                  // line.
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      aria-pressed={current[i].reversed}
                      disabled={shape !== 'open'}
                      onClick={() => set(i, { reversed: !current[i].reversed })}
                      className={`rounded-lg border-2 px-3 py-1.5 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-60 pointer-coarse:min-h-11 ${
                        current[i].reversed ? CHOSEN : NOT_CHOSEN
                      }`}
                    >
                      Snúa við
                    </button>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm text-warm-600">Margfalda með</span>
                      <div role="group" aria-label="Margfalda með" className="flex gap-2">
                        {[1, 2, 3].map((f) => (
                          <button
                            key={f}
                            type="button"
                            aria-pressed={current[i].factor === f}
                            disabled={shape !== 'open'}
                            onClick={() => set(i, { factor: f })}
                            className={`h-9 w-9 rounded-lg border-2 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-60 pointer-coarse:h-11 pointer-coarse:w-11 ${
                              current[i].factor === f ? CHOSEN : NOT_CHOSEN
                            }`}
                          >
                            {f}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {!phone && composedBox}

        <div ref={afterRef}>
          {/* The verdict on the equation. Once it stands, it stays above the
              constant and says what the operations do to K. It is the verdict
              panel only until the constant has been tried: after that it is a
              plain line, so the screen never shows two verdicts at once. */}
          {shape !== 'open' &&
            (constantTries === 0 ? (
              <Verdict
                groupRef={shapeRef}
                right={shape === 'right'}
                reason={
                  shape === 'wrong'
                    ? `${SHAPE_WRONG}${problem.givens.length > 1 ? SHAPE_WRONG_CANCEL : ''}`
                    : shape === 'right'
                      ? `Jafnan stemmir. Reiknaðu nú K. ${rules}`
                      : `Þetta var ekki heldur markjafnan. Réttu aðgerðirnar eru nú valdar, svo hér fyrir ofan stendur markjafnan. Reiknaðu nú K. ${rules}`
                }
                className="mb-4 phone:mb-3"
              />
            ) : (
              <div ref={shapeRef} className="mb-4 phone:mb-3">
                <Detail>
                  <p>
                    {shape === 'right'
                      ? 'Jafnan stemmir.'
                      : 'Réttu aðgerðirnar eru valdar hér fyrir ofan.'}{' '}
                    {rules}
                  </p>
                </Detail>
              </div>
            ))}

          {building ? (
            <div ref={shapeActionsRef} className="flex gap-3 phone:gap-2">
              {shape === 'open' ? (
                <ActionButton
                  key="check-equation"
                  onClick={afterRetry.guard(armed(checkOperations))}
                >
                  Athuga
                </ActionButton>
              ) : (
                <ActionButton key="retry-equation" kind="help" onClick={armed(retryOperations)}>
                  Reyna aftur
                </ActionButton>
              )}
            </div>
          ) : (
            <>
              <div ref={inputRowRef}>
                <ScientificInput
                  prefix="K ="
                  mantissa={mantissa}
                  exponent={exponent}
                  onMantissaChange={setMantissa}
                  onExponentChange={setExponent}
                  mantissaPlaceholder="3,7"
                  exponentPlaceholder="4"
                  className="mb-4 phone:mb-3"
                  disabled={constant !== null}
                  onSubmit={afterRetry.guard(checkConstant)}
                />
              </div>
              {constant === null && invalid && (
                <EntryAlert alertRef={alertRef} reason={invalid} empty={CONSTANT_EMPTY} />
              )}
              {constant !== null && (
                <Verdict
                  groupRef={constantRef}
                  right={constantRight}
                  reason={
                    constantRight
                      ? problem.context
                      : printed
                        ? `Rétt svar: K = ${writtenEntry(answer, 2)}.`
                        : CONSTANT_WRONG[constant as WrongOutcome]
                  }
                  className="mb-4 phone:mb-3"
                >
                  {constantRight && (
                    <Detail>
                      <p className="font-mono">
                        <Unbroken text={routeLine(problem.route, answer)} />
                      </p>
                    </Detail>
                  )}
                  {printed && (
                    <Detail>
                      <p className="mb-1 font-mono">
                        <Unbroken text={routeLine(problem.route, answer)} />
                      </p>
                      <p>{problem.context}</p>
                    </Detail>
                  )}
                </Verdict>
              )}
              <PracticeActions
                run={{
                  answered: constant !== null,
                  canRetry: constant !== null && !constantRight && !printed,
                  isLast: last && closes,
                  armKey: `${index}:${constant}:${constantTries}`,
                }}
                onCheck={armed(checkConstant)}
                onRetry={retryConstant}
                onNext={next}
                checkRef={checkRef}
                nextRef={nextRef}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
