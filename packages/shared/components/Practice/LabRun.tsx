import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';

import { useKept } from '../../hooks/useKept';
import { useArmedSince } from '../../utils/armed';
import {
  choiceReason,
  type FactSheet,
  type Lab,
  type Prediction,
  type RunItem,
  type Typed,
  type Verdict,
} from '../../utils/labRun';
import {
  focusTarget,
  revealSpan,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '../../utils/reveal';
import { FeedbackPanel } from '../FeedbackPanel';
import { LabAction, LabBench, LabField, LabRecord, type LabRecordRow } from './LabBench';
import { OptionList } from './OptionList';
import { Powers } from './Powers';
import { PracticeActions } from './PracticeActions';
import { PredictionStep } from './PredictionStep';
import { ResultScreen } from './ResultScreen';
import { SectionBar } from './SectionBar';
import { EntryAlert } from './StepParts';
import { usePracticeRun } from './usePracticeRun';

/** The tools of a lab side by side, standing on one line. */
export function LabToolRow({ children }: { children: ReactNode }) {
  return <div className="flex items-end justify-center gap-4 phone:gap-2">{children}</div>;
}

/**
 * A few numbers set beside the field they are needed for, with a line under them where one is
 * given. The caption is never set in capitals: it may hold a formula, and `PV = nRT` or `pH`
 * would read as something else.
 */
export function LabFacts({ caption, rows, note }: FactSheet) {
  return (
    <div data-facts>
      <p className="mb-1 text-xs font-bold text-warm-600">{caption}</p>
      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
        {rows.map(([name, value]) => (
          <div key={name} className="contents">
            <dt className="font-semibold text-warm-700">{name}</dt>
            <dd className="text-right tabular-nums text-warm-900">{value}</dd>
          </div>
        ))}
      </dl>
      {note && (
        <p className="mt-2 text-sm text-warm-900" data-facts-note>
          {note}
        </p>
      )}
    </div>
  );
}

/** Where the group has got to, for the parts a lab screen draws itself. */
export interface LabRunState<Id extends string, LabId extends string, LineId extends string> {
  item: RunItem<Id, LabId, LineId>;
  index: number;
  /** The acts done at each station. */
  labDone: Record<LabId, number>;
  /** The acts done at this item's station, and whether more are left. */
  acts: number;
  inLab: boolean;
  /** Whether an item is behind the group, or settled now. */
  resolved: (id: Id) => boolean;
  /** Whether a prediction has been made and seen. */
  predicted: (id: string) => boolean;
  /** The numbers the item is worked out from, ready to place; null where it has none. */
  sheet: ReactNode;
}

/** One lab screen: its words and numbers from its data file, and the parts it draws. */
export interface LabRunConfig<Id extends string, LabId extends string, LineId extends string> {
  title: string;
  /**
   * The page behind the screen, where the game's sections each bring their own. Left out
   * where the game frames its screens itself: the screen then stands in that frame.
   */
  page?: string;
  items: RunItem<Id, LabId, LineId>[];
  labs: Record<LabId, Lab>;
  facts: Partial<Record<Id, FactSheet>>;
  /** The lines of the Mæliblað, each with what it holds once written. */
  record: { key: LineId; label: string; value: string }[];
  /** Predictions, not counted, each before the item it names and in this order. */
  predictions: Prediction[];
  judge: (item: RunItem<Id, LabId, LineId>, typed: Typed) => Verdict;
  /** Which lines of the Mæliblað are written by now. */
  written: (state: LabRunState<Id, LabId, LineId>) => Record<LineId, boolean>;
  /** What stands beside the question: the tools, or the numbers it is worked out from. */
  apparatus: (state: LabRunState<Id, LabId, LineId>) => ReactNode;
  /** Whether that is the tools (`Tækin`) and not numbers (`Gögn`). */
  usesTools: (state: LabRunState<Id, LabId, LineId>) => boolean;
  /** The picture under a prediction's words until it is revealed, and what it reveals. */
  predictionView: (id: string, revealed: boolean) => ReactNode;
  /** The lines of the result screen. */
  result: ReactNode;
}

/** What the game's App hands a lab: the way back, and where the count goes. */
export interface LabRunEvents {
  onBack: () => void;
  /** Called once, when the result opens. */
  onComplete: (correct: number, total: number) => void;
}

interface Props<
  Id extends string,
  LabId extends string,
  LineId extends string,
> extends LabRunEvents {
  config: LabRunConfig<Id, LabId, LineId>;
}

/**
 * A class lab as a run of counted items with predictions that are not counted: the acts at
 * the bench, the question that follows them, the Mæliblað filling in beside it, and the
 * result. A lab screen is this with its own data file, engine and drawings: Blöðrutilraunin
 * and Magnesíumtilraunin in Gaslögmál, Jafnvægistilraunin in Hliðrun jafnvægis.
 *
 * A question with two options has one try, as the standard sets it: the other option is
 * the answer, so a wrong pick prints the worked answer at once.
 */
export function LabRun<Id extends string, LabId extends string, LineId extends string>({
  config,
  onBack,
  onComplete,
}: Props<Id, LabId, LineId>) {
  const { items, labs, predictions, page } = config;
  const noActs = () =>
    Object.fromEntries(Object.keys(labs).map((key) => [key, 0])) as Record<LabId, number>;
  const at = (id: Id) => items.findIndex((candidate) => candidate.id === id);
  const steps = items.length + predictions.length;

  const run = usePracticeRun(items.length);
  const { index, answered, done, correctCount, total } = run;
  const item = items[index];

  const [seen, setSeen] = useKept<readonly string[]>('LabRun.seen', []);
  const prediction =
    predictions.find((candidate) => candidate.before === index && !seen.includes(candidate.id)) ??
    null;

  const [labDone, setLabDone] = useKept<Record<LabId, number>>('LabRun.labDone', noActs);
  const [picked, setPicked] = useKept<string | null>('LabRun.picked', null);
  const [typed, setTyped] = useKept<Typed>('LabRun.typed', {});
  const [verdict, setVerdict] = useKept<Verdict | null>('LabRun.verdict', null);
  // An entry that cannot be marked is asked for again here, and no try is used.
  const [asking, setAsking] = useKept<string | null>('LabRun.asking', null);

  const clearItem = () => {
    setPicked(null);
    setTyped({});
    setVerdict(null);
    setAsking(null);
  };

  const step = index + 1 + seen.length;

  // A phone jumps to a new item's top, so the reveal below measures the page
  // where it has come to rest.
  const itemKey = `${index}:${prediction ? prediction.id : 'item'}`;
  const cardRef = useItemTop<HTMLDivElement>(itemKey, { gap: 0, instant: true });
  // The result opens at its top at any width, as every section's page does.
  useScreenTop(done ? 'done' : 'play', { anyWidth: true });
  // The card that opened the screen has gone with the menu, so its name takes focus.
  const boxRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    focusTarget(boxRef.current?.querySelector<HTMLElement>('h1'));
  }, []);
  const promptRef = useRef<HTMLDivElement>(null);
  const controlRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  useRevealAfterCommit(answered, () => ({
    bottom: nextRef.current,
    tops: [promptRef.current, feedbackRef.current],
    focus: feedbackRef.current,
  }));
  // An item taller than a phone, or one that opens on a page too short to
  // move, still shows Athuga with as much of the item above it as fits. Not on
  // mount: a game's menu may still be fading out above the screen then, so the page
  // would be measured with the menu in it, and the screen opens at its top anyway.
  const shownItem = useRef(itemKey);
  useLayoutEffect(() => {
    if (shownItem.current === itemKey) return;
    shownItem.current = itemKey;
    revealSpan(checkRef.current, [cardRef.current, promptRef.current, controlRef.current]);
  }, [itemKey, cardRef]);
  // "Reyna aftur" returns focus to the control, not to <body>.
  const [retries, setRetries] = useKept('LabRun.retries', 0);
  const shownRetries = useRef(retries);
  useLayoutEffect(() => {
    if (shownRetries.current === retries) return;
    shownRetries.current = retries;
    revealSpan(checkRef.current, [cardRef.current, promptRef.current, controlRef.current]);
    focusTarget(controlRef.current);
  }, [retries, cardRef]);

  // The question opens where the last act at the bench was. A phone brings it
  // and Athuga into view, and focus goes to it: the button that had it is gone.
  const lab = item.lab ? labs[item.lab] : null;
  const acts = item.lab ? labDone[item.lab] : 0;
  const inLab = lab !== null && acts < lab.actions.length;
  const labOver = lab !== null && !inLab;
  useLayoutEffect(() => {
    if (!labOver) return;
    revealSpan(checkRef.current, [cardRef.current, promptRef.current, controlRef.current]);
    focusTarget(controlRef.current);
  }, [labOver, cardRef]);

  // The line that asks again must not push Athuga under the screen.
  useLayoutEffect(() => {
    if (asking === null) return;
    revealSpan(checkRef.current, [cardRef.current, promptRef.current, controlRef.current]);
  }, [asking, cardRef]);

  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  const fields = item.fields ?? [];
  // Of two options the other one is the answer, so there is no second try.
  const oneTry = item.options?.length === 2;
  const canCheck = item.options
    ? !inLab && picked !== null
    : !inLab && fields.every((field) => (typed[field.key] ?? '').trim() !== '');

  // Typed answers stay for the second try, so an Enter within 400 ms of
  // "Reyna aftur" is dropped here: it would spend that try on the same answer.
  const afterRetry = useArmedSince();
  const check = afterRetry.guard(() => {
    if (answered || !canCheck) return;
    if (item.options) {
      run.check(item.options.some((option) => option.id === picked && option.correct));
      return;
    }
    const result = config.judge(item, typed);
    if (result.ask) {
      setAsking(result.hint);
      return;
    }
    setAsking(null);
    setVerdict(result);
    run.check(result.right);
  });
  const retry = () => {
    afterRetry.mark();
    run.retry();
    // A single choice is made again; typed answers stay to be corrected.
    if (item.options) setPicked(null);
    setRetries((n) => n + 1);
  };
  const next = () => {
    clearItem();
    run.next();
  };

  // A section has no game header over it. Where the game's sections each bring their own
  // page, this one does too; otherwise it stands in the frame the game gives its screens.
  const frame = (body: ReactNode, position?: { current: number; total: number }) => {
    const bar = <SectionBar title={config.title} onBack={onBack} position={position} />;
    if (page === undefined) {
      return (
        <div ref={boxRef} className="mx-auto max-w-4xl">
          {bar}
          <div ref={cardRef}>{body}</div>
        </div>
      );
    }
    return (
      <div className={page}>
        <main ref={boxRef} className="mx-auto max-w-4xl px-3 py-4 sm:px-4 sm:py-6 phone:py-2">
          {bar}
          <div ref={cardRef}>{body}</div>
        </main>
      </div>
    );
  };

  if (done) {
    const result = (
      <div ref={boxRef} className="w-full">
        <ResultScreen
          title={config.title}
          correct={correctCount}
          total={total}
          onMenu={onBack}
          repeats={false}
          onAgain={() => {
            clearItem();
            setSeen([]);
            setLabDone(noActs());
            run.restart();
          }}
        >
          {config.result}
        </ResultScreen>
      </div>
    );
    if (page === undefined) return result;
    return <div className={`${page} flex items-center justify-center px-3 py-4`}>{result}</div>;
  }

  const position = { current: step, total: steps };

  if (prediction) {
    const { id } = prediction;
    return frame(
      <div>
        <PredictionStep
          key={id}
          // The picture of before gives way to the picture of after: one drawing
          // stands where two would.
          setup={(revealed) => (
            <div className="space-y-2">
              <p className="text-sm text-warm-700">{prediction.setup}</p>
              {!revealed && config.predictionView(id, false)}
            </div>
          )}
          question={prediction.question}
          options={prediction.options}
          outcome={prediction.outcome}
          explanation={prediction.explanation}
          onDone={() => setSeen((was) => [...was, id])}
        >
          {config.predictionView(id, true)}
          <p className="mt-2 text-sm text-warm-700">{prediction.seen}</p>
        </PredictionStep>
      </div>,
      position
    );
  }

  // The panel prints the verdict itself; this is the reason under it. A first
  // wrong try says what to look at, never the answer.
  const settled = answered && (run.isRight || run.showAnswer || oneTry);
  const reason = item.options
    ? picked
      ? choiceReason(item, picked, run.showAnswer || oneTry)
      : ''
    : settled
      ? item.answer
      : (verdict?.hint ?? '');

  const feedback = answered && (
    <div ref={feedbackRef} role="group" tabIndex={-1} aria-label="Niðurstaða">
      <FeedbackPanel
        feedback={{ isCorrect: run.isRight, explanation: reason }}
        explanationView={reason ? <Powers text={reason} /> : undefined}
        config={{ showExplanation: true }}
      />
    </div>
  );

  const actions = (
    <PracticeActions
      run={oneTry ? { ...run, canRetry: false } : run}
      onCheck={check}
      onRetry={retry}
      onNext={next}
      canCheck={canCheck}
      checkRef={checkRef}
      nextRef={nextRef}
    />
  );

  const resolved = (id: Id) => index > at(id) || (index === at(id) && settled);

  const facts = config.facts[item.id];
  const sheet = facts ? <LabFacts {...facts} /> : null;
  const state: LabRunState<Id, LabId, LineId> = {
    item,
    index,
    labDone,
    acts,
    inLab,
    resolved,
    predicted: (id) => seen.includes(id),
    sheet,
  };

  // The Mæliblað: each line is written as the group gets to it. What is read
  // off a tool is written when it is read, what is worked out when it is right.
  const written = config.written(state);
  const recordRows: LabRecordRow[] = config.record.map(({ key, label, value }) => ({
    key,
    label,
    // Marked while the question is about it, not while the group still works at the bench.
    current: !inLab && item.line === key,
    cells: { skrad: written[key] ? value : null },
  }));
  const record = (
    <LabRecord rowHeading="Lína" columns={[{ key: 'skrad', label: 'Skráð' }]} rows={recordRows} />
  );

  const act = () => {
    const which = item.lab;
    if (!which) return;
    setLabDone((was) => ({
      ...was,
      [which]: Math.min(was[which] + 1, labs[which].actions.length),
    }));
  };

  // What the screen says under its buttons: where the group has got to.
  const status = lab ? lab.status[acts] : null;

  const controls = (
    <div ref={controlRef} tabIndex={-1} className="space-y-3 outline-none phone:space-y-2">
      {inLab && lab && (
        <LabAction armKey={acts} onClick={act}>
          {lab.actions[acts]}
        </LabAction>
      )}
      {status && (
        <p role="status" className="text-sm text-warm-700" data-lab-status>
          {status}
        </p>
      )}
      {!inLab && item.options && (
        <OptionList
          options={item.options.map(({ id, text }) => ({ id, label: text }))}
          selected={picked}
          onSelect={setPicked}
          disabled={answered}
          label={item.prompt}
        />
      )}
      {!inLab &&
        fields.map((field) => (
          <LabField
            key={field.key}
            label={field.label}
            unit={field.unit}
            value={typed[field.key] ?? ''}
            onChange={(value) => {
              setTyped((was) => ({ ...was, [field.key]: value }));
              setAsking(null);
            }}
            onEnter={check}
            disabled={answered}
          />
        ))}
      {asking !== null && !answered && (
        <div className="[&>div]:mb-0" data-entry-alert>
          <EntryAlert reason="olaesilegt" empty={asking} unreadable={asking} />
        </div>
      )}
    </div>
  );

  return frame(
    <LabBench
      task={
        <div ref={promptRef}>
          <p className="font-semibold text-warm-800">{inLab && lab ? lab.task : item.prompt}</p>
        </div>
      }
      apparatus={config.apparatus(state)}
      apparatusLabel={config.usesTools(state) ? 'Tækin' : 'Gögn'}
      controls={controls}
      feedback={feedback}
      actions={actions}
      record={record}
    />,
    position
  );
}
