import { useMemo, useRef, type KeyboardEvent, type ReactNode, type Ref } from 'react';

import {
  ActionButton,
  EntryAlert,
  FeedbackPanel,
  HintButton,
  InfoBox,
  PracticeActions,
  PracticeFrame,
  PredictionStep,
  ResultScreen,
  SectionBar,
  Segments,
  Unbroken,
  usePracticeRun,
} from '@shared/components';
import { LineView } from '@shared/components/LineDrawing';
import type { Molecule } from '@shared/engine/molecule';
import { describeCarbon } from '@shared/engine/moleculeWords';
import { useKept } from '@shared/hooks';
import {
  isEnterPress,
  useArmedSince,
  useIsWide,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import {
  BONDS_ITEMS,
  BONDS_TITLE,
  COUNT_ASK,
  COUNT_HINT,
  COUNT_QUESTION,
  countsLabel,
  countsReason,
  countsRight,
  countsSlip,
  drawingWords,
  EXAMPLE,
  HYDROGEN_NOTE,
  keptWhole,
  LINE_KEY,
  MARK_HINT,
  MARK_HOW,
  MARK_QUESTION,
  markReason,
  markSlip,
  marksRight,
  PREDICTION,
  rightMarks,
} from '../data/bonds';
import { wholeCount } from '../data/molecules';
import {
  CARBON_HYBRIDS,
  carbonsOf,
  countBonds,
  REGIONS,
  type CarbonHybrid,
} from '../utils/bonding';
import { BONDS as BOND_KINDS } from './OrbitalsPage';

/**
 * σ- og π-tengi í stærri sameindum: six molecules from asetón to parasetamól, each a line
 * drawing. The student marks the svigrúmablöndun of every carbon and then counts the σ and π
 * bonds of the whole molecule. Both steps are items of the one run (`docs/game-ux-standard.md`).
 *
 * It opens on a prediction, how many σ bonds própen has, whose drawing shows only its two bonds
 * between carbons. The hydrogens a line drawing leaves out are the slip of the whole section, so
 * they are drawn in after a wrong count, and with every settled one.
 */

interface Props {
  /** Called once per run, as the result opens. A right second try counts. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

const STEPS = ['mark', 'count'] as const;
const TOTAL = BONDS_ITEMS.length * STEPS.length;

export function BondsScreen({ onComplete, onBack }: Props) {
  // The prediction and the rules come before the first run of a visit, and not again.
  const [page, setPage] = useKept<'spa' | 'reglur' | 'practice'>('BondsScreen.page', 'spa');
  const [result, setResult] = useKept<number | null>('BondsScreen.result', null);
  const [round, setRound] = useKept('BondsScreen.round', 0);
  useScreenTop(page !== 'practice' ? page : result !== null ? 'done' : `play-${round}`, {
    anyWidth: true,
  });

  if (page === 'spa') return <Opening onBack={onBack} onDone={() => setPage('reglur')} />;
  if (page === 'reglur') return <Rules onBack={onBack} onStart={() => setPage('practice')} />;
  if (result !== null) {
    return (
      <ResultScreen
        title={BONDS_TITLE}
        correct={result}
        total={TOTAL}
        onMenu={onBack}
        onAgain={() => {
          setResult(null);
          setRound((n) => n + 1);
        }}
      />
    );
  }
  return (
    <Run
      key={round}
      onBack={onBack}
      onDone={(correct) => {
        onComplete(correct, TOTAL);
        setResult(correct);
      }}
    />
  );
}

/** What the two colours of a settled drawing are. */
function LineKey() {
  return (
    <p className="flex justify-center gap-5 text-xs text-warm-700">
      {(['sigma', 'pi'] as const).map((kind) => (
        <span key={kind} className="inline-flex items-center gap-1.5">
          <svg width={22} height={6} aria-hidden="true">
            <line
              x1={2}
              x2={20}
              y1={3}
              y2={3}
              strokeWidth={3}
              strokeLinecap="round"
              className={kind === 'sigma' ? 'stroke-warm-600' : 'stroke-blue-500'}
            />
          </svg>
          {LINE_KEY[kind]}
        </span>
      ))}
    </p>
  );
}

/** A molecule with everything drawn in: the hydrogens, the kinds of bonds, the names. */
function WholeDrawing({ mol, named = false }: { mol: Molecule; named?: boolean }) {
  return (
    <div className="space-y-1">
      <LineView
        mol={mol}
        label={drawingWords(mol, true)}
        hydrogens="drawn"
        kinds
        tags={named ? rightMarks(mol) : undefined}
        tagsSettled
      />
      <LineKey />
    </div>
  );
}

function Opening({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  return (
    <div className="mx-auto max-w-4xl">
      <SectionBar title={BONDS_TITLE} onBack={onBack} />
      <PredictionStep
        setup={(revealed) => (
          <div>
            <p className="mb-2 text-sm text-warm-700">{PREDICTION.setup}</p>
            {revealed ? (
              <WholeDrawing mol={EXAMPLE.mol} />
            ) : (
              <LineView
                mol={EXAMPLE.mol}
                label={drawingWords(EXAMPLE.mol, false)}
                hydrogens="room"
              />
            )}
          </div>
        )}
        question={PREDICTION.question}
        options={PREDICTION.options}
        outcome={PREDICTION.outcome}
        explanation={<Unbroken text={keptWhole(PREDICTION.explanation)} />}
        onDone={onDone}
      >
        {null}
      </PredictionStep>
    </div>
  );
}

/** One of the two rules, as a small table: what is drawn, and what it stands for. */
function RuleTable({ heads, rows }: { heads: [string, string]; rows: [string, string][] }) {
  return (
    <table className="w-full text-sm text-warm-800">
      <thead>
        <tr className="text-left text-warm-600">
          {heads.map((head) => (
            <th key={head} scope="col" className="py-1 pr-3 font-semibold">
              {head}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(([from, to]) => (
          <tr key={from} className="border-t border-warm-200">
            <td className="py-1.5 pr-3">{from}</td>
            <td className="py-1.5 pr-3 font-bold">{to}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const COUNT_IN_WORDS: Record<number, string> = { 2: 'Tvö', 3: 'Þrjú', 4: 'Fjögur' };

function Rules({ onBack, onStart }: { onBack: () => void; onStart: () => void }) {
  return (
    <div className="mx-auto max-w-4xl">
      <SectionBar title={BONDS_TITLE} onBack={onBack} />
      <div className="space-y-4 rounded-2xl bg-white p-4 shadow-lg sm:p-6 phone:space-y-3 phone:p-3">
        <div className="grid items-center gap-x-8 gap-y-3 md:grid-cols-2">
          <div>
            <h2 className="text-xl font-bold text-warm-800 phone:text-lg">
              Svigrúmablöndun lesin af teikningu
            </h2>
            <p className="mt-1 text-sm text-warm-700">
              Teldu atómin sem kolefnið tengist, vetnisatómin líka. Hvert þeirra er eitt svæði
              rafeindaþéttleika, sama hvort tengið er eintengi, tvítengi eða þrítengi.
            </p>
            <RuleTable
              heads={['Svæði um kolefnið', 'Svigrúmablöndun']}
              rows={CARBON_HYBRIDS.map((name) => [COUNT_IN_WORDS[REGIONS[name]], name])}
            />
          </div>
          <WholeDrawing mol={EXAMPLE.mol} named />
        </div>
        <div className="grid items-center gap-x-8 gap-y-3 md:grid-cols-2">
          <div>
            <h2 className="text-xl font-bold text-warm-800 phone:text-lg">Tengin talin</h2>
            <RuleTable
              heads={['Á milli tveggja atóma', 'Það sem þú telur']}
              rows={BOND_KINDS.map(({ name, made }) => [name, made])}
            />
          </div>
          <InfoBox kind="watch">
            <Unbroken text={keptWhole(HYDROGEN_NOTE)} />
          </InfoBox>
        </div>
        <div className="flex">
          <ActionButton onClick={onStart}>Byrja</ActionButton>
        </div>
      </div>
    </div>
  );
}

const FIELD =
  'w-full rounded-xl border-2 border-warm-300 p-3 text-center text-xl phone:p-2 disabled:bg-warm-100';

function CountField({
  id,
  label,
  value,
  onChange,
  onEnter,
  disabled,
  fieldRef,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onEnter: () => void;
  disabled: boolean;
  fieldRef?: Ref<HTMLInputElement>;
}) {
  const press = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!isEnterPress(event)) return;
    event.preventDefault();
    onEnter();
  };
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-warm-700">
        {label}
      </label>
      <input
        ref={fieldRef}
        id={id}
        type="number"
        min="0"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={press}
        disabled={disabled}
        enterKeyHint="done"
        className={FIELD}
      />
    </div>
  );
}

function Hint({ children, hintRef }: { children: ReactNode; hintRef: Ref<HTMLDivElement> }) {
  return (
    <div
      ref={hintRef}
      role="group"
      aria-label="Vísbending"
      tabIndex={-1}
      className="rounded-lg border border-yellow-300 bg-yellow-50 p-3 text-sm text-yellow-900 focus:outline-none phone:p-2"
    >
      {children}
    </div>
  );
}

function Run({ onBack, onDone }: { onBack: () => void; onDone: (correct: number) => void }) {
  const wide = useIsWide();
  const run = usePracticeRun(TOTAL, { group: STEPS.length });
  const step = STEPS[run.index % STEPS.length];
  const { name, about, mol } = BONDS_ITEMS[Math.floor(run.index / STEPS.length)];
  const carbons = useMemo(() => carbonsOf(mol), [mol]);

  const [pen, setPen] = useKept<CarbonHybrid>('Run.pen', 'sp³');
  const [marks, setMarks] = useKept<ReadonlyMap<number, CarbonHybrid>>('Run.marks', new Map());
  const [sigma, setSigma] = useKept('Run.sigma', '');
  const [pi, setPi] = useKept('Run.pi', '');
  const [unread, setUnread] = useKept('Run.unread', false);
  const [hint, setHint] = useKept('Run.hint', false);
  // A wrong count of σ bonds has drawn the hydrogens in: they stay for the second try.
  const [drawnIn, setDrawnIn] = useKept('Run.drawnIn', false);
  const [retries, setRetries] = useKept('Run.retries', 0);
  const drawingRef = useRef<HTMLDivElement>(null);
  const sigmaRef = useRef<HTMLInputElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  // Enter in a field that gets focus back after `Reyna aftur` must not spend the second try.
  const afterRetry = useArmedSince();

  // The hint opens above Athuga and its button goes: focus follows to the text.
  useRevealAfterCommit(hint, () => ({
    bottom: checkRef.current,
    tops: [drawingRef.current, hintRef.current],
    focus: hintRef.current,
  }));

  const settled = run.answered && (run.isRight || run.showAnswer);
  const sigmaCount = wholeCount(sigma);
  const piCount = wholeCount(pi);

  const mark = (id: number) =>
    setMarks((before) => {
      const after = new Map(before);
      if (after.get(id) === pen) after.delete(id);
      else after.set(id, pen);
      return after;
    });

  const check = afterRetry.guard(() => {
    if (run.answered) return;
    if (step === 'mark') {
      if (marks.size === carbons.length) run.check(marksRight(mol, marks));
      return;
    }
    if (sigma.trim() === '' || pi.trim() === '') return;
    // A count that is not a whole number is asked for again and uses no try.
    if (Number.isNaN(sigmaCount) || Number.isNaN(piCount)) {
      setUnread(true);
      return;
    }
    setUnread(false);
    if (sigmaCount !== countBonds(mol).sigma) setDrawnIn(true);
    run.check(countsRight(mol, sigmaCount, piCount));
  });
  const retry = () => {
    afterRetry.mark();
    run.retry();
    setRetries((n) => n + 1);
  };
  const next = () => {
    setHint(false);
    setUnread(false);
    if (step === 'count') {
      setMarks(new Map());
      setSigma('');
      setPi('');
      setDrawnIn(false);
      setPen('sp³');
    }
    if (run.isLast) onDone(run.correctCount);
    else run.next();
  };
  const type = (set: (value: string) => void) => (value: string) => {
    setUnread(false);
    set(value);
  };

  const reason = (): string => {
    if (step === 'mark') {
      if (run.isRight) return markReason(mol);
      if (run.showAnswer) return `Rétt merking er nú á teikningunni.\n${markReason(mol)}`;
      return markSlip(mol, marks);
    }
    if (run.isRight) return countsReason(mol);
    if (run.showAnswer) return `Rétt svar: ${countsLabel(mol)}\n${countsReason(mol)}`;
    return countsSlip(mol, sigmaCount, piCount);
  };

  const marking = step === 'mark' && !settled;
  const whole = step === 'count' && settled;
  const drawing = (
    <LineView
      mol={mol}
      label={drawingWords(mol, whole || (step === 'count' && drawnIn))}
      tags={marking ? marks : rightMarks(mol)}
      tagsSettled={!marking}
      hydrogens={whole || (step === 'count' && drawnIn) ? 'drawn' : 'room'}
      kinds={whole}
      rootRef={drawingRef}
      {...(marking && !run.answered
        ? {
            onTap: mark,
            carbonLabel: (id: number) =>
              `${describeCarbon(mol, id)} ${marks.has(id) ? `Merkt ${marks.get(id)}.` : 'Ómerkt.'}`,
          }
        : {})}
    />
  );

  return (
    <div className={`mx-auto ${wide ? 'max-w-5xl' : 'max-w-lg phone-land:max-w-2xl'}`}>
      <SectionBar
        title={BONDS_TITLE}
        onBack={onBack}
        position={{ current: run.index + 1, total: TOTAL }}
      />
      <div className="rounded-2xl bg-white p-4 shadow-lg sm:p-6 phone:p-3" data-bonds-step={step}>
        <PracticeFrame
          itemKey={String(run.index)}
          answered={run.answered}
          retries={retries}
          retryFocus={() => (step === 'mark' ? drawingRef.current : sigmaRef.current)}
          prompt={
            <div className="space-y-2 phone:space-y-1">
              <div className="flex flex-wrap items-baseline gap-x-3">
                <h2 className="text-xl font-bold text-warm-800 phone:text-lg">{name}</h2>
                <p className="text-sm text-warm-600">{about}</p>
              </div>
              <p className="font-semibold text-warm-800" data-bonds-question>
                <Unbroken text={keptWhole(step === 'mark' ? MARK_QUESTION : COUNT_QUESTION)} />
              </p>
              <div className="flex min-h-40 flex-col items-center justify-center rounded-lg bg-warm-50 phone:min-h-0">
                <div className="max-w-full overflow-x-auto">{drawing}</div>
                {whole && (
                  <div className="pb-1">
                    <LineKey />
                  </div>
                )}
              </div>
            </div>
          }
          control={
            <div className="space-y-3 phone:space-y-2">
              {step === 'mark' ? (
                <div className={run.answered ? 'phone:hidden' : ''}>
                  <fieldset disabled={run.answered} className="min-w-0">
                    <Segments
                      label={MARK_HOW}
                      options={CARBON_HYBRIDS.map((value) => ({ value, text: value }))}
                      value={pen}
                      onChoose={setPen}
                      stacked
                    />
                  </fieldset>
                  <p role="status" className="mt-1 text-sm text-warm-600">
                    {marks.size} af {carbons.length} kolefnum merkt
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4 phone:gap-3">
                  <CountField
                    id="bonds-sigma"
                    label="Fjöldi σ-tengja"
                    value={sigma}
                    onChange={type(setSigma)}
                    onEnter={check}
                    disabled={run.answered}
                    fieldRef={sigmaRef}
                  />
                  <CountField
                    id="bonds-pi"
                    label="Fjöldi π-tengja"
                    value={pi}
                    onChange={type(setPi)}
                    onEnter={check}
                    disabled={run.answered}
                  />
                </div>
              )}
              {unread && (
                <EntryAlert reason="olaesilegt" empty={COUNT_ASK} unreadable={COUNT_ASK} />
              )}
              {hint && !run.answered && (
                <Hint hintRef={hintRef}>
                  <Unbroken text={keptWhole(step === 'mark' ? MARK_HINT : COUNT_HINT)} />
                </Hint>
              )}
            </div>
          }
          verdict={
            run.answered ? (
              <FeedbackPanel
                key={`${run.index}-${run.attempts}`}
                feedback={{ isCorrect: run.isRight, explanation: reason() }}
                explanationView={<Unbroken text={keptWhole(reason())} />}
                config={{ showExplanation: true }}
              />
            ) : null
          }
          actions={
            <PracticeActions
              run={run}
              onCheck={check}
              onRetry={retry}
              onNext={next}
              canCheck={
                step === 'mark'
                  ? marks.size === carbons.length
                  : sigma.trim() !== '' && pi.trim() !== ''
              }
              secondary={hint ? undefined : <HintButton onClick={() => setHint(true)} />}
              checkRef={checkRef}
            />
          }
        />
      </div>
    </div>
  );
}
