import { useEffect, useRef, type ReactNode } from 'react';

import { useKept, useKeptMemo } from '../../hooks/useKept';
import { useArmedSince } from '../../utils/armed';
import { parseStudentNumber } from '../../utils/numbers';
import { useScreenTop } from '../../utils/reveal';
import { gradeScientific } from '../../utils/scientific';
import { shuffleArray } from '../../utils/shuffle';
import { FeedbackPanel } from '../FeedbackPanel';
import { ScientificInput } from '../ScientificInput';
import { Unbroken } from './ExplorePage';
import {
  fieldAnswer,
  numbersRight,
  orderRight,
  orderText,
  severalRight,
  severalSlip,
  toleranceText,
  withVersions,
  type NumberItem,
  type PracticeItem,
} from './items';
import { LabField } from './LabBench';
import { hasNuclide } from './NuclideText';
import { OptionList } from './OptionList';
import { OrderPick } from './OrderPick';
import { HintButton, PracticeActions } from './PracticeActions';
import { PracticeFrame } from './PracticeFrame';
import { ResultScreen } from './ResultScreen';
import { SectionBar } from './SectionBar';
import { usePracticeRun, type PracticeRun } from './usePracticeRun';
import { NEW_NUMBERS_NOTE, useVersions, versionAt } from './useVersions';

/** What the menu hands every counted section. */
export interface SectionProps {
  /** Called once per run, as the result opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

export type ItemPictures = Readonly<Record<string, (out: boolean) => ReactNode>>;

export interface ItemControlProps<Entry> {
  entry: Entry;
  onChange: (entry: Entry) => void;
  /** The answer has been checked: nothing can be changed. */
  answered: boolean;
  /** The right answer may be shown. */
  out: boolean;
}
/** The controls of a section's `custom` items, by the item's id. */
export type ItemControls = Readonly<
  Record<string, (props: ItemControlProps<unknown>) => ReactNode>
>;

export interface ItemPracticeProps extends SectionProps {
  title: string;
  items: readonly PracticeItem[];
  /** Pictures under a prompt, by the item's id. Each is told when the answer is out. */
  pictures?: ItemPictures;
  controls?: ItemControls;
  /** Shown between the last item and the result. */
  closing?: (onDone: () => void) => ReactNode;
}

/** What the student has entered for the item on screen, whatever its kind. */
interface Entry {
  choice: string | null;
  chosen: ReadonlySet<string>;
  texts: readonly string[];
  /** The power of ten beside each text, for the fields that ask for one. */
  powers: readonly string[];
  order: readonly string[];
  custom: unknown;
}

const emptyEntry = (item: PracticeItem): Entry => ({
  choice: null,
  chosen: new Set(),
  texts: item.kind === 'number' ? item.fields.map(() => '') : [],
  powers: item.kind === 'number' ? item.fields.map(() => '') : [],
  order: [],
  custom: item.kind === 'custom' ? item.empty : null,
});

const lines = (...parts: (string | undefined)[]) => parts.filter(Boolean).join('\n');

