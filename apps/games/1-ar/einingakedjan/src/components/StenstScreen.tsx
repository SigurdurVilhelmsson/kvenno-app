import { type ReactNode, useId, useRef } from 'react';

import {
  FeedbackPanel,
  HintButton,
  InfoBox,
  OptionList,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  Unbroken,
  usePracticeRun,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { useIsWide, useRevealAfterCommit, useScreenTop } from '@shared/utils';

import {
  PICK,
  STENST_ITEMS,
  STENST_TITLE,
  TEACH,
  VERDICTS,
  slipText,
  verdictLabel,
  type Verdict,
} from '../data/stenst';

/**
 * Getur svarið staðist?: eight answers to judge by unit, substance and size, without working them
 * out. The shared practice loop (`docs/game-ux-standard.md`), and the one section of this game
 * that is counted: the sets of chains let a wrong chain be mended until it is right.
 */

interface Props {
  /** Called with the count as the result screen opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

export function StenstScreen({ onComplete, onBack }: Props) {
  const [page, setPage] = useKept<'teach' | 'play'>('StenstScreen.page', 'teach');
  const [result, setResult] = useKept<number | null>('StenstScreen.result', null);
  const [round, setRound] = useKept('StenstScreen.round', 0);

  // Each of the three opens at its top with its heading focused.
  useScreenTop(result !== null ? 'done' : `${page}-${round}`, { anyWidth: true });

  if (result !== null) {
    return (
      <ResultScreen
        title={STENST_TITLE}
        correct={result}
        total={STENST_ITEMS.length}
        onMenu={onBack}
        onAgain={() => {
          setResult(null);
          setRound((n) => n + 1);
        }}
      />
    );
  }

  if (page === 'teach') return <Teach onStart={() => setPage('play')} onBack={onBack} />;

  return (
    <Run
      key={round}
      onBack={onBack}
      onDone={(correct) => {
        setResult(correct);
        onComplete(correct, STENST_ITEMS.length);
      }}
    />
  );
}

/** The three questions, in the order they are asked. */
function Checks() {
  return (
    <ol className="space-y-1.5">
      {TEACH.checks.map(({ name, text }, place) => (
        <li key={name}>
          {place + 1}. <strong>{name}</strong> {text}
        </li>
      ))}
    </ol>
  );
}

/** A question and the answer somebody gave to it. */
function Claim({
  question,
  equation,
  answer,
}: {
  question: string;
  equation?: string;
  answer: string;
}): ReactNode {
  return (
    <>
      <p className="font-semibold text-warm-900">
        <Unbroken text={question} />
      </p>
      {equation && <p className="mt-1 whitespace-nowrap text-warm-800">{equation}</p>}
      <p className="mt-2 text-warm-800 phone:mt-1">
        {'Svarið: '}
        <span className="whitespace-nowrap text-lg font-bold text-warm-900 phone:text-base">
          {answer}
        </span>
      </p>
    </>
  );
}

const CLAIM_BOX = 'rounded-xl border-2 border-warm-200 bg-warm-50 p-4 text-center phone:p-2.5';

function Teach({ onStart, onBack }: { onStart: () => void; onBack: () => void }) {
  const headings = useId();
  const wide = useIsWide();
  return (
    <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-lg phone-land:max-w-2xl'}`}>
      <SectionBar title={STENST_TITLE} onBack={onBack} />
      <div
        className={`rounded-xl bg-white p-4 text-sm text-warm-800 shadow-lg sm:p-6 sm:text-base phone:p-3 phone:text-sm ${
          wide
            ? 'grid grid-cols-2 gap-8'
            : 'space-y-4 phone:space-y-2 phone-land:grid phone-land:grid-cols-2 phone-land:gap-4 phone-land:space-y-0'
        }`}
      >
        <section aria-labelledby={`${headings}-checks`} className="space-y-3 phone:space-y-2">
          <h2 id={`${headings}-checks`} className="text-lg font-bold text-warm-900">
            {TEACH.heading}
          </h2>
          <p>{TEACH.why}</p>
          <InfoBox kind="remember">
            <Checks />
          </InfoBox>
        </section>
        <section aria-labelledby={`${headings}-example`}>
          <h2 id={`${headings}-example`} className="font-bold text-warm-900">
            {TEACH.exampleHeading}
          </h2>
          <div className={`mt-2 ${CLAIM_BOX}`}>
            <Claim question={TEACH.exampleQuestion} answer={TEACH.exampleAnswer} />
          </div>
          <p className="mt-2">
            <Unbroken text={TEACH.exampleText} />
          </p>
          <button
            type="button"
            onClick={onStart}
            className="game-btn mt-4 w-full rounded-xl bg-kvenno-orange-600 px-4 py-3 text-base font-bold text-white hover:bg-kvenno-orange-700 phone:mt-3"
          >
            Byrja
          </button>
        </section>
      </div>
    </div>
  );
}

function Run({ onBack, onDone }: { onBack: () => void; onDone: (correct: number) => void }) {
  const run = usePracticeRun(STENST_ITEMS.length);
  const wide = useIsWide();
  const [picked, setPicked] = useKept<Verdict | null>('Run.picked', null);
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

  const item = STENST_ITEMS[run.index];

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
    ? item.why
    : run.showAnswer
      ? `Rétt svar: {${verdictLabel(item.verdict)}}. ${item.why}`
      : picked && slipText(item, picked);

  return (
    <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-lg phone-land:max-w-2xl'}`}>
      <SectionBar
        title={STENST_TITLE}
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
            <div className={CLAIM_BOX} data-stenst-item={item.id}>
              <Claim question={item.question} equation={item.equation} answer={item.answer} />
            </div>
          }
          control={
            <div className="space-y-3 phone:space-y-2">
              <OptionList
                options={VERDICTS.map(({ id, label }) => ({ id, label }))}
                label={PICK}
                selected={picked}
                onSelect={(id) => setPicked(id as Verdict)}
                disabled={run.answered}
                groupRef={optionsRef}
                className="phone-land:gap-1.5"
              />
              {hint && !run.answered && (
                <div
                  ref={hintRef}
                  role="group"
                  aria-label="Vísbending"
                  tabIndex={-1}
                  className="rounded-lg border border-yellow-300 bg-yellow-50 p-3 text-sm text-yellow-900 phone:p-2"
                  data-stenst-hint
                >
                  <Checks />
                </div>
              )}
            </div>
          }
          verdict={
            run.answered ? (
              <FeedbackPanel
                key={`${run.index}-${run.attempts}`}
                feedback={{
                  isCorrect: run.isRight,
                  explanation: reason ? <Unbroken text={reason} /> : null,
                }}
                config={{ showExplanation: true }}
              />
            ) : null
          }
          actions={
            <PracticeActions
              run={run}
              onCheck={() => picked && run.check(picked === item.verdict)}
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
