import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

import {
  FeedbackPanel,
  HintButton,
  LabAction,
  LabBench,
  LabRecord,
  PracticeActions,
  PredictionStep,
  ResultScreen,
  SectionBar,
  usePracticeRun,
  type LabRecordRow,
} from '@shared/components';
import {
  focusTarget,
  formatDecimal,
  parseStudentNumber,
  revealSpan,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import { BalanceView, CylinderView, RulerView } from './MaelibekkurApparatus';
import {
  BENCH_ITEMS,
  EYE_LABEL,
  EYE_ORDER,
  PREDICT_MENISCUS_BEFORE,
  PREDICT_ZERO_BEFORE,
  READING_LEVEL,
  SAMPLES,
  TOOLS,
  ZERO_OFFSET,
  answerText,
  apparentLevel,
  densityOf,
  judgeConversion,
  judgeError,
  judgeReading,
  judgeSample,
  judgeTool,
  massOf,
  toolById,
  uncertaintyOf,
  volumeOf,
  written,
  type BenchItem,
  type Eye,
  type Sample,
  type Verdict,
} from '../data/maelibekkur';

export const MAELIBEKKUR_TITLE = 'Mælibekkurinn';

/** The two uncounted predictions stand in the sequence too. */
const STEPS = BENCH_ITEMS.length + 2;

const STAERRA = toolById('staerra');

/** What the student does at the bench for one substance, in order. */
type Measured = 'container' | 'total' | 'volume';
function stepsFor(sample: Sample): { label: string; gives: Measured }[] {
  return sample.volume.kind === 'direct'
    ? [
        { label: 'Vigta tómt mæliglasið', gives: 'container' },
        { label: 'Hella vatni í mæliglasið og vigta', gives: 'total' },
        { label: 'Lesa af mæliglasinu', gives: 'volume' },
      ]
    : [
        { label: 'Vigta ílátið', gives: 'container' },
        { label: 'Vigta málminn í ílátinu', gives: 'total' },
        { label: 'Setja málminn í mæliglasið', gives: 'volume' },
      ];
}

const TOOL_COLUMNS = [
  { key: 'staerd', label: 'Mælistærð' },
  { key: 'bil', label: 'Minnsta bilið sem hægt er að lesa' },
  { key: 'ovissa', label: 'Óvissa' },
];

const SAMPLE_COLUMNS = [
  { key: 'ilat', label: 'Massi íláts (g)' },
  { key: 'heild', label: 'Massi efnis og íláts (g)' },
  { key: 'efni', label: 'Massi efnis (g)' },
  { key: 'rummal', label: 'Rúmmál (cm³)' },
  { key: 'reiknad', label: 'Reiknaður eðlismassi (g/cm³)' },
  { key: 'skrad', label: 'Skráður eðlismassi (g/cm³)' },
];

const FIRST_SAMPLE = BENCH_ITEMS.findIndex((entry) => entry.type === 'sample');

function Field({
  label,
  unit,
  prefix,
  value,
  onChange,
  onEnter,
  disabled,
}: {
  label: string;
  unit: string;
  prefix?: string;
  value: string;
  onChange: (value: string) => void;
  onEnter: () => void;
  disabled: boolean;
}) {
  // The label names the quantity alone; the unit beside the field describes it.
  // One row each, so three fields and Athuga fit under the apparatus on a phone.
  const id = useId();
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="min-w-0 flex-1 text-sm font-semibold text-warm-700">
        {label}
      </label>
      {prefix && (
        <span className="shrink-0 font-semibold text-warm-700" aria-hidden="true">
          {prefix}
        </span>
      )}
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        aria-describedby={`${id}-unit`}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            onEnter();
          }
        }}
        className="w-28 shrink-0 rounded-lg border-2 border-warm-300 bg-white px-3 py-2 text-base text-warm-900 focus:border-kvenno-orange focus:outline-none disabled:bg-warm-100 disabled:text-warm-700"
      />
      <span id={`${id}-unit`} className="w-12 shrink-0 text-sm font-semibold text-warm-600">
        {unit}
      </span>
    </div>
  );
}

interface Props {
  onBack: () => void;
  /** Called once, when the result opens. */
  onComplete: (correct: number, total: number) => void;
}

