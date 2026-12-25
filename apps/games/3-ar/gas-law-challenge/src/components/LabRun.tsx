import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

import {
  EntryAlert,
  FeedbackPanel,
  LabAction,
  LabBench,
  LabField,
  LabRecord,
  OptionList,
  PracticeActions,
  PredictionStep,
  ResultScreen,
  SectionBar,
  usePracticeRun,
  type LabRecordRow,
} from '@shared/components';
import {
  focusTarget,
  revealSpan,
  useArmedSince,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import {
  choiceReason,
  type FactSheet,
  type Lab,
  type Prediction,
  type RunItem,
  type Typed,
  type Verdict,
} from '../data/labRun';
import { Facts } from './LabViews';

/** The page behind every section of this game. */
const PAGE = 'min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100';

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
  /** Whether the prediction has been made and seen. */
  predicted: boolean;
  /** The numbers the item is worked out from, ready to place; null where it has none. */
  sheet: ReactNode;
}

/** One lab screen: its words and numbers from its data file, and the parts it draws. */
export interface LabRunConfig<Id extends string, LabId extends string, LineId extends string> {
  title: string;
  items: RunItem<Id, LabId, LineId>[];
  labs: Record<LabId, Lab>;
  facts: Partial<Record<Id, FactSheet>>;
  /** The lines of the Mæliblað, each with what it holds once written. */
  record: { key: LineId; label: string; value: string }[];
  prediction: Prediction;
  judge: (item: RunItem<Id, LabId, LineId>, typed: Typed) => Verdict;
  /** Which lines of the Mæliblað are written by now. */
  written: (state: LabRunState<Id, LabId, LineId>) => Record<LineId, boolean>;
  /** What stands beside the question: the tools, or the numbers it is worked out from. */
  apparatus: (state: LabRunState<Id, LabId, LineId>) => ReactNode;
  /** Whether that is the tools (`Tækin`) and not numbers (`Gögn`). */
  usesTools: (state: LabRunState<Id, LabId, LineId>) => boolean;
  /** The picture under the prediction's words until it is revealed, and what it reveals. */
  predictionBefore: ReactNode;
  predictionAfter: ReactNode;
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
 * A class lab as a run of counted items with one prediction that is not counted: the acts
 * at the bench, the question that follows them, the Mæliblað filling in beside it, and the
 * result. Blöðrutilraunin and Magnesíumtilraunin are both this, each with its own data
 * file and drawings.
 */
export function LabRun<Id extends string, LabId extends string, LineId extends string>({
  config,
  onBack,
  onComplete,
}: Props<Id, LabId, LineId>) {
  const { items, labs, prediction } = config;
  const noActs = () =>
    Object.fromEntries(Object.keys(labs).map((key) => [key, 0])) as Record<LabId, number>;
  const at = (id: Id) => items.findIndex((candidate) => candidate.id === id);
  const steps = items.length + 1;

  const run = usePracticeRun(items.length);
  const { index, answered, done, correctCount, total } = run;
  const item = items[index];

  const [predicted, setPredicted] = useState(false);
  const predicting = !predicted && index === prediction.before;

  const [labDone, setLabDone] = useState<Record<LabId, number>>(noActs);
  const [picked, setPicked] = useState<string | null>(null);
  const [typed, setTyped] = useState<Typed>({});
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  // An entry that cannot be marked is asked for again here, and no try is used.
  const [asking, setAsking] = useState<string | null>(null);

  const clearItem = () => {
    setPicked(null);
    setTyped({});
    setVerdict(null);
    setAsking(null);
  };

  const step = index + 1 + (predicted ? 1 : 0);

  // A phone jumps to a new item's top, so the reveal below measures the page
  // where it has come to rest.
  const itemKey = `${index}:${predicting ? 'spa' : 'item'}`;
  const cardRef = useItemTop<HTMLDivElement>(itemKey, { gap: 0, instant: true });
  // The result opens at its top at any width, as every page of this game's sections does.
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
  // mount: the menu is still fading out above the bench then, so the page would
  // be measured with the menu in it, and the bench opens at its top anyway.
  const shownItem = useRef(itemKey);
  useLayoutEffect(() => {
    if (shownItem.current === itemKey) return;
    shownItem.current = itemKey;
    revealSpan(checkRef.current, [cardRef.current, promptRef.current, controlRef.current]);
  }, [itemKey, cardRef]);
  // "Reyna aftur" returns focus to the control, not to <body>.
  const [retries, setRetries] = useState(0);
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

  // Each section of this game brings its own page: there is no game header over it.
  const frame = (body: ReactNode, position?: { current: number; total: number }) => (
    <div className={PAGE}>
      <main ref={boxRef} className="mx-auto max-w-4xl px-3 py-4 sm:px-4 sm:py-6 phone:py-2">
        <SectionBar title={config.title} onBack={onBack} position={position} />
        <div ref={cardRef}>{body}</div>
      </main>
    </div>
  );

  if (done) {
    return (
      <div className={`${PAGE} flex items-center justify-center px-3 py-4`}>
        <div ref={boxRef} className="w-full">
          <ResultScreen
            title={config.title}
            correct={correctCount}
            total={total}
            onMenu={onBack}
            onAgain={() => {
              clearItem();
              setPredicted(false);
              setLabDone(noActs());
              run.restart();
            }}
          >
            {config.result}
          </ResultScreen>
        </div>
      </div>
    );
  }

  const position = { current: step, total: steps };

  if (predicting) {
    return frame(
      <div>
        <PredictionStep
          key="spa"
          // The picture of before gives way to the picture of after: one drawing
          // stands where two would.
          setup={(revealed) => (
            <div className="space-y-2">
              <p className="text-sm text-warm-700">{prediction.setup}</p>
              {!revealed && config.predictionBefore}
            </div>
          )}
          question={prediction.question}
          options={prediction.options}
          outcome={prediction.outcome}
          explanation={prediction.explanation}
          onDone={() => setPredicted(true)}
        >
          {config.predictionAfter}
          <p className="mt-2 text-sm text-warm-700">{prediction.seen}</p>
        </PredictionStep>
      </div>,
      position
    );
  }

  // The panel prints the verdict itself; this is the reason under it. A first
  // wrong try says what to look at, never the answer.
  const settled = answered && (run.isRight || run.showAnswer);
  const reason = item.options
    ? picked
      ? choiceReason(item, picked, run.showAnswer)
      : ''
    : settled
      ? item.answer
      : (verdict?.hint ?? '');

  const feedback = answered && (
    <div ref={feedbackRef} role="group" tabIndex={-1} aria-label="Niðurstaða">
      <FeedbackPanel
        feedback={{ isCorrect: run.isRight, explanation: reason }}
        config={{ showExplanation: true }}
      />
    </div>
  );

  const actions = (
    <PracticeActions
      run={run}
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
  const sheet = facts ? (
    <Facts caption={facts.caption} rows={facts.rows} note={facts.note} />
  ) : null;
  const state: LabRunState<Id, LabId, LineId> = {
    item,
    index,
    labDone,
    acts,
    inLab,
    resolved,
    predicted,
    sheet,
  };

  // The Mæliblað: each line is written as the group gets to it. What is read
  // off a tool is written when it is read, what is worked out when it is right.
  const written = config.written(state);
  const recordRows: LabRecordRow[] = config.record.map(({ key, label, value }) => ({
    key,
    label,
    current: item.line === key,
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
