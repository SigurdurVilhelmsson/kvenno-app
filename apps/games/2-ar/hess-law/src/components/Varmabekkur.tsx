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
  BENCH_ITEMS,
  C_GLASS,
  C_WATER,
  PREDICTIONS,
  SALTS,
  acceptedShown,
  answerText,
  deltaHText,
  deltaT,
  degrees,
  differenceText,
  endTemp,
  grams,
  joules,
  judgeDifference,
  judgeEnthalpy,
  judgeHeat,
  judgeMasses,
  judgeTemperature,
  molarMass,
  qGlass,
  qSolution,
  qTotal,
  solutionMass,
  temperatureSeries,
  warms,
  waterMass,
  type BenchItem,
  type Prediction,
  type Salt,
  type Verdict,
} from '../data/varmabekkur';
import { BeakerView, Given, OpenBeakerView, ReadingsTable } from './VarmabekkurApparatus';

export const VARMABEKKUR_TITLE = 'Varmatilraunin';

/** What the sign of the difference says, since both values may be negative themselves. */
const MUNUR_NOTE =
  'Mínus þýðir að mælda talan er minni en sú viðurkennda, þegar formerki ΔH er sleppt.';

/** The uncounted predictions stand in the sequence too. */
const STEPS = BENCH_ITEMS.length + PREDICTIONS.length;
const ITEMS_PER_SALT = BENCH_ITEMS.length / SALTS.length;

/** What the student does at the bench before the salt goes in, in the worksheet's order. */
type Measured = 'beaker' | 'water' | 'start' | 'salt';
const stepsFor = (salt: Salt): { label: string; gives: Measured }[] => [
  { label: 'Vigta bikarglasið', gives: 'beaker' },
  { label: 'Setja 100 mL af vatni í bikarglasið og vigta', gives: 'water' },
  { label: 'Mæla hitastig vatnsins', gives: 'start' },
  { label: `Vigta ${salt.formula}`, gives: 'salt' },
];

/** The worksheet's table, column for column. */
const RECORD_COLUMNS = [
  { key: 'bikar', label: 'Massi bikarglass (g)' },
  { key: 'vatn', label: 'Massi vatns (g)' },
  { key: 'salt', label: 'Massi salts (g)' },
  { key: 'lausn', label: 'Massi lausnar (g)' },
  { key: 'upphaf', label: 'Upphafshiti (°C)' },
  { key: 'loka', label: 'Lokahiti (°C)' },
  { key: 'dt', label: 'ΔT (°C)' },
];

/** The lines of the worksheet's Úrvinnsla, one row for each salt. */
const WORK_COLUMNS = [
  { key: 'ql', label: 'q(lausn) (J)' },
  { key: 'qg', label: 'q(gler) (J)' },
  { key: 'qh', label: 'q(heild) (J)' },
  { key: 'dh', label: 'ΔH (kJ/mól)' },
  { key: 'munur', label: 'Munur (%)' },
];

interface Props {
  onBack: () => void;
  /** Called once, when the result opens. */
  onComplete: (correct: number, total: number) => void;
}

/**
 * "Varmatilraunin": the class lab Tilraun 1 — Orka í efnahvörfum, 2. hluti, as a
 * bench. Dissolve NaOH and then NH₄NO₃ in 100 mL of water in a weighed beaker,
 * find the temperature change, and work out the heat the solution and the glass
 * took up, the heat per mole and how far it is from the accepted value. The
 * Mæliblað is the worksheet's table and Úrvinnsla its working-out.
 *
 * Three things are predictions, each before the item it bears on: which way
 * the temperature goes for each salt, and what an open beaker does to the
 * result. None is counted.
 */
