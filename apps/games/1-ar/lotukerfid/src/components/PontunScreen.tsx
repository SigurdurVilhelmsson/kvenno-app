import { useRef } from 'react';

import {
  FeedbackPanel,
  HintButton,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  Unbroken,
  VerdictDetail,
  usePracticeRun,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { useRevealAfterCommit, useScreenTop } from '@shared/utils';

import {
  HINT,
  ORDERS,
  PONTUN_TITLE,
  PRACTICE,
  answerText,
  missed,
  slipText,
  workedText,
} from '../data/atomsmidja';
import { changed, sameAtom, type Atom } from '../utils/atom';
import { AtomDrawing, NumberedTable, ParticleRows } from './AtomViews';

/**
 * Smíðað eftir pöntun: build the atom that is described.
 *
 * The same drawing and the same plus and minus as in Atómsmiðjan, without the readouts: the
 * student works out what the counts give. Each item starts from an atom near the one ordered, so
 * the question is which particles have to change, and by how many. A first wrong try is told what
 * was built and which of its numbers the order names otherwise; a second prints the counts. The
 * hint is the three definitions and costs nothing.
 */

interface Props {
  /** Called with the count as the result screen opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

export function PontunScreen({ onComplete, onBack }: Props) {
  const [result, setResult] = useKept<number | null>('PontunScreen.result', null);
  const [round, setRound] = useKept('PontunScreen.round', 0);
  useScreenTop(result !== null ? 'done' : `play-${round}`, { anyWidth: true });

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 to-white p-2 sm:p-4 phone:p-2">
      <main className="mx-auto max-w-5xl">
        {result !== null ? (
          <div className="mx-auto max-w-3xl">
            <ResultScreen
              title={PONTUN_TITLE}
              correct={result}
              total={ORDERS.length}
              onMenu={onBack}
              onAgain={() => {
                setResult(null);
                setRound((n) => n + 1);
              }}
            >
              <p className="text-warm-700">{PRACTICE.closing}</p>
            </ResultScreen>
          </div>
        ) : (
          <Run
            key={round}
            onBack={onBack}
            onDone={(correct) => {
              setResult(correct);
              onComplete(correct, ORDERS.length);
            }}
          />
        )}
      </main>
    </div>
  );
}

function Run({ onBack, onDone }: { onBack: () => void; onDone: (correct: number) => void }) {
  const run = usePracticeRun(ORDERS.length, {
    question: (i) => ORDERS[i].text.replace(/[{}]/g, ''),
  });
  const [atom, setAtom] = useKept<Atom>('Run.atom', ORDERS[run.index].start);
  // What the last wrong try was told: kept, since the atom can change under it.
  const [said, setSaid] = useKept('Run.said', '');
  const [hint, setHint] = useKept('Run.hint', false);
  const [retries, setRetries] = useKept('Run.retries', 0);
  const rowsRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);

  // The hint opens above Athuga and its button goes: focus follows to the text, and a phone
  // keeps the rows, the hint and Athuga on screen.
  useRevealAfterCommit(hint, () => ({
    bottom: checkRef.current,
    tops: [rowsRef.current, hintRef.current],
    focus: hintRef.current,
  }));

  const order = ORDERS[run.index];
  const check = () => {
    if (run.answered) return;
    const ask = missed(order, atom);
    setSaid(ask ? slipText(ask, atom) : '');
    run.check(ask === null);
  };

  // The atom stays as it was built, so the student changes what was wrong.
  const retry = () => {
    run.retry();
    setRetries((n) => n + 1);
  };

  const next = () => {
    if (run.nextIndex === null) {
      onDone(run.correctCount);
      return;
    }
    setAtom(ORDERS[run.nextIndex].start);
    run.next();
    setSaid('');
    setHint(false);
  };

  const explanation = run.isRight
    ? workedText(order)
    : run.showAnswer
      ? answerText(order, atom)
      : said;

  return (
    <>
      <SectionBar
        title={PONTUN_TITLE}
        onBack={onBack}
        position={{ current: run.index + 1, total: run.total }}
      />
      <div className="rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3" data-order={order.id}>
        <PracticeFrame
          itemKey={String(run.index)}
          answered={run.answered}
          retries={retries}
          retryFocus={() => rowsRef.current?.querySelector('button') ?? null}
          prompt={
            <div className="space-y-3 phone:space-y-2">
              <div className="rounded-xl border-2 border-warm-200 bg-warm-50 p-4 phone:p-2.5">
                <p className="font-semibold text-warm-900" data-order-text>
                  <Unbroken text={order.text} />
                </p>
                <p className="mt-1 text-sm text-warm-700 phone:mt-0">
                  <Unbroken text={PRACTICE.start(order)} />
                </p>
              </div>
              {/* Nothing in it is needed beside the verdict, and a phone then shows the order there. */}
              <div className={run.answered ? 'phone:hidden' : ''}>
                <NumberedTable />
              </div>
            </div>
          }
          control={
            <div className="space-y-3 phone:space-y-2">
              <div className="space-y-3 phone:space-y-2 phone-land:grid phone-land:grid-cols-[5.5rem_minmax(0,1fr)] phone-land:items-center phone-land:gap-2 phone-land:space-y-0">
                <AtomDrawing
                  atom={atom}
                  className="mx-auto h-48 w-48 phone:h-32 phone:w-32 phone-land:h-22 phone-land:w-22"
                />
                <ParticleRows
                  atom={atom}
                  onChange={(particle, by) => setAtom((a) => changed(a, particle, by))}
                  disabled={run.answered}
                  firstRef={rowsRef}
                />
              </div>
              {hint && !run.answered && (
                <div
                  ref={hintRef}
                  role="group"
                  aria-label="Vísbending"
                  tabIndex={-1}
                  className="rounded-lg border border-yellow-300 bg-yellow-50 p-3 text-sm text-yellow-900 phone:p-2"
                  data-order-hint
                >
                  {HINT.map((line, place) => (
                    <p key={line}>
                      {place === 0 && <span className="font-semibold">Vísbending: </span>}
                      {line}
                    </p>
                  ))}
                </div>
              )}
            </div>
          }
          verdict={
            run.answered ? (
              <div className="space-y-2">
                <FeedbackPanel
                  key={`${run.index}-${run.attempts}`}
                  feedback={{
                    isCorrect: run.isRight,
                    explanation: <Unbroken text={explanation} />,
                  }}
                  config={{ showExplanation: true }}
                />
                {run.showAnswer && !run.isRight && (
                  <VerdictDetail>
                    <p data-order-worked>
                      <Unbroken text={workedText(order)} />
                    </p>
                  </VerdictDetail>
                )}
              </div>
            ) : null
          }
          actions={
            <PracticeActions
              run={run}
              onCheck={check}
              onRetry={retry}
              onNext={next}
              canCheck={!sameAtom(atom, order.start)}
              secondary={hint ? null : <HintButton onClick={() => setHint(true)} />}
              checkRef={checkRef}
            />
          }
        />
      </div>
    </>
  );
}
