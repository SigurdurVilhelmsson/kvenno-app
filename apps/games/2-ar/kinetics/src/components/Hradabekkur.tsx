import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';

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
  Unbroken,
  choiceReason,
  usePracticeRun,
  type LabRecordRow,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  focusTarget,
  prefersReducedMotion,
  revealSpan,
  useArmedSince,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
  type InvalidReason,
} from '@shared/utils';

import {
  BENCH_ITEMS,
  K_UNIT,
  PREDICTIONS,
  ROWS,
  UNREADABLE,
  answerText,
  clockSpan,
  findings,
  inverseText,
  itemIndex,
  judgeConstant,
  judgeInverse,
  judgeMean,
  law,
  linesOf,
  meanConstantText,
  measuredLines,
  molarityText,
  rateConstantText,
  runMs,
  seriesFor,
  solutionOf,
  type BenchItem,
  type Prediction,
  type Reactant,
  type Row,
  type Verdict,
} from '../data/hradabekkur';
import {
  ClockBar,
  CrossView,
  LineTable,
  Statements,
  TwoRunsPicture,
  type RunState,
} from './HradabekkurViews';

export const HRADABEKKUR_TITLE = 'Hraðatilraunin';

/** The uncounted predictions stand in the sequence too. */
const STEPS = BENCH_ITEMS.length + PREDICTIONS.length;

/** The columns of the class worksheet's table, in its order. */
const RECORD_COLUMNS = [
  { key: 'thio', label: '[S₂O₃²⁻] (M)' },
  { key: 'thioNr', label: 'Lausn nr.' },
  { key: 'acid', label: '[H⁺] (M)' },
  { key: 'acidNr', label: 'Lausn nr.' },
  { key: 'time', label: 'Tími (s)' },
  { key: 'inverse', label: '1/t (s⁻¹)' },
  { key: 'k', label: `k (${K_UNIT})` },
];

/** A cell of a row the column does not apply to. An empty cell would read as not filled in yet. */
const NONE = <span aria-label="á ekki við">–</span>;

const AT = {
  inverse: itemIndex('inverse'),
  constant: itemIndex('constant'),
  mean: itemIndex('mean'),
};

/** The series an order item reads its answer from. */
const SERIES: Partial<Record<BenchItem['type'], Reactant>> = {
  orderThio: 'thio',
  orderAcid: 'acid',
};

/** The field a typed item fills in, named as its column of the Mæliblað. */
const FIELDS: Partial<Record<BenchItem['type'], { label: string; unit: string }>> = {
  inverse: { label: '1/t', unit: 's⁻¹' },
  constant: { label: 'k', unit: K_UNIT },
  mean: { label: 'Meðaltal k', unit: K_UNIT },
};

/** What the bench says of a run: before the pouring, while the clock goes, once the cross is gone. */
const runStatus = (state: RunState, row: Row): string =>
  state === 'ready'
    ? 'Krossinn sést í gegnum lausnina.'
    : state === 'running'
      ? 'Klukkan gengur.'
      : `Krossinn hvarf eftir ${row.time} s.`;

interface Props {
  onBack: () => void;
  /** Called once, when the result opens. */
  onComplete: (correct: number, total: number) => void;
}

/**
 * "Hraðatilraunin": the class lab Tilraun 2, Hraði efnahvarfa, as a bench.
 * Na₂S₂O₃ and saltsýra are poured together in a beaker standing on a cross,
 * and the clock runs until the sulfur hides the cross. Five lines of the
 * worksheet's table give the order in each reactant, the hraðalögmál and k.
 *
 * Two lines are predictions, each before the series it opens: what doubling
 * the thiosulfate does to the time, and what doubling the acid does. Neither
 * is counted.
 */
