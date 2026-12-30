import { useEffect, useRef } from 'react';

import {
  Ball,
  FeedbackPanel,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { useIsWide, useScreenTop } from '@shared/utils';

import {
  ACCURACY_ITEMS,
  VERDICT_LABEL,
  VERDICT_ORDER,
  explain,
  fmtValue,
  verdictOf,
  type AccuracyItem,
  type AccuracyVerdict,
  type TargetItem,
} from '../data/accuracy';

interface Props {
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

const TITLE = 'Hittni og nákvæmni';
const QUESTION = { target: 'Hvað sýna örvarnar?', set: 'Hvað sýna mælingarnar?' };
/** Under a target: what its marks stand for. */
const TARGET_KEY = 'Hver blár punktur er ör. Miðjan er rétta gildið.';

function Target({ item }: { item: TargetItem }) {
  const r = 60;
  return (
    <svg
      viewBox="-70 -70 140 140"
      className="mx-auto h-40 w-40 phone:h-28 phone:w-28"
      role="img"
      aria-label={`${item.name}: skotskífa með ${item.hits.length} örvum`}
    >
      {[1, 0.75, 0.5, 0.25].map((f, i) => (
        <circle
          key={f}
          r={r * f}
          fill={i % 2 === 0 ? '#fffaf3' : '#fdc792'}
          stroke="#c2410c"
          strokeWidth={0.8}
        />
      ))}
      <circle r={r * 0.08} fill="#c2410c" />
      {item.hits.map((h, i) => (
        <Ball key={i} x={h.x * r} y={h.y * r} r={4.2} color="#1e3a8a" stroke="#fff" />
      ))}
    </svg>
  );
}

function SetTable({ item }: { item: AccuracyItem & { kind: 'set' } }) {
  const d = Math.max(...item.values.map((v) => (String(v).split('.')[1] ?? '').length));
  return (
    <div className="text-center">
      <div className="text-sm text-warm-600">
        Rétt gildi: {fmtValue(item.target, (String(item.target).split('.')[1] ?? '').length)}{' '}
        {item.unit}
      </div>
      <ul className="mt-1 flex flex-wrap justify-center gap-2 font-mono text-lg text-warm-800">
        {item.values.map((v, i) => (
          <li key={i} className="rounded bg-warm-100 px-2 py-0.5">
            {fmtValue(v, d)}
          </li>
        ))}
      </ul>
      <div className="text-sm text-warm-600 mt-1">{item.unit}</div>
    </div>
  );
}

/**
 * "Hittni og nákvæmni": the second half of year-1 plan item 14, from book
 * ch01/m68690. A practice beside the levels. Each item is one of the book's
 * own: three archers, three cough-syrup dispensers and two measurement sets;
 * the student says whether it shows accuracy, precision, both or neither.
 *
 * One practice loop on the shared parts (`docs/game-ux-standard.md`): choose,
 * `Athuga`, and a wrong first try is told what the two words mean, never the
 * verdict and never which half was misjudged (`FIRST_WRONG`). A right second
 * try counts; a second wrong try prints the answer.
 */
export function Accuracy({ onComplete, onBack }: Props) {
  const items = ACCURACY_ITEMS;
  const run = usePracticeRun(items.length, { question: (i) => items[i].name });
  const { index, answered, done, correctCount, total } = run;
  const [picked, setPicked] = useKept<AccuracyVerdict | null>('Accuracy.picked', null);
  const [retries, setRetries] = useKept('Accuracy.retries', 0);
  const choicesRef = useRef<HTMLDivElement>(null);
  const wide = useIsWide();

  // The practice and its result each replace the screen: it opens at its heading.
  useScreenTop(done ? 'done' : 'play', { anyWidth: true });

  // The result is recorded as its screen opens; there is no button to finish.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  if (done) {
    return (
      <ResultScreen
        title={TITLE}
        correct={correctCount}
        total={total}
        onMenu={onBack}
        onAgain={() => {
          setPicked(null);
          run.restart();
        }}
      />
    );
  }

  const item = items[index];
  const right = verdictOf(item);

  const check = () => {
    if (picked === null) return;
    run.check(picked === right);
  };
  const retry = () => {
    setPicked(null);
    run.retry();
    setRetries((n) => n + 1);
  };
  const next = () => {
    setPicked(null);
    run.next();
  };

  // The panel prints `Rétt!` or `Rangt` itself; this is the reason under it.
  const explanation = run.isRight
    ? explain(item)
    : run.showAnswer
      ? `Rétt svar: ${VERDICT_LABEL[right]}. ${explain(item)}`
      : FIRST_WRONG;

  return (
    <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-lg'}`}>
      <SectionBar title={TITLE} onBack={onBack} position={{ current: index + 1, total }} />

      <div className="mb-4 rounded-xl border border-sky-200 bg-sky-50 p-3 text-sm text-sky-900 phone:mb-2 phone:p-2 phone:text-xs">
        <p>
          <strong>Hittni:</strong> hversu nálægt mælingarnar eru réttu gildi.
        </p>
        <p>
          <strong>Nákvæmni:</strong> hversu nálægt endurteknar mælingar eru hver annarri.
        </p>
      </div>

      <div className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
        <PracticeFrame
          itemKey={String(index)}
          answered={answered}
          retries={retries}
          retryFocus={() => choicesRef.current}
          prompt={
            <div>
              <div className="mb-2 text-center text-lg font-bold text-warm-800 phone:mb-1 phone:text-base">
                {item.name}
              </div>
              {item.kind === 'target' ? (
                <>
                  <Target item={item} />
                  <p className="mt-1 text-center text-sm text-warm-600 phone:text-xs">
                    {TARGET_KEY}
                  </p>
                </>
              ) : (
                <SetTable item={item} />
              )}
            </div>
          }
          control={
            <>
              <p id="da-accuracy-question" className="mb-2 font-semibold text-warm-800">
                {QUESTION[item.kind]}
              </p>
              <div
                ref={choicesRef}
                role="radiogroup"
                tabIndex={-1}
                aria-labelledby="da-accuracy-question"
                className="grid grid-cols-2 gap-2 outline-none"
              >
                {VERDICT_ORDER.map((v) => (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={picked === v}
                    disabled={answered}
                    onClick={() => setPicked(v)}
                    className={`min-h-11 rounded-lg border-2 px-3 py-2 text-left text-sm font-semibold transition-colors disabled:cursor-not-allowed sm:text-base phone:px-2 phone:py-1.5 ${
                      picked === v
                        ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                        : 'border-warm-200 bg-white text-warm-700 hover:border-warm-400'
                    } ${
                      // Once the verdict shows, a phone keeps only the choice that was made.
                      answered && picked !== v ? 'phone:hidden' : ''
                    }`}
                  >
                    {VERDICT_LABEL[v]}
                  </button>
                ))}
              </div>
            </>
          }
          verdict={
            answered ? (
              <FeedbackPanel
                key={`${index}-${run.attempts}`}
                feedback={{ isCorrect: run.isRight, explanation }}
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
              canCheck={picked !== null}
            />
          }
        />
      </div>
    </div>
  );
}

/**
 * Under `Rangt` after a first wrong try: what the two words mean, in the words
 * of the box above the item, and that both are to be looked at again. It does not say which half was misjudged (Siggi,
 * 2026-12-24): with four options made of two yes-or-no halves, naming the half
 * left one option, so the second try was the answer handed over.
 */
export const FIRST_WRONG =
  'Hittni er hversu nálægt mælingarnar eru réttu gildi. Nákvæmni er hversu nálægt þær eru hver annarri. Skoðaðu hvort tveggja aftur.';
