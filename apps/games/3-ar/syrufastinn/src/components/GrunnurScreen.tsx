/**
 * Sýrur, basar og pH: the practice that stands before the four phases.
 *
 * The four phases start at Ka. What a student has to know before that, the first half
 * of chapter 14, was practised nowhere: which species gives a proton and which takes
 * one, what a samoka pair is, where water's own H⁺ and OH⁻ come from, how pH reads a
 * strength, and what sets a strong acid apart from a weak one. This screen is that
 * practice: seventeen counted items in four parts, each part behind one teaching page,
 * and two predictions that are never counted.
 *
 * The order is one run (`docs/game-ux-standard.md`): a prediction, then for each part
 * its teaching page and its items. The items are the shared practice loop. A first
 * wrong try is told what is wrong with the student's own answer and never the answer;
 * `Reyna aftur` keeps what was picked or typed; a second wrong try prints the answer
 * with its reason; a right second try counts. An entry that is empty or no number is
 * asked for again and spends no try.
 *
 * The predictions are asked on the first round of a visit only. A round begun with
 * `Æfa aftur` on the result keeps the teaching pages, since they are where the
 * formulas are explained, and goes past the predictions, whose outcome is known by then.
 *
 * Every word and number comes from `data/grunnur.tsx`, which takes its numbers from
 * `engine/grunnur.ts`.
 */

import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';

import {
  EntryAlert,
  FeedbackPanel,
  OptionList,
  PracticeActions,
  PracticeFrame,
  PredictionStep,
  ResultScreen,
  SectionBar,
  usePracticeRun,
  VerdictDetail,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  DECIMAL_INPUT_PROPS,
  focusTarget,
  formatDecimal,
  parseStudentNumber,
  revealSpan,
  useArmedAfter,
  useScreenTop,
  type InvalidReason,
  isEnterPress,
} from '@shared/utils';

import {
  CLOSING,
  DILUTION_PREDICTION,
  DILUTION_ROWS,
  ENTRY_EMPTY,
  ENTRY_UNREADABLE,
  ENTRY_UNREADABLE_SCIENTIFIC,
  FIRST_OF_TASK,
  GRUNNUR_TITLE,
  ITEMS,
  REFERENCE,
  TASK_NAMES,
  TEACHING,
  TITRATION_PREDICTION,
  answerOf,
  gradeTyped,
  multiVerdict,
  type GrunnurItem,
  type TaskNumber,
  type TeachBlock,
} from '../data/grunnur';
import { matchSlip } from '../engine/slips';
import { DilutionPicture, TitrationPicture } from './GrunnurPictures';
import { PhKvardi, powerLabel } from './PhKvardi';
import { Prose, proseText } from './Prose';
import { ScientificKeys } from './ScientificKeys';

const ORANGE =
  'w-full rounded-xl bg-kvenno-orange-600 px-3 py-3 font-bold text-white transition-colors hover:bg-kvenno-orange-700';

const PARTS = Object.keys(TASK_NAMES).length;

/** A page that stands before an item and is never counted. */
type Interlude =
  { kind: 'prediction'; id: 'thynning' | 'titrun' } | { kind: 'teach'; task: TaskNumber };

/**
 * What stands before the item at `index`: the teaching page of its part where it is the
 * part's first item, and before that page a prediction, in the first round only.
 */
export function interludesBefore(index: number, predictions: boolean): Interlude[] {
  const task = ITEMS[index].task;
  if (FIRST_OF_TASK[task] !== index) return [];
  const pages: Interlude[] = [];
  if (predictions && task === 1) pages.push({ kind: 'prediction', id: 'thynning' });
  if (predictions && task === 4) pages.push({ kind: 'prediction', id: 'titrun' });
  pages.push({ kind: 'teach', task });
  return pages;
}