export function Hradabekkur({ onBack, onComplete }: Props) {
  const items = BENCH_ITEMS;
  const run = usePracticeRun(items.length);
  const { index, answered, done, correctCount, total } = run;
  const item = items[index];

  const [predicted, setPredicted] = useKept<Partial<Record<Prediction['id'], boolean>>>(
    'Hradabekkur.predicted',
    {}
  );
  const predicting = PREDICTIONS.find((p) => p.before === index && !predicted[p.id]) ?? null;

  // What the student has done, picked and typed for the item on screen.
  const [runState, setRunState] = useKept<RunState>('Hradabekkur.runState', 'ready');
  const [picked, setPicked] = useKept<string | null>('Hradabekkur.picked', null);
  const [typed, setTyped] = useKept('Hradabekkur.typed', '');
  const [verdict, setVerdict] = useKept<Verdict | null>('Hradabekkur.verdict', null);
  // An entry that is no answer at all is asked for again here, and no try is used.
  const [asking, setAsking] = useKept<InvalidReason | null>('Hradabekkur.asking', null);

  // The one timer of a run: it ends when the cross is gone.
  const timer = useRef<number | null>(null);
  const stopTimer = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => stopTimer, []);

  const clearItem = () => {
    stopTimer();
    setRunState('ready');
    setPicked(null);
    setTyped('');
    setVerdict(null);
    setAsking(null);
  };

  const step = index + 1 + PREDICTIONS.filter((p) => predicted[p.id] && p.before <= index).length;

  const cardRef = useItemTop<HTMLDivElement>(`${index}:${predicting?.id ?? 'item'}`, { gap: 0 });
  useScreenTop(done ? 'done' : 'play');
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
  // "Reyna aftur" returns focus to the control, not to <body>.
  const [retries, setRetries] = useKept('Hradabekkur.retries', 0);
  const shownRetries = useRef(retries);
  useLayoutEffect(() => {
    if (shownRetries.current === retries) return;
    shownRetries.current = retries;
    revealSpan(checkRef.current, [cardRef.current, promptRef.current, controlRef.current]);
    focusTarget(controlRef.current);
  }, [retries, cardRef]);

  // The question opens where the lab action was once the cross is gone. A
  // phone brings it and Athuga into view, under as much of the bench as fits,
  // and focus goes to it: the button that had it is gone, and it must not fall
  // to <body>.
  const measures = item.measures ?? null;
  const measured = measures !== null && runState === 'done';
  useLayoutEffect(() => {
    if (!measured) return;
    revealSpan(checkRef.current, [cardRef.current, promptRef.current, controlRef.current]);
    focusTarget(controlRef.current);
  }, [measured, cardRef]);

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

  const pour = () => {
    if (!measures || runState !== 'ready') return;
    // No film for a student who asked for none: the reading is there at once.
    if (prefersReducedMotion()) {
      setRunState('done');
      return;
    }
    setRunState('running');
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setRunState('done');
    }, runMs(measures));
  };

  const judge = (): Verdict => {
    switch (item.type) {
      case 'inverse':
        return judgeInverse(item.row!, typed);
      case 'constant':
        return judgeConstant(item.row!, typed);
      default:
        return judgeMean(typed);
    }
  };

  const ready = measures === null || measured;
  const canCheck = ready && (item.options ? picked !== null : typed.trim() !== '');

  // A typed answer stays for the second try, so an Enter within 400 ms of
  // "Reyna aftur" is dropped here: it would spend that try on the same answer.
  const afterRetry = useArmedSince();
  const check = afterRetry.guard(() => {
    if (answered || !canCheck) return;
    if (item.options) {
      run.check(item.options.some((option) => option.id === picked && option.correct));
      return;
    }
    const result = judge();
    if (result.invalid) {
      setAsking(result.invalid);
      return;
    }
    setAsking(null);
    setVerdict(result);
    run.check(result.right);
  });
  const retry = () => {
    afterRetry.mark();
    run.retry();
    // A single choice is made again; a typed answer stays to be corrected.
    if (item.options) setPicked(null);
    setRetries((n) => n + 1);
  };
  const next = () => {
    clearItem();
    run.next();
  };

  if (done) {
    return (
      <ResultScreen
        title={HRADABEKKUR_TITLE}
        correct={correctCount}
        total={total}
        onMenu={onBack}
        repeats={false}
        onAgain={() => {
          clearItem();
          setPredicted({});
          run.restart();
        }}
      >
        <p>Spárnar tvær teljast ekki með.</p>
        <p className="mt-2">
          Hraðalögmálið sem mælingarnar gáfu er {law()}, með k = {meanConstantText()} {K_UNIT}, þar
          sem 1/t stendur fyrir hraðann.
        </p>
      </ResultScreen>
    );
  }

  // Rendered inside the game's <main>, with no game header over it: no page frame here.
  const frame = (body: ReactNode) => (
    <div className="max-w-4xl mx-auto">
      <SectionBar
        title={HRADABEKKUR_TITLE}
        onBack={onBack}
        position={{ current: step, total: STEPS }}
      />
      <div ref={cardRef}>{body}</div>
    </div>
  );

  if (predicting) {
    // The two mixtures first, side by side, and once the prediction is in both
    // times as bars. They stand still: the explanation that names both times
    // prints with them.
    return frame(
      <div>
        <PredictionStep
          key={predicting.id}
          setup={(revealed) => <TwoRunsPicture prediction={predicting} revealed={revealed} />}
          question={predicting.question}
          options={predicting.options}
          outcome={predicting.outcome}
          explanation={predicting.explanation}
          onDone={() => setPredicted((p) => ({ ...p, [predicting.id]: true }))}
        >
          <div className="space-y-2" data-two-runs>
            {[predicting.against, predicting.reveals].map((row) => (
              <ClockBar
                key={row.line}
                label={`Lína ${row.line}`}
                time={row.time}
                span={clockSpan()}
                state="done"
              />
            ))}
          </div>
        </PredictionStep>
      </div>
    );
  }

  // The panel prints the verdict itself; this is the reason under it. A first
  // wrong try says what to look at, never the answer.
  const chosen = item.options?.find((option) => option.id === picked);
  const reason = item.options
    ? chosen
      ? choiceReason(chosen, item.options, run.showAnswer)
      : ''
    : run.isRight || run.showAnswer
      ? answerText(item)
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

  const resolved = (where: number) =>
    index > where || (index === where && answered && (run.isRight || run.showAnswer));

  // The Mæliblað: the worksheet's table. The concentrations and the numbers of
  // the solutions are given, as on the paper; the rest the student earns.
  const timed = measuredLines(index, { predicted: true, measured });
  const recordRows: LabRecordRow[] = [
    ...ROWS.map((row): LabRecordRow => {
      const known = timed.includes(row.line);
      return {
        key: String(row.line),
        label: row.line,
        current: (measures ?? item.row) === row,
        cells: {
          thio: molarityText(row, 'thio'),
          thioNr: solutionOf(row, 'thio'),
          acid: molarityText(row, 'acid'),
          acidNr: solutionOf(row, 'acid'),
          time: known ? row.time : null,
          inverse: known && resolved(AT.inverse) ? inverseText(row) : null,
          k: resolved(AT.constant) ? rateConstantText(row) : null,
        },
      };
    }),
    {
      key: 'medaltal',
      label: 'Meðaltal',
      current: item.type === 'mean',
      cells: {
        thio: NONE,
        thioNr: NONE,
        acid: NONE,
        acidNr: NONE,
        time: NONE,
        inverse: NONE,
        k: resolved(AT.mean) ? meanConstantText() : null,
      },
    },
  ];
  const record = <LabRecord rowHeading="Lína" columns={RECORD_COLUMNS} rows={recordRows} />;

  // What stands beside the question: the beaker and the clock while a line is
  // measured, and otherwise the lines or findings the answer is read from.
  const series = SERIES[item.type];
  const apparatus = (): ReactNode => {
    if (measures && measured && series) {
      // The line is timed: its row is in the table, so the glass and the clock
      // make way for the three lines the question is about.
      return (
        <LineTable
          caption={`Línur ${linesOf(seriesFor(series))}`}
          rows={seriesFor(series)}
          columns={[series, 'time', 'inverse']}
        />
      );
    }
    if (measures) {
      return (
        <div className="space-y-3 phone:space-y-2">
          <div className="flex items-center gap-3">
            <CrossView state={runState} runMs={runMs(measures)} />
            <ClockBar
              label={`Lína ${measures.line}`}
              time={measures.time}
              span={clockSpan()}
              state={runState}
              runMs={runMs(measures)}
            />
          </div>
          <p className="text-xs text-warm-600">
            Klukkan gengur hraðar hér en í stofunni og sýnir sekúndurnar sem liðu í tilrauninni.
          </p>
        </div>
      );
    }
    switch (item.type) {
      case 'rows':
        return <LineTable caption="Tafla tilraunarinnar" rows={ROWS} columns={['thio', 'acid']} />;
      case 'law':
        return <Statements lines={findings()} />;
      case 'constant':
        return (
          <LineTable
            caption={`Lína ${item.row!.line}`}
            rows={[item.row!]}
            columns={['thio', 'acid', 'inverse']}
          />
        );
      default:
        return <LineTable caption="k-gildin fimm" rows={ROWS} columns={['k']} />;
    }
  };

  const field = FIELDS[item.type];
  const controls = (
    <div ref={controlRef} tabIndex={-1} className="space-y-3 outline-none phone:space-y-2">
      {measures && !measured && (
        <LabAction
          armKey={index}
          onClick={pour}
          aria-disabled={runState === 'running'}
          className="aria-disabled:opacity-50 aria-disabled:cursor-not-allowed"
        >
          Hella saman og taka tímann
        </LabAction>
      )}
      {measures && (
        <p role="status" className="text-sm text-warm-700" data-run-status>
          {runStatus(runState, measures)}
        </p>
      )}
      {ready && item.options && (
        <OptionList
          options={item.options.map(({ id, text }) => ({ id, label: text }))}
          selected={picked}
          onSelect={setPicked}
          disabled={answered}
          label={item.prompt}
        />
      )}
      {ready && field && (
        <LabField
          label={field.label}
          unit={field.unit}
          value={typed}
          onChange={(value) => {
            setTyped(value);
            setAsking(null);
          }}
          onEnter={check}
          disabled={answered}
        />
      )}
      {asking !== null && !answered && (
        <div className="[&>div]:mb-0" data-entry-alert>
          <EntryAlert reason={asking} empty={UNREADABLE} unreadable={UNREADABLE} />
        </div>
      )}
    </div>
  );

  return frame(
    <LabBench
      task={
        <div ref={promptRef}>
          <p className="font-semibold text-warm-800">{item.prompt}</p>
          {item.note && (
            <p className="mt-1 text-sm text-warm-600">
              <Unbroken text={item.note} />
            </p>
          )}
        </div>
      }
      apparatus={apparatus()}
      apparatusLabel={measures ? 'Tækin' : 'Gögn'}
      controls={controls}
      feedback={feedback}
      actions={actions}
      record={record}
    />
  );
}
