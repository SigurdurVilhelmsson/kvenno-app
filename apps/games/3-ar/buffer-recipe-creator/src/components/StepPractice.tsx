/**
 * A practice section whose every item is worked in steps: parts 2 and 3.
 *
 * One item, its steps opening one after another (`docs/game-ux-standard.md`):
 *
 * - A step must stand before the next opens, since the next is worked from it.
 *   So a wrong answer to any step but the last has "Reyna aftur" and no way on;
 *   a second wrong answer prints the step's answer and opens the next.
 * - The last step takes the practice loop's own row: a wrong first try has
 *   "Reyna aftur" and "Næsta", a second wrong one prints the answer.
 * - The item counts when every step was right before its answer was printed.
 * - Only the step just checked shows a verdict panel. A step that stands stays
 *   on screen as one plain line with its value, right above the step that uses
 *   it, so the number is in sight of the field it is typed from.
 * - An entry that is not a positive number is asked for again and is no try.
 * - "Vísbending" opens the step's hints one at a time. They cost nothing and
 *   never give the step's answer.
 *
 * The levels pass the words and the grading; nothing here knows chemistry.
 */
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';

import {
  ActionButton,
  EntryAlert,
  HintButton,
  NEW_NUMBERS_NOTE,
  OptionList,
  Powers,
  PracticeActions,
  ResultScreen,
  SectionBar,
  useRetryFocus,
  usePracticeRun,
  useVersions,
  Verdict,
  VerdictDetail,
  versionAt,
} from '@shared/components';
import { PARTICLE_COLOR } from '@shared/components/ParticleBeaker';
import { ballCss } from '@shared/components/Shaded';
import { useKept } from '@shared/hooks';
import {
  DECIMAL_INPUT_PROPS,
  focusTarget,
  parseStudentNumber,
  revealSpan,
  useArmedAfter,
  useArmedSince,
  useColumns,
  useCommitReveal,
  useIsPhone,
  useItemTop,
  useScreenTop,
  type InvalidReason,
  isEnterPress,
} from '@shared/utils';

/** One number the student types: its name, the field, its unit. */
export interface StepField {
  id: string;
  label: string;
  unit?: string;
  placeholder: string;
}

interface StepBase {
  key: string;
  /** What the step asks, after "Skref n af m:". */
  heading: string;
  /** The method the step is worked by, in view while it is open. */
  aid?: ReactNode;
  hints: string[];
  /** The step's outcome as one line, once it stands. */
  done: ReactNode;
  /** The answer as a second wrong try prints it, after "Rétt svar:". */
  answer: string;
  /** The working printed with the answer. */
  worked?: ReactNode;
}

export interface ChoiceStep extends StepBase {
  kind: 'choice';
  /** The radio group's name. */
  legend: string;
  options: { id: string; label: string; note: string }[];
  correct: string;
  /** What a first wrong verdict says. It does not give the answer. */
  wrong: string;
}

export interface FieldsStep extends StepBase {
  kind: 'fields';
  fields: StepField[];
  /** Grades values already read as positive numbers; `reason` is a wrong verdict's text. */
  grade: (values: number[]) => { right: boolean; reason: string };
  /** What to say when a field is empty: which fields, and an example. */
  empty: string;
}

export type Step = ChoiceStep | FieldsStep;

export interface StepItem {
  key: string | number;
  /** The problem as the student reads it; holds the `data-item-start` heading. */
  problem: ReactNode;
  steps: Step[];
  /** The reason under "Rétt!" once the last step is right. */
  solved: string;
  /** The whole working, printed once the last step's answer is out. */
  worked: ReactNode;
  /** Under the item: where such a buffer is used. */
  aside?: ReactNode;
  /** Under the item once its answer is out: something to try with the finished buffer. */
  extras?: ReactNode;
}