interface GrunnurScreenProps {
  /** Called with the count as the result screen opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

export function GrunnurScreen({ onComplete, onBack }: GrunnurScreenProps) {
  const [result, setResult] = useKept<number | null>('GrunnurScreen.result', null);
  const [round, setRound] = useKept('GrunnurScreen.round', 0);
  const total = ITEMS.length;

  // The result opens at its top with its heading focused, and so does a new round.
  useScreenTop(result !== null ? 'done' : `play-${round}`, { anyWidth: true });

  if (result !== null) {
    return (
      <ResultScreen
        title={GRUNNUR_TITLE}
        correct={result}
        total={total}
        onMenu={onBack}
        onAgain={() => {
          setResult(null);
          setRound((n) => n + 1);
        }}
      >
        <p>{CLOSING}</p>
      </ResultScreen>
    );
  }

  return (
    <GrunnurRun
      key={round}
      predictions={round === 0}
      onBack={onBack}
      onDone={(correct) => {
        setResult(correct);
        onComplete(correct, total);
      }}
    />
  );
}

// ─────────────────────────────────── the run ───────────────────────────────────

interface GrunnurRunProps {
  predictions: boolean;
  onBack: () => void;
  onDone: (correct: number) => void;
}

function GrunnurRun({ predictions, onBack, onDone }: GrunnurRunProps) {
  const run = usePracticeRun(ITEMS.length);
  /** How many of the pages before the current item have been read. */
  const [passed, setPassed] = useKept('GrunnurRun.passed', 0);

  const item = ITEMS[run.index];
  const pages = interludesBefore(run.index, predictions);
  const page = passed < pages.length ? pages[passed] : null;

  // A prediction, a teaching page and a part's items are each a page of their own: it
  // opens at its top with the section's heading focused. From one item to the next of a
  // part the page stays, and the practice frame moves to the new item itself.
  const pageKey = page
    ? page.kind === 'prediction'
      ? `spa-${page.id}`
      : `kenna-${page.task}`
    : `lidir-${item.task}`;
  useScreenTop(pageKey, { anyWidth: true });

  return (
    <div className="mx-auto max-w-5xl" data-grunnur-page={pageKey}>
      <SectionBar
        title={GRUNNUR_TITLE}
        onBack={onBack}
        position={page ? undefined : { current: run.index + 1, total: run.total }}
      />
      {page?.kind === 'prediction' && (
        <Prediction key={page.id} id={page.id} onDone={() => setPassed((n) => n + 1)} />
      )}
      {page?.kind === 'teach' && (
        <TeachPage
          key={page.task}
          task={page.task}
          opens={run.index === 0}
          onNext={() => setPassed((n) => n + 1)}
        />
      )}
      {!page && (
        <Item
          item={item}
          run={run}
          onNext={() => {
            if (run.isLast) {
              onDone(run.correctCount);
              return;
            }
            run.next();
            setPassed(0);
          }}
        />
      )}
    </div>
  );
}

// ─────────────────────────────── the two predictions ───────────────────────────────

const CELL = 'px-1 py-1 text-center font-mono';
const ROW_HEAD = 'py-1 pr-1 text-left font-semibold text-warm-700';

/** A small table of what a prediction shows. */
function Shown({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <table className="w-full border-collapse text-xs text-warm-800 sm:text-sm">
      <caption className="mb-1 text-left text-sm font-semibold text-warm-800">{caption}</caption>
      {children}
    </table>
  );
}

