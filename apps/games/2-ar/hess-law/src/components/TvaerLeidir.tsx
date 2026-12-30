import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';

import {
  BalanceView,
  EntryAlert,
  FeedbackPanel,
  LabAction,
  LabBench,
  LabField,
  LabRecord,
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
  printDecimal,
  revealSpan,
  useArmedSince,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import {
  ACID,
  ACID_AMOUNT,
  BEAKER,
  BENCH_ITEMS,
  FIRST,
  PREDICTIONS,
  RUNS,
  TABLE,
  addedWarmings,
  answerText,
  comparisonText,
  deltaHText,
  deltaT,
  endTemp,
  firstDeltaHText,
  hessSumText,
  itemIndex,
  judgeCompare,
  judgeEnthalpy,
  judgeHess,
  judgeMasses,
  judgeTemperature,
  molesNaohShown,
  qTotal,
  runById,
  solutionMass,
  temperatureSeries,
  type BenchItem,
  type Prediction,
  type Run,
  type RunId,
} from '../data/tvaer-leidir';
import { C_GLASS, C_WATER, degrees, grams, joules, type Verdict } from '../data/varmabekkur';
import { EquationList, RouteDiagram, WarmingBars, type RouteValues } from './TvaerLeidirViews';
import { BeakerView, Given, ReadingsTable } from './VarmabekkurApparatus';

export const TVAER_LEIDIR_TITLE = 'Tvær leiðir';

/** The uncounted predictions stand in the sequence too. */
const STEPS = BENCH_ITEMS.length + PREDICTIONS.length;

const d = printDecimal;
const RUN2 = runById('hvarf2');
const RUN3 = runById('hvarf3');
const acid = `${ACID.millilitres} mL af ${d(ACID.molarity, 1)} M saltsýru`;

/** What the student does at the bench before the two are put together. */
type Measured = 'liquid' | 'added' | 'start';

interface Station {
  steps: { label: string; gives: Measured }[];
  task: string;
  note: string;
  /** The beaker on the first balance, and what stands on the second. */
  liquidCaption: string;
  addedCaption: string;
  addedOnPan: 'water' | 'powder';
  /** The liquid in the beaker before the reaction, in the dative. */
  holds: string;
  /** Whether that liquid is in the beaker when the item opens, and how much of it there is. */
  filled: boolean;
  millilitres: number;
  /** What was done before the thermometer was read. */
  poured: string;
}

const STATIONS: Record<RunId, Station> = {
  hvarf2: {
    steps: [
      { label: 'Vigta bikarglasið með NaOH-lausninni', gives: 'liquid' },
      { label: 'Vigta saltsýruna', gives: 'added' },
      { label: 'Mæla hitastig lausnarinnar', gives: 'start' },
    ],
    task: 'Hvarf 2, NaOH-lausn og saltsýra: vigtaðu og mældu og reiknaðu svo massa lausnarinnar þegar saltsýran er komin út í.',
    note: `Hvarf 1, upplausn NaOH, var mælt í Varmatilrauninni. Lausnin úr því hefur kólnað niður í stofuhita og út í hana fara ${acid}. Vogin er núllstillt með tómu mæliglasinu.`,
    liquidCaption: 'Bikarglas með NaOH-lausn',
    addedCaption: 'Saltsýra',
    addedOnPan: 'water',
    holds: 'NaOH-lausn',
    filled: true,
    millilitres: 100,
    poured:
      'Saltsýran fór út í NaOH-lausnina og lesið var af hitamælinum á hálfrar mínútu fresti. Lokahitinn er mælingin sem er lengst frá upphafshitanum.',
  },
  hvarf3: {
    steps: [
      { label: 'Setja vatnið og saltsýruna í bikarglasið og vigta', gives: 'liquid' },
      { label: 'Vigta NaOH', gives: 'added' },
      { label: 'Mæla hitastig sýrunnar', gives: 'start' },
    ],
    task: 'Hvarf 3, fast NaOH og saltsýra: vigtaðu og mældu og reiknaðu svo massa lausnarinnar þegar NaOH er komið út í.',
    note: `Nú fer fast NaOH beint út í sýruna. Í bikarglasið fara fyrst 100 mL af vatni og ${acid} og svo jafnmikið NaOH og í hvarfi 1.`,
    liquidCaption: 'Bikarglas með þynntri sýru',
    addedCaption: 'NaOH',
    addedOnPan: 'powder',
    holds: 'þynntri saltsýru',
    filled: false,
    millilitres: 100 + ACID.millilitres,
    poured:
      'NaOH fór út í þynntu sýruna og lesið var af hitamælinum á hálfrar mínútu fresti. Lokahitinn er mælingin sem er lengst frá upphafshitanum.',
  },
};

/** All of it in one beaker, once the two are together. */
const FULL = 100 + ACID.millilitres;

/**
 * The three reactions in their beakers: how much solution there is to warm in each, and by how
 * much it warmed. Hvarf 3 stays a question here: its reading comes with the thermometer, after.
 */
function ThreeWarmings() {
  const size = 'w-full max-w-[7rem] phone:max-w-[5.5rem]';
  return (
    <div className="grid grid-cols-3 gap-2" data-three-warmings>
      <BeakerView
        water
        temp={FIRST.endTemp}
        tone="warm"
        caption="Hvarf 1"
        reading={`+${degrees(FIRST.deltaT)} °C`}
        holds="lausn"
        size={size}
      />
      <BeakerView
        water
        temp={endTemp(RUN2)}
        tone="warm"
        caption="Hvarf 2"
        reading={`+${degrees(deltaT(RUN2))} °C`}
        volume={FULL}
        holds="lausn"
        size={size}
      />
      <BeakerView
        water
        temp={null}
        asked
        caption="Hvarf 3"
        volume={FULL}
        holds="lausn"
        size={size}
      />
    </div>
  );
}

const RECORD_COLUMNS = [
  { key: 'bikar', label: 'Massi bikarglass (g)' },
  { key: 'lausn', label: 'Massi lausnar (g)' },
  { key: 'upphaf', label: 'Upphafshiti (°C)' },
  { key: 'loka', label: 'Lokahiti (°C)' },
  { key: 'dt', label: 'ΔT (°C)' },
];

const WORK_COLUMNS = [
  { key: 'qh', label: 'q(heild) (J)' },
  { key: 'dh', label: 'ΔH (kJ/mól)' },
  { key: 'munur', label: 'Munur (%)' },
];

/** A cell of a row the column does not apply to. An empty cell would read as not filled in yet. */
const NONE = <span aria-label="á ekki við">–</span>;

const AT = {
  masses2: itemIndex('hvarf2', 'masses'),
  temperature2: itemIndex('hvarf2', 'temperature'),
  enthalpy2: itemIndex('hvarf2', 'enthalpy'),
  hess: itemIndex('hvarf3', 'hess'),
  masses3: itemIndex('hvarf3', 'masses'),
  temperature3: itemIndex('hvarf3', 'temperature'),
  enthalpy3: itemIndex('hvarf3', 'enthalpy'),
  compare: itemIndex('hvarf3', 'compare'),
};
const at = (run: Run, type: 'masses' | 'temperature' | 'enthalpy'): number =>
  itemIndex(run.id, type);

interface Props {
  onBack: () => void;
  /** Called once, when the result opens. */
  onComplete: (correct: number, total: number) => void;
}

/**
 * "Tvær leiðir": lögmál Hess at the bench. The NaOH of Varmatilraunin is taken
 * to the same salt solution by two routes: dissolved and then neutralised
 * (hvarf 1, measured in Varmatilraunin, and hvarf 2), or put straight into the
 * acid (hvarf 3). The student measures hvarf 2, says from the law what hvarf 3
 * must give, measures it, and compares.
 *
 * Two things are predictions, each before the readings it bears on: what
 * mixing two solutions at room temperature does, and whether the temperature
 * changes of two steps add up as their heats do. Neither is counted.
 */
export function TvaerLeidir({ onBack, onComplete }: Props) {
  const items = BENCH_ITEMS;
  const run = usePracticeRun(items.length);
  const { index, answered, done, correctCount, total } = run;
  const item = items[index];
  const reaction = item.run;
  const station = STATIONS[reaction.id];

  const [predicted, setPredicted] = useKept<Partial<Record<Prediction['id'], boolean>>>(
    'TvaerLeidir.predicted',
    {}
  );
  const predicting = PREDICTIONS.find((p) => p.before === index && !predicted[p.id]) ?? null;

  // What the student has done and typed for the item on screen.
  const [fields, setFields] = useKept<Record<string, string>>('TvaerLeidir.fields', {});
  const [measured, setMeasured] = useKept('TvaerLeidir.measured', 0);
  const [verdict, setVerdict] = useKept<Verdict | null>('TvaerLeidir.verdict', null);
  // An entry that is not a number is asked for again here, and no try is used.
  const [asking, setAsking] = useKept<string | null>('TvaerLeidir.asking', null);
  const field = (key: string) => fields[key] ?? '';
  const setField = (key: string) => (value: string) => {
    setFields((current) => ({ ...current, [key]: value }));
    setAsking(null);
  };
  const clearItem = () => {
    setFields({});
    setMeasured(0);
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
  const [retries, setRetries] = useKept('TvaerLeidir.retries', 0);
  const shownRetries = useRef(retries);
  useLayoutEffect(() => {
    if (shownRetries.current === retries) return;
    shownRetries.current = retries;
    revealSpan(checkRef.current, [promptRef.current, controlRef.current]);
    focusTarget(controlRef.current);
  }, [retries]);

  const measureSteps = item.type === 'masses' ? station.steps : [];
  const has = (what: Measured) => measureSteps.slice(0, measured).some((s) => s.gives === what);

  // The field opens where the last lab action was. A phone brings it and
  // Athuga into view, under as much of the bench as fits, and focus goes to
  // it: the button that had it is gone, and it must not fall to <body>.
  const measuredAll = item.type === 'masses' && measured === measureSteps.length;
  useLayoutEffect(() => {
    if (!measuredAll) return;
    revealSpan(checkRef.current, [promptRef.current, controlRef.current]);
    focusTarget(controlRef.current);
  }, [measuredAll]);

  // The line that asks again must not push Athuga under the screen.
  useLayoutEffect(() => {
    if (asking === null) return;
    revealSpan(checkRef.current, [promptRef.current, controlRef.current]);
  }, [asking]);

  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  const judge = (): Verdict => {
    switch (item.type) {
      case 'masses':
        return judgeMasses(reaction, field('lausn'));
      case 'temperature':
        return judgeTemperature(reaction, { end: field('loka'), deltaT: field('dt') });
      case 'enthalpy':
        return judgeEnthalpy(reaction, { q: field('qh'), deltaH: field('dh') });
      case 'hess':
        return judgeHess(field('summa'));
      case 'compare':
        return judgeCompare(field('munur'));
    }
  };

  const filled = (...keys: string[]) => keys.every((key) => field(key).trim() !== '');
  const canCheck =
    item.type === 'masses'
      ? measuredAll && filled('lausn')
      : item.type === 'temperature'
        ? filled('loka', 'dt')
        : item.type === 'enthalpy'
          ? filled('qh', 'dh')
          : item.type === 'hess'
            ? filled('summa')
            : filled('munur');

  // Typed answers stay for the second try, so an Enter within 400 ms of
  // "Reyna aftur" is dropped here: it would spend that try on the same answer.
  const afterRetry = useArmedSince();
  const check = afterRetry.guard(() => {
    if (answered || !canCheck) return;
    const result = judge();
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
    setRetries((n) => n + 1);
  };
  const next = () => {
    clearItem();
    run.next();
  };

  if (done) {
    return (
      <ResultScreen
        title={TVAER_LEIDIR_TITLE}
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
          Töflugildið fyrir hvarf 3 er {d(TABLE[3], 1)} kJ/mól. Bæði gildin þín eru minni að
          tölugildi, því að opið bikarglas tapar varma, en leiðirnar tvær gáfu samt nánast sama ΔH.
        </p>
      </ResultScreen>
    );
  }

  // Rendered inside the game's <main>, with no game header over it: no page frame here.
  const frame = (body: ReactNode) => (
    <div className="max-w-4xl mx-auto">
      <SectionBar
        title={TVAER_LEIDIR_TITLE}
        onBack={onBack}
        position={{ current: step, total: STEPS }}
      />
      <div ref={cardRef}>{body}</div>
    </div>
  );

  if (predicting) {
    return frame(
      <div>
        <PredictionStep
          key={predicting.id}
          question={predicting.question}
          options={predicting.options}
          outcome={predicting.outcome}
          explanation={predicting.explanation}
          onDone={() => setPredicted((p) => ({ ...p, [predicting.id]: true }))}
          setup={(revealed) =>
            predicting.id === 'blondun' ? (
              // Before and after, both on screen and each named. No numbers: the
              // readings come with the next item.
              <div className="grid grid-cols-2 gap-2" data-before-after>
                <BeakerView
                  water
                  temp={Number(RUN2.startTemp.replace(',', '.'))}
                  caption="Fyrir"
                  volume={STATIONS.hvarf2.millilitres}
                  holds={STATIONS.hvarf2.holds}
                  size="w-full max-w-[9rem] phone:max-w-[7rem]"
                />
                <BeakerView
                  water
                  temp={endTemp(RUN2)}
                  tone={revealed ? 'warm' : 'room'}
                  asked={!revealed}
                  caption="Eftir"
                  volume={FULL}
                  holds="lausn"
                  size="w-full max-w-[9rem] phone:max-w-[7rem]"
                />
              </div>
            ) : (
              <ThreeWarmings />
            )
          }
        >
          {predicting.id === 'blondun' ? null : (
            <WarmingBars sum={addedWarmings()} direct={deltaT(RUN3)} />
          )}
        </PredictionStep>
      </div>
    );
  }

  // The panel prints the verdict itself; this is the reason under it. A first
  // wrong try says what to look at, never the answer.
  const reason = run.isRight || run.showAnswer ? answerText(item) : (verdict?.hint ?? '');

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

  const prompt = (text: ReactNode, note?: ReactNode) => (
    <div ref={promptRef}>
      <p className="font-semibold text-warm-800">{text}</p>
      {note && <p className="mt-1 text-sm text-warm-600">{note}</p>}
    </div>
  );

  const resolved = (where: number) =>
    index > where || (index === where && answered && (run.isRight || run.showAnswer));

  // What the pictures of the two routes may print so far.
  const values: RouteValues = {
    first: firstDeltaHText(),
    second: resolved(AT.enthalpy2) ? deltaHText(RUN2) : null,
    direct: resolved(AT.enthalpy3) ? deltaHText(RUN3) : null,
  };

  const measuring = item.type !== 'hess' && item.type !== 'compare';

  const recordRows: LabRecordRow[] = [
    {
      key: 'hvarf1',
      label: 'Hvarf 1',
      cells: {
        bikar: BEAKER,
        lausn: grams(FIRST.solutionMass),
        upphaf: FIRST.startTemp,
        loka: degrees(FIRST.endTemp),
        dt: degrees(FIRST.deltaT),
      },
    },
    ...RUNS.map((entry): LabRecordRow => {
      const base = at(entry, 'masses');
      const here = index === base;
      const past = index > base;
      const read = resolved(at(entry, 'temperature'));
      return {
        key: entry.id,
        label: `Hvarf ${entry.number}`,
        current: measuring && entry === reaction,
        cells: {
          bikar: past || (here && has('liquid')) ? BEAKER : null,
          lausn: resolved(base) ? grams(solutionMass(entry)) : null,
          upphaf: past || (here && has('start')) ? entry.startTemp : null,
          loka: read ? degrees(endTemp(entry)) : null,
          dt: read ? degrees(deltaT(entry)) : null,
        },
      };
    }),
  ];

  const workRow = (entry: Run): LabRecordRow => {
    const worked = resolved(at(entry, 'enthalpy'));
    return {
      key: entry.id,
      label: `Hvarf ${entry.number}`,
      current: (measuring && entry === reaction) || (item.type === 'compare' && entry === RUN3),
      cells: {
        qh: worked ? joules(qTotal(entry)) : null,
        dh: worked ? deltaHText(entry) : null,
        munur: entry === RUN3 ? (resolved(AT.compare) ? comparisonText() : null) : NONE,
      },
    };
  };
  const workRows: LabRecordRow[] = [
    {
      key: 'hvarf1',
      label: 'Hvarf 1',
      cells: { qh: joules(FIRST.qTotal), dh: firstDeltaHText(), munur: NONE },
    },
    workRow(RUN2),
    {
      key: 'summa',
      label: 'Hvarf 1 + hvarf 2',
      current: item.type === 'hess',
      cells: {
        qh: resolved(AT.hess) ? joules(FIRST.qTotal + qTotal(RUN2)) : null,
        dh: resolved(AT.hess) ? hessSumText() : null,
        munur: NONE,
      },
    },
    workRow(RUN3),
  ];

  const records = (
    <div className="space-y-4 phone:space-y-2">
      <LabRecord rowHeading="Hvarf" columns={RECORD_COLUMNS} rows={recordRows} />
      <LabRecord caption="Úrvinnsla" rowHeading="Hvarf" columns={WORK_COLUMNS} rows={workRows} />
    </div>
  );

  const controls = (children: ReactNode) => (
    <div ref={controlRef} tabIndex={-1} className="space-y-3 outline-none phone:space-y-2">
      {children}
      {asking !== null && !answered && (
        <div className="[&>div]:mb-0" data-entry-alert>
          <EntryAlert reason="olaesilegt" empty={asking} unreadable={asking} />
        </div>
      )}
    </div>
  );

  const typed = (label: string, unit: string, key: string) => (
    <LabField
      label={label}
      unit={unit}
      value={field(key)}
      onChange={setField(key)}
      onEnter={check}
      disabled={answered}
    />
  );

  const body = (current: BenchItem): ReactNode => {
    switch (current.type) {
      case 'masses': {
        const nextStep = measureSteps[measured];
        const tool = 'w-full max-w-[9rem]';
        const inBeaker = station.filled || has('liquid');
        return (
          <LabBench
            task={prompt(station.task, station.note)}
            apparatus={
              <div className="grid grid-cols-3 items-end gap-2">
                <BalanceView
                  shown={has('liquid') ? reaction.liquid : null}
                  caption={station.liquidCaption}
                  onPan={has('liquid') ? 'water' : 'none'}
                  earlier={has('liquid') ? `Tómt: ${BEAKER} g` : undefined}
                  size={tool}
                />
                <BalanceView
                  shown={has('added') ? reaction.added : null}
                  caption={station.addedCaption}
                  onPan={has('added') ? station.addedOnPan : 'none'}
                  size={tool}
                />
                <BeakerView
                  water={inBeaker}
                  temp={has('start') ? Number(reaction.startTemp.replace(',', '.')) : null}
                  caption="Hitamælir"
                  reading={has('start') ? `${reaction.startTemp} °C` : undefined}
                  volume={station.millilitres}
                  holds={station.holds}
                  size="w-full max-w-[7rem] phone:max-w-[5.5rem]"
                />
              </div>
            }
            controls={controls(
              nextStep ? (
                <LabAction armKey={nextStep.label} onClick={() => setMeasured((n) => n + 1)}>
                  {nextStep.label}
                </LabAction>
              ) : (
                typed('Massi lausnar', 'g', 'lausn')
              )
            )}
            feedback={feedback}
            actions={actions}
            record={records}
          />
        );
      }

      case 'temperature': {
        const series = temperatureSeries(reaction);
        return (
          <LabBench
            task={prompt(
              `Hvarf ${reaction.number}: finndu lokahitann og reiknaðu ΔT.`,
              station.poured
            )}
            apparatus={
              <div className="grid grid-cols-2 items-center gap-2">
                <BeakerView
                  water
                  temp={series[series.length - 1].temp}
                  tone="warm"
                  caption="Lausnin"
                  earlier={`Upphaf: ${reaction.startTemp} °C`}
                  volume={FULL}
                  holds="lausn"
                  size="w-full max-w-[8rem]"
                />
                <ReadingsTable readings={series} />
              </div>
            }
            controls={controls(
              <>
                {typed('Lokahiti', '°C', 'loka')}
                {typed('ΔT', '°C', 'dt')}
              </>
            )}
            feedback={feedback}
            actions={actions}
            record={records}
          />
        );
      }

      case 'enthalpy':
        return (
          <LabBench
            apparatusLabel="Gögn og formúlur"
            task={prompt(
              `Hvarf ${reaction.number}: reiknaðu q(heild) og ΔH hvarfsins á hvert mól. Mundu formerkið.`,
              'q(heild) er varminn sem lausnin og bikarglasið taka til sín og hann kom frá hvarfinu. ΔH er reiknað á hvert mól af því hvarfefni sem klárast.'
            )}
            apparatus={
              <Given
                lines={[
                  ['m(lausn)', `${grams(solutionMass(reaction))} g`],
                  ['m(bikarglas)', `${BEAKER} g`],
                  ['ΔT', `${degrees(deltaT(reaction))} °C`],
                  ['n(NaOH)', `${molesNaohShown()} mól`],
                  ['n(HCl)', ACID_AMOUNT],
                ]}
                formulas={[
                  `q(lausn) = ${d(C_WATER, 2)} J/(g·°C) × m(lausn) × ΔT`,
                  `q(gler) = ${d(C_GLASS, 2)} J/(g·°C) × m(bikarglas) × ΔT`,
                  'q(heild) = q(lausn) + q(gler)',
                ]}
              />
            }
            controls={controls(
              <>
                {typed('q(heild)', 'J', 'qh')}
                {typed('ΔH', 'kJ/mól', 'dh')}
              </>
            )}
            feedback={feedback}
            actions={actions}
            record={records}
          />
        );

      case 'hess':
        return (
          <LabBench
            apparatusLabel="Hvörfin og leiðirnar"
            task={prompt(
              'Hvað segir lögmál Hess að ΔH₃ sé? Notaðu gildin sem voru mæld fyrir hvarf 1 og hvarf 2.',
              'Leið A er hvarf 1 og svo hvarf 2. Leið B er hvarf 3: fast NaOH beint út í sýruna. Það er ómælt enn.'
            )}
            apparatus={
              <div className="space-y-3 phone:space-y-2">
                <EquationList />
                <RouteDiagram values={values} />
              </div>
            }
            controls={controls(typed('ΔH₃', 'kJ/mól', 'summa'))}
            feedback={feedback}
            actions={actions}
            record={records}
          />
        );

      case 'compare':
        return (
          <LabBench
            apparatusLabel="Gögn og formúlur"
            task={prompt(
              'Hver er munurinn á ΔH₃ eins og það mældist og summunni ΔH₁ + ΔH₂, í prósentum?',
              'Mínus þýðir að mælda talan er minni en summan, þegar formerki ΔH er sleppt.'
            )}
            apparatus={
              <div className="space-y-3 phone:space-y-2">
                {/* The picture first: the two numbers then stand next to the field. */}
                <RouteDiagram values={values} />
                <Given
                  lines={[
                    ['ΔH₃, mælt', `${deltaHText(RUN3)} kJ/mól`],
                    ['ΔH₁ + ΔH₂', `${hessSumText()} kJ/mól`],
                  ]}
                  formulas={['Munur = (ΔH₃ mælt − summan) / summan × 100 %']}
                />
              </div>
            }
            controls={controls(typed('Munur', '%', 'munur'))}
            feedback={feedback}
            actions={actions}
            record={records}
          />
        );
    }
  };

  return frame(body(item));
}