export interface StepPracticeProps {
  /** The section's name, as its menu card shows it. */
  title: string;
  /** The name its rounds are counted under. */
  section: string;
  /** The items of each round: a run poses one, and the next run the next. */
  rounds: StepItem[][];
  /** Called with the count as the result screen opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
  /** The formulas the section is worked with, in a card under every item. */
  reference?: ReactNode;
}

/** Under a right last step whose item still does not count. */
export const NOT_COUNTED = 'Svar við fyrra skrefi var gefið upp, svo verkefnið telst ekki með.';

const UNREADABLE = 'Þetta er ekki hægt að lesa sem tölu. Skrifaðu töluna með kommu, t.d. 1,25.';

const FIELD =
  'w-28 min-w-0 rounded-lg border border-warm-300 px-3 py-2.5 font-mono text-warm-800 disabled:bg-warm-50 phone:w-24 phone:px-2';

export function StepPractice({
  title,
  section,
  rounds,
  onComplete,
  onBack,
  reference,
}: StepPracticeProps) {
  const total = rounds[0].length;
  const [result, setResult] = useKept<number | null>('StepPractice.result', null);
  const [round, setRound] = useKept('StepPractice.round', 0);
  // The result opens at its top with its heading focused, and so does a new round.
  useScreenTop(result !== null ? 'done' : `play-${round}`, { anyWidth: true });

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100 p-4 md:p-8 phone:p-3">
      {result !== null ? (
        <ResultScreen
          title={title}
          correct={result}
          total={total}
          onMenu={onBack}
          onAgain={() => {
            setResult(null);
            setRound((n) => n + 1);
          }}
        >
          <p className="mt-4 text-sm text-warm-700">{NEW_NUMBERS_NOTE}</p>
        </ResultScreen>
      ) : (
        <StepRun
          key={round}
          title={title}
          section={section}
          rounds={rounds}
          onBack={onBack}
          reference={reference}
          onDone={(correct) => {
            setResult(correct);
            onComplete(correct, total);
          }}
        />
      )}
    </div>
  );
}

/** How a step that is no longer open came to stand. */
type Settled = { how: 'right' | 'printed'; reason: string };

