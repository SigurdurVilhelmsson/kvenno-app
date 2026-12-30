import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';

import {
  EquationText,
  FeedbackPanel,
  LabAction,
  LabBench,
  LabRecord,
  OptionList,
  PracticeActions,
  PredictionStep,
  ResultScreen,
  SectionBar,
  usePracticeRun,
  type LabRecordRow,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  focusTarget,
  revealSpan,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import {
  AT,
  CAPTION,
  LABS,
  PICTURE,
  PREDICTION,
  RECORD,
  RESULT_LINE,
  RESULT_NOTE,
  ROW_CAPTION,
  ROW_RULE,
  SEEN,
  STEPS,
  VETNISBEKKUR_TITLE,
  balanceReason,
  choiceReason,
  items,
  severalReason,
  severalRight,
  type BenchItem,
  type ItemId,
  type LabId,
  type LineId,
  type Stage,
} from '../data/vetnisbekkur';
import { checkBalance } from '../utils/balanceChecker';
import { STATE_KEY } from '../utils/balanceWords';
import { written } from '../utils/vetnisbekkur';
import { AtomCounter } from './AtomCounter';
import { EquationEditor } from './EquationEditor';
import { RightEquation } from './RightEquation';
import { PairView, SeriesRow, SetupView, Tools, TubeView } from './VetnisbekkurViews';

/** The page behind this section, as behind the game's other practices. */
const PAGE = 'min-h-screen bg-gradient-to-b from-sky-50 to-white';

/** No act done at any station. */
const NO_ACTS: Record<LabId, number> = { glasA: 0, safna: 0, eldspyta: 0 };

/** How far the lab has come at each act of each station: the picture on the bench. */
const DURING: Record<LabId, Stage[]> = {
  glasA: ['empty', 'ready', 'strip', 'fizz'],
  safna: ['less', 'full'],
  eldspyta: ['full', 'lifted', 'burnt', 'burnt'],
};

/** The picture beside a question that has no acts of its own. */
const BESIDE: Partial<Record<ItemId, Stage>> = {
  jonir: 'fizz',
  malmur: 'less',
  munur: 'fog',
};

/** What the set-up drawing shows at each stage it can draw. */
const SETUP: Partial<
  Record<Stage, { inverted: boolean; strip: number | null; running: boolean; gas: number }>
> = {
  empty: { inverted: false, strip: null, running: false, gas: 0 },
  ready: { inverted: true, strip: null, running: false, gas: 0 },
  strip: { inverted: true, strip: 1, running: false, gas: 0 },
  fizz: { inverted: true, strip: 0.85, running: true, gas: 0.2 },
  less: { inverted: true, strip: 0.45, running: true, gas: 0.55 },
  full: { inverted: true, strip: 0.1, running: true, gas: 1 },
};

function Picture({ stage }: { stage: Stage }) {
  return (
    <div>
      <Drawing stage={stage} />
      {CAPTION[stage] && (
        // A phone under 600 px tall has no room for the line; the picture's label says the same.
        <p
          className="mt-1 text-center text-xs text-warm-600 [@media(max-width:639.98px)_and_(max-height:600px)]:hidden"
          data-picture-caption
        >
          {CAPTION[stage]}
        </p>
      )}
    </div>
  );
}

function Drawing({ stage }: { stage: Stage }) {
  const setup = SETUP[stage];
  if (setup) return <SetupView {...setup} label={PICTURE[stage]} />;
  if (stage === 'lifted') return <TubeView name="B" wet label={PICTURE.lifted} />;
  if (stage === 'burnt') return <TubeView name="B" wet match label={PICTURE.burnt} />;
  if (stage === 'pair') return <PairView label={PICTURE.pair} />;
  if (stage === 'fog') return <TubeView name="C" match fog label={PICTURE.fog} />;
  return null;
}

const ones = (item: BenchItem): { reactants: number[]; products: number[] } =>
  item.kind === 'balance'
    ? {
        reactants: item.equation.reactants.map(() => 1),
        products: item.equation.products.map(() => 1),
      }
    : { reactants: [], products: [] };

interface Props {
  onBack: () => void;
  /** Called once, when the result opens. */
  onComplete: (correct: number, total: number) => void;
}

/**
 * Vetnistilraunin: the class lab "Verkleg æfing 5: Framleiðsla vetnis" as a bench. Magnesium
 * goes into saltsýra in tube A, the hydrogen is collected over water in tube B and lit with a
 * match. Nothing is measured, so nothing is typed: the student reads the row of metals,
 * balances the worksheet's two equations with the game's own editor and answers its
 * questions on what is seen. The prediction, which is not counted, comes before the
 * worksheet's second half, where the gas rises from tube B into a dry tube C.
 */
export function Vetnisbekkur({ onBack, onComplete }: Props) {
  const run = usePracticeRun(items.length);
  const { index, answered, done, correctCount, total } = run;
  const item: BenchItem = items[index];

  const [predicted, setPredicted] = useKept('Vetnisbekkur.predicted', false);
  const predicting = !predicted && index === PREDICTION.before;

  const [labDone, setLabDone] = useKept<Record<LabId, number>>('Vetnisbekkur.labDone', NO_ACTS);
  const [picked, setPicked] = useKept<string | null>('Vetnisbekkur.picked', null);
  const [marked, setMarked] = useKept<ReadonlySet<string>>('Vetnisbekkur.marked', () => new Set());
  const [coeffs, setCoeffs] = useKept('Vetnisbekkur.coeffs', () => ones(items[0]));

  const clearItem = (next: BenchItem) => {
    setPicked(null);
    setMarked(new Set());
    setCoeffs(ones(next));
  };

  const step = index + 1 + (predicted ? 1 : 0);

  // A phone jumps to a new item's top, so the reveal below measures the page
  // where it has come to rest.
  const itemKey = `${index}:${predicting ? 'spa' : 'item'}`;
  const cardRef = useItemTop<HTMLDivElement>(itemKey, { gap: 0, instant: true });
  // The result opens at its top at any width, as every page of this game's sections does.
  useScreenTop(done ? 'done' : 'play', { anyWidth: true });
  // The card that opened the bench has gone with the menu, so the bench's name takes focus.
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
    tops: [promptRef.current, controlRef.current, feedbackRef.current],
    focus: feedbackRef.current,
  }));
  // A new item shows Athuga with the whole item above it where that fits. Where it does
  // not, the item opens at its prompt, which is read first, and the student reads down to
  // the button. Not on mount: the bench opens at its top.
  const shownItem = useRef(itemKey);
  useLayoutEffect(() => {
    if (shownItem.current === itemKey) return;
    shownItem.current = itemKey;
    revealSpan(checkRef.current, [cardRef.current, promptRef.current]);
  }, [itemKey, cardRef]);
  // "Reyna aftur" returns focus to the control, not to <body>.
  const [retries, setRetries] = useKept('Vetnisbekkur.retries', 0);
  const shownRetries = useRef(retries);
  useLayoutEffect(() => {
    if (shownRetries.current === retries) return;
    shownRetries.current = retries;
    revealSpan(checkRef.current, [cardRef.current, promptRef.current, controlRef.current]);
    focusTarget(controlRef.current);
  }, [retries, cardRef]);

  // The question opens where the last act at the bench was. A phone brings it and Athuga
  // into view, and focus goes to it: the button that had it is gone.
  const lab = item.lab ? LABS[item.lab] : null;
  const acts = item.lab ? labDone[item.lab] : 0;
  const inLab = lab !== null && acts < lab.actions.length;
  const labOver = lab !== null && !inLab;
  useLayoutEffect(() => {
    if (!labOver) return;
    revealSpan(checkRef.current, [cardRef.current, promptRef.current, controlRef.current]);
    focusTarget(controlRef.current);
  }, [labOver, cardRef]);

  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  const balance = useMemo(
    () =>
      item.kind === 'balance'
        ? checkBalance(
            item.equation.reactants,
            item.equation.products,
            coeffs.reactants,
            coeffs.products
          )
        : null,
    [item, coeffs]
  );

  const canCheck =
    !inLab &&
    (item.kind === 'choice' ? picked !== null : item.kind === 'several' ? marked.size > 0 : true);

  const check = () => {
    if (answered || !canCheck) return;
    if (item.kind === 'choice') {
      run.check(item.options.some((option) => option.id === picked && option.correct));
    } else if (item.kind === 'several') {
      run.check(severalRight(item, marked));
    } else if (balance) {
      // Balanced is not enough: the convention is the smallest whole numbers.
      run.check(balance.isBalanced && balance.isReduced);
    }
  };
  const retry = () => {
    run.retry();
    // A single choice is made again; marks and coefficients stay to be corrected.
    if (item.kind === 'choice') setPicked(null);
    setRetries((n) => n + 1);
  };
  const next = () => {
    const following = items[index + 1];
    if (following) clearItem(following);
    run.next();
  };

  // Each section of this game brings its own page: there is no game header over it.
  const frame = (body: ReactNode, position?: { current: number; total: number }) => (
    <div className={`${PAGE} px-3 py-4 sm:p-4 phone:pt-2`}>
      <main ref={boxRef} className="mx-auto max-w-4xl">
        <SectionBar title={VETNISBEKKUR_TITLE} onBack={onBack} position={position} />
        <div ref={cardRef}>{body}</div>
      </main>
    </div>
  );

  if (done) {
    return (
      <div className={`${PAGE} flex items-center justify-center px-3 py-4 sm:p-4`}>
        <div ref={boxRef} className="w-full">
          <ResultScreen
            title={VETNISBEKKUR_TITLE}
            correct={correctCount}
            total={total}
            onMenu={onBack}
            repeats={false}
            onAgain={() => {
              clearItem(items[0]);
              setPredicted(false);
              setLabDone(NO_ACTS);
              run.restart();
            }}
          >
            <p>{RESULT_NOTE}</p>
            <p className="mt-2">{RESULT_LINE}</p>
          </ResultScreen>
        </div>
      </div>
    );
  }

  const position = { current: step, total: STEPS };

  if (predicting) {
    return frame(
      <div>
        <PredictionStep
          key="spa"
          // The picture of before gives way to the picture of after: one drawing stands
          // where two would.
          setup={(revealed) => (
            <div className="space-y-2">
              <p className="text-sm text-warm-700">{PREDICTION.setup}</p>
              {!revealed && (
                <Tools>
                  <Picture stage="pair" />
                </Tools>
              )}
            </div>
          )}
          question={PREDICTION.question}
          options={PREDICTION.options}
          outcome={PREDICTION.outcome}
          explanation={PREDICTION.explanation}
          onDone={() => setPredicted(true)}
        >
          <Tools>
            <Picture stage="fog" />
          </Tools>
          <p className="mt-2 text-sm text-warm-700">{PREDICTION.seen}</p>
        </PredictionStep>
      </div>,
      position
    );
  }

  // The panel prints the verdict itself; this is the reason under it. A first wrong try
  // says what is wrong with the student's own answer, never the answer.
  const settled = answered && (run.isRight || run.showAnswer);
  const reason = !answered
    ? ''
    : item.kind === 'choice'
      ? choiceReason(item, picked, run.showAnswer)
      : item.kind === 'several'
        ? severalReason(item, marked, run.showAnswer)
        : balance && (
            <>
              {balanceReason(balance)}
              {run.showAnswer && <RightEquation equation={written(item.equation)} />}
            </>
          );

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

  const resolved = (itemId: ItemId) => index > AT[itemId] || (index === AT[itemId] && settled);

  // The Mæliblað: what is seen is written when it is seen, what is answered when it is
  // settled.
  const seen: Record<string, boolean> = {
    eldspyta: labDone.eldspyta >= LABS.eldspyta.actions.length,
    spa: predicted,
  };
  const isWritten = (line: LineId): boolean => {
    const bySight = SEEN.find((entry) => entry.line === line);
    if (bySight) return seen[bySight.after];
    return items.some((other) => other.lines.includes(line) && resolved(other.id));
  };
  // The line marked is the one being written now: while the lab's acts run, the line they fill.
  const actsFill = SEEN.find((entry) => entry.after === item.lab && !seen[entry.after])?.line;
  const writing: LineId[] = actsFill ? [actsFill] : item.lines;
  const recordRows: LabRecordRow[] = RECORD.map(({ key, label, value }) => ({
    key,
    label,
    current: writing.includes(key),
    cells: { skrad: isWritten(key) ? <EquationText equation={value} /> : null },
  }));
  const record = (
    <div className="space-y-2">
      <LabRecord rowHeading="Lína" columns={[{ key: 'skrad', label: 'Skráð' }]} rows={recordRows} />
      {isWritten('jafna') && <p className="text-xs text-warm-600">{STATE_KEY}</p>}
    </div>
  );

  const act = () => {
    const which = item.lab;
    if (!which) return;
    setLabDone((was) => ({
      ...was,
      [which]: Math.min(was[which] + 1, LABS[which].actions.length),
    }));
  };

  // What the bench says under its button: where the group has got to.
  const status = lab ? lab.status[acts] : null;
  const statusLine = status && (
    <p role="status" className="text-sm text-warm-700" data-lab-status>
      {status}
    </p>
  );

  // An equation is set in the game's own editor, with its count of atoms beside it. The
  // editor stands where the tools do, so a phone shows it over the count, as in the levels.
  if (item.kind === 'balance' && !inLab && balance) {
    const setAt = (side: 'reactants' | 'products') => (at: number, value: number) =>
      setCoeffs((was) => ({ ...was, [side]: was[side].map((c, i) => (i === at ? value : c)) }));
    return frame(
      <LabBench
        task={
          <div ref={promptRef}>
            <p className="font-semibold text-warm-800">{item.prompt}</p>
          </div>
        }
        apparatus={
          <div ref={controlRef} tabIndex={-1} className="outline-none" data-equation>
            <EquationEditor
              embedded
              reactants={item.equation.reactants}
              products={item.equation.products}
              reactantCoeffs={coeffs.reactants}
              productCoeffs={coeffs.products}
              onReactantCoeffChange={setAt('reactants')}
              onProductCoeffChange={setAt('products')}
              disabled={answered}
            />
          </div>
        }
        apparatusLabel="Efnajafnan"
        controls={
          <div className="space-y-3 phone:space-y-2">
            {statusLine}
            <AtomCounter embedded elements={balance.elements} />
          </div>
        }
        feedback={feedback}
        actions={actions}
        record={record}
      />,
      position
    );
  }

  const stage: Stage | undefined =
    item.lab !== undefined ? DURING[item.lab][acts] : BESIDE[item.id];

  const apparatus =
    item.kind === 'several' ? (
      <SeriesRow caption={ROW_CAPTION} rule={ROW_RULE} />
    ) : stage ? (
      <Tools>
        <Picture stage={stage} />
      </Tools>
    ) : null;

  const options = item.kind === 'balance' ? [] : item.options;
  const controls = (
    <div ref={controlRef} tabIndex={-1} className="space-y-3 outline-none phone:space-y-2">
      {inLab && lab && (
        <LabAction armKey={acts} onClick={act}>
          {lab.actions[acts]}
        </LabAction>
      )}
      {statusLine}
      {!inLab && item.kind === 'choice' && (
        <OptionList
          options={options.map(({ id, text }) => ({ id, label: text }))}
          selected={picked}
          onSelect={setPicked}
          disabled={answered}
          label={item.prompt}
        />
      )}
      {!inLab && item.kind === 'several' && (
        <OptionList
          multiple
          centered
          className="grid-cols-2"
          options={options.map(({ id, text }) => ({ id, label: text }))}
          selected={marked}
          onSelect={(id) =>
            setMarked((was) => {
              const now = new Set(was);
              if (now.has(id)) now.delete(id);
              else now.add(id);
              return now;
            })
          }
          disabled={answered}
          label={item.prompt}
        />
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
      apparatus={apparatus}
      apparatusLabel={item.kind === 'several' ? 'Gögn' : 'Tækin'}
      controls={controls}
      feedback={feedback}
      actions={actions}
      record={record}
    />,
    position
  );
}
