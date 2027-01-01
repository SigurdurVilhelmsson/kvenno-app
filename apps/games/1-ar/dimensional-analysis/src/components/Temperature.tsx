import { useEffect, useMemo, useRef } from 'react';

import {
  FeedbackPanel,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  parseStudentNumber,
  shuffleArray,
  useArmedSince,
  useIsWide,
  useScreenTop,
} from '@shared/utils';

import {
  FAHRENHEIT_ITEMS,
  KELVIN_ITEMS,
  SCALE_SYMBOL,
  TEMPERATURE_EQUATIONS,
  answerOf,
  judgeTemperature,
  stepsFor,
  withUnit,
  type TemperatureVerdict,
} from '../data/temperature';

const TITLE = 'Hitastig';

/** Items per run: four between °C and K, one to °F and one from it. */
export const TEMPERATURE_RUN = 6;

interface Props {
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

const drawRun = () =>
  shuffleArray([
    ...shuffleArray(KELVIN_ITEMS).slice(0, TEMPERATURE_RUN - 2),
    shuffleArray(FAHRENHEIT_ITEMS.filter((i) => i.to === 'F'))[0],
    shuffleArray(FAHRENHEIT_ITEMS.filter((i) => i.from === 'F'))[0],
  ]);

/**
 * "Hitastig": converting between °C, K and °F (year-1 plan item 14, book
 * ch01/m68683). A practice beside the levels, not a fifth level: temperature
 * is the chapter's one conversion that is not a factor, so it does not fit a
 * chain. The three equations stay on screen; what is practised is choosing
 * the right one and doing the steps in order.
 *
 * One practice loop on the shared parts (`docs/game-ux-standard.md`): a wrong
 * first try names the slip where the number shows one and keeps the answer
 * back; a right second try counts; a second wrong try prints the answer and
 * the worked steps.
 */
export function Temperature({ onComplete, onBack }: Props) {
  const [items, setItems] = useKept('Temperature.items', drawRun);
  const run = usePracticeRun(items.length);
  const { index, answered, done, correctCount, total } = run;
  const [typed, setTyped] = useKept('Temperature.typed', '');
  const [verdict, setVerdict] = useKept<TemperatureVerdict | null>('Temperature.verdict', null);
  const [retries, setRetries] = useKept('Temperature.retries', 0);
  const inputRef = useRef<HTMLInputElement>(null);
  const wide = useIsWide();

  // The practice and its result each replace the screen: it opens at its heading.
  useScreenTop(done ? 'done' : 'play', { anyWidth: true });

  // `Reyna aftur` hands focus back to the field with the answer still in it:
  // a second Enter within 400 ms would check the same answer and spend the
  // second try, as a second tap on the button would but for its own guard.
  const afterRetry = useArmedSince(400);

  // The result is recorded as its screen opens; there is no button to finish.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  const item = items[index];
  const steps = useMemo(() => (item ? stepsFor(item) : []), [item]);

  if (done) {
    return (
      <ResultScreen
        title={TITLE}
        correct={correctCount}
        total={total}
        onMenu={onBack}
        onAgain={() => {
          if (run.restart().fresh) setItems(drawRun());
          setTyped('');
          setVerdict(null);
        }}
      />
    );
  }

  const value = parseStudentNumber(typed);
  const canCheck = Number.isFinite(value);

  const check = () => {
    if (!canCheck || answered) return;
    const v = judgeTemperature(item, value);
    setVerdict(v);
    run.check(v.kind === 'right');
  };
  const retry = () => {
    afterRetry.mark();
    setVerdict(null);
    run.retry();
    setRetries((n) => n + 1);
  };
  const next = () => {
    setTyped('');
    setVerdict(null);
    run.next();
  };

  const known = run.isRight || run.showAnswer;
  const equals = `${withUnit(item.value, item.from)} = ${withUnit(answerOf(item), item.to)}.`;
  // The panel prints `Rétt!` or `Rangt` itself; this is the reason under it. A
  // first wrong try is told the slip its number shows, or which equation to
  // look for, never the answer.
  const slip =
    verdict?.kind === 'route'
      ? verdict.message
      : `Finndu jöfnuna sem fer úr ${SCALE_SYMBOL[item.from]} í ${SCALE_SYMBOL[item.to]}` +
        (item.from !== 'C' && item.to !== 'C' ? ', í gegnum °C.' : '.');
  const explanation = run.isRight
    ? equals
    : run.showAnswer
      ? `Rétt svar: ${withUnit(answerOf(item), item.to)}.` +
        (verdict?.kind === 'route' ? ` ${verdict.message}` : '')
      : slip;

  return (
    <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-lg'}`}>
      <SectionBar title={TITLE} onBack={onBack} position={{ current: index + 1, total }} />

      <div className="mb-4 rounded-xl border border-sky-200 bg-sky-50 p-3 phone:mb-3">
        <h2 className="mb-1 text-sm font-semibold text-sky-900">Jöfnurnar</h2>
        <ul className="space-y-0.5 font-mono text-sm text-sky-900 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:space-y-0">
          {TEMPERATURE_EQUATIONS.map((eq) => (
            <li key={eq}>{eq}</li>
          ))}
        </ul>
        <p className="mt-1 text-xs text-sky-800 phone:sr-only">
          Kvarðarnir þrír hafa ekki sama núllpunkt, svo hér dugar ekki að margfalda með stuðli.
        </p>
      </div>

      <div className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
        <PracticeFrame
          itemKey={String(index)}
          answered={answered}
          retries={retries}
          retryFocus={() => inputRef.current}
          prompt={
            <div className="text-center">
              {item.context && <div className="text-sm text-warm-500">{item.context}</div>}
              <div className="text-2xl font-bold text-warm-800 sm:text-3xl">
                {withUnit(item.value, item.from)}
              </div>
              <label htmlFor="temperature-answer" className="mt-2 block text-warm-700">
                Hvað er þetta í {SCALE_SYMBOL[item.to]}?
              </label>
            </div>
          }
          control={
            <form
              className="flex items-center justify-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                afterRetry.guard(check)();
              }}
            >
              <input
                ref={inputRef}
                id="temperature-answer"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={typed}
                readOnly={answered}
                onChange={(e) => setTyped(e.target.value)}
                className="w-36 rounded-lg border-2 border-warm-300 px-3 py-2 text-center text-lg focus:border-kvenno-orange focus:outline-none"
              />
              <span className="text-lg font-semibold text-warm-700">{SCALE_SYMBOL[item.to]}</span>
            </form>
          }
          verdict={
            answered ? (
              <div className="space-y-2">
                <FeedbackPanel
                  key={`${index}-${run.attempts}`}
                  feedback={{ isCorrect: run.isRight, explanation }}
                  config={{ showExplanation: true }}
                />
                {known && (
                  <div className="rounded-lg border border-warm-200 bg-warm-50 p-2 text-sm text-warm-800">
                    <div className="font-semibold">Útreikningur:</div>
                    <ul className="font-mono">
                      {steps.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  </div>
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
              canCheck={canCheck}
            />
          }
        />
      </div>
    </div>
  );
}
