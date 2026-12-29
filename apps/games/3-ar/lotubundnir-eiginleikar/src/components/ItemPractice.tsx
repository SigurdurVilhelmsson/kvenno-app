import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import {
  FeedbackPanel,
  HintButton,
  LabField,
  OptionList,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  Unbroken,
  usePracticeRun,
  type PracticeRun,
} from '@shared/components';
import { elementAt } from '@shared/data/periodic-table';
import {
  formatDecimal,
  parseStudentNumber,
  shuffleArray,
  useArmedSince,
  useScreenTop,
} from '@shared/utils';

import { LINE_VALUE, listed, PLOT_TOLERANCE, plotRight } from '../data/linurit';
import { numbersRight, orderRight, type Item, type NumberItem, type PlotItem } from '../items';
import { OrderPick } from './OrderPick';
import { ZeffGraph, type DrawnLine, type Points } from './ZeffGraph';

export interface SectionProps {
  /** Called once per run, as the result opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

export type Pictures = Readonly<Record<string, (out: boolean) => ReactNode>>;

interface Props extends SectionProps {
  title: string;
  items: readonly Item[];
  /** Pictures under a prompt, by the item's id. Each is told when the answer is out. */
  pictures?: Pictures;
  /** Shown between the last item and the result. */
  closing?: (onDone: () => void) => ReactNode;
}

/** What the student has entered for the item on screen, whatever its kind. */
interface Entry {
  choice: string | null;
  texts: readonly string[];
  order: readonly string[];
  points: Points;
}

const emptyEntry = (item: Item): Entry => ({
  choice: null,
  texts: item.kind === 'number' ? item.fields.map(() => '') : [],
  order: [],
  points: {},
});

const lines = (...parts: (string | undefined)[]) => parts.filter(Boolean).join('\n');

/** `Rétt svar: +5,20`, `Rétt svar: 5, 8 og 2`. */
function answerText(item: Item): string {
  switch (item.kind) {
    case 'choice':
      return item.options.find((o) => o.correct)!.text;
    case 'number':
      return listed(item.fields.map((f) => `{${numberText(item, f.answer)}}`));
    case 'order':
      return item.order.join(' < ');
    case 'plot':
      return listed(
        item.open.map(
          (z) => `{${elementAt(z).symbol} við ${formatDecimal(LINE_VALUE[item.line](z))}}`
        )
      );
  }
}

const numberText = (item: NumberItem, value: number) => {
  const field = item.fields[0];
  const digits = item.tolerance > 0 ? formatDecimal(value, 2) : formatDecimal(value);
  return `${field.prefix ?? ''}${digits}${field.unit === 'pm' ? ' pm' : ''}`;
};

/**
 * A counted section: its items one after another in the shared practice loop, whatever their
 * kind, and the result. The four kinds are a choice, one or more numbers, an order of size and
 * points on the graph.
 */
export function ItemPractice({ title, items, pictures = {}, closing, onComplete, onBack }: Props) {
  const run = usePracticeRun(items.length);
  const [closed, setClosed] = useState(false);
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
          run.restart();
        }}
      />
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

  const item = items[run.index];
  return (
    <div className="mx-auto max-w-5xl">
      <SectionBar
        title={title}
        onBack={onBack}
        position={{ current: run.index + 1, total: run.total }}
      />
      <div className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
        <OneItem run={run} item={item} picture={pictures[item.id]} />
      </div>
    </div>
  );
}

