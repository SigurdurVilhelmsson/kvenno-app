import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

import {
  BalanceView,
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
  AT,
  BLODRUBEKKUR_TITLE,
  FACTS,
  LABS,
  PICTURE,
  PREDICTION,
  RECORD,
  RESULT_LINE,
  RESULT_NOTE,
  RESULT_REST,
  SHOWN,
  STEPS,
  choiceReason,
  items,
  judge,
  type BenchItem,
  type ItemId,
  type LabId,
  type LineId,
  type Typed,
  type Verdict,
} from '../data/blodrubekkur';
import { predictedRadiusRatio } from '../engine/blodrubekkur';
import { BottleView, Facts, Tools } from './BlodrubekkurViews';

/** The page behind every section of this game. */
const PAGE = 'min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100';

/** No act done at either station. */
const NO_ACTS: Record<LabId, number> = { undirbua: 0, maela: 0 };

interface Props {
  onBack: () => void;
  /** Called once, when the result opens. */
  onComplete: (correct: number, total: number) => void;
}

/**
 * Blöðrutilraunin: the class lab "Hlutleysing sýru með gasmyndun" (Tilraun 3)
 * as a bench. Matarsódi in a balloon goes into edik in a bottle, the balloon
 * fills with CO₂, and the group measures its ummál. It works out what the
 * worksheet asks: the grams to weigh, the most CO₂ that can form, the
 * balloon's volume as a sphere, the moles in it by the kjörgaslögmál, and the
 * prósentuheimtur.
 *
 * Only the balloon's volume counts as CO₂ (Siggi, 2026-12-23): the air over
 * the edik was in the bottle before the reaction. The prediction, which is not
 * counted, puts that question before the balloon fills.
 */
export function Blodrubekkur({ onBack, onComplete }: Props) {
  const run = usePracticeRun(items.length);
  const { index, answered, done, correctCount, total } = run;
  const item: BenchItem = items[index];

  const [predicted, setPredicted] = useState(false);
  const predicting = !predicted && index === PREDICTION.before;

  const [labDone, setLabDone] = useState<Record<LabId, number>>(NO_ACTS);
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
    const result = judge(item, typed);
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
        <SectionBar title={BLODRUBEKKUR_TITLE} onBack={onBack} position={position} />
        <div ref={cardRef}>{body}</div>
      </main>
    </div>
  );

  if (done) {
    return (
      <div className={`${PAGE} flex items-center justify-center px-3 py-4`}>
        <div ref={boxRef} className="w-full">
          <ResultScreen
            title={BLODRUBEKKUR_TITLE}
            correct={correctCount}
            total={total}
            onMenu={onBack}
            onAgain={() => {
              clearItem();
              setPredicted(false);
              setLabDone(NO_ACTS);
              run.restart();
            }}
          >
            <p>{RESULT_NOTE}</p>
            <p className="mt-2">{RESULT_LINE}</p>
            <p className="mt-2">{RESULT_REST}</p>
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
          // The picture of before gives way to the picture of after: one bottle
          // stands where two would.
          setup={(revealed) => (
            <div className="space-y-2">
              <p className="text-sm text-warm-700">{PREDICTION.setup}</p>
              {!revealed && (
                <Tools>
                  <BottleView vinegar balloon="limp" label={PICTURE.limp} />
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
            <BottleView
              vinegar
              balloon="full"
              predicted={predictedRadiusRatio()}
              label={PICTURE.predicted}
            />
          </Tools>
          <p className="mt-2 text-sm text-warm-700">{PREDICTION.seen}</p>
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

  // The Mæliblað: each line is written as the group gets to it. What is read
  // off a tool is written when it is read, what is worked out when it is right.
  const written: Record<LineId, boolean> = {
    m: labDone.undirbua >= 2,
    mest: resolved('takmarkandi'),
    P: resolved('atm'),
    t: index >= AT.mest,
    C: labDone.maela >= LABS.maela.actions.length,
    Vb: resolved('blodran'),
    n: resolved('mol'),
    pct: resolved('heimtur'),
  };
  const recordRows: LabRecordRow[] = RECORD.map(({ key, label, value }) => ({
    key,
    label,
    current: item.line === key,
    cells: { skrad: written[key] ? value : null },
  }));
  const record = (
    <LabRecord rowHeading="Lína" columns={[{ key: 'skrad', label: 'Skráð' }]} rows={recordRows} />
  );

  // What stands beside the question: the tools while the group has its hands
  // on them, and otherwise the numbers the answer is worked out from.
  const facts = FACTS[item.id];
  const sheet = facts && <Facts caption={facts.caption} rows={facts.rows} note={facts.note} />;
  const apparatus = (): ReactNode => {
    if (item.lab === 'undirbua' && inLab) {
      return (
        <Tools>
          <BottleView
            vinegar={acts >= 1}
            balloon="none"
            label={acts >= 1 ? PICTURE.vinegar : PICTURE.empty}
          />
          <BalanceView
            shown={acts >= 2 ? SHOWN.grams.text : null}
            onPan={acts >= 2 ? 'powder' : 'none'}
          />
        </Tools>
      );
    }
    if (item.lab === 'maela') {
      return (
        <div className="space-y-3 phone:space-y-2">
          <Tools>
            <BottleView
              vinegar
              balloon="full"
              tape={!inLab}
              label={inLab ? PICTURE.full : PICTURE.tape}
            />
          </Tools>
          {!inLab && sheet}
        </div>
      );
    }
    return sheet;
  };
  const usesTools = inLab || item.lab === 'maela';

  const act = () => {
    const which = item.lab;
    if (!which) return;
    setLabDone((was) => ({
      ...was,
      [which]: Math.min(was[which] + 1, LABS[which].actions.length),
    }));
  };

  // What the bench says under its buttons: where the group has got to.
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
