import { useEffect, useRef, type ReactNode } from 'react';

import {
  FeedbackPanel,
  HintButton,
  LabRecord,
  OptionList,
  PhoneDisclosure,
  PracticeActions,
  PredictionStep,
  ResultScreen,
  SectionBar,
  TableFrame,
  choiceReason,
  usePhoneOnSide,
  usePracticeRun,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { useIsWide, useItemTop, useScreenTop } from '@shared/utils';

import {
  CELL_ASK,
  CONCLUSION,
  FRUMEFNABEKKUR_TITLE,
  HEFT,
  ITEMS,
  LUSTRE,
  NINE,
  NONMETALS,
  PREDICTION,
  PREDICT_BEFORE,
  RECORD,
  RESULT_LINE,
  RESULT_NOTE,
  SAME_GROUP,
  SAMPLES,
  SMALL_TABLE,
  STEPS,
  glassFirstTryText,
  glassQuestion,
  glassSettledText,
  nonmetalsReason,
  nonmetalsRight,
  recordCells,
  rowFilled,
  rowReason,
  rowRight,
  sameGroupFirstTryText,
  sameGroupSettledText,
  type Five,
  type Placement,
  type RowItem,
} from '../data/frumefnabekkur';
import { BoxRows, GlassView, NineList, SmallTable, TwoTables } from './FrumefnabekkurViews';
import { PeriodicTable } from './PeriodicTable';

const PAGE = 'min-h-screen bg-gradient-to-b from-sky-50 to-white';

/** The item that sorts metals from the rest: the Mæliblað's last column fills with it. */
const KIND_ITEM = ITEMS.findIndex((item) => item.kind === 'nonmetals');

/** A row of part C as it goes into the small table: the student's own, or the model. */
interface UsedRow {
  placement: Record<Five, string>;
  own: boolean;
}

const NO_ROWS: Record<RowItem['id'], Placement> = { aferd: {}, edlismassi: {} };

/** The nine with the element the question starts from first: the table turns to it on a phone. */
const NINE_FROM_ANCHOR = new Set([
  SAME_GROUP.anchor.symbol,
  ...NINE.map((element) => element.symbol),
]);
const NINE_SYMBOLS = new Set(NINE.map((element) => element.symbol));

const QUESTION =
  'text-lg sm:text-xl font-bold text-warm-800 phone:text-lg' as const satisfies string;

interface Props {
  onBack: () => void;
  /** Called once, when the result opens. */
  onComplete: (correct: number, total: number) => void;
}

/**
 * Frumefnatilraunin: the class lab "Frumefnin og lotukerfið" (EFNA2AT02) as a
 * lab screen. Nine glasses hold nine elements. The student names each by
 * picking its cell of the periodic table, and the Mæliblað fills with the
 * worksheet's columns. Then the worksheet's part C: five of the nine are sorted
 * by gljái and by eðlismassi into a small table of four by four, which is set
 * beside the periodic table. The prediction, which is not counted, comes before
 * that comparison is drawn.
 */
export function Frumefnabekkur({ onBack, onComplete }: Props) {
  const run = usePracticeRun(ITEMS.length);
  const { index, answered, done, correctCount, total } = run;
  const item = ITEMS[index];

  const [predicted, setPredicted] = useKept('Frumefnabekkur.predicted', false);
  const predicting = !predicted && index === PREDICT_BEFORE;

  /** A cell's symbol, or the id of an option. */
  const [picked, setPicked] = useKept<string | null>('Frumefnabekkur.picked', null);
  const [marked, setMarked] = useKept<ReadonlySet<string>>(
    'Frumefnabekkur.marked',
    () => new Set()
  );
  const [placements, setPlacements] = useKept('Frumefnabekkur.placements', NO_ROWS);
  const [used, setUsed] = useKept<Partial<Record<RowItem['id'], UsedRow>>>(
    'Frumefnabekkur.used',
    {}
  );
  const [showHint, setShowHint] = useKept('Frumefnabekkur.showHint', false);
  const [retries, setRetries] = useKept('Frumefnabekkur.retries', 0);
  const optionsRef = useRef<HTMLDivElement>(null);

  const laptop = useIsWide();
  const onSide = usePhoneOnSide();
  const beside = laptop || onSide;

  const step = index + 1 + (predicted ? 1 : 0);

  // The result and the lab each replace the screen, which opens at its top.
  useScreenTop(done ? 'done' : 'play', { anyWidth: true });
  // The prediction stands where the frame of an item stood, and an item where
  // the prediction stood. Neither is a new item to the frame, which mounts
  // anew, so the question is brought up and focused here: the button that led
  // to it has gone.
  const cardRef = useItemTop<HTMLDivElement>(predicted ? 'eftir' : predicting ? 'spa' : 'fyrir', {
    gap: 0,
    instant: true,
    anyWidth: true,
  });

  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  // The answer is out after a right answer and after a second wrong one. Until
  // then nothing on screen says which cell or which option it is.
  const known = answered && (run.isRight || run.showAnswer);

  // The glasses named so far. A glass left after one wrong try is written on
  // the Mæliblað too: the questions that follow are about all nine.
  const placed = new Map<string, number>();
  SAMPLES.forEach((sample, i) => {
    if (index > i || (index === i && known)) placed.set(sample.element.symbol, sample.glass);
  });
  const kindKnown = index > KIND_ITEM || (index === KIND_ITEM && known);

  const lustre = used.aferd ?? { placement: LUSTRE.model, own: false };
  const heft = used.edlismassi ?? { placement: HEFT.model, own: false };
  const fromModel = !lustre.own || !heft.own;

  const page = (body: ReactNode, position?: { current: number; total: number }) => (
    <div className={`${PAGE} p-2 sm:p-4 phone:p-2`}>
      <div className={`mx-auto ${laptop ? 'max-w-[86rem]' : 'max-w-6xl'}`}>
        <SectionBar title={FRUMEFNABEKKUR_TITLE} onBack={onBack} position={position} />
        <div ref={cardRef}>{body}</div>
        <div className="mx-auto mt-4 max-w-4xl phone:mt-3">
          <LabRecord
            dense
            rowHeading={RECORD.rowHeading}
            columns={[...RECORD.columns]}
            rows={SAMPLES.map((sample, i) => ({
              key: String(sample.glass),
              label: String(sample.glass),
              cells: recordCells(sample, placed.has(sample.element.symbol), kindKnown),
              current: !predicting && index === i,
            }))}
          />
        </div>
      </div>
    </div>
  );

  if (done) {
    return (
      <div className={`${PAGE} p-4 phone:p-2`}>
        <ResultScreen
          title={FRUMEFNABEKKUR_TITLE}
          correct={correctCount}
          total={total}
          onMenu={onBack}
          repeats={false}
          onAgain={() => {
            run.restart();
            setPredicted(false);
            setPicked(null);
            setMarked(new Set());
            setPlacements(NO_ROWS);
            setUsed({});
            setShowHint(false);
          }}
        >
          <p>{RESULT_NOTE}</p>
          <p className="mt-2">{RESULT_LINE}</p>
        </ResultScreen>
      </div>
    );
  }

  const position = { current: step, total: STEPS };

  if (predicting) {
    return page(
      <PredictionStep
        key="spa"
        // The small table moves into the outcome, beside the periodic table:
        // one drawing of it stands where two would.
        setup={(revealed) =>
          revealed ? null : (
            <div className="space-y-2">
              <SmallTable lustre={lustre.placement} heft={heft.placement} fromModel={fromModel} />
              <p className="text-left text-sm text-warm-700">{PREDICTION.setup}</p>
            </div>
          )
        }
        question={PREDICTION.question}
        options={PREDICTION.options}
        outcome={PREDICTION.outcome}
        explanation={PREDICTION.explanation}
        onDone={() => setPredicted(true)}
      >
        <TwoTables
          lustre={lustre.placement}
          heft={heft.placement}
          fromModel={fromModel}
          caption={PREDICTION.seen}
        />
      </PredictionStep>,
      position
    );
  }

  // --- what each kind of item asks, shows and says ---

  const placement = item.kind === 'row' ? placements[item.row.id] : null;
  const pickedOption =
    item.kind === 'conclusion' ? CONCLUSION.options.find((option) => option.id === picked) : null;

  const canCheck =
    item.kind === 'nonmetals'
      ? marked.size > 0
      : item.kind === 'row'
        ? placement !== null && rowFilled(placement)
        : picked !== null;

  const check = () => {
    if (item.kind === 'glass') run.check(picked === item.sample.element.symbol);
    else if (item.kind === 'nonmetals') run.check(nonmetalsRight(marked));
    else if (item.kind === 'sameGroup') run.check(picked === SAME_GROUP.answer.symbol);
    else if (item.kind === 'row') {
      if (placement && rowFilled(placement)) run.check(rowRight(item.row, placement));
    } else run.check(pickedOption?.correct === true);
  };

  // The panel prints the verdict itself; this is the reason under it. A first
  // wrong try says what is wrong with the student's own answer, never the answer.
  let explanation = '';
  if (answered) {
    if (item.kind === 'glass') {
      explanation = known
        ? glassSettledText(item.sample, run.isRight)
        : glassFirstTryText(picked ?? '', placed);
    } else if (item.kind === 'nonmetals') {
      explanation = nonmetalsReason(marked, run.showAnswer);
    } else if (item.kind === 'sameGroup') {
      explanation = known ? sameGroupSettledText(run.isRight) : sameGroupFirstTryText(picked ?? '');
    } else if (item.kind === 'row') {
      explanation =
        placement && rowFilled(placement) ? rowReason(item.row, placement, run.showAnswer) : '';
    } else if (pickedOption) {
      explanation = choiceReason(pickedOption, CONCLUSION.options, run.showAnswer);
    }
  }

  const hint =
    item.kind === 'glass'
      ? item.sample.hint
      : item.kind === 'nonmetals'
        ? NONMETALS.look
        : item.kind === 'sameGroup'
          ? SAME_GROUP.hint
          : null;

  const ask = (text: string) => (
    // Kept in place once the item is closed, so nothing under it moves at
    // Athuga; hidden, since there is nothing left to pick then.
    <p
      aria-hidden={answered || undefined}
      className={`mt-1 text-sm text-warm-600 ${answered ? 'invisible' : ''}`}
    >
      {text}
    </p>
  );

  const question = (text: string) => (
    <p id="lotukerfid-question" className={QUESTION}>
      {text}
    </p>
  );

  /** The periodic table as what is answered on: a tap picks a cell. */
  const pickTable = (answer: string, highlighted?: Set<string>) => (
    <PeriodicTable
      onElementClick={(element) => setPicked(element.symbol)}
      highlightedElements={highlighted}
      selectedElement={picked}
      answerElement={known ? answer : null}
      interactive={!answered}
      // Which of the nine are metals is asked once every glass has a name.
      showCategories={kindKnown}
    />
  );

  let prompt: ReactNode;
  let control: ReactNode;
  let table: ReactNode;
  let tableLast = false;
  let tableBesideOnly = false;
  /** What a phone brings `Athuga` on screen for. */
  let framePick: string | null = picked;
  let retryFocus: (() => HTMLElement | null) | undefined;

  if (item.kind === 'glass') {
    prompt = (
      <>
        {question(glassQuestion(item.sample))}
        <GlassView sample={item.sample} />
        {ask(CELL_ASK)}
        <NineList placed={placed} />
      </>
    );
    table = pickTable(item.sample.element.symbol);
  } else if (item.kind === 'nonmetals') {
    prompt = (
      <>
        {question(NONMETALS.question)}
        {ask(NONMETALS.ask)}
      </>
    );
    control = (
      <OptionList
        multiple
        groupRef={optionsRef}
        label={NONMETALS.question}
        className="grid-cols-2"
        options={NONMETALS.options.map(({ id, label }) => ({ id, label }))}
        selected={marked}
        onSelect={(id) =>
          setMarked((before) => {
            const after = new Set(before);
            if (after.has(id)) after.delete(id);
            else after.add(id);
            return after;
          })
        }
        disabled={answered}
      />
    );
    // Where the nine stand, to read the answer from once it is out.
    table = (
      <PeriodicTable
        highlightedElements={NINE_SYMBOLS}
        interactive={false}
        showCategories={kindKnown}
      />
    );
    tableLast = true;
    framePick = marked.size > 0 ? 'merkt' : null;
    retryFocus = () => optionsRef.current;
  } else if (item.kind === 'sameGroup') {
    prompt = (
      <>
        {question(SAME_GROUP.question)}
        {ask(SAME_GROUP.ask)}
      </>
    );
    table = pickTable(SAME_GROUP.answer.symbol, NINE_FROM_ANCHOR);
  } else if (item.kind === 'row') {
    const { row } = item;
    prompt = (
      <>
        {question(row.question)}
        <p className="mt-1 text-sm text-warm-600">{row.ask}</p>
      </>
    );
    table = (
      <BoxRows
        item={row}
        placement={placements[row.id]}
        onPlace={(symbol, box) =>
          setPlacements((before) => ({ ...before, [row.id]: { ...before[row.id], [symbol]: box } }))
        }
        disabled={answered}
      />
    );
    framePick = canCheck ? 'radad' : null;
  } else {
    const tables = (
      <TwoTables
        lustre={lustre.placement}
        heft={heft.placement}
        fromModel={fromModel}
        caption={PREDICTION.seen}
      />
    );
    prompt = (
      <>
        {question(CONCLUSION.question)}
        {/* The two tables the question is about. Beside the question where
            there is a column for them; on a phone a reference to open. */}
        {!beside && (
          <PhoneDisclosure
            summary={SMALL_TABLE.both}
            className="mt-2 text-left"
            buttonClassName="text-sm text-warm-700"
          >
            {tables}
          </PhoneDisclosure>
        )}
      </>
    );
    control = (
      <OptionList
        groupRef={optionsRef}
        label={CONCLUSION.question}
        options={CONCLUSION.options.map((option) => ({ id: option.id, label: option.text }))}
        selected={picked}
        onSelect={setPicked}
        disabled={answered}
      />
    );
    table = tables;
    tableBesideOnly = true;
    retryFocus = () => optionsRef.current;
  }

  return page(
    <TableFrame
      itemKey={String(index)}
      answered={answered}
      retries={retries}
      retryFocus={retryFocus}
      picked={framePick}
      prompt={prompt}
      hint={showHint && hint ? hint : null}
      control={control}
      table={table}
      tableLast={tableLast}
      tableBesideOnly={tableBesideOnly}
      verdict={
        answered ? (
          <FeedbackPanel
            key={`${index}-${run.attempts}`}
            feedback={{ isCorrect: run.isRight, explanation }}
            config={{ showExplanation: true }}
          />
        ) : null
      }
      actions={
        <PracticeActions
          run={run}
          canCheck={canCheck}
          onCheck={check}
          onRetry={() => {
            run.retry();
            // A cell or a single option is picked again; marks and boxes stay
            // to be corrected.
            if (item.kind !== 'nonmetals' && item.kind !== 'row') setPicked(null);
            setRetries((n) => n + 1);
          }}
          onNext={() => {
            if (item.kind === 'row') {
              const own = run.isRight && placement !== null && rowFilled(placement);
              setUsed((before) => ({
                ...before,
                [item.row.id]: own
                  ? { placement, own: true }
                  : { placement: item.row.model, own: false },
              }));
            }
            run.next();
            setPicked(null);
            setShowHint(false);
          }}
          secondary={
            hint && !showHint ? <HintButton onClick={() => setShowHint(true)} /> : undefined
          }
        />
      }
    />,
    position
  );
}

export default Frumefnabekkur;