/** `a`, `a og b`, `a, b og c`. */
const listed = (names: readonly string[]): string =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} og ${names.at(-1)}`;

/** A field's `unit` may be what its count is multiplied by, which is no part of the answer. */
const unitOf = (unit: string | undefined) => (unit && !/^[·×]/.test(unit) ? ` ${unit}` : '');

/** `Rétt svar: +5,20`, `Rétt svar: 5, 8 og 2`. */
function answerText(item: PracticeItem): string {
  switch (item.kind) {
    case 'choice':
      return item.options.find((o) => o.correct)!.text;
    case 'several':
      return listed(item.options.filter((o) => o.correct).map((o) => o.text));
    case 'number':
      return listed(item.fields.map((f, i) => `{${fieldAnswer(item, i)}${unitOf(f.unit)}}`));
    case 'order':
      return orderText(item, item.order);
    case 'custom':
      return item.answer;
  }
}

/** What the fields hold, as numbers. NaN for one that cannot be read. */
const readFields = (item: NumberItem, entry: Entry): number[] =>
  item.fields.map((field, i) => {
    if (!field.scientific) return parseStudentNumber(entry.texts[i]);
    const typed = { mantissa: entry.texts[i], exponent: entry.powers[i] };
    const { outcome, value } = gradeScientific(typed, field.answer);
    return outcome === 'ogilt' ? NaN : value;
  });

/**
 * A counted section: its items one after another in the shared practice loop, whatever their
 * kind, and the result.
 */
export function ItemPractice({
  title,
  items,
  pictures = {},
  controls = {},
  closing,
  onComplete,
  onBack,
}: ItemPracticeProps) {
  const run = usePracticeRun(items.length);
  const [closed, setClosed] = useKept('ItemPractice.closed', false);
  const hasVersions = items.some((item) => item.versions);
  // The first item's id names the section, since a title may be reworded.
  const { round, renew } = useVersions(items[0].id, hasVersions && run.answered);
  const showClosing = run.done && closing !== undefined && !closed;
  const showResult = run.done && !showClosing;

  // The result is recorded as its screen opens, once.
  const report = useRef(onComplete);
  report.current = onComplete;
  const { correctCount, total } = run;
  useEffect(() => {
    if (run.done) report.current(correctCount, total);
  }, [run.done, correctCount, total]);

  useScreenTop(showResult ? 'result' : showClosing ? 'closing' : 'play', { anyWidth: true });

  if (showResult) {
    return (
      <ResultScreen
        title={title}
        correct={run.correctCount}
        total={run.total}
        onMenu={onBack}
        onAgain={() => {
          setClosed(false);
          if (run.restart().fresh) renew();
        }}
      >
        {hasVersions && <p className="mt-4 text-sm text-warm-700">{NEW_NUMBERS_NOTE}</p>}
      </ResultScreen>
    );
  }

  if (showClosing) {
    return (
      <div className="mx-auto max-w-5xl">
        <SectionBar title={title} onBack={onBack} />
        {closing(() => setClosed(true))}
      </div>
    );
  }

  const item = versionAt(withVersions(items[run.index]), round);
  return (
    <div className="mx-auto max-w-5xl">
      <SectionBar
        title={title}
        onBack={onBack}
        position={{ current: run.index + 1, total: run.total }}
      />
      <div className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
        <OneItem run={run} item={item} picture={pictures[item.id]} control={controls[item.id]} />
      </div>
    </div>
  );
}

function OneItem({
  run,
  item,
  picture,
  control,
}: {
  run: PracticeRun;
  item: PracticeItem;
  picture?: ItemPictures[string];
  control?: ItemControls[string];
}) {
  const { index, answered } = run;
  const [shownItem, setShownItem] = useKept('OneItem.shownItem', item.id);
  const [saved, setEntry] = useKept<Entry>('OneItem.saved', () => emptyEntry(item));
  const [invalid, setInvalid] = useKept('OneItem.invalid', false);
  const [hint, setHint] = useKept('OneItem.hint', false);
  const [retries, setRetries] = useKept('OneItem.retries', 0);
  const controlRef = useRef<HTMLDivElement>(null);
  // A new item starts empty in the same render, so none is drawn with the last one's entries.
  const entry = shownItem === item.id ? saved : emptyEntry(item);
  if (shownItem !== item.id) {
    setShownItem(item.id);
    setEntry(emptyEntry(item));
    setInvalid(false);
    setHint(false);
  }

  const change = (part: Partial<Entry>) => {
    setInvalid(false);
    setEntry((now) => ({ ...now, ...part }));
  };

  // The options of an item come in a fresh order each time it is opened, unless it keeps its own.
  const options = useKeptMemo(
    'OneItem.options',
    () =>
      item.kind === 'choice' || item.kind === 'several'
        ? (item.kind === 'choice' && item.inOrder
            ? item.options
            : shuffleArray([...item.options])
          ).map((o) => ({
            id: o.id,
            label: <Unbroken text={o.text} />,
          }))
        : [],
    [item]
  );

  const numbers = item.kind === 'number' ? readFields(item, entry) : [];
  /** The answer may be shown: after a right one, or a second wrong one. */
  const out = answered && (run.isRight || run.showAnswer);

  const canCheck = {
    choice: entry.choice !== null,
    several: entry.chosen.size > 0,
    number:
      item.kind === 'number' &&
      item.fields.every(
        (field, i) =>
          entry.texts[i]?.trim() && (!field.scientific || Boolean(entry.powers[i]?.trim()))
      ),
    order: item.kind === 'order' && entry.order.length === item.order.length,
    custom: item.kind === 'custom' && item.ready(entry.custom),
  }[item.kind];

  // Focus goes back to the first field after `Reyna aftur`, so a held Enter there would spend
  // the second try on the same entry.
  const afterRetry = useArmedSince();
  const check = afterRetry.guard(() => {
    if (answered || !canCheck) return;
    if (item.kind === 'choice') {
      run.check(item.options.some((o) => o.id === entry.choice && o.correct));
    } else if (item.kind === 'number') {
      if (numbers.some(Number.isNaN)) {
        setInvalid(true);
        return;
      }
      run.check(numbersRight(item, numbers));
    } else if (item.kind === 'order') {
      run.check(orderRight(item, entry.order));
    } else if (item.kind === 'several') {
      run.check(severalRight(item, entry.chosen));
    } else {
      run.check(item.isRight(entry.custom));
    }
  });

  const slip = (): string => {
    switch (item.kind) {
      case 'choice':
        return item.options.find((o) => o.id === entry.choice)!.why;
      case 'number':
        return item.slip(numbers);
      case 'order':
        return item.slip(entry.order);
      case 'several':
        return severalSlip(item, entry.chosen);
      case 'custom':
        return item.slip(entry.custom);
    }
  };
  const worked = () =>
    item.kind === 'choice' ? item.options.find((o) => o.correct)!.why : item.worked;
  const reason = () =>
    run.isRight
      ? worked()
      : run.showAnswer
        ? lines(`Rétt svar: ${answerText(item)}`, worked())
        : slip();

  return (
    <PracticeFrame
      itemKey={String(index)}
      answered={answered}
      retries={retries}
      retryFocus={() =>
        controlRef.current?.querySelector<HTMLElement>(
          'input:not([type="checkbox"]), [aria-checked="true"], [role="slider"], [data-retry-focus]'
        ) ?? null
      }
      prompt={
        <div data-item={item.id}>
          <p className="text-lg font-bold leading-snug text-warm-800 phone:text-base phone:leading-snug">
            <Unbroken text={item.prompt} />
          </p>
          {item.given?.split('\n').map((line) => (
            // The two small numbers of a nuclide are read off it, so an equation of them is larger.
            <p
              key={line}
              className={`mt-1 ${
                line.startsWith('{') && hasNuclide(line)
                  ? 'text-lg font-semibold text-warm-800'
                  : 'text-sm text-warm-700'
              }`}
            >
              <Unbroken text={line} />
            </p>
          ))}
          {picture && <div className="mt-3 phone:mt-2">{picture(out)}</div>}
          {hint && item.hint && !out && (
            <p
              className="mt-3 rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-900 phone:mt-2 phone:p-2"
              data-hint
            >
              <Unbroken text={item.hint} />
            </p>
          )}
        </div>
      }
      control={
        <div ref={controlRef}>
          {item.kind === 'choice' && (
            <OptionList
              label={item.prompt.replace(/[{}]/g, '')}
              options={options}
              selected={entry.choice}
              onSelect={(choice) => change({ choice })}
              disabled={answered}
            />
          )}
          {item.kind === 'several' && (
            <OptionList
              multiple
              label={item.prompt.replace(/[{}]/g, '')}
              options={options}
              selected={entry.chosen}
              onSelect={(id) => {
                const chosen = new Set(entry.chosen);
                if (!chosen.delete(id)) chosen.add(id);
                change({ chosen });
              }}
              disabled={answered}
            />
          )}
          {item.kind === 'number' && (
            <Fields
              item={item}
              texts={entry.texts}
              powers={entry.powers}
              onChange={change}
              onEnter={check}
              disabled={answered}
              invalid={invalid}
            />
          )}
          {item.kind === 'order' && (
            <OrderPick
              item={item}
              order={entry.order}
              onChange={(order) => change({ order })}
              disabled={answered}
            />
          )}
          {item.kind === 'custom' &&
            control?.({
              entry: entry.custom,
              onChange: (custom) => change({ custom }),
              answered,
              out,
            })}
        </div>
      }
      verdict={
        answered ? (
          <FeedbackPanel
            key={`${index}-${run.attempts}`}
            feedback={{ isCorrect: run.isRight, explanation: <Unbroken text={reason()} /> }}
            config={{ showExplanation: true }}
          />
        ) : null
      }
      actions={
        <PracticeActions
          run={run}
          onCheck={check}
          onRetry={() => {
            afterRetry.mark();
            run.retry();
            setRetries((n) => n + 1);
          }}
          onNext={run.next}
          canCheck={canCheck}
          secondary={item.hint && !hint ? <HintButton onClick={() => setHint(true)} /> : undefined}
        />
      }
    />
  );
}

function Fields({
  item,
  texts,
  powers,
  onChange,
  onEnter,
  disabled,
  invalid,
}: {
  item: NumberItem;
  texts: readonly string[];
  powers: readonly string[];
  onChange: (part: { texts: string[] } | { powers: string[] }) => void;
  onEnter: () => void;
  disabled: boolean;
  invalid: boolean;
}) {
  const put = (all: readonly string[], i: number, text: string) =>
    all.map((now, at) => (at === i ? text : now));
  const tolerance = toleranceText(item);
  const powerAsked = item.fields.some((field) => field.scientific);
  return (
    <div className="space-y-2">
      {item.fields.map((field, i) =>
        field.scientific ? (
          <ScientificInput
            key={`${item.id}-${field.label}`}
            prefix={`${field.label} =`}
            label={field.label}
            mantissa={texts[i] ?? ''}
            exponent={powers[i] ?? ''}
            onMantissaChange={(text) => onChange({ texts: put(texts, i, text) })}
            onExponentChange={(text) => onChange({ powers: put(powers, i, text) })}
            mantissaPlaceholder=""
            exponentPlaceholder=""
            disabled={disabled}
            onSubmit={onEnter}
          />
        ) : (
          <LabField
            key={`${item.id}-${field.label}`}
            label={field.label}
            unit={field.unit ?? ''}
            prefix={field.prefix}
            signed={field.signed}
            value={texts[i] ?? ''}
            onChange={(text) => onChange({ texts: put(texts, i, text) })}
            onEnter={onEnter}
            disabled={disabled}
          />
        )
      )}
      {tolerance && <p className="text-xs text-warm-600">{tolerance}</p>}
      {invalid && (
        <p role="alert" className="text-sm font-semibold text-amber-800">
          {powerAsked
            ? 'Í fyrri reitinn fer tala, til dæmis 2,5, og í þann seinni veldisvísirinn, sem er heil tala.'
            : `Skrifaðu tölu í ${item.fields.length > 1 ? 'hvern reit' : 'reitinn'}, til dæmis 3 eða 2,5.`}
        </p>
      )}
    </div>
  );
}
