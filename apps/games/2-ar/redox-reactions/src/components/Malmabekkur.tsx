import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';

import {
  ActionButton,
  BalanceView,
  EntryAlert,
  EquationText,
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
import { useKept } from '@shared/hooks';
import {
  focusTarget,
  revealSpan,
  useArmedSince,
  useIsWide,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import {
  atomicMassRows,
  choiceReason,
  CONCENTRATION_TEXT,
  GLASSES,
  glassesOf,
  gramsShown,
  itemsFor,
  judge,
  LAB_ACTIONS,
  MOMENT,
  labStatus,
  MALMABEKKUR_TITLE,
  MARKS,
  molarMassShown,
  OPENING,
  PREDICTIONS,
  RESULT_NOTE,
  resultLine,
  rightText,
  ROD_NOTE,
  RULE,
  saltById,
  SALTS,
  STEPS,
  type BenchItem,
  type Field,
  type ItemId,
  type Typed,
  type Verdict,
} from '../data/malmabekkur';
import { VOLUME_ML, type SaltId } from '../engine/malmabekkur';
import {
  EquationLine,
  Facts,
  FieldGroup,
  FlaskView,
  SaltPicker,
  SeriesStrip,
  Tools,
  TubeRack,
} from './MalmabekkurViews';

/** Where each item stands in the run. */
const AT = Object.fromEntries(itemsFor('bacl2').map((item, i) => [item.id, i])) as Record<
  ItemId,
  number
>;

/** The line of the Mæliblað an item is about. */
const CURRENT: Partial<Record<ItemId, string[]>> = {
  molmassi: ['M'],
  massi: ['m'],
  markid: ['V'],
  'skyring-2': ['2-1', '2-2'],
  'jafna-2': ['jafna-2'],
  'oxast-2': ['2-2'],
  oxunartolur: ['jafna-2'],
  'skyring-3': ['3-1', '3-2', '3-3'],
  'jafna-3': ['jafna-3'],
  'oxast-3': ['3-2'],
};

/** What the flask looks like after each act of making up the solution. */
const FLASK = ['tom', 'tom', 'half', 'full'] as const;
const FLASK_LABEL = [
  'Tóm 100 mL mæliflaska.',
  'Tóm 100 mL mæliflaska.',
  'Mæliflaska með uppleystu salti, um það bil hálf.',
  'Mæliflaska með tappa, fyllt að 100 mL strikinu.',
];

/** The fields of an item under the headings they share, in the order given. */
function grouped(fields: Field[]): { heading: string | null; fields: Field[] }[] {
  const groups: { heading: string | null; fields: Field[] }[] = [];
  for (const field of fields) {
    const heading = field.group ?? null;
    const last = groups[groups.length - 1];
    if (last && last.heading === heading) last.fields.push(field);
    else groups.push({ heading, fields: [field] });
  }
  return groups;
}

interface Props {
  onBack: () => void;
  /** Called once, when the result opens. */
  onComplete: (correct: number, total: number) => void;
}

/**
 * Málmatilraunin: the class lab Tilraun 3 as a bench. The group makes up
 * 100 mL of a 0,1 M solution of the salt it was given, puts magnesium into
 * both salt solutions, and magnesium, zinc and copper into hydrochloric acid.
 * It writes down what it sees and explains it from the worksheet's row of
 * metals: the equation, what is oxidised and reduced, the oxidation numbers.
 *
 * Parts 2 and 3 each open on a prediction, which is not counted.
 */
export function Malmabekkur({ onBack, onComplete }: Props) {
  // The salt picked on the opening page, and the one the bench was started with.
  const [choice, setChoice] = useKept<SaltId | null>('Malmabekkur.choice', null);
  const [saltId, setSaltId] = useKept<SaltId | null>('Malmabekkur.saltId', null);
  const benchSalt = saltId ?? 'bacl2';
  const salt = saltById(benchSalt);
  const items = useMemo(() => itemsFor(benchSalt), [benchSalt]);

  const wide = useIsWide();
  const run = usePracticeRun(items.length);
  const { index, answered, done, correctCount, total } = run;
  const item: BenchItem = items[index];

  // The predictions come in order: this many are behind the student.
  const [predicted, setPredicted] = useKept('Malmabekkur.predicted', 0);
  const pending = PREDICTIONS[predicted];
  const predicting = saltId !== null && pending !== undefined && index === pending.before;

  const [labDone, setLabDone] = useKept('Malmabekkur.labDone', 0);
  const [picked, setPicked] = useKept<string | null>('Malmabekkur.picked', null);
  const [typed, setTyped] = useKept<Typed>('Malmabekkur.typed', {});
  const [verdict, setVerdict] = useKept<Verdict | null>('Malmabekkur.verdict', null);
  // An entry that cannot be marked is asked for again here, and no try is used.
  const [asking, setAsking] = useKept<string | null>('Malmabekkur.asking', null);

  const clearItem = () => {
    setPicked(null);
    setTyped({});
    setVerdict(null);
    setAsking(null);
  };

  const step = index + 1 + predicted;

  // A phone jumps to a new item's top, so the reveal below measures the page
  // where it has come to rest.
  const itemKey = `${index}:${predicting ? 'spa' : 'item'}`;
  const cardRef = useItemTop<HTMLDivElement>(itemKey, { gap: 0, instant: true });
  useScreenTop(done ? 'done' : saltId === null ? 'pick' : 'play');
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
  const [retries, setRetries] = useKept('Malmabekkur.retries', 0);
  const shownRetries = useRef(retries);
  useLayoutEffect(() => {
    if (shownRetries.current === retries) return;
    shownRetries.current = retries;
    revealSpan(checkRef.current, [cardRef.current, promptRef.current, controlRef.current]);
    focusTarget(controlRef.current);
  }, [retries, cardRef]);

  // The question opens where the last act at the bench was. A phone brings it
  // and Athuga into view, and focus goes to it: the button that had it is gone.
  const inLab = item.lab === true && labDone < LAB_ACTIONS.length;
  const labOver = item.lab === true && !inLab;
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
    : fields.every((field) => (typed[field.key] ?? '').trim() !== '');

  // Typed answers stay for the second try, so an Enter within 400 ms of
  // "Reyna aftur" is dropped here: it would spend that try on the same answer.
  const afterRetry = useArmedSince();
  const check = afterRetry.guard(() => {
    if (answered || !canCheck) return;
    if (item.options) {
      run.check(item.options.some((option) => option.id === picked && option.correct));
      return;
    }
    const result = judge(benchSalt, item, typed);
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
      <SectionBar title={MALMABEKKUR_TITLE} onBack={onBack} position={position} />
      <div ref={cardRef}>{body}</div>
    </div>
  );

  if (done) {
    return (
      <ResultScreen
        title={MALMABEKKUR_TITLE}
        correct={correctCount}
        total={total}
        onMenu={onBack}
        repeats={false}
        onAgain={() => {
          clearItem();
          setPredicted(0);
          setLabDone(0);
          setSaltId(null);
          run.restart();
        }}
      >
        <p>{RESULT_NOTE}</p>
        <p className="mt-2">{resultLine(benchSalt)}</p>
      </ResultScreen>
    );
  }

  if (saltId === null) {
    return frame(
      <div
        className="space-y-3 rounded-xl bg-white p-4 shadow-lg phone:p-3"
        data-item-start
        tabIndex={-1}
      >
        <p className="font-semibold text-warm-800">{OPENING.pick}</p>
        <p className="text-sm text-warm-600">{OPENING.note}</p>
        <SaltPicker salts={SALTS} selected={choice} onSelect={setChoice} label={OPENING.pick} />
        <div className="rounded-xl border-2 border-warm-200 p-3 phone:p-2">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-warm-600">
            {OPENING.sheet}
          </p>
          <SeriesStrip />
          <p className="mt-2 text-sm text-warm-700">{RULE}</p>
          <p className="mt-2 text-sm text-warm-700">{ROD_NOTE}</p>
        </div>
        <div className="flex">
          <ActionButton onClick={() => setSaltId(choice)} disabled={choice === null}>
            Byrja
          </ActionButton>
        </div>
      </div>
    );
  }

  const position = { current: step, total: STEPS };

  if (predicting) {
    const glasses = glassesOf(pending.part);
    return frame(
      <div>
        <PredictionStep
          key={`spa-${pending.part}`}
          setup={
            <div className="space-y-3 phone:space-y-2">
              <p className="text-sm text-warm-700">{pending.setup}</p>
              <SeriesStrip />
              {wide && <TubeRack glasses={glasses} after={false} caption={MOMENT.before} />}
            </div>
          }
          question={pending.question}
          options={pending.options}
          outcome={pending.outcome}
          explanation={pending.explanation}
          onDone={() => setPredicted((n) => n + 1)}
        >
          <TubeRack glasses={glasses} after caption={MOMENT.after} />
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

  const resolved = (id: ItemId) => index > AT[id] || (index === AT[id] && settled);

  // The Mæliblað: the worksheet's lines, each written down as the group gets to it.
  const current = CURRENT[item.id] ?? [];
  const line = (key: string, label: string, value: ReactNode): LabRecordRow => ({
    key,
    label,
    current: current.includes(key),
    cells: { skrad: value },
  });
  const seen = (part: 2 | 3) => predicted >= part - 1;
  const recordRows: LabRecordRow[] = [
    line(
      'M',
      `Mólmassi ${salt.weighed} (g/mól)`,
      resolved('molmassi') ? molarMassShown(benchSalt).text : null
    ),
    line('m', `Massi ${salt.weighed} (g)`, resolved('massi') ? gramsShown(benchSalt).text : null),
    line(
      'V',
      'Rúmmál lausnar (mL)',
      index > AT.markid || labDone >= LAB_ACTIONS.length ? String(VOLUME_ML) : null
    ),
    ...GLASSES.flatMap((glass) => {
      const rows = [
        line(
          glass.key,
          `${glass.part}. hluti, glas ${glass.number}: ${glass.contents}`,
          seen(glass.part) ? glass.observation : null
        ),
      ];
      // The equation of a part goes under its last glass.
      const equation: ItemId = glass.part === 2 ? 'jafna-2' : 'jafna-3';
      if (glass.number === glassesOf(glass.part).length) {
        rows.push(
          line(
            equation,
            `${glass.part}. hluti, efnajafna (glas ${glass.part === 2 ? 2 : 1})`,
            resolved(equation) ? <EquationText equation={rightText(items[AT[equation]])} /> : null
          )
        );
      }
      return rows;
    }),
  ];
  const record = (
    <LabRecord rowHeading="Lína" columns={[{ key: 'skrad', label: 'Skráð' }]} rows={recordRows} />
  );

  // What stands beside the question: the tools while the solution is made up,
  // the glasses and the row where the question is about them, and otherwise
  // the lines of the Mæliblað the answer is worked out from.
  const marks = settled ? (MARKS[item.id] ?? []) : [];
  const apparatus = (): ReactNode => {
    switch (item.id) {
      case 'molmassi':
        return (
          <Facts
            caption="Atómmassar (g/mól)"
            rows={atomicMassRows(benchSalt).map(({ symbol, text }) => [symbol, text])}
          />
        );
      case 'massi':
        return (
          <Facts
            caption="Af mæliblaðinu"
            rows={[
              [`Mólmassi ${salt.weighed}`, `${molarMassShown(benchSalt).text} g/mól`],
              ['Mólstyrkur lausnar', `${CONCENTRATION_TEXT} M`],
              ['Rúmmál lausnar', `${VOLUME_ML} mL`],
            ]}
          />
        );
      case 'markid':
        return (
          <Tools>
            {inLab && (
              <BalanceView
                shown={labDone === 1 ? gramsShown(benchSalt).text : null}
                onPan={labDone === 1 ? 'powder' : 'none'}
              />
            )}
            <FlaskView stage={FLASK[labDone]} salt={benchSalt} label={FLASK_LABEL[labDone]} />
          </Tools>
        );
      case 'skyring-2':
      case 'skyring-3':
        return (
          <div className="space-y-3">
            {wide && <TubeRack glasses={glassesOf(item.part as 2 | 3)} after />}
            <SeriesStrip marked={marks} />
          </div>
        );
      case 'oxunartolur':
        return (
          <EquationLine caption="Efnajafnan í glasi 2" equation={rightText(items[AT['jafna-2']])} />
        );
      case 'yfirfaersla':
        return <SeriesStrip marked={marks} />;
      default:
        return <TubeRack glasses={glassesOf(item.part as 2 | 3)} after />;
    }
  };
  const usesTools = item.id === 'markid' || (item.part !== 1 && item.id !== 'oxunartolur');

  const act = () => setLabDone((n) => Math.min(n + 1, LAB_ACTIONS.length));

  const controls = (
    <div ref={controlRef} tabIndex={-1} className="space-y-3 outline-none phone:space-y-2">
      {inLab && (
        <LabAction armKey={labDone} onClick={act}>
          {LAB_ACTIONS[labDone]}
        </LabAction>
      )}
      {item.lab && (
        <p role="status" className="text-sm text-warm-700" data-lab-status>
          {labStatus(benchSalt, labDone)}
        </p>
      )}
      {!inLab && item.options && (
        <OptionList
          options={item.options.map(({ id, text }) => ({
            id,
            label: <EquationText equation={text} />,
          }))}
          selected={picked}
          onSelect={setPicked}
          disabled={answered}
          label={item.prompt}
        />
      )}
      {grouped(fields).map((group) => {
        const rows = group.fields.map((field) => (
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
        ));
        return group.heading ? (
          <FieldGroup key={group.heading} heading={group.heading}>
            {rows}
          </FieldGroup>
        ) : (
          rows
        );
      })}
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
          {(!item.lab || !inLab) && <p className="font-semibold text-warm-800">{item.prompt}</p>}
          {inLab && (
            <p className="font-semibold text-warm-800">
              Búðu til {VOLUME_ML} mL af {CONCENTRATION_TEXT} M {salt.solution} í mæliflöskunni.
            </p>
          )}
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