/**
 * "Mælibekkurinn": the class lab Tilraun 1 — Eðlismassi, as a bench. Read a
 * measuring cylinder, estimate each tool's uncertainty, measure the four
 * substances and work out their density, then the worksheet's two questions of
 * arithmetic. The two tables are the worksheet's, column for column.
 *
 * Two things the worksheet asks the class to think about are predictions here,
 * each before the item it bears on: where the eye must be, and whether the
 * balance must be zeroed. Neither is counted.
 */
export function Maelibekkur({ onBack, onComplete }: Props) {
  const items = BENCH_ITEMS;
  const run = usePracticeRun(items.length);
  const { index, answered, done, correctCount, total } = run;
  const item = items[index];

  const [predicted, setPredicted] = useState({ meniscus: false, zero: false });
  const predicting: 'meniscus' | 'zero' | null =
    index === PREDICT_MENISCUS_BEFORE && !predicted.meniscus
      ? 'meniscus'
      : index === PREDICT_ZERO_BEFORE && !predicted.zero
        ? 'zero'
        : null;

  // What the student has set and typed for the item on screen.
  const [eye, setEye] = useState<Eye>('ofan');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [measured, setMeasured] = useState(0);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [showHint, setShowHint] = useState(false);
  const field = (key: string) => fields[key] ?? '';
  const setField = (key: string) => (value: string) =>
    setFields((current) => ({ ...current, [key]: value }));
  const clearItem = () => {
    setEye('ofan');
    setFields({});
    setMeasured(0);
    setVerdict(null);
    setShowHint(false);
  };

  const step =
    index +
    1 +
    (predicted.meniscus ? 1 : 0) +
    (predicted.zero && index >= PREDICT_ZERO_BEFORE ? 1 : 0);

  const cardRef = useItemTop<HTMLDivElement>(`${index}:${predicting ?? 'item'}`, { gap: 0 });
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
  const [retries, setRetries] = useState(0);
  const shownRetries = useRef(retries);
  useLayoutEffect(() => {
    if (shownRetries.current === retries) return;
    shownRetries.current = retries;
    revealSpan(checkRef.current, [promptRef.current, controlRef.current]);
    focusTarget(controlRef.current);
  }, [retries]);

  // The fields open where the last lab action was. A phone brings them and
  // Athuga into view, under as much of the bench as fits, and focus goes to
  // them: the button that had it is gone, and it must not fall to <body>.
  const measuredAll = item.type === 'sample' && measured === 3;
  useLayoutEffect(() => {
    if (!measuredAll) return;
    revealSpan(checkRef.current, [promptRef.current, controlRef.current]);
    focusTarget(controlRef.current);
  }, [measuredAll]);

  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  const sampleSteps = item.type === 'sample' ? stepsFor(item.sample) : [];
  const has = (what: Measured) => sampleSteps.slice(0, measured).some((s) => s.gives === what);

  const judge = (): Verdict => {
    switch (item.type) {
      case 'reading':
        return judgeReading(eye, field('rummal'));
      case 'tool':
        return judgeTool(item.tool, field('bil'), field('ovissa'));
      case 'sample':
        return judgeSample(item.sample, {
          mass: field('massi'),
          volume: field('rummal'),
          density: field('edlismassi'),
        });
      case 'error':
        return judgeError(item.sample, field('skekkja'));
      case 'convert':
        return judgeConversion(item.conversion, field('svar'));
    }
  };

  const filled = (...keys: string[]) => keys.every((key) => field(key).trim() !== '');
  const canCheck =
    item.type === 'reading'
      ? filled('rummal')
      : item.type === 'tool'
        ? filled('bil', 'ovissa')
        : item.type === 'sample'
          ? measured === sampleSteps.length && filled('massi', 'rummal', 'edlismassi')
          : item.type === 'error'
            ? filled('skekkja')
            : filled('svar');

  const check = () => {
    if (answered || !canCheck) return;
    const result = judge();
    setVerdict(result);
    run.check(result.right);
  };
  const retry = () => {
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
        title={MAELIBEKKUR_TITLE}
        correct={correctCount}
        total={total}
        onMenu={onBack}
        onAgain={() => {
          clearItem();
          setPredicted({ meniscus: false, zero: false });
          run.restart();
        }}
      >
        Spárnar tvær teljast ekki með.
      </ResultScreen>
    );
  }

  // Rendered inside the game's <main>, under its Header: no page frame here.
  const frame = (body: ReactNode) => (
    <div className="max-w-4xl mx-auto">
      <SectionBar
        title={MAELIBEKKUR_TITLE}
        onBack={onBack}
        position={{ current: step, total: STEPS }}
      />
      <div ref={cardRef}>{body}</div>
    </div>
  );

  if (predicting === 'meniscus') {
    return frame(
      <div>
        <PredictionStep
          key="meniscus"
          question="Þú lest af mæliglasi með augað fyrir ofan vatnsyfirborðið. Hvernig verður aflesturinn?"
          options={[
            { id: 'har', label: 'Of hár' },
            { id: 'rettur', label: 'Réttur' },
            { id: 'lagur', label: 'Of lágur' },
          ]}
          outcome="har"
          explanation="Kvarðinn er framan á glasinu en neðsti hluti vatnsborðsins er í miðju þess. Sjónlína ofan frá hittir kvarðann því ofar en vatnsborðið er, og aflesturinn verður of hár. Neðan frá verður hann of lágur. Þess vegna á augað að vera í sömu hæð og vatnsyfirborðið."
          onDone={() => setPredicted((p) => ({ ...p, meniscus: true }))}
        >
          <div className="grid grid-cols-3 gap-2" data-three-views>
            {EYE_ORDER.map((where) => (
              <CylinderView
                key={where}
                tool={STAERRA}
                level={READING_LEVEL}
                eye={where}
                caption={EYE_LABEL[where]}
                reading={formatDecimal(apparentLevel(READING_LEVEL, where, STAERRA.division), 1)}
                size="w-full max-w-[7rem]"
              />
            ))}
          </div>
        </PredictionStep>
      </div>
    );
  }

  if (predicting === 'zero') {
    const water = SAMPLES[0];
    const offset = parseStudentNumber(ZERO_OFFSET);
    const off = (literal: string) => formatDecimal(parseStudentNumber(literal) + offset, 2);
    return frame(
      <div>
        <PredictionStep
          key="zero"
          setup={<BalanceView shown={ZERO_OFFSET} caption="Tóm vog, ekki núllstillt" />}
          question={`Vogin sýnir ${ZERO_OFFSET} g þó að ekkert sé á henni. Þú vigtar tómt mæliglasið, svo mæliglasið með vatninu og dregur frá. Verður massi vatnsins rangur?`}
          options={[
            { id: 'of-har', label: `Já, ${ZERO_OFFSET} g of hár` },
            { id: 'rettur', label: 'Nei, hann verður réttur' },
            { id: 'of-lagur', label: `Já, ${ZERO_OFFSET} g of lágur` },
          ]}
          outcome="rettur"
          explanation={`Báðar mælingarnar eru ${ZERO_OFFSET} g of háar, svo að skekkjan hverfur þegar dregið er frá. Ef efni er vigtað beint á voginni, án íláts, er aðeins ein mæling og þá þarf að núllstilla vogina fyrst.`}
          onDone={() => setPredicted((p) => ({ ...p, zero: true }))}
        >
          <div className="grid grid-cols-2 gap-2" data-two-weighings>
            <BalanceView shown={off(water.container)} caption="Tómt mæliglas" onPan="empty" />
            <BalanceView shown={off(water.total)} caption="Mæliglas með vatni" onPan="water" />
          </div>
          <p className="mt-2 text-center text-sm font-semibold text-warm-800">
            {off(water.total)} g − {off(water.container)} g = {massOf(water)} g
          </p>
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

  const hint = item.type === 'convert' && showHint && !answered && (
    <p
      role="note"
      className="rounded-lg border-2 border-yellow-300 bg-yellow-50 p-3 text-sm text-yellow-900"
    >
      {item.conversion.factors}
    </p>
  );

  const actions = (
    <PracticeActions
      run={run}
      onCheck={check}
      onRetry={retry}
      onNext={next}
      canCheck={canCheck}
      secondary={
        item.type === 'convert' ? <HintButton onClick={() => setShowHint(true)} /> : undefined
      }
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

  const toolRows: LabRecordRow[] = TOOLS.map((tool, i) => {
    const at = 1 + i;
    const half = uncertaintyOf(tool);
    return {
      key: tool.id,
      label: tool.name,
      current: index === at,
      cells: {
        staerd: tool.quantity,
        bil: resolved(at) ? `${written(tool.division, tool.division)} ${tool.unit}` : null,
        ovissa: resolved(at) ? `± ${written(half, half)} ${tool.unit}` : null,
      },
    };
  });

  const sampleRows: LabRecordRow[] = SAMPLES.map((sample, i) => {
    const at = FIRST_SAMPLE + i;
    const here = index === at;
    const past = index > at;
    return {
      key: sample.id,
      label: sample.name,
      current: here,
      cells: {
        ilat: past || (here && has('container')) ? sample.container : null,
        heild: past || (here && has('total')) ? sample.total : null,
        efni: resolved(at) ? massOf(sample) : null,
        rummal: resolved(at) ? volumeOf(sample) : null,
        reiknad: resolved(at) ? densityOf(sample) : null,
        skrad: sample.listed,
      },
    };
  });

  const toolRecord = <LabRecord rowHeading="Mælitæki" columns={TOOL_COLUMNS} rows={toolRows} />;
  const sampleRecord = <LabRecord rowHeading="Efni" columns={SAMPLE_COLUMNS} rows={sampleRows} />;

  const body = (current: BenchItem): ReactNode => {
    switch (current.type) {
      case 'reading':
        return (
          <LabBench
            task={prompt(
              'Lestu rúmmál vatnsins af stærra mæliglasinu.',
              'Færðu augað í rétta hæð og lestu af þar sem neðsti hluti vatnsborðsins liggur.'
            )}
            apparatus={<CylinderView tool={STAERRA} level={READING_LEVEL} eye={eye} />}
            controls={
              <div
                ref={controlRef}
                tabIndex={-1}
                className="space-y-3 outline-none phone:space-y-2"
              >
                <div
                  role="radiogroup"
                  aria-label="Hvar er augað?"
                  className="grid grid-cols-3 gap-2"
                >
                  {EYE_ORDER.map((where) => (
                    <button
                      key={where}
                      type="button"
                      role="radio"
                      aria-checked={eye === where}
                      disabled={answered}
                      onClick={() => setEye(where)}
                      className={`min-h-11 rounded-lg border-2 px-2 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed ${
                        eye === where
                          ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                          : 'border-warm-200 bg-white text-warm-700 hover:border-warm-400'
                      }`}
                    >
                      {EYE_LABEL[where]}
                    </button>
                  ))}
                </div>
                <Field
                  label="Rúmmál"
                  unit="mL"
                  value={field('rummal')}
                  onChange={setField('rummal')}
                  onEnter={check}
                  disabled={answered}
                />
              </div>
            }
            feedback={feedback}
            actions={actions}
          />
        );

      case 'tool': {
        const { tool } = current;
        return (
          <LabBench
            task={prompt(
              `${tool.name}: hvert er minnsta bilið sem hægt er að lesa, og hver er óvissan?`,
              'Óvissa mælitækis er ± helmingur af minnsta bilinu.'
            )}
            apparatus={
              tool.id === 'reglustika' ? (
                <RulerView tool={tool} />
              ) : tool.id === 'vog' ? (
                <BalanceView shown={written(tool.shown, tool.division)} onPan="empty" />
              ) : (
                <CylinderView tool={tool} level={tool.shown} />
              )
            }
            controls={
              <div
                ref={controlRef}
                tabIndex={-1}
                className="space-y-3 outline-none phone:space-y-2"
              >
                <Field
                  label="Minnsta bilið sem hægt er að lesa"
                  unit={tool.unit}
                  value={field('bil')}
                  onChange={setField('bil')}
                  onEnter={check}
                  disabled={answered}
                />
                <Field
                  label="Óvissa"
                  prefix="±"
                  unit={tool.unit}
                  value={field('ovissa')}
                  onChange={setField('ovissa')}
                  onEnter={check}
                  disabled={answered}
                />
              </div>
            }
            feedback={feedback}
            actions={actions}
            record={toolRecord}
          />
        );
      }

      case 'sample': {
        const { sample } = current;
        const nextStep = sampleSteps[measured];
        const volume = sample.volume;
        const substance = volume.kind === 'direct' ? 'water' : 'metal';
        const station = 'w-full max-w-[9rem]';
        const glass = 'w-full max-w-[7rem] phone:max-w-[5.5rem]';
        return (
          <LabBench
            task={prompt(
              `${sample.name}: mældu massa og rúmmál og reiknaðu eðlismassann.`,
              '1 mL = 1 cm³. Eðlismassi = massi / rúmmál.'
            )}
            apparatus={
              <div className="grid grid-cols-3 items-end gap-2">
                <BalanceView
                  shown={has('container') ? sample.container : null}
                  caption="Ílát"
                  onPan={has('container') ? 'empty' : 'none'}
                  size={station}
                />
                <BalanceView
                  shown={has('total') ? sample.total : null}
                  caption="Efni og ílát"
                  onPan={has('total') ? substance : 'none'}
                  size={station}
                />
                {volume.kind === 'direct' ? (
                  <CylinderView
                    tool={STAERRA}
                    level={has('total') ? parseStudentNumber(volume.reading) : null}
                    caption="Mæliglas"
                    reading={has('volume') ? volume.reading : undefined}
                    size={glass}
                  />
                ) : (
                  // The water before and after the metal is sunk: both stay on
                  // screen, each named.
                  <CylinderView
                    tool={STAERRA}
                    level={parseStudentNumber(has('volume') ? volume.after : volume.before)}
                    sunk={has('volume')}
                    caption={has('volume') ? 'Eftir' : 'Fyrir'}
                    earlier={has('volume') ? `Fyrir: ${volume.before} mL` : undefined}
                    reading={has('volume') ? volume.after : volume.before}
                    size={glass}
                  />
                )}
              </div>
            }
            controls={
              <div
                ref={controlRef}
                tabIndex={-1}
                className="space-y-3 outline-none phone:space-y-2"
              >
                {nextStep ? (
                  <LabAction armKey={nextStep.label} onClick={() => setMeasured((n) => n + 1)}>
                    {nextStep.label}
                  </LabAction>
                ) : (
                  <>
                    <Field
                      label="Massi efnis"
                      unit="g"
                      value={field('massi')}
                      onChange={setField('massi')}
                      onEnter={check}
                      disabled={answered}
                    />
                    <Field
                      label="Rúmmál"
                      unit="cm³"
                      value={field('rummal')}
                      onChange={setField('rummal')}
                      onEnter={check}
                      disabled={answered}
                    />
                    <Field
                      label="Reiknaður eðlismassi"
                      unit="g/cm³"
                      value={field('edlismassi')}
                      onChange={setField('edlismassi')}
                      onEnter={check}
                      disabled={answered}
                    />
                  </>
                )}
              </div>
            }
            feedback={feedback}
            actions={actions}
            record={sampleRecord}
          />
        );
      }

      case 'error': {
        const { sample } = current;
        return (
          <div className="space-y-4 phone:space-y-2">
            <div className="max-w-lg mx-auto bg-white rounded-xl shadow-lg p-4 sm:p-6 space-y-3 phone:p-3 phone:space-y-2">
              <div data-item-start>
                {prompt(
                  `Reiknaðu skekkju mælingarinnar á eðlismassa ${sample.nameGenitive}.`,
                  `Reiknaður eðlismassi er ${densityOf(sample)} g/cm³ og uppgefinn (skráður) eðlismassi er ${sample.listed} g/cm³.`
                )}
              </div>
              <p className="rounded-lg bg-warm-50 border-2 border-warm-200 p-3 text-sm font-semibold text-warm-800 phone:p-2">
                Skekkja = (reiknaður eðlismassi − uppgefinn eðlismassi) / uppgefinn eðlismassi × 100
                %
              </p>
              <div ref={controlRef} tabIndex={-1} className="outline-none">
                <Field
                  label="Skekkja"
                  unit="%"
                  value={field('skekkja')}
                  onChange={setField('skekkja')}
                  onEnter={check}
                  disabled={answered}
                />
              </div>
              {feedback}
              {actions}
            </div>
            {sampleRecord}
          </div>
        );
      }

      case 'convert': {
        const { conversion } = current;
        return (
          <div className="max-w-lg mx-auto bg-white rounded-xl shadow-lg p-4 sm:p-6 space-y-3 phone:p-3 phone:space-y-2">
            <div data-item-start>
              {prompt(
                `Eðlismassi ${conversion.substance} er ${conversion.from}. Hver er hann í ${conversion.toUnit}?`,
                'Mundu að nota einingagreiningu.'
              )}
            </div>
            <div ref={controlRef} tabIndex={-1} className="outline-none">
              <Field
                label="Eðlismassi"
                unit={conversion.toUnit}
                value={field('svar')}
                onChange={setField('svar')}
                onEnter={check}
                disabled={answered}
              />
            </div>
            {hint}
            {feedback}
            {actions}
          </div>
        );
      }
    }
  };

  return frame(body(item));
}
