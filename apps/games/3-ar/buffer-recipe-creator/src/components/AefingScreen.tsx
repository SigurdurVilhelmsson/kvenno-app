/**
 * The two practices beside the levels, on one screen: `Er þetta stuðpúði?` and
 * `Stuðpúði eftir pöntun`.
 *
 * Each is one run of the shared practice loop (`docs/game-ux-standard.md`), with a
 * teaching page before the items it explains. The first is eight glasses, each either a
 * buffer or not: two options, so one try, and the answer and the glass's test come at
 * once. The second is nine steps: two pH values after an addition, three buffers
 * compared, and two orders, each filled in three steps (the pair, the ratio, a recipe).
 *
 * A first wrong try is told what is wrong with the student's own answer and never the
 * answer; `Reyna aftur` keeps what was picked or typed; a second wrong try prints the
 * answer with its reason. An entry that is empty or no number is asked for again and
 * spends no try. A recipe is not compared with a stored answer, since many recipes fill
 * an order: the game tests it, and a recipe that fails is told what its own test showed.
 *
 * Every word and number comes from `data/aefingar.ts`, which takes its numbers from
 * `engine/blanda.ts`.
 */

import { useId, useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';

import {
  EntryAlert,
  FeedbackPanel,
  NEW_NUMBERS_NOTE,
  OptionList,
  Powers,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  usePracticeRun,
  useVersions,
  VerdictDetail,
  versionAt,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  DECIMAL_INPUT_PROPS,
  focusTarget,
  parseStudentNumber,
  revealSpan,
  useArmedAfter,
  useScreenTop,
  type InvalidReason,
  isEnterPress,
} from '@shared/utils';

import {
  ADDITION_FIELD,
  ADDITION_LABEL,
  ADDITION_QUESTION,
  CAPACITY_LABELS,
  ENTRY_EMPTY,
  ENTRY_UNREADABLE,
  GLASSES,
  GLASS_LEAD,
  GLASS_OPTIONS,
  GLASS_QUESTION,
  GLASS_READS,
  ORDER_CLOSING,
  ORDER_ROUNDS,
  ORDER_TEACHING,
  ORDER_TITLE,
  RATIO_FIELD,
  RATIO_LABEL,
  RECIPE_EMPTY,
  RECIPE_LABELS,
  RECIPE_UNREADABLE,
  RECIPE_WHY,
  SORT_CLOSING,
  SORT_TEACHING,
  SORT_TITLE,
  TEST_LABELS,
  TWO_DECIMALS,
  WATER,
  additionAnswer,
  additionLead,
  additionVerdict,
  additionWhy,
  glassAnswer,
  glassName,
  gradeAddition,
  gradeRatio,
  modelAnswer,
  ph,
  ratioVerdict,
  ratioWhy,
  recipeFields,
  recipeVerdict,
  rightAnswer,
  type CapacityRow,
  type Glass,
  type Order,
  type OrderItem,
  type TeachBlock,
  type TeachPage,
} from '../data/aefingar';
import { testRecipe, type RecipeTest } from '../engine/blanda';

export type Practice = 'sort' | 'order';

/** An item of either practice. */
type Item = { kind: 'glass'; id: string; number: number; glass: Glass } | OrderItem;

interface PracticeSpec {
  title: string;
  /** The items of each round: one where every run poses the same. */
  rounds: Item[][];
  /** The teaching page that stands before the item at an index. */
  teaching: Record<number, TeachPage>;
  closing: string;
}

const SPECS: Record<Practice, PracticeSpec> = {
  sort: {
    title: SORT_TITLE,
    rounds: [
      GLASSES.map((glass, index) => ({
        kind: 'glass',
        id: glass.id,
        number: index + 1,
        glass,
      })),
    ],
    teaching: { 0: SORT_TEACHING },
    closing: SORT_CLOSING,
  },
  order: {
    title: ORDER_TITLE,
    rounds: ORDER_ROUNDS,
    teaching: ORDER_TEACHING,
    closing: ORDER_CLOSING,
  },
};

/** How many counted items a practice has: what its menu card and result count. */
export const practiceTotal = (practice: Practice): number => SPECS[practice].rounds[0].length;

const ORANGE =
  'w-full rounded-xl bg-kvenno-orange-600 px-3 py-3 font-bold text-white transition-colors hover:bg-kvenno-orange-700';

const FIELD =
  'w-36 min-w-0 rounded-lg border-2 border-warm-300 px-3 py-2 text-center font-mono text-lg disabled:bg-warm-100';

interface AefingScreenProps {
  practice: Practice;
  /** Called with the count as the result screen opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

export function AefingScreen({ practice, onComplete, onBack }: AefingScreenProps) {
  const spec = SPECS[practice];
  const [result, setResult] = useKept<number | null>('AefingScreen.result', null);
  const [round, setRound] = useKept('AefingScreen.round', 0);
  const total = spec.rounds[0].length;

  // The result opens at its top with its heading focused, and so does a new round.
  useScreenTop(result !== null ? 'done' : `play-${round}`, { anyWidth: true });

  if (result !== null) {
    return (
      <ResultScreen
        title={spec.title}
        correct={result}
        total={total}
        onMenu={onBack}
        onAgain={() => {
          setResult(null);
          setRound((n) => n + 1);
        }}
      >
        <p>{spec.closing}</p>
        {spec.rounds.length > 1 && <p className="mt-4 text-sm text-warm-700">{NEW_NUMBERS_NOTE}</p>}
      </ResultScreen>
    );
  }

  return (
    <Run
      key={round}
      practice={practice}
      spec={spec}
      onBack={onBack}
      onDone={(correct) => {
        setResult(correct);
        onComplete(correct, total);
      }}
    />
  );
}

// ─────────────────────────────────── the run ───────────────────────────────────

interface RunProps {
  practice: Practice;
  spec: PracticeSpec;
  onBack: () => void;
  onDone: (correct: number) => void;
}

function Run({ practice, spec, onBack, onDone }: RunProps) {
  const run = usePracticeRun(spec.rounds[0].length);
  const { round } = useVersions(practice, run.answered, run.repeating);
  const items = versionAt(spec.rounds, round);
  /** The index of the item whose teaching page has been read. */
  const [read, setRead] = useKept('Run.read', -1);

  const item = items[run.index];
  const teaching = read < run.index ? spec.teaching[run.index] : undefined;

  // A teaching page and the items after it are each a page of their own: it opens at its
  // top with the section's heading focused. From one item to the next the page stays, and
  // the practice frame moves to the new item itself.
  const lastTaught = Object.keys(spec.teaching)
    .map(Number)
    .filter((index) => index <= run.index)
    .reduce((latest, index) => Math.max(latest, index), 0);
  const pageKey = teaching ? `kenna-${run.index}` : `lidir-${lastTaught}`;
  useScreenTop(pageKey, { anyWidth: true });

  return (
    <div className="mx-auto max-w-5xl" data-aefing-page={pageKey}>
      <SectionBar
        title={spec.title}
        onBack={onBack}
        position={teaching ? undefined : { current: run.index + 1, total: run.total }}
      />
      {teaching ? (
        <Teaching
          key={run.index}
          page={teaching}
          opens={run.index === 0}
          onNext={() => setRead(run.index)}
        />
      ) : (
        <ItemCard
          item={item}
          run={run}
          onNext={() => {
            if (run.isLast) {
              onDone(run.correctCount);
              return;
            }
            run.next();
          }}
        />
      )}
    </div>
  );
}

// ───────────────────────────────── a teaching page ─────────────────────────────────

/** An equation that breaks at its arrow and nowhere else. */
function Equation({ text }: { text: string }) {
  const parts = /^(.*?)\s*(→)\s*(.*)$/.exec(text);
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
  if (block.kind === 'text') return <p>{block.text}</p>;
  if (block.kind === 'list') {
    return (
      <ul className="list-disc space-y-1 pl-5">
        {block.items.map((line) => (
          <li key={line}>
            <Powers text={line} />
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div className="space-y-1 rounded-lg bg-warm-50 px-3 py-2 text-center font-mono text-warm-900">
      {block.lines.map((line) => (
        <p key={line}>
          <Equation text={line} />
        </p>
      ))}
    </div>
  );
}

interface TeachingProps {
  page: TeachPage;
  /** The page opens the run: its button begins the items. */
  opens: boolean;
  onNext: () => void;
}

function Teaching({ page, opens, onNext }: TeachingProps) {
  // The page takes the place of the item that led to it, so the second tap of a double
  // tap on that item's button must not carry the student past it unread.
  const armed = useArmedAfter(400);
  return (
    <div className="mx-auto max-w-3xl lg:max-w-5xl" data-teach={page.title}>
      <div className="mb-4 rounded-xl bg-white p-4 shadow-md sm:p-6 phone:mb-3 phone:p-3">
        <h2 className="mb-3 text-lg font-bold text-warm-800 phone:mb-2 phone:text-base">
          {page.title}
        </h2>
        {/* Two columns on a laptop, so the page and its button fit a 1366 by 768 screen
            without a scroll. A block is never cut between the columns. */}
        <div className="text-warm-800 lg:columns-2 lg:gap-10 phone:text-sm">
          {page.blocks.map((block, index) => (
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

// ──────────────────────────────────── the tables ────────────────────────────────────

const CELL = 'px-2 py-1 text-center font-mono';
const HEAD = 'px-2 py-1 font-semibold';
const ROW_HEAD = 'py-1 pr-2 text-left font-normal';

function Table({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <table className="w-full border-collapse text-sm">
      <caption className="mb-1 text-left font-semibold">{caption}</caption>
      {children}
    </table>
  );
}

/** A glass's test beside the same test on water. */
function GlassTest({ glass }: { glass: Glass }) {
  const rows = [
    [TEST_LABELS.before, glass.readings.before, WATER.before],
    [TEST_LABELS.afterAcid, glass.readings.afterAcid, WATER.afterAcid],
    [TEST_LABELS.afterBase, glass.readings.afterBase, WATER.afterBase],
  ] as const;
  return (
    <div data-glass-test>
      <Table caption={TEST_LABELS.caption}>
        <thead>
          <tr className="border-b-2 border-blue-200">
            <th scope="col" className="py-1 pr-2 text-left font-semibold">
              {TEST_LABELS.reading}
            </th>
            <th scope="col" className={HEAD}>
              {TEST_LABELS.glass}
            </th>
            <th scope="col" className={HEAD}>
              {TEST_LABELS.water}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, here, water]) => (
            <tr key={label} className="border-b border-blue-200 last:border-b-0">
              <th scope="row" className={ROW_HEAD}>
                {label}
              </th>
              <td className={`${CELL} font-semibold`}>{ph(here)}</td>
              <td className={CELL}>{ph(water)}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

/** The three buffers after the same addition. */
function CapacityTable({ rows }: { rows: CapacityRow[] }) {
  return (
    <div data-capacity-table>
      <Table caption={CAPACITY_LABELS.caption}>
        <thead>
          <tr className="border-b-2 border-blue-200">
            <th scope="col" className="py-1 pr-2 text-left font-semibold">
              {CAPACITY_LABELS.name}
            </th>
            <th scope="col" className={HEAD}>
              {CAPACITY_LABELS.before}
            </th>
            <th scope="col" className={HEAD}>
              {CAPACITY_LABELS.after}
            </th>
            <th scope="col" className={HEAD}>
              {CAPACITY_LABELS.shift}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name} className="border-b border-blue-200 last:border-b-0">
              <th scope="row" className={`${ROW_HEAD} font-semibold`}>
                {row.name}
              </th>
              <td className={CELL}>{ph(row.before)}</td>
              <td className={CELL}>{ph(row.after)}</td>
              <td className={`${CELL} font-semibold`}>{ph(row.shift)}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

/** What a recipe's test showed. */
function RecipeTestTable({
  order,
  test,
  own,
}: {
  order: Order;
  test: RecipeTest;
  /** The student's own recipe, not the one printed as an answer. */
  own: boolean;
}) {
  const rows = [
    [RECIPE_LABELS.before, test.before],
    [RECIPE_LABELS.after(order), test.after],
    [RECIPE_LABELS.shift, test.shift],
  ] as const;
  return (
    <div data-recipe-test>
      <Table caption={own ? RECIPE_LABELS.own : RECIPE_LABELS.model}>
        <tbody>
          {rows.map(([label, value]) => (
            <tr key={label} className="border-b border-blue-200 last:border-b-0">
              <th scope="row" className={ROW_HEAD}>
                {label}
              </th>
              <td className={`${CELL} font-semibold`}>{ph(value)}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

// ───────────────────────────────────── an item ─────────────────────────────────────

/** The order an item belongs to, stated above its prompt. */
function OrderCard({ order }: { order: Order }) {
  return (
    <div
      className="mb-3 rounded-lg border border-warm-300 bg-white px-3 py-2 text-sm text-warm-800 phone:mb-2 phone:px-2.5 phone:py-1.5 phone:text-xs"
      data-order-card={order.number}
    >
      <p className="font-bold text-warm-900">{order.title}</p>
      <ul className="list-disc pl-5">
        {order.lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}

interface NumberFieldProps {
  inputRef: RefObject<HTMLInputElement | null>;
  name: string;
  value: string;
  onChange: (value: string) => void;
  /** Enter was pressed once: go on to the next field, or check. */
  onEnter: () => void;
  last: boolean;
  disabled: boolean;
  className?: string;
}

function NumberField({
  inputRef,
  name,
  value,
  onChange,
  onEnter,
  last,
  disabled,
  className = '',
}: NumberFieldProps) {
  return (
    <input
      ref={inputRef}
      {...DECIMAL_INPUT_PROPS}
      autoComplete="off"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={(event) => {
        // One press acts once: a key held down repeats, and the repeats are not presses.
        if (!isEnterPress(event)) return;
        event.preventDefault();
        onEnter();
      }}
      enterKeyHint={last ? 'done' : 'next'}
      disabled={disabled}
      aria-label={name}
      className={`${FIELD} ${className}`}
    />
  );
}

interface ItemCardProps {
  item: Item;
  run: ReturnType<typeof usePracticeRun>;
  onNext: () => void;
}

function ItemCard({ item, run, onNext }: ItemCardProps) {
  const [picked, setPicked] = useKept<string | null>('ItemCard.picked', null);
  const [entry, setEntry] = useKept('ItemCard.entry', '');
  /** The second field of a recipe: the mól of the base. */
  const [second, setSecond] = useKept('ItemCard.second', '');
  /** What the last wrong try was told about itself. */
  const [said, setSaid] = useKept('ItemCard.said', '');
  /** What the test of the recipe last checked showed. */
  const [tested, setTested] = useKept<RecipeTest | null>('ItemCard.tested', null);
  // An entry that cannot be read is not a try: the field stays open and the answer hidden.
  const [invalid, setInvalid] = useKept<InvalidReason | null>('ItemCard.invalid', null);
  const [refusals, setRefusals] = useKept('ItemCard.refusals', 0);
  const [retries, setRetries] = useKept('ItemCard.retries', 0);

  const questionId = useId();
  const groupRef = useRef<HTMLDivElement>(null);
  const answerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const secondRef = useRef<HTMLInputElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  /** The field a refused entry sends the student back to. */
  const refused = useRef<RefObject<HTMLInputElement | null>>(inputRef);

  // The message about an entry that cannot be read opens between the fields and Athuga: a
  // phone keeps both on screen, and focus goes back to the field at fault.
  const shownRefusals = useRef(refusals);
  useLayoutEffect(() => {
    if (shownRefusals.current === refusals) return;
    shownRefusals.current = refusals;
    revealSpan(checkRef.current, [answerRef.current, alertRef.current]);
    focusTarget(refused.current.current);
  }, [refusals]);

  const typed = item.kind === 'addition' || item.kind === 'ratio' || item.kind === 'recipe';
  // Two options leave nothing for a second try, so a wrong pick gets the answer at once.
  const oneTry = item.kind === 'glass';

  const refuse = (reason: InvalidReason, field: RefObject<HTMLInputElement | null>) => {
    refused.current = field;
    setInvalid(reason);
    setRefusals((n) => n + 1);
  };

  const check = () => {
    if (run.answered) return;
    if (item.kind === 'glass') {
      if (picked === null) return;
      run.check(picked === glassAnswer(item.glass));
      return;
    }
    if (item.kind === 'choice') {
      if (picked === null) return;
      const right = picked === item.right;
      setSaid(right ? '' : (item.options.find((option) => option.id === picked)?.look ?? ''));
      run.check(right);
      return;
    }
    if (item.kind === 'recipe') {
      const blank = [entry, second].map((text) => text.trim() === '');
      if (blank[0] || blank[1]) {
        refuse('tomt', blank[0] ? inputRef : secondRef);
        return;
      }
      const acid = parseStudentNumber(entry);
      const base = parseStudentNumber(second);
      // A negative amount is no amount, and a recipe of nothing is no recipe.
      const unread = [acid, base].map((value) => !Number.isFinite(value) || value < 0);
      if (unread[0] || unread[1]) {
        refuse('olaesilegt', unread[0] ? inputRef : secondRef);
        return;
      }
      if (acid + base === 0) {
        refuse('tomt', inputRef);
        return;
      }
      setInvalid(null);
      const test = testRecipe(item.order.spec, acid, base);
      setTested(test);
      setSaid(test.passes ? '' : recipeVerdict(item.order, test));
      run.check(test.passes);
      return;
    }
    const value = parseStudentNumber(entry);
    if (!Number.isFinite(value)) {
      refuse(entry.trim() === '' ? 'tomt' : 'olaesilegt', inputRef);
      return;
    }
    setInvalid(null);
    if (item.kind === 'addition') {
      const right = gradeAddition(item.item, value);
      setSaid(right ? '' : additionVerdict(item.item, value));
      run.check(right);
      return;
    }
    const right = gradeRatio(item.order, value);
    setSaid(right ? '' : ratioVerdict(item.order, value));
    run.check(right);
  };

  // What was picked or typed stays, so the student corrects it.
  const retry = () => {
    run.retry();
    setRetries((n) => n + 1);
  };

  // The component stays mounted from one item to the next, so that the practice frame can
  // move to the new item: the next one starts clean here.
  const next = () => {
    setPicked(null);
    setEntry('');
    setSecond('');
    setSaid('');
    setTested(null);
    setInvalid(null);
    onNext();
  };

  /** The answer is out: right, printed after a second wrong try, or the one try is spent. */
  const final = run.answered && (run.isRight || run.showAnswer || oneTry);

  const answerWords = (): string => {
    if (item.kind === 'glass') {
      const right = glassAnswer(item.glass);
      return rightAnswer(GLASS_OPTIONS.find((option) => option.id === right)?.label ?? '');
    }
    if (item.kind === 'choice') {
      return rightAnswer(item.options.find((option) => option.id === item.right)?.label ?? '');
    }
    if (item.kind === 'addition') return rightAnswer(additionAnswer(item.item));
    if (item.kind === 'ratio') return rightAnswer(ph(item.order.ratio));
    return modelAnswer(item.order);
  };
  // A first wrong try is told about itself and never the answer.
  const explanation = !run.answered || run.isRight ? '' : final ? answerWords() : said;

  const order = item.kind === 'glass' || item.kind === 'addition' ? undefined : item.order;

  const lead =
    item.kind === 'glass'
      ? GLASS_LEAD
      : item.kind === 'addition'
        ? additionLead(item.item)
        : item.lead;
  const question =
    item.kind === 'glass'
      ? GLASS_QUESTION
      : item.kind === 'addition'
        ? ADDITION_QUESTION
        : item.question;
  const list =
    item.kind === 'glass' ? item.glass.contents : item.kind === 'choice' ? item.list : undefined;
  const after =
    item.kind === 'glass'
      ? GLASS_READS(item.glass)
      : item.kind === 'choice'
        ? item.after
        : undefined;

  const prompt = (
    <div className="space-y-2 rounded-xl border-2 border-warm-200 bg-warm-50 p-4 phone:space-y-1.5 phone:p-3">
      {lead && <p className="text-sm text-warm-700">{lead}</p>}
      {list && (
        <ul className="list-disc pl-5 text-sm text-warm-900" data-item-list>
          {list.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
      {after && <p className="text-sm text-warm-700">{after}</p>}
      <p id={questionId} className="font-semibold text-warm-900" data-item-question>
        {question}
      </p>
    </div>
  );

  const entryAlert = !run.answered && invalid && (
    <div className="mt-3 phone:mt-2">
      <EntryAlert
        alertRef={alertRef}
        reason={invalid}
        empty={item.kind === 'recipe' ? RECIPE_EMPTY : ENTRY_EMPTY}
        unreadable={item.kind === 'recipe' ? RECIPE_UNREADABLE : ENTRY_UNREADABLE}
      />
    </div>
  );

  let control: ReactNode;
  if (item.kind === 'glass') {
    control = (
      <OptionList
        options={GLASS_OPTIONS.map(({ id, label }) => ({ id, label }))}
        label={question}
        selected={picked}
        onSelect={setPicked}
        disabled={run.answered}
        groupRef={groupRef}
        className="grid-cols-2"
        centered
        large
      />
    );
  } else if (item.kind === 'choice') {
    control = (
      <OptionList
        options={item.options.map(({ id, label }) => ({ id, label }))}
        label={question}
        selected={picked}
        onSelect={setPicked}
        disabled={run.answered}
        groupRef={groupRef}
      />
    );
  } else if (item.kind === 'recipe') {
    const fields = recipeFields(item.order);
    control = (
      <>
        <div
          ref={answerRef}
          role="group"
          aria-labelledby={questionId}
          className="grid grid-cols-2 items-end gap-3 phone:gap-2"
        >
          <label className="block text-sm text-warm-800">
            <span className="mb-1 block">{fields.acid}</span>
            <NumberField
              inputRef={inputRef}
              name={fields.acid}
              value={entry}
              onChange={setEntry}
              onEnter={() => focusTarget(secondRef.current)}
              last={false}
              disabled={run.answered}
              className="w-full"
            />
          </label>
          <label className="block text-sm text-warm-800">
            <span className="mb-1 block">{fields.base}</span>
            <NumberField
              inputRef={secondRef}
              name={fields.base}
              value={second}
              onChange={setSecond}
              onEnter={() => checkRef.current?.click()}
              last
              disabled={run.answered}
              className="w-full"
            />
          </label>
        </div>
        {entryAlert}
      </>
    );
  } else {
    control = (
      <>
        <div ref={answerRef} role="group" aria-labelledby={questionId}>
          <div className="flex flex-wrap items-center gap-2 max-sm:gap-1.5">
            <span className="font-mono font-semibold text-warm-800">
              {item.kind === 'addition' ? ADDITION_LABEL : RATIO_LABEL} =
            </span>
            <NumberField
              inputRef={inputRef}
              name={item.kind === 'addition' ? ADDITION_FIELD : RATIO_FIELD}
              value={entry}
              onChange={setEntry}
              onEnter={() => checkRef.current?.click()}
              last
              disabled={run.answered}
              className="max-sm:w-auto max-sm:flex-[0_1_6.5rem] max-sm:px-2"
            />
            <span className="text-sm text-warm-600">{TWO_DECIMALS}</span>
          </div>
        </div>
        {entryAlert}
      </>
    );
  }

  let detail: ReactNode = null;
  if (final) {
    if (item.kind === 'glass') {
      detail = (
        <>
          <GlassTest glass={item.glass} />
          <p className="mt-2">{item.glass.why}</p>
        </>
      );
    } else if (item.kind === 'choice') {
      detail = (
        <>
          {item.rows && <CapacityTable rows={item.rows} />}
          <p className={item.rows ? 'mt-2' : ''}>{item.why}</p>
        </>
      );
    } else if (item.kind === 'addition') {
      detail = additionWhy(item.item);
    } else if (item.kind === 'ratio') {
      detail = <Powers text={ratioWhy(item.order)} />;
    } else {
      // A right recipe is shown its own test; a printed one, the test of the model.
      const own = run.isRight ? tested : null;
      detail = (
        <>
          <RecipeTestTable
            order={item.order}
            test={own ?? item.order.modelTest}
            own={own !== null}
          />
          <p className="mt-2">{RECIPE_WHY}</p>
        </>
      );
    }
  }

  return (
    <div className="rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3" data-aefing-item={item.id}>
      {item.kind === 'glass' && (
        <p className="mb-2 text-sm font-semibold text-warm-600 phone:mb-1.5">
          {glassName(item.number)}
        </p>
      )}
      {order && <OrderCard order={order} />}
      <PracticeFrame
        itemKey={String(run.index)}
        answered={run.answered}
        retries={retries}
        retryFocus={() => (typed ? inputRef.current : groupRef.current)}
        prompt={prompt}
        control={control}
        verdict={
          run.answered ? (
            <div className="space-y-2">
              <FeedbackPanel
                key={`${run.index}-${run.attempts}`}
                feedback={{ isCorrect: run.isRight, explanation }}
                config={{ showExplanation: true }}
              />
              {detail && <VerdictDetail>{detail}</VerdictDetail>}
            </div>
          ) : null
        }
        actions={
          <PracticeActions
            run={oneTry ? { ...run, canRetry: false } : run}
            onCheck={check}
            onRetry={retry}
            onNext={next}
            canCheck={typed ? true : picked !== null}
            checkRef={checkRef}
          />
        }
      />
    </div>
  );
}