function OneItem({
  run,
  item,
  picture,
}: {
  run: PracticeRun;
  item: Item;
  picture?: (out: boolean) => ReactNode;
}) {
  const { index, answered } = run;
  const [shownItem, setShownItem] = useState(item);
  const [entry, setEntry] = useState<Entry>(() => emptyEntry(item));
  const [invalid, setInvalid] = useState(false);
  const [hint, setHint] = useState(false);
  const [retries, setRetries] = useState(0);
  const controlRef = useRef<HTMLDivElement>(null);
  // A new item starts empty in the same render, so none is drawn with the last one's entries.
  if (shownItem !== item) {
    setShownItem(item);
    setEntry(emptyEntry(item));
    setInvalid(false);
    setHint(false);
  }

  const change = (part: Partial<Entry>) => {
    setInvalid(false);
    setEntry((now) => ({ ...now, ...part }));
  };

  // The options of an item come in a fresh order each time it is opened, unless it keeps its own.
  const options = useMemo(
    () =>
      item.kind === 'choice'
        ? (item.inOrder ? item.options : shuffleArray([...item.options])).map((o) => ({
            id: o.id,
            label: o.text,
          }))
        : [],
    [item]
  );

  const numbers = entry.texts.map(parseStudentNumber);
  /** The answer may be shown: after a right one, or a second wrong one. */
  const out = answered && (run.isRight || run.showAnswer);

  const canCheck = {
    choice: entry.choice !== null,
    number: entry.texts.length > 0 && entry.texts.every((text) => text.trim() !== ''),
    order: item.kind === 'order' && entry.order.length === item.order.length,
    plot: item.kind === 'plot' && item.open.every((z) => z in entry.points),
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
    } else {
      run.check(plotRight(item, entry.points));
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
      case 'plot':
        return item.slip(entry.points);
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
          'input, [aria-checked="true"], [role="slider"]'
        ) ?? null
      }
      prompt={
        <div data-item={item.id}>
          <p className="text-lg font-bold leading-snug text-warm-800 phone:text-base phone:leading-snug">
            <Unbroken text={item.prompt} />
          </p>
          {item.given?.split('\n').map((line) => (
            <p key={line} className="mt-1 text-sm text-warm-700">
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
          {item.kind === 'number' && (
            <Fields
              item={item}
              texts={entry.texts}
              onChange={(texts) => change({ texts })}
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
          {item.kind === 'plot' && (
            <Plot
              item={item}
              points={entry.points}
              onChange={(points) => change({ points })}
              answered={answered}
              out={out}
            />
          )}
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
  onChange,
  onEnter,
  disabled,
  invalid,
}: {
  item: NumberItem;
  texts: readonly string[];
  onChange: (texts: string[]) => void;
  onEnter: () => void;
  disabled: boolean;
  invalid: boolean;
}) {
  return (
    <div className="space-y-2">
      {item.fields.map((field, i) => (
        <LabField
          key={`${item.id}-${field.label}`}
          label={field.label}
          unit={field.unit ?? ''}
          prefix={field.prefix}
          value={texts[i] ?? ''}
          onChange={(text) => onChange(texts.map((now, at) => (at === i ? text : now)))}
          onEnter={onEnter}
          disabled={disabled}
        />
      ))}
      {item.tolerance > 0 && (
        <p className="text-xs text-warm-600">Vikmörk: ±{formatDecimal(item.tolerance)}</p>
      )}
      {invalid && (
        <p role="alert" className="text-sm font-semibold text-amber-800">
          Skrifaðu tölu í {item.fields.length > 1 ? 'hvern reit' : 'reitinn'}, til dæmis 3 eða 2,5.
        </p>
      )}
    </div>
  );
}

function Plot({
  item,
  points,
  onChange,
  answered,
  out,
}: {
  item: PlotItem;
  points: Points;
  onChange: (points: Points) => void;
  answered: boolean;
  out: boolean;
}) {
  const upTo = Math.max(...item.open);
  const over = Array.from({ length: upTo - 2 }, (_, i) => i + 3);
  // Slater's line is drawn beside the simple one, which the student has already placed.
  const beside: DrawnLine[] = item.line === 'slater' ? [{ id: 'simple', over }] : [];
  const shown: DrawnLine[] = [...beside, { id: item.line, over: out ? over : item.drawn }];
  const names = item.open.map((z) => elementAt(z).symbol);
  return (
    <div className="space-y-1">
      <ZeffGraph
        lines={shown}
        names={item.line === 'slater' ? 'key' : undefined}
        points={points}
        open={item.open}
        onPlace={answered ? undefined : (z, value) => onChange({ ...points, [z]: value })}
        label={
          answered
            ? `Línurit yfir virka kjarnhleðslu. Punktarnir þínir: ${listed(
                item.open.map(
                  (z) => `${elementAt(z).symbol} við ${formatDecimal(points[z] ?? 0, 1)}`
                )
              )}.`
            : `Línurit: merktu ${listed(names)}`
        }
      />
      {!answered && (
        <p className="text-xs text-warm-600">
          Ýttu á línurnar þrjár eða dragðu punktana. Vikmörk: ±{formatDecimal(PLOT_TOLERANCE)}
        </p>
      )}
    </div>
  );
}