function StepRun({
  title,
  section,
  rounds,
  onBack,
  onDone,
  reference,
}: {
  title: string;
  section: string;
  rounds: StepItem[][];
  onBack: () => void;
  onDone: (correct: number) => void;
  reference?: ReactNode;
}) {
  // The run is the last step's: it is each item's last check, and it moves the run on.
  const run = usePracticeRun(rounds[0].length);
  const { round } = useVersions(section, run.answered, run.repeating);
  const items = versionAt(rounds, round);
  const [stepIndex, setStepIndex] = useKept('StepRun.stepIndex', 0);
  const [settled, setSettled] = useKept<Settled[]>('StepRun.settled', []);
  // The open step, while it is not the last: checked and wrong with a try left, and its tries.
  const [wrong, setWrong] = useKept('StepRun.wrong', false);
  const [tries, setTries] = useKept('StepRun.tries', 0);
  const [reason, setReason] = useKept('StepRun.reason', '');
  const [entries, setEntries] = useKept<Record<string, string>>('StepRun.entries', {});
  const [choice, setChoice] = useKept<string | null>('StepRun.choice', null);
  // An empty or unreadable check is not a try.
  const [invalid, setInvalid] = useKept<InvalidReason | null>('StepRun.invalid', null);
  const [hintsOpen, setHintsOpen] = useKept('StepRun.hintsOpen', 0);
  // Counts every check, so a repeat check that fails the same way still brings its
  // message into view.
  const [commits, setCommits] = useKept('StepRun.commits', 0);
  const [retries, setRetries] = useKept('StepRun.retries', 0);

  const problemRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const controlRef = useRef<HTMLDivElement>(null);
  const verdictRef = useRef<HTMLDivElement>(null);
  const beforeRef = useRef<HTMLDivElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const liveRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const hintListRef = useRef<HTMLUListElement>(null);

  // One column, or the problem and what has been worked out beside the step.
  const { beside } = useColumns();
  const phone = useIsPhone();

  const item = items[run.index];
  const step = item.steps[stepIndex];
  const isLast = stepIndex === item.steps.length - 1;
  const closed = isLast ? run.answered : wrong;
  const final = isLast && run.answered && (run.isRight || run.showAnswer);
  // The step before keeps its verdict panel until this one has been checked.
  const tried = isLast ? run.attempts > 0 : tries > 0;

  // Næsta: the new problem from its start, focused.
  const itemRef = useItemTop<HTMLDivElement>(run.index, { anyWidth: true });

  // The section opens at the top of the page, where a small phone has Athuga
  // under the fold: the least move that shows the problem through Athuga. A
  // passive effect, so it runs after the level has put the new screen at its top.
  useEffect(() => {
    revealSpan(checkRef.current, [itemRef.current]);
  }, [itemRef]);

  // What stands above a step in one column. Beside the step, the problem is not above it.
  const above = (): (Element | null)[] => (beside ? [] : [problemRef.current]);

  useCommitReveal(commits, () => {
    if (invalid) {
      // Nothing to grade: the message under the fields, and focus stays in them.
      return {
        bottom: checkRef.current,
        tops: [controlRef.current, alertRef.current],
        focus: null,
        desktop: liveRef.current,
      };
    }
    if (isLast && run.answered) {
      return {
        bottom: nextRef.current,
        tops: [...above(), controlRef.current, verdictRef.current],
        focus: verdictRef.current,
        desktop: liveRef.current,
      };
    }
    if (wrong) {
      return {
        bottom: rowRef.current,
        tops: [...above(), controlRef.current, verdictRef.current],
        focus: verdictRef.current,
        desktop: liveRef.current,
      };
    }
    // A step now stands and the next has opened under its verdict: both where
    // they fit one screen, and otherwise from the verdict down, since a printed
    // answer is read before anything is typed under it.
    return {
      bottom: checkRef.current,
      tops: [...above(), beforeRef.current],
      focus: beforeRef.current,
      desktop: liveRef.current,
    };
  });

  useRetryFocus(retries, () => ({
    bottom: checkRef.current,
    tops: [headingRef.current, controlRef.current],
    focus:
      controlRef.current?.querySelector<HTMLElement>('input:not(:disabled), [aria-checked]') ??
      null,
  }));

  // A double tap on Athuga must not press the "Reyna aftur" it brings in under
  // the finger, nor one on "Reyna aftur" the Athuga that comes back in its
  // place: what was typed is kept, so it would spend the second try. The same
  // guard holds the next step's Athuga still as it opens where this one stood.
  const armed = useArmedAfter(400, `${run.index}:${stepIndex}:${wrong}:${tries}`);
  const afterMove = useArmedSince(400);

  // Opening a hint: the control through the new hint and Athuga, at any width,
  // since three hints push Athuga under a laptop screen.
  const shownHints = useRef(hintsOpen);
  useLayoutEffect(() => {
    if (shownHints.current === hintsOpen) return;
    shownHints.current = hintsOpen;
    if (hintsOpen === 0) return;
    const hint = hintListRef.current?.lastElementChild ?? null;
    revealSpan(checkRef.current, [controlRef.current, hint], { anyWidth: true });
    focusTarget(hint as HTMLElement | null);
  }, [hintsOpen]);

  const check = () => {
    if (closed) return;
    if (step.kind === 'choice' && choice === null) return;
    setCommits((n) => n + 1);
    let right: boolean;
    let why: string;
    if (step.kind === 'choice') {
      right = choice === step.correct;
      why = step.wrong;
    } else {
      const raw = step.fields.map((f) => (entries[f.id] ?? '').trim());
      const values = raw.map(parseStudentNumber);
      const bad: InvalidReason | null = raw.some((r) => r === '')
        ? 'tomt'
        : values.some((v) => !Number.isFinite(v))
          ? 'olaesilegt'
          : values.some((v) => v <= 0)
            ? 'ekki-jakvaett'
            : null;
      if (bad) {
        setInvalid(bad);
        return;
      }
      ({ right, reason: why } = step.grade(values));
    }
    setInvalid(null);
    setReason(why);
    if (isLast) {
      run.check(
        right,
        settled.some((s) => s.how === 'printed')
      );
      return;
    }
    if (!right && tries < 1) {
      setTries(1);
      setWrong(true);
      return;
    }
    // Right, or wrong a second time: the step stands and the next opens.
    afterMove.mark();
    setSettled([...settled, { how: right ? 'right' : 'printed', reason: why }]);
    setStepIndex(stepIndex + 1);
    setWrong(false);
    setTries(0);
    setChoice(null);
    setHintsOpen(0);
  };

  // What was typed stays, so the student corrects it; a choice is cleared.
  const retry = () => {
    afterMove.mark();
    if (isLast) run.retry();
    else setWrong(false);
    if (step.kind === 'choice') setChoice(null);
    setRetries((n) => n + 1);
  };

  const next = () => {
    if (run.isLast) {
      onDone(run.correctCount);
      return;
    }
    run.next();
    setStepIndex(0);
    setSettled([]);
    setWrong(false);
    setTries(0);
    setReason('');
    setEntries({});
    setChoice(null);
    setInvalid(null);
    setHintsOpen(0);
  };

  const hintButton =
    hintsOpen < step.hints.length ? (
      <HintButton onClick={() => setHintsOpen((n) => n + 1)} />
    ) : undefined;

  const hints = hintsOpen > 0 && !closed && (
    <ul ref={hintListRef} data-hints className="mb-4 space-y-1 phone:mb-3">
      {step.hints.slice(0, hintsOpen).map((h) => (
        <li
          key={h}
          tabIndex={-1}
          className="animate-fade-in rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-900 outline-none phone:p-2.5"
        >
          {h}
        </li>
      ))}
    </ul>
  );

  const problem = (
    <div ref={problemRef} className="mb-4 phone:mb-3">
      {item.problem}
    </div>
  );

  // The steps that stand. The one just settled keeps its verdict panel until
  // the open step has been checked, so the screen never carries two.
  const latest = settled.length - 1;
  const lines = settled.map((_, i) =>
    i === latest && !tried ? null : (
      <div key={item.steps[i].key} className="mb-2" data-step-done>
        <VerdictDetail>{item.steps[i].done}</VerdictDetail>
      </div>
    )
  );
  const settledReason =
    latest < 0 || settled[latest].how === 'right'
      ? ''
      : `${settled[latest].reason} Rétt svar: ${item.steps[latest].answer}`;
  const panel = latest >= 0 && !tried && (
    <Verdict
      groupRef={beforeRef}
      // The next step stands open right under this verdict, so it says whose it is.
      caption={`Svar þitt við skrefi ${latest + 1}:`}
      right={settled[latest].how === 'right'}
      reason={settledReason}
      reasonView={<Powers text={settledReason} />}
      className="mb-4 phone:mb-2"
    >
      <VerdictDetail>
        {settled[latest].how === 'printed' && item.steps[latest].worked
          ? item.steps[latest].worked
          : item.steps[latest].done}
      </VerdictDetail>
    </Verdict>
  );

  const pair = phone && step.kind === 'fields' && step.fields.length === 2;
  const control =
    step.kind === 'choice' ? (
      <OptionList
        groupRef={controlRef}
        label={step.legend}
        options={step.options.map((option) => ({
          id: option.id,
          // Centred on the label itself. The shared option sets its own text to the
          // left, and a centring class handed to it through `optionClassName` loses to
          // that one in the stylesheet, so the words would sit at the left edge.
          label: (
            <span className="block text-center">
              <span className="block">{option.label}</span>
              <span className="block whitespace-nowrap text-xs font-normal text-warm-600">
                {option.note}
              </span>
            </span>
          ),
        }))}
        selected={choice}
        onSelect={setChoice}
        disabled={closed}
        className="mb-4 grid-cols-3 gap-3 phone:mb-3 phone:gap-2"
        optionClassName="phone:px-2"
      />
    ) : (
      // Two fields stand side by side on a phone, each under its label: the
      // numbers they are typed from then stay on screen above a soft keyboard.
      <div
        ref={controlRef}
        className={pair ? 'mb-3 grid grid-cols-2 gap-2' : 'mb-4 space-y-2 phone:mb-3'}
      >
        {step.fields.map((field, i) => (
          <div
            key={field.id}
            className={`flex items-center gap-2 ${pair ? 'flex-wrap gap-y-1' : ''}`}
          >
            <label
              htmlFor={field.id}
              className={
                pair
                  ? 'basis-full text-sm font-semibold text-warm-700'
                  : 'min-w-0 flex-1 text-sm font-semibold text-warm-700 sm:flex-none sm:basis-48'
              }
            >
              {field.label}
            </label>
            <input
              id={field.id}
              {...DECIMAL_INPUT_PROPS}
              value={entries[field.id] ?? ''}
              onChange={(e) => setEntries({ ...entries, [field.id]: e.target.value })}
              onKeyDown={(e) => {
                if (!isEnterPress(e) || closed) return;
                e.preventDefault();
                // In one of two fields Enter moves to the other while that one is empty.
                const other = step.fields.find(
                  (f, j) => j !== i && (entries[f.id] ?? '').trim() === ''
                );
                if (other && (entries[field.id] ?? '').trim() !== '') {
                  document.getElementById(other.id)?.focus();
                } else checkRef.current?.click();
              }}
              enterKeyHint={i < step.fields.length - 1 ? 'next' : 'done'}
              disabled={closed}
              placeholder={field.placeholder}
              className={FIELD}
            />
            <span className="w-8 shrink-0 text-sm text-warm-600">{field.unit}</span>
          </div>
        ))}
      </div>
    );

  const verdictReason =
    isLast && run.isRight
      ? settled.some((s) => s.how === 'printed')
        ? `${item.solved} ${NOT_COUNTED}`
        : item.solved
      : isLast && run.showAnswer
        ? `${reason} Rétt svar: ${step.answer}`
        : reason;
  const verdict = closed && (
    <Verdict
      groupRef={verdictRef}
      right={isLast && run.isRight}
      reason={verdictReason}
      reasonView={<Powers text={verdictReason} />}
      className="mb-4 phone:mb-3"
    >
      {final && <VerdictDetail>{item.worked}</VerdictDetail>}
    </Verdict>
  );

  const open = (
    <div data-step={step.key}>
      <h3
        ref={headingRef}
        tabIndex={-1}
        className="mb-3 font-semibold text-warm-800 outline-none phone:mb-1.5"
      >
        Skref {stepIndex + 1} af {item.steps.length}: {step.heading}
      </h3>
      {step.aid && !final && (
        // Close-set on a phone: the numbers a step is typed from must stay above a keyboard.
        <div className="mb-3 rounded-lg border border-warm-200 bg-warm-50 p-3 text-sm text-warm-800 phone:mb-2 phone:px-2 phone:py-1.5 phone:leading-snug">
          {step.aid}
        </div>
      )}
      {control}
      <div ref={liveRef}>
        {!closed && invalid && (
          <EntryAlert
            alertRef={alertRef}
            reason={invalid}
            empty={stepEmpty(step)}
            unreadable={UNREADABLE}
          />
        )}
        {verdict}
        {hints}
        {isLast ? (
          <PracticeActions
            run={run}
            onCheck={afterMove.guard(check)}
            onRetry={retry}
            onNext={next}
            canCheck={step.kind !== 'choice' || choice !== null}
            checkRef={checkRef}
            nextRef={nextRef}
            secondary={hintButton}
          />
        ) : (
          // The step must stand before the next opens: no way on from a wrong one.
          <div ref={rowRef} className="flex gap-3 phone:gap-2">
            {wrong ? (
              <ActionButton key="retry" kind="help" onClick={armed(retry)}>
                Reyna aftur
              </ActionButton>
            ) : (
              <>
                <ActionButton
                  key="check"
                  buttonRef={checkRef}
                  onClick={afterMove.guard(check)}
                  disabled={step.kind === 'choice' && choice === null}
                >
                  Athuga
                </ActionButton>
                {hintButton}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className={`mx-auto ${beside ? 'max-w-5xl' : 'max-w-3xl'}`}>
      <SectionBar
        title={title}
        onBack={onBack}
        position={{ current: run.index + 1, total: run.total }}
      />

      <div ref={itemRef} className="rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3">
        {beside ? (
          // The problem and what has been worked out on the left, the step being
          // worked on the right, so its verdict and its buttons stay put.
          <div className="grid grid-cols-2 items-start gap-6 phone:gap-3">
            <div>
              {problem}
              {lines}
            </div>
            <div>
              {panel}
              {open}
            </div>
          </div>
        ) : (
          <>
            {problem}
            {lines}
            {panel}
            {open}
          </>
        )}
      </div>

      {final && item.extras && <div className="mt-4 phone:mt-3">{item.extras}</div>}
      {item.aside && <div className="mt-4 phone:mt-3">{item.aside}</div>}
      {reference && (
        <div className="mt-4 rounded-xl bg-white p-4 shadow-lg phone:mt-3 phone:p-3">
          {reference}
        </div>
      )}
    </div>
  );
}

const stepEmpty = (step: Step): string => (step.kind === 'fields' ? step.empty : '');

/** A given value of the problem: on a phone its name and value share one line. */
const DATA_TILE =
  'rounded-lg bg-warm-50 p-3 text-center phone:flex phone:flex-wrap phone:items-baseline ' +
  'phone:justify-between phone:gap-x-2 phone:px-2 phone:py-1 phone:text-left';

/**
 * The problem card of a stepped item: what to make, the given values and the
 * two substances. Both levels draw it, so a value sits in the same place in each.
 */
export function ProblemCard({
  title,
  task,
  data,
  acid,
  base,
}: {
  /** The buffer system, e.g. "H₂PO₄⁻ / HPO₄²⁻". */
  title: string;
  task: string;
  data: { label: string; value: string }[];
  acid: { label: string; name: string; note: string };
  base: { label: string; name: string; note: string };
}) {
  return (
    <div>
      <h2
        data-item-start
        tabIndex={-1}
        className="text-lg font-bold text-warm-800 outline-none phone:text-base"
      >
        {title}
      </h2>
      <p className="mb-3 mt-1 text-warm-700 phone:mb-2 phone:mt-0 phone:text-sm">{task}</p>
      <dl className="mb-3 grid grid-cols-2 gap-3 phone:mb-2 phone:gap-1.5">
        {data.map((d) => (
          <div key={d.label} className={DATA_TILE}>
            <dt className="text-xs text-warm-600">{d.label}</dt>
            <dd className="text-lg font-bold text-warm-800 phone:text-sm">{d.value}</dd>
          </div>
        ))}
      </dl>
      <div className="grid grid-cols-2 gap-3 phone:gap-1.5">
        {[acid, base].map((part, i) => (
          <div
            key={part.label}
            className="rounded-lg border border-warm-200 bg-white p-3 phone:px-2 phone:py-1"
          >
            {/* The colours of the balls in part 1 and of the bars under the item. */}
            <div className="flex items-center gap-1.5 text-xs font-semibold text-warm-700">
              <span
                aria-hidden="true"
                className="h-3 w-3 shrink-0 rounded-full"
                style={{
                  background: ballCss(PARTICLE_COLOR[i === 0 ? 'HA' : 'A'].color),
                  border: `1px solid ${PARTICLE_COLOR[i === 0 ? 'HA' : 'A'].edge}`,
                }}
              />
              {part.label}
            </div>
            <div className="font-bold text-warm-900">{part.name}</div>
            <div className="text-xs text-warm-700">{part.note}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