function Prediction({ id, onDone }: { id: 'thynning' | 'titrun'; onDone: () => void }) {
  if (id === 'thynning') {
    const p = DILUTION_PREDICTION;
    return (
      <PredictionStep
        setup={(revealed) => <DilutionPicture revealed={revealed} />}
        question={p.question}
        options={p.options}
        outcome={p.outcome}
        explanation={<Prose text={p.explanation} />}
        onDone={onDone}
      >
        <div className="space-y-2" data-prediction-shown={p.id}>
          <Shown caption={p.shows}>
            <tbody>
              <tr className="border-b border-warm-200">
                <th scope="row" className={ROW_HEAD}>
                  {p.columns.times}
                </th>
                {DILUTION_ROWS.map((row) => (
                  <td key={row.times} className={CELL}>
                    {row.times}
                  </td>
                ))}
              </tr>
              <tr className="border-b border-warm-200">
                <th scope="row" className={ROW_HEAD}>
                  {p.columns.concentration}
                </th>
                {DILUTION_ROWS.map((row) => (
                  // Each strength is a whole power of ten, since the acid is thinned tenfold.
                  <td key={row.times} className={`${CELL} whitespace-nowrap`}>
                    {powerLabel(Math.round(-Math.log10(row.concentration)))}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row" className={ROW_HEAD}>
                  {p.columns.pH}
                </th>
                {DILUTION_ROWS.map((row) => (
                  <td key={row.times} className={`${CELL} font-semibold`} data-dilution-ph>
                    {formatDecimal(row.pH, 2)}
                  </td>
                ))}
              </tr>
            </tbody>
          </Shown>
          <PhKvardi marks={DILUTION_ROWS.map((row) => row.pH)} />
        </div>
      </PredictionStep>
    );
  }

  const p = TITRATION_PREDICTION;
  return (
    <PredictionStep
      // The picture's label tells a screen reader what the glasses hold.
      setup={(revealed) => (
        <>
          <p className="mb-1 text-center text-sm text-warm-700">{p.held}</p>
          <TitrationPicture revealed={revealed} />
        </>
      )}
      question={p.question}
      options={p.options}
      outcome={p.outcome}
      explanation={<Prose text={p.explanation} />}
      onDone={onDone}
    >
      <div data-prediction-shown={p.id}>
        <Shown caption={p.shows}>
          <thead>
            <tr className="border-b-2 border-warm-300 text-warm-700">
              <th scope="col" className="py-1 pr-1 text-left font-semibold">
                {p.columns.solution}
              </th>
              <th scope="col" className="px-1 py-1 font-semibold">
                {p.columns.pH}
              </th>
              <th scope="col" className="px-1 py-1 font-semibold">
                {p.columns.moles}
              </th>
              <th scope="col" className="px-1 py-1 font-semibold">
                {p.columns.base}
              </th>
            </tr>
          </thead>
          <tbody>
            {p.rows.map((row) => (
              <tr key={row.solution} className="border-b border-warm-200 last:border-b-0">
                <th scope="row" className="py-1 pr-1 text-left font-normal">
                  {row.solution}
                </th>
                <td className={CELL}>{row.pH}</td>
                <td className={`${CELL} whitespace-nowrap`}>{row.moles}</td>
                <td className={`${CELL} whitespace-nowrap font-semibold`} data-base-needed>
                  {row.base}
                </td>
              </tr>
            ))}
          </tbody>
        </Shown>
      </div>
    </PredictionStep>
  );
}

// ───────────────────────────────── a teaching page ─────────────────────────────────

/** An equation that breaks at its arrow and nowhere else. */
function Equation({ text }: { text: string }) {
  const parts = /^(.*?)\s*([→⇌])\s*(.*)$/.exec(text);
  if (!parts) return <span className="whitespace-nowrap">{text}</span>;
  return (
    <>
      <span className="whitespace-nowrap">
        {parts[1]} {parts[2]}
      </span>{' '}
      <span className="whitespace-nowrap">{parts[3]}</span>
    </>
  );
}

function Block({ block }: { block: TeachBlock }) {
  if (block.kind === 'text')
    return (
      <p>
        <Prose text={block.text} />
      </p>
    );
  if (block.kind === 'scale') return <PhKvardi />;
  if (block.kind === 'list') {
    return (
      <ul className="list-disc space-y-1 pl-5">
        {block.items.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    );
  }
  return (
    <div className="space-y-1 rounded-lg bg-warm-50 px-3 py-2 text-center font-mono text-warm-900">
      {block.lines.map((line, index) => (
        <p key={index}>{typeof line === 'string' ? <Equation text={line} /> : line}</p>
      ))}
    </div>
  );
}

interface TeachPageProps {
  task: TaskNumber;
  /** The page opens the run: its button begins the items. */
  opens: boolean;
  onNext: () => void;
}

function TeachPage({ task, opens, onNext }: TeachPageProps) {
  // The page takes the place of the item or the prediction that led to it, so the second
  // tap of a double tap on that one's button must not carry the student past it unread.
  const armed = useArmedAfter(400);
  return (
    <div className="mx-auto max-w-3xl lg:max-w-5xl" data-teach={task}>
      <div className="mb-4 rounded-xl bg-white p-4 shadow-md sm:p-6 phone:mb-3 phone:p-3">
        <p className="text-xs font-semibold text-warm-600">
          {task} af {PARTS}
        </p>
        <h2 className="mb-3 text-lg font-bold text-warm-800 phone:mb-2 phone:text-base">
          {TASK_NAMES[task]}
        </h2>
        {/* Two columns on a laptop, so the page and its button fit a 1366 by 768 screen
            without a scroll. A block is never cut between the columns. */}
        <div className="text-warm-800 lg:columns-2 lg:gap-10 phone:text-sm">
          {TEACHING[task].map((block, index) => (
            <div key={index} className="mb-3 break-inside-avoid last:mb-0 phone:mb-2">
              <Block block={block} />
            </div>
          ))}
        </div>
      </div>
      <button type="button" onClick={armed(onNext)} className={ORANGE}>
        {opens ? 'Byrja' : 'Áfram'}
      </button>
    </div>
  );
}

// ───────────────────────────────────── an item ─────────────────────────────────────

interface ItemProps {
  item: GrunnurItem;
  run: ReturnType<typeof usePracticeRun>;
  onNext: () => void;
}

/** The name of a typed item's field: what is asked for, with its unit. */
export function fieldName(item: { label: string; unit: string }): string {
  return item.unit ? `${item.label} í ${item.unit}` : item.label;
}

function Item({ item, run, onNext }: ItemProps) {
  const [picked, setPicked] = useKept<string | null>('Item.picked', null);
  const [marked, setMarked] = useKept<ReadonlySet<string>>('Item.marked', () => new Set());
  const [entry, setEntry] = useKept('Item.entry', '');
  /** What the last wrong try was told about itself. */
  const [said, setSaid] = useKept('Item.said', '');
  // An entry that cannot be read is not a try: the field stays open and the answer hidden.
  const [invalid, setInvalid] = useKept<InvalidReason | null>('Item.invalid', null);
  const [refusals, setRefusals] = useKept('Item.refusals', 0);
  const [retries, setRetries] = useKept('Item.retries', 0);

  const questionId = useId();
  const groupRef = useRef<HTMLDivElement>(null);
  const answerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);

  // The message about an entry that cannot be read opens between the field and Athuga: a
  // phone keeps both on screen, and focus goes back to the field.
  const shownRefusals = useRef(refusals);
  useLayoutEffect(() => {
    if (shownRefusals.current === refusals) return;
    shownRefusals.current = refusals;
    revealSpan(checkRef.current, [answerRef.current, alertRef.current]);
    focusTarget(inputRef.current);
  }, [refusals]);

  const check = () => {
    if (run.answered) return;
    if (item.kind === 'choice') {
      if (picked === null) return;
      const right = picked === item.right;
      setSaid(right ? '' : (item.options.find((option) => option.id === picked)?.look ?? ''));
      run.check(right);
      return;
    }
    if (item.kind === 'multi') {
      if (marked.size === 0) return;
      const off = multiVerdict(item, marked);
      setSaid(off ?? '');
      run.check(off === null);
      return;
    }
    const value = parseStudentNumber(entry);
    if (!Number.isFinite(value)) {
      setInvalid(entry.trim() === '' ? 'tomt' : 'olaesilegt');
      setRefusals((n) => n + 1);
      return;
    }
    setInvalid(null);
    const right = gradeTyped(item, value);
    setSaid(right ? '' : (matchSlip(value, item.slips)?.text ?? item.method));
    run.check(right);
  };

  // What was picked or typed stays, so the student corrects it.
  const retry = () => {
    run.retry();
    setRetries((n) => n + 1);
  };

  // The component stays mounted from one item of a part to the next, so that the practice
  // frame can move to the new item: the next one starts clean here.
  const next = () => {
    setPicked(null);
    setMarked(new Set());
    setEntry('');
    setSaid('');
    setInvalid(null);
    onNext();
  };

  /** The answer is out: right, or printed after a second wrong try. */
  const final = run.answered && (run.isRight || run.showAnswer);
  // A first wrong try is told about itself and never the answer.
  const explanation = !run.answered
    ? ''
    : run.isRight
      ? ''
      : run.showAnswer
        ? `Rétt svar: ${answerOf(item)}`
        : said;

  const canCheck =
    item.kind === 'choice' ? picked !== null : item.kind === 'multi' ? marked.size > 0 : true;

  const reference = REFERENCE[item.task];

  const prompt = (
    <div className="space-y-2 rounded-xl border-2 border-warm-200 bg-warm-50 p-4 phone:space-y-1.5 phone:p-3">
      {item.lead && (
        <p className="text-sm text-warm-700">
          <Prose text={item.lead} />
        </p>
      )}
      {item.equation && (
        <p className="font-mono text-sm text-warm-900 sm:text-base" data-item-equation>
          <Equation text={item.equation} />
        </p>
      )}
      <p id={questionId} className="font-semibold text-warm-900" data-item-question>
        <Prose text={item.question} />
      </p>
    </div>
  );

  const control =
    item.kind === 'choice' ? (
      <OptionList
        options={item.options.map(({ id, label }) => ({ id, label }))}
        label={item.question}
        selected={picked}
        onSelect={setPicked}
        disabled={run.answered}
        groupRef={groupRef}
        {...(item.columns ? { className: 'grid-cols-2', centered: true, large: true } : {})}
      />
    ) : item.kind === 'multi' ? (
      <OptionList
        multiple
        options={item.options}
        label={item.question}
        selected={marked}
        onSelect={(id) =>
          setMarked((before) => {
            const after = new Set(before);
            if (after.has(id)) after.delete(id);
            else after.add(id);
            return after;
          })
        }
        disabled={run.answered}
        groupRef={groupRef}
      />
    ) : (
      <>
        <div ref={answerRef} role="group" aria-labelledby={questionId}>
          <div className="flex flex-wrap items-center gap-2 max-sm:gap-1.5">
            <span className="font-mono font-semibold text-warm-800">{item.label} =</span>
            <input
              ref={inputRef}
              {...DECIMAL_INPUT_PROPS}
              autoComplete="off"
              value={entry}
              onChange={(event) => setEntry(event.target.value)}
              onKeyDown={(event) => {
                // One press checks once: a key held down repeats, and the repeats are not presses.
                if (!isEnterPress(event)) return;
                event.preventDefault();
                checkRef.current?.click();
              }}
              enterKeyHint="done"
              disabled={run.answered}
              aria-label={fieldName(item)}
              className="w-36 min-w-0 rounded-lg border-2 border-warm-300 px-3 py-2 text-center font-mono text-lg disabled:bg-warm-100 max-sm:w-auto max-sm:flex-[0_1_6.5rem] max-sm:px-2"
            />
            {item.unit && <span className="font-mono text-warm-700">{item.unit}</span>}
            {item.scientific && !run.answered && (
              <ScientificKeys inputRef={inputRef} value={entry} onChange={setEntry} />
            )}
            <span className="text-sm text-warm-600 max-sm:order-last max-sm:basis-full">
              <Prose text={item.answerHint} />
            </span>
          </div>
        </div>
        {!run.answered && invalid && (
          <div className="mt-3 phone:mt-2">
            <EntryAlert
              alertRef={alertRef}
              reason={invalid}
              empty={ENTRY_EMPTY}
              unreadable={item.scientific ? ENTRY_UNREADABLE_SCIENTIFIC : ENTRY_UNREADABLE}
            />
          </div>
        )}
      </>
    );

  return (
    <div className="rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3" data-grunnur-item={item.id}>
      <p className="mb-2 text-xs font-semibold text-warm-600 phone:mb-1.5">
        {TASK_NAMES[item.task]}
      </p>
      {reference.length > 0 && (
        <p
          className="mb-3 flex flex-wrap gap-x-4 gap-y-0.5 font-mono text-xs text-warm-700 sm:text-sm phone:mb-2"
          data-item-reference
        >
          {reference.map((line, index) => (
            <span key={index} className="whitespace-nowrap">
              {line}
            </span>
          ))}
        </p>
      )}
      {/* Above the prompt's box, at the card's whole width: inside it the two-figure pH
          values stand too close to read on a 360 px phone. */}
      {item.kind === 'choice' && item.scale && <PhKvardi className="mb-3 phone:mb-2" />}
      <PracticeFrame
        itemKey={String(run.index)}
        answered={run.answered}
        retries={retries}
        retryFocus={() => (item.kind === 'typed' ? inputRef.current : groupRef.current)}
        prompt={prompt}
        control={control}
        verdict={
          run.answered ? (
            <div className="space-y-2">
              <FeedbackPanel
                key={`${run.index}-${run.attempts}`}
                feedback={{ isCorrect: run.isRight, explanation: proseText(explanation) }}
                explanationView={<Prose text={explanation} />}
                config={{ showExplanation: true }}
              />
              {final && (
                <VerdictDetail>
                  <Prose text={item.why} />
                </VerdictDetail>
              )}
            </div>
          ) : null
        }
        actions={
          <PracticeActions
            run={run}
            onCheck={check}
            onRetry={retry}
            onNext={next}
            canCheck={canCheck}
            checkRef={checkRef}
          />
        }
      />
    </div>
  );
}
