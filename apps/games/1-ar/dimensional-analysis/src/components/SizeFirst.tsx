import { useId, useRef } from 'react';

import {
  FeedbackPanel,
  HintButton,
  OptionList,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  Unbroken,
  usePracticeRun,
  VerdictDetail,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { useIsWide, useRevealAfterCommit, useScreenTop } from '@shared/utils';

import {
  PICK,
  SIZE_ITEMS,
  STAERD_TITLE,
  TEACH,
  answerOf,
  givenText,
  optionText,
  questionOf,
  sizeOptions,
  slipText,
  whyText,
  workingText,
} from '../data/staerd';

/**
 * Stærri eða minni tala?: eight measurements, each with four numbers to choose between and no sum
 * to do. The shared practice loop (`docs/game-ux-standard.md`); the hint is the rule itself and
 * costs nothing.
 */

interface Props {
  /** Called with the count as the result screen opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

export function SizeFirst({ onComplete, onBack }: Props) {
  const [page, setPage] = useKept<'teach' | 'play'>('SizeFirst.page', 'teach');
  const [result, setResult] = useKept<number | null>('SizeFirst.result', null);
  const [round, setRound] = useKept('SizeFirst.round', 0);

  // Each of the three opens at its top with its heading focused.
  useScreenTop(result !== null ? 'done' : `${page}-${round}`, { anyWidth: true });

  if (result !== null) {
    return (
      <ResultScreen
        title={STAERD_TITLE}
        correct={result}
        total={SIZE_ITEMS.length}
        onMenu={onBack}
        onAgain={() => {
          setResult(null);
          setRound((n) => n + 1);
        }}
      />
    );
  }

  return page === 'teach' ? (
    <Teach onStart={() => setPage('play')} onBack={onBack} />
  ) : (
    <Run
      key={round}
      onBack={onBack}
      onDone={(correct) => {
        setResult(correct);
        onComplete(correct, SIZE_ITEMS.length);
      }}
    />
  );
}

/** The two questions to ask before a sum, in their order. */
function Rules() {
  return (
    <ol className="list-decimal space-y-1.5 pl-5">
      {TEACH.rules.map(({ question, answer }) => (
        <li key={question}>
          <strong>{question}</strong> {answer}
        </li>
      ))}
    </ol>
  );
}

function Teach({ onStart, onBack }: { onStart: () => void; onBack: () => void }) {
  const headings = useId();
  return (
    <div className="mx-auto max-w-2xl">
      <SectionBar title={STAERD_TITLE} onBack={onBack} />
      <div className="space-y-4 rounded-xl bg-white p-4 text-sm text-warm-800 shadow-lg sm:p-6 sm:text-base phone:space-y-3 phone:p-3">
        <section aria-labelledby={`${headings}-rules`} className="space-y-3 phone:space-y-2">
          <h2 id={`${headings}-rules`} className="text-lg font-bold text-warm-900">
            {TEACH.heading}
          </h2>
          <p>{TEACH.why}</p>
          <div className="rounded-xl bg-blue-50 p-4 text-blue-900 phone:p-3">
            <Rules />
          </div>
        </section>
        <section aria-labelledby={`${headings}-example`}>
          <h2 id={`${headings}-example`} className="font-bold text-warm-900">
            {TEACH.exampleHeading}
          </h2>
          <p className="mt-1">
            <Unbroken text={TEACH.example} />
          </p>
        </section>
        <button
          type="button"
          onClick={onStart}
          className="game-btn w-full rounded-xl bg-kvenno-orange-600 px-4 py-3 font-bold text-white hover:bg-kvenno-orange-700"
        >
          Byrja
        </button>
      </div>
    </div>
  );
}

/** One round of the eight measurements. */
function Run({ onBack, onDone }: { onBack: () => void; onDone: (correct: number) => void }) {
  const run = usePracticeRun(SIZE_ITEMS.length);
  const wide = useIsWide();
  const [picked, setPicked] = useKept<string | null>('Run.picked', null);
  const [hint, setHint] = useKept('Run.hint', false);
  const [retries, setRetries] = useKept('Run.retries', 0);
  const optionsRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);

  // The hint opens between the options and Athuga, and its button goes: focus follows to the
  // text, and a phone keeps the hint and Athuga on screen.
  useRevealAfterCommit(hint, () => ({
    bottom: checkRef.current,
    tops: [optionsRef.current, hintRef.current],
    focus: hintRef.current,
  }));

  const item = SIZE_ITEMS[run.index];
  const options = sizeOptions(item);
  const slip = options.find(({ id }) => id === picked)?.slip ?? null;

  const next = () => {
    if (run.isLast) {
      onDone(run.correctCount);
      return;
    }
    run.next();
    setPicked(null);
    setHint(false);
  };

  // The panel prints `Rétt!` or `Rangt` itself; this is the reason under it.
  const reason = run.isRight
    ? whyText(item)
    : run.showAnswer
      ? `Rétt svar: {${optionText(item, answerOf(item))}}. ${whyText(item)}`
      : slip
        ? slipText(item, slip)
        : '';

  return (
    <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-lg'}`}>
      <SectionBar
        title={STAERD_TITLE}
        onBack={onBack}
        position={{ current: run.index + 1, total: run.total }}
      />
      <div className="rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3">
        <PracticeFrame
          itemKey={String(run.index)}
          answered={run.answered}
          retries={retries}
          retryFocus={() => optionsRef.current}
          prompt={
            <div
              className="rounded-xl border-2 border-warm-200 bg-warm-50 p-4 text-center phone:p-3"
              data-size-item={item.id}
            >
              <p className="text-warm-800">
                <Unbroken text={item.text(givenText(item))} />
              </p>
              <p className="mt-1 text-lg font-bold text-warm-900">{questionOf(item)}</p>
            </div>
          }
          control={
            <div className="space-y-3 phone:space-y-2">
              <div>
                <p aria-hidden="true" className="mb-1.5 text-sm font-semibold text-warm-800">
                  {PICK}
                </p>
                <OptionList
                  options={options.map(({ id, value }) => ({
                    id,
                    label: <span className="whitespace-nowrap">{optionText(item, value)}</span>,
                  }))}
                  label={PICK}
                  selected={picked}
                  onSelect={setPicked}
                  disabled={run.answered}
                  groupRef={optionsRef}
                  className="grid-cols-2"
                  centered
                  large
                />
              </div>
              {hint && !run.answered && (
                <div
                  ref={hintRef}
                  role="group"
                  aria-label="Vísbending"
                  tabIndex={-1}
                  className="rounded-lg border border-yellow-300 bg-yellow-50 p-3 text-sm text-yellow-900 phone:p-2"
                  data-size-hint
                >
                  <Rules />
                </div>
              )}
            </div>
          }
          verdict={
            run.answered ? (
              <div className="space-y-2">
                <FeedbackPanel
                  key={`${run.index}-${run.attempts}`}
                  feedback={{ isCorrect: run.isRight, explanation: <Unbroken text={reason} /> }}
                  config={{ showExplanation: true }}
                />
                {(run.isRight || run.showAnswer) && (
                  <VerdictDetail>
                    <p data-size-working>
                      <Unbroken text={workingText(item)} />
                    </p>
                  </VerdictDetail>
                )}
              </div>
            ) : null
          }
          actions={
            <PracticeActions
              run={run}
              onCheck={() => picked !== null && run.check(slip === null)}
              onRetry={() => {
                run.retry();
                setRetries((n) => n + 1);
              }}
              onNext={next}
              canCheck={picked !== null}
              secondary={hint ? null : <HintButton onClick={() => setHint(true)} />}
              checkRef={checkRef}
            />
          }
        />
      </div>
    </div>
  );
}