export function Varmabekkur({ onBack, onComplete }: Props) {
  const items = BENCH_ITEMS;
  const run = usePracticeRun(items.length);
  const { index, answered, done, correctCount, total } = run;
  const item = items[index];
  const { salt } = item;

  const [predicted, setPredicted] = useKept<Partial<Record<Prediction['id'], boolean>>>(
    'Varmabekkur.predicted',
    {}
  );
  const predicting = PREDICTIONS.find((p) => p.before === index && !predicted[p.id]) ?? null;

  // What the student has done and typed for the item on screen.
  const [fields, setFields] = useKept<Record<string, string>>('Varmabekkur.fields', {});
  const [measured, setMeasured] = useKept('Varmabekkur.measured', 0);
  const [verdict, setVerdict] = useKept<Verdict | null>('Varmabekkur.verdict', null);
  // An entry that is not a number is asked for again here, and no try is used.
  const [asking, setAsking] = useKept<string | null>('Varmabekkur.asking', null);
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
  const [retries, setRetries] = useKept('Varmabekkur.retries', 0);
  const shownRetries = useRef(retries);
  useLayoutEffect(() => {
    if (shownRetries.current === retries) return;
    shownRetries.current = retries;
    revealSpan(checkRef.current, [promptRef.current, controlRef.current]);
    focusTarget(controlRef.current);
  }, [retries]);

  const measureSteps = item.type === 'masses' ? stepsFor(salt) : [];
  const has = (what: Measured) => measureSteps.slice(0, measured).some((s) => s.gives === what);

  // The fields open where the last lab action was. A phone brings them and
  // Athuga into view, under as much of the bench as fits, and focus goes to
  // them: the button that had it is gone, and it must not fall to <body>.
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
        return judgeMasses(salt, { water: field('vatn'), solution: field('lausn') });
      case 'temperature':
        return judgeTemperature(salt, { end: field('loka'), deltaT: field('dt') });
      case 'heat':
        return judgeHeat(salt, { solution: field('ql'), glass: field('qg'), total: field('qh') });
      case 'enthalpy':
        return judgeEnthalpy(salt, { moles: field('mol'), deltaH: field('dh') });
      case 'difference':
        return judgeDifference(salt, field('munur'));
    }
  };

  const filled = (...keys: string[]) => keys.every((key) => field(key).trim() !== '');
  const canCheck =
    item.type === 'masses'
      ? measuredAll && filled('vatn', 'lausn')
      : item.type === 'temperature'
        ? filled('loka', 'dt')
        : item.type === 'heat'
          ? filled('ql', 'qg', 'qh')
          : item.type === 'enthalpy'
            ? filled('mol', 'dh')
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
        title={VARMABEKKUR_TITLE}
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
        Spárnar þrjár teljast ekki með.
      </ResultScreen>
    );
  }

  // Rendered inside the game's <main>, under its Header: no page frame here.
  const frame = (body: ReactNode) => (
    <div className="max-w-4xl mx-auto">
      <SectionBar
        title={VARMABEKKUR_TITLE}
        onBack={onBack}
        position={{ current: step, total: STEPS }}
      />
      <div ref={cardRef}>{body}</div>
    </div>
  );

  if (predicting) {
    const tone = warms(predicting.salt) ? 'warm' : 'cold';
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
            predicting.id === 'opid-bikarglas' ? (
              <>
                <OpenBeakerView temp={endTemp(predicting.salt)} revealed={revealed} />
                <dl
                  className="mx-auto mt-2 grid w-fit grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm text-warm-800"
                  data-two-values
                >
                  <dt className="font-semibold text-warm-700">Mælt gildi</dt>
                  <dd className="tabular-nums">{deltaHText(predicting.salt)} kJ/mól</dd>
                  <dt className="font-semibold text-warm-700">Viðurkennt gildi</dt>
                  <dd className="tabular-nums">
                    {revealed ? (
                      `${acceptedShown(predicting.salt)} kJ/mól`
                    ) : (
                      <span className="font-bold text-kvenno-orange-700">?</span>
                    )}
                  </dd>
                </dl>
              </>
            ) : (
              // Before and after, both on screen and each named. No numbers: the
              // readings come with the next item.
              <div className="grid grid-cols-2 gap-2" data-before-after>
                <BeakerView
                  water
                  temp={Number(predicting.salt.startTemp.replace(',', '.'))}
                  caption="Fyrir"
                  size="w-full max-w-[9rem] phone:max-w-[7rem]"
                />
                <BeakerView
                  water
                  temp={endTemp(predicting.salt)}
                  tone={revealed ? tone : 'room'}
                  asked={!revealed}
                  caption="Eftir"
                  size="w-full max-w-[9rem] phone:max-w-[7rem]"
                />
              </div>
            )
          }
        >
          {null}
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

  const resolved = (at: number) =>
    index > at || (index === at && answered && (run.isRight || run.showAnswer));

  const rowsOf = (cells: (entry: Salt, base: number) => LabRecordRow['cells']): LabRecordRow[] =>
    SALTS.map((entry, i) => ({
      key: entry.id,
      label: entry.formula,
      current: entry.id === salt.id,
      cells: cells(entry, i * ITEMS_PER_SALT),
    }));

  const record = (
    <LabRecord
      rowHeading="Efni"
      columns={RECORD_COLUMNS}
      rows={rowsOf((entry, base) => {
        const here = index === base;
        const past = index > base;
        return {
          bikar: past || (here && has('beaker')) ? entry.beaker : null,
          vatn: resolved(base) ? grams(waterMass(entry)) : null,
          salt: past || (here && has('salt')) ? entry.saltMass : null,
          lausn: resolved(base) ? grams(solutionMass(entry)) : null,
          upphaf: past || (here && has('start')) ? entry.startTemp : null,
          loka: resolved(base + 1) ? degrees(endTemp(entry)) : null,
          dt: resolved(base + 1) ? degrees(deltaT(entry)) : null,
        };
      })}
    />
  );

  const work = (
    <LabRecord
      caption="Úrvinnsla"
      rowHeading="Efni"
      columns={WORK_COLUMNS}
      rows={rowsOf((entry, base) => ({
        ql: resolved(base + 2) ? joules(qSolution(entry)) : null,
        qg: resolved(base + 2) ? joules(qGlass(entry)) : null,
        qh: resolved(base + 2) ? joules(qTotal(entry)) : null,
        dh: resolved(base + 3) ? deltaHText(entry) : null,
        munur: resolved(base + 4) ? differenceText(entry) : null,
      }))}
    />
  );

  const records = (
    <div className="space-y-4 phone:space-y-2">
      {record}
      {work}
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

  const body = (current: BenchItem): ReactNode => {
    switch (current.type) {
      case 'masses': {
        const nextStep = measureSteps[measured];
        const station = 'w-full max-w-[9rem]';
        return (
          <LabBench
            task={prompt(
              `${salt.formula}: vigtaðu og mældu og reiknaðu svo massa vatnsins og massa lausnarinnar.`,
              `Það á að vigta um það bil ${salt.about} af ${salt.formula}. Massinn er skráður nákvæmlega eins og vogin sýnir hann.`
            )}
            apparatus={
              <div className="grid grid-cols-3 items-end gap-2">
                <BalanceView
                  shown={has('water') ? salt.withWater : has('beaker') ? salt.beaker : null}
                  caption={has('water') ? 'Bikarglas með vatni' : 'Bikarglas'}
                  onPan={has('water') ? 'water' : has('beaker') ? 'empty' : 'none'}
                  earlier={has('water') ? `Tómt: ${salt.beaker} g` : undefined}
                  size={station}
                />
                <BalanceView
                  shown={has('salt') ? salt.saltMass : null}
                  caption={salt.formula}
                  onPan={has('salt') ? 'powder' : 'none'}
                  size={station}
                />
                <BeakerView
                  water={has('water')}
                  temp={has('start') ? Number(salt.startTemp.replace(',', '.')) : null}
                  caption="Hitamælir"
                  reading={has('start') ? `${salt.startTemp} °C` : undefined}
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
                <>
                  <LabField
                    label="Massi vatns"
                    unit="g"
                    value={field('vatn')}
                    onChange={setField('vatn')}
                    onEnter={check}
                    disabled={answered}
                  />
                  <LabField
                    label="Massi lausnar"
                    unit="g"
                    value={field('lausn')}
                    onChange={setField('lausn')}
                    onEnter={check}
                    disabled={answered}
                  />
                </>
              )
            )}
            feedback={feedback}
            actions={actions}
            record={records}
          />
        );
      }

      case 'temperature': {
        const series = temperatureSeries(salt);
        return (
          <LabBench
            task={prompt(
              `${salt.formula}: finndu lokahitann og reiknaðu ΔT.`,
              `${salt.formula} fór í vatnið og lesið var af hitamælinum á hálfrar mínútu fresti. Lokahitinn er mælingin sem er lengst frá upphafshitanum.`
            )}
            apparatus={
              <div className="grid grid-cols-2 items-center gap-2">
                <BeakerView
                  water
                  temp={series[series.length - 1].temp}
                  tone={warms(salt) ? 'warm' : 'cold'}
                  caption="Lausnin"
                  earlier={`Upphaf: ${salt.startTemp} °C`}
                  size="w-full max-w-[8rem]"
                />
                <ReadingsTable readings={series} />
              </div>
            }
            controls={controls(
              <>
                <LabField
                  label="Lokahiti"
                  unit="°C"
                  value={field('loka')}
                  onChange={setField('loka')}
                  onEnter={check}
                  disabled={answered}
                />
                <LabField
                  label="ΔT"
                  unit="°C"
                  value={field('dt')}
                  onChange={setField('dt')}
                  onEnter={check}
                  disabled={answered}
                />
              </>
            )}
            feedback={feedback}
            actions={actions}
            record={records}
          />
        );
      }

      case 'heat':
        return (
          <LabBench
            apparatusLabel="Gögn og formúlur"
            task={prompt(
              `${salt.formula}: reiknaðu q(lausn), q(gler) og q(heild).`,
              'q er varminn sem lausnin og bikarglasið taka til sín. Það er neikvætt ef þau kólna.'
            )}
            apparatus={
              <Given
                lines={[
                  ['m(lausn)', `${grams(solutionMass(salt))} g`],
                  ['m(bikarglas)', `${salt.beaker} g`],
                  ['ΔT', `${degrees(deltaT(salt))} °C`],
                  ['c(vatn)', `${printDecimal(C_WATER, 2)} J/(g·°C)`],
                  ['c(gler)', `${printDecimal(C_GLASS, 2)} J/(g·°C)`],
                ]}
                formulas={[
                  'q(lausn) = c(vatn) × m(lausn) × ΔT',
                  'q(gler) = c(gler) × m(bikarglas) × ΔT',
                  'q(heild) = q(lausn) + q(gler)',
                ]}
              />
            }
            controls={controls(
              <>
                <LabField
                  label="q(lausn)"
                  unit="J"
                  value={field('ql')}
                  onChange={setField('ql')}
                  onEnter={check}
                  disabled={answered}
                />
                <LabField
                  label="q(gler)"
                  unit="J"
                  value={field('qg')}
                  onChange={setField('qg')}
                  onEnter={check}
                  disabled={answered}
                />
                <LabField
                  label="q(heild)"
                  unit="J"
                  value={field('qh')}
                  onChange={setField('qh')}
                  onEnter={check}
                  disabled={answered}
                />
              </>
            )}
            feedback={feedback}
            actions={actions}
            record={records}
          />
        );

      case 'enthalpy':
        return (
          <LabBench
            apparatusLabel="Gögn og formúlur"
            task={prompt(
              `${salt.formula}: hvert er upplausnarvermið, ΔH, á hvert mól samkvæmt mælingunni? Mundu formerkið.`,
              'Varminn sem lausnin og glasið tóku til sín, q(heild), kom frá upplausninni. Á vinnuseðli tilraunarinnar heitir upplausnarvermi mólarleysnivarmi.'
            )}
            apparatus={
              <Given
                lines={[
                  ['q(heild)', `${joules(qTotal(salt))} J`],
                  ['Massi salts', `${salt.saltMass} g`],
                  [`Mólmassi ${salt.formula}`, `${printDecimal(molarMass(salt), 2)} g/mól`],
                ]}
                formulas={[
                  'Mólfjöldi = massi salts / mólmassi',
                  'ΔH er varminn sem upplausnin gefur frá sér eða tekur til sín, á hvert mól.',
                ]}
              />
            }
            controls={controls(
              <>
                <LabField
                  label="Mólfjöldi"
                  unit="mól"
                  value={field('mol')}
                  onChange={setField('mol')}
                  onEnter={check}
                  disabled={answered}
                />
                <LabField
                  label="ΔH"
                  unit="kJ/mól"
                  value={field('dh')}
                  onChange={setField('dh')}
                  onEnter={check}
                  disabled={answered}
                />
              </>
            )}
            feedback={feedback}
            actions={actions}
            record={records}
          />
        );

      case 'difference':
        return (
          <LabBench
            apparatusLabel="Gögn og formúlur"
            task={prompt(
              `${salt.formula}: hver er munurinn á mælda gildinu og viðurkennda gildinu, í prósentum?`,
              MUNUR_NOTE
            )}
            apparatus={
              <Given
                lines={[
                  ['Mælt gildi', `${deltaHText(salt)} kJ/mól`],
                  ['Viðurkennt gildi', `${acceptedShown(salt)} kJ/mól`],
                ]}
                formulas={['Munur = (mælt gildi − viðurkennt gildi) / viðurkennt gildi × 100 %']}
              />
            }
            controls={controls(
              <LabField
                label="Munur"
                unit="%"
                value={field('munur')}
                onChange={setField('munur')}
                onEnter={check}
                disabled={answered}
              />
            )}
            feedback={feedback}
            actions={actions}
            record={records}
          />
        );
    }
  };

  return frame(body(item));
}
