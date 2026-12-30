import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';

import {
  ActionButton,
  BalanceView,
  EntryAlert,
  FeedbackPanel,
  FlaskView,
  LabAction,
  LabBench,
  LabField,
  LabRecord,
  OptionList,
  PracticeActions,
  PredictionStep,
  ResultScreen,
  SectionBar,
  Unknown,
  usePracticeRun,
  type FlaskStage,
  type LabRecordRow,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  focusTarget,
  revealSpan,
  useArmedSince,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import {
  anionShown,
  atomicMassRows,
  choiceReason,
  DILUTION,
  DILUTION_KEY,
  dilutedMText,
  gramsShown,
  itemsFor,
  judge,
  LABS,
  LAST_PART,
  LAUSNABEKKUR_TITLE,
  molarMassShown,
  MOMENT,
  OPENING,
  PREDICTION,
  RESULT_NOTE,
  resultLine,
  saltById,
  SALTS,
  STEPS,
  STOCK_FILLED,
  stockMText,
  volumeShown,
  type BenchItem,
  type ItemId,
  type LabId,
  type Typed,
  type Verdict,
} from '../data/lausnabekkur';
import { SHEETS, type SheetId } from '../utils/lausnabekkur';
import {
  Facts,
  Named,
  NeckView,
  PipetteView,
  SaltInFlask,
  SheetPicker,
  Tools,
} from './LausnabekkurViews';

/** Where each item stands in the run. */
const AT = Object.fromEntries(itemsFor('a').map((item, i) => [item.id, i])) as Record<
  ItemId,
  number
>;

/** The line of the Mæliblað an item is about. */
const CURRENT: Record<ItemId, string> = {
  molmassi: 'M',
  massi: 'm',
  strikid: 'V',
  vatnid: 'V',
  rummal: 'V1',
  taeki: 'V1',
  jonir: 'c',
  yfir: 'V2',
};

/** The 250 mL flask is only ever filled. */
type FillStage = Exclude<FlaskStage, 'tekid'>;

/** The flask of lausn 1 after each act, and the flask of lausn 2 after each of its acts. */
const STOCK_STAGE: FlaskStage[] = ['tom', 'tom', 'half', 'hals'];
const DILUTED_STAGE: FillStage[] = ['tom', 'tom', 'botn', 'full'];

/** Wider than the 100 mL flask beside it, so the two are told apart at a glance. */
const BIG = 'w-30 phone:w-24';

interface Props {
  onBack: () => void;
  /** Called once, when the result opens. */
  onComplete: (correct: number, total: number) => void;
}

/**
 * Lausnatilraunin: the class lab "Blöndun lausna" as a bench. The group makes
 * up 100 mL of a 0,1 M solution of its salt in a volumetric flask (lausn 1),
 * then dilutes a measured part of it to 250 mL (lausn 2). It works out the
 * mass to weigh and the volume to take, as the worksheet asks, and answers for
 * what its hands do: where the surface stands at the mark, which tool measures
 * the volume, what to do after filling past the mark.
 *
 * The dilution opens on a prediction, which is not counted.
 */
export function Lausnabekkur({ onBack, onComplete }: Props) {
  // The worksheet picked on the opening page, and the one the bench was started with.
  const [choice, setChoice] = useKept<SheetId | null>('Lausnabekkur.choice', null);
  const [sheetId, setSheetId] = useKept<SheetId | null>('Lausnabekkur.sheetId', null);
  const id = sheetId ?? 'a';
  const sheet = SHEETS[id];
  const salt = saltById(id);
  const items = useMemo(() => itemsFor(id), [id]);

  const run = usePracticeRun(items.length);
  const { index, answered, done, correctCount, total } = run;
  const item: BenchItem = items[index];

  const [predicted, setPredicted] = useKept('Lausnabekkur.predicted', false);
  const predicting = sheetId !== null && !predicted && index === PREDICTION.before;

  const [labDone, setLabDone] = useKept<Record<LabId, number>>('Lausnabekkur.labDone', {
    lausn1: 0,
    lausn2: 0,
  });
  const [picked, setPicked] = useKept<string | null>('Lausnabekkur.picked', null);
  const [typed, setTyped] = useKept<Typed>('Lausnabekkur.typed', {});
  const [verdict, setVerdict] = useKept<Verdict | null>('Lausnabekkur.verdict', null);
  // An entry that cannot be marked is asked for again here, and no try is used.
  const [asking, setAsking] = useKept<string | null>('Lausnabekkur.asking', null);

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
  useScreenTop(done ? 'done' : sheetId === null ? 'pick' : 'play');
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
  // move, still shows Athuga with as much of the item above it as fits.
  useLayoutEffect(() => {
    revealSpan(checkRef.current, [cardRef.current, promptRef.current, controlRef.current]);
  }, [itemKey, cardRef]);
  // "Reyna aftur" returns focus to the control, not to <body>.
  const [retries, setRetries] = useKept('Lausnabekkur.retries', 0);
  const shownRetries = useRef(retries);
  useLayoutEffect(() => {
    if (shownRetries.current === retries) return;
    shownRetries.current = retries;
    revealSpan(checkRef.current, [cardRef.current, promptRef.current, controlRef.current]);
    focusTarget(controlRef.current);
  }, [retries, cardRef]);

  // The question opens where the last act at the bench was. A phone brings it
  // and Athuga into view, and focus goes to it: the button that had it is gone.
  const lab = item.lab ? LABS[item.lab] : null;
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
    const result = judge(id, item, typed);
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

  // Rendered inside the game's <main>, with no game header over it: no page frame here.
  const frame = (body: ReactNode, position?: { current: number; total: number }) => (
    <div className="max-w-4xl mx-auto">
      <SectionBar
        // One long word: set a little closer on a phone, so it stays on one line at 360 px.
        title={<span className="phone:tracking-tight">{LAUSNABEKKUR_TITLE}</span>}
        onBack={onBack}
        position={position}
      />
      <div ref={cardRef}>{body}</div>
    </div>
  );

  if (done) {
    return (
      <ResultScreen
        title={LAUSNABEKKUR_TITLE}
        correct={correctCount}
        total={total}
        onMenu={onBack}
        repeats={false}
        onAgain={() => {
          clearItem();
          setPredicted(false);
          setLabDone({ lausn1: 0, lausn2: 0 });
          setSheetId(null);
          run.restart();
        }}
      >
        <p>{RESULT_NOTE}</p>
        <p className="mt-2">{resultLine(id)}</p>
        <p className="mt-2">
          {LAST_PART.before}
          <a
            href={LAST_PART.href}
            className="font-semibold text-kvenno-orange-700 underline"
            data-last-part
          >
            {LAST_PART.game}
          </a>
          {LAST_PART.after}
        </p>
      </ResultScreen>
    );
  }

  if (sheetId === null) {
    return frame(
      <div
        className="space-y-3 rounded-xl bg-white p-4 shadow-lg phone:p-3"
        data-item-start
        tabIndex={-1}
      >
        <p className="font-semibold text-warm-800">{OPENING.pick}</p>
        <p className="text-sm text-warm-600">{OPENING.note}</p>
        <SheetPicker salts={SALTS} selected={choice} onSelect={setChoice} label={OPENING.pick} />
        <div className="rounded-xl border-2 border-warm-200 p-3 phone:p-2">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-warm-600">
            {OPENING.sheet}
          </p>
          <p className="text-sm text-warm-700">{OPENING.tools}</p>
          <p className="mt-2 text-sm text-warm-700">
            <span className="font-semibold text-warm-900">{DILUTION}</span> ({DILUTION_KEY})
          </p>
        </div>
        <div className="flex">
          <ActionButton onClick={() => setSheetId(choice)} disabled={choice === null}>
            Byrja
          </ActionButton>
        </div>
      </div>
    );
  }

  const position = { current: step, total: STEPS };
  const taken = volumeShown(id).text;
  const stockFlask = (stage: FlaskStage, label: string) => (
    <FlaskView
      stage={stage}
      liquid={salt.liquid.stock}
      capacity={`${sheet.stockMl} mL`}
      label={label}
    />
  );
  const dilutedFlask = (stage: FillStage, label: string, inside?: ReactNode) => (
    <FlaskView
      stage={stage}
      liquid={stage === 'full' ? salt.liquid.diluted : salt.liquid.stock}
      capacity={`${sheet.dilutedMl} mL`}
      label={label}
      size={BIG}
    >
      {inside}
    </FlaskView>
  );
  const stockFull = `${sheet.stockMl} mL mæliflaska með tappa, full að strikinu af ${salt.colour} lausn.`;
  const stockUsed = `${sheet.stockMl} mL mæliflaska með lausn 1. Búið er að taka ${taken} mL úr henni.`;
  const dilutedLabel: Record<FillStage, string> = {
    tom: `Tóm ${sheet.dilutedMl} mL mæliflaska.`,
    botn: `${sheet.dilutedMl} mL mæliflaska með ${taken} mL af lausn 1 í botninum.`,
    half: `${sheet.dilutedMl} mL mæliflaska, um það bil hálf.`,
    hals: `${sheet.dilutedMl} mL mæliflaska, fyllt upp í hálsinn.`,
    full: `${sheet.dilutedMl} mL mæliflaska með tappa, full að strikinu af ljósari lausn.`,
  };

  if (predicting) {
    return frame(
      <div>
        <PredictionStep
          key="spa"
          setup={(revealed) => (
            <>
              <p className="mb-2 text-sm text-warm-700">{PREDICTION.setup(id)}</p>
              <Tools>
                <Named name={MOMENT.before}>
                  {dilutedFlask(
                    'botn',
                    `${MOMENT.before}: lítið af lausn 1 í botni flöskunnar.`,
                    <SaltInFlask stage="botn" color={salt.liquid.stock} />
                  )}
                </Named>
                <Named name={MOMENT.after}>
                  {dilutedFlask(
                    'full',
                    `${MOMENT.after}: ${dilutedLabel.full} ${
                      revealed ? MOMENT.same : 'Saltmagnið í henni er það sem spurt er um.'
                    }`,
                    revealed ? (
                      <SaltInFlask stage="full" color={salt.liquid.stock} />
                    ) : (
                      <Unknown x={40} y={89} size={30} />
                    )
                  )}
                </Named>
              </Tools>
              <p className="mt-1 text-center text-xs text-warm-600">{MOMENT.key}</p>
            </>
          )}
          question={PREDICTION.question}
          options={PREDICTION.options}
          outcome={PREDICTION.outcome}
          explanation={PREDICTION.explanation}
          onDone={() => setPredicted(true)}
        >
          {null}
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

  const resolved = (itemId: ItemId) => index > AT[itemId] || (index === AT[itemId] && settled);

  // The Mæliblað: the worksheet's two blanks and what the bench adds to them,
  // each written down as the group gets to it.
  const line = (key: string, label: string, value: string | null): LabRecordRow => ({
    key,
    label,
    // While lausn 2 is being made up, the line being filled is its volume.
    current: (item.id === 'jonir' && inLab ? 'V2' : CURRENT[item.id]) === key,
    cells: { skrad: value },
  });
  const recordRows: LabRecordRow[] = [
    line(
      'M',
      `Mólmassi ${salt.weighed} (g/mól)`,
      resolved('molmassi') ? molarMassShown(id).text : null
    ),
    line('m', `Lausn 1: massi ${salt.weighed} (g)`, resolved('massi') ? gramsShown(id).text : null),
    line('V', 'Lausn 1: rúmmál (mL)', resolved('strikid') ? String(sheet.stockMl) : null),
    line('V1', 'Lausn 2: tekið úr lausn 1 (mL)', resolved('rummal') ? taken : null),
    line(
      'V2',
      'Lausn 2: rúmmál (mL)',
      index > AT.jonir || labDone.lausn2 >= LABS.lausn2.actions.length
        ? String(sheet.dilutedMl)
        : null
    ),
    line(
      'c',
      `Lausn 2: mólstyrkur ${salt.ion.symbol} (M)`,
      resolved('jonir') ? anionShown(id).text : null
    ),
  ];
  const record = (
    <LabRecord rowHeading="Lína" columns={[{ key: 'skrad', label: 'Skráð' }]} rows={recordRows} />
  );

  // What stands beside the question: the tools while a solution is made up or
  // asked about, and otherwise the numbers the answer is worked out from.
  const apparatus = (): ReactNode => {
    switch (item.id) {
      case 'molmassi':
        return (
          <Facts
            caption="Atómmassar (g/mól)"
            rows={atomicMassRows(id).map(({ symbol, text }) => [symbol, text])}
          />
        );
      case 'massi':
        return (
          <Facts
            caption="Af mæliblaðinu"
            rows={[
              [`Mólmassi ${salt.weighed}`, `${molarMassShown(id).text} g/mól`],
              ['Mólstyrkur lausnar 1', `${stockMText(id)} M`],
              ['Rúmmál lausnar 1', `${sheet.stockMl} mL`],
            ]}
          />
        );
      case 'strikid': {
        const stage = settled ? 'full' : STOCK_STAGE[acts];
        const label =
          stage === 'full'
            ? stockFull
            : stage === 'hals'
              ? `${sheet.stockMl} mL mæliflaska, fyllt upp í hálsinn með ${salt.colour} lausn, rétt undir strikinu.`
              : stage === 'half'
                ? `${sheet.stockMl} mL mæliflaska, um það bil hálffull af ${salt.colour} lausn.`
                : `Tóm ${sheet.stockMl} mL mæliflaska.`;
        return (
          <Tools>
            {inLab && (
              <BalanceView
                shown={acts === 1 ? gramsShown(id).text : null}
                onPan={acts === 1 ? 'powder' : 'none'}
                powder={salt.crystals}
              />
            )}
            {stockFlask(stage, label)}
          </Tools>
        );
      }
      case 'vatnid':
        return <Tools>{stockFlask('full', stockFull)}</Tools>;
      case 'rummal':
        return (
          <Facts
            caption="Af vinnuseðlinum"
            rows={[
              ['Lausn 1, M₁', `${stockMText(id)} M`],
              ['Lausn 2, M₂', `${dilutedMText(id)} M`],
              ['Lausn 2, V₂', `${sheet.dilutedMl} mL`],
              ['Þynning', DILUTION],
            ]}
          />
        );
      case 'taeki':
        return (
          <Tools>
            <Named name="Lausn 1">{stockFlask('full', stockFull)}</Named>
            <Named name="Lausn 2">{dilutedFlask('tom', dilutedLabel.tom)}</Named>
          </Tools>
        );
      case 'jonir': {
        const stage = DILUTED_STAGE[acts];
        if (inLab) {
          return (
            <Tools>
              <Named name="Lausn 1">
                {acts === 0 ? stockFlask('full', stockFull) : stockFlask('tekid', stockUsed)}
              </Named>
              <PipetteView
                filled={acts === 1}
                liquid={salt.liquid.stock}
                label={acts === 1 ? `Pípetta með ${taken} mL af lausn 1.` : 'Tóm pípetta með belg.'}
              />
              <Named name="Lausn 2">{dilutedFlask(stage, dilutedLabel[stage])}</Named>
            </Tools>
          );
        }
        return (
          <div className="space-y-3 phone:space-y-2">
            <Tools>{dilutedFlask('full', dilutedLabel.full)}</Tools>
            <Facts
              caption="Lausn 2"
              rows={[[`Mólstyrkur ${salt.formula}`, `${dilutedMText(id)} M`]]}
            />
          </div>
        );
      }
      default:
        return <Tools>{dilutedFlask('full', dilutedLabel.full)}</Tools>;
    }
  };
  const usesTools = item.id !== 'molmassi' && item.id !== 'massi' && item.id !== 'rummal';

  const act = () => {
    const which = item.lab;
    if (!which) return;
    setLabDone((was) => ({
      ...was,
      [which]: Math.min(was[which] + 1, LABS[which].actions.length),
    }));
  };

  // What the bench says under its buttons: where the making-up stands.
  const status =
    item.id === 'strikid' && settled ? STOCK_FILLED : lab && item.lab ? lab.status(id)[acts] : null;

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
          options={item.options.map(({ id: optionId, text, surface }) => ({
            id: optionId,
            label: surface ? (
              <span className="flex items-center gap-3">
                <NeckView surface={surface} liquid={salt.liquid.stock} />
                <span className="min-w-0">{text}</span>
              </span>
            ) : (
              text
            ),
          }))}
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
          <p className="font-semibold text-warm-800">{inLab && lab ? lab.task(id) : item.prompt}</p>
        </div>
      }
      apparatus={apparatus()}
      apparatusLabel={usesTools ? 'Tækin' : 'Gögn'}
      controls={controls}
      feedback={feedback}
      actions={actions}
      record={record}
    />,
    position
  );
}
