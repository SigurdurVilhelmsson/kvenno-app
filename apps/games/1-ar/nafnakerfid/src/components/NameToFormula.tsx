import { useEffect, useRef } from 'react';

import {
  FeedbackPanel,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  VerdictDetail,
  usePracticeRun,
} from '@shared/components';
import { useKept, useKeptMemo } from '@shared/hooks';
import { shuffleArray, useArmedAfter, useIsWide, useScreenTop } from '@shared/utils';

import { formulaOf, ionLabel, ionPart, nameToFormulaPool, type Ion } from '../data/ions';
import { dropEarlyClicks } from '../utils/dropEarlyClicks';
import {
  explainVerdict,
  ionChoices,
  judgeFormula,
  nudgeVerdict,
  type Verdict,
} from '../utils/nameToFormula';

/** Items per run, drawn from every simple ionic compound the game names. */
export const NAME_TO_FORMULA_ITEMS = 8;
const MAX_COUNT = 4;
const TITLE = 'Frá nafni til formúlu';

interface Props {
  /** Called as the result screen opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

const deal = () => shuffleArray(nameToFormulaPool).slice(0, NAME_TO_FORMULA_ITEMS);

/**
 * "Frá nafni til formúlu": part 3 the other way round (year-1 plan item 13).
 * The name gives the two ions, a Roman numeral gives a metal's charge, and the
 * student sets how many of each make the compound neutral. The charge sum is
 * shown as they go, the way Stilla efnajöfnur counts atoms; what is graded is
 * reading the ions off the name and choosing the lowest whole numbers.
 *
 * A wrong first `Athuga` is told the first thing wrong (`nudgeVerdict`: the
 * ions before the counts) without the ion or the formula that is right, and
 * what was set stays for `Reyna aftur`. A second wrong one prints the formula.
 */
export function NameToFormula({ onComplete, onBack }: Props) {
  const [items, setItems] = useKept('NameToFormula.items', deal);
  const run = usePracticeRun(items.length, { question: (i) => items[i].compound.name });
  const { index, answered, done, total, correctCount } = run;
  const item = items[index];
  const choices = useKeptMemo(
    'NameToFormula.choices',
    () => ({ cations: ionChoices(item.cation), anions: ionChoices(item.anion) }),
    [item]
  );

  const [cation, setCation] = useKept<Ion | null>('NameToFormula.cation', null);
  const [anion, setAnion] = useKept<Ion | null>('NameToFormula.anion', null);
  const [cationCount, setCationCount] = useKept('NameToFormula.cationCount', 1);
  const [anionCount, setAnionCount] = useKept('NameToFormula.anionCount', 1);
  const [verdict, setVerdict] = useKept<Verdict | null>('NameToFormula.verdict', null);
  const [retries, setRetries] = useKept('NameToFormula.retries', 0);

  const controlsRef = useRef<HTMLDivElement>(null);
  const wide = useIsWide();
  useScreenTop(done ? 'done' : 'play', { anyWidth: true });

  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  // A tap that lands on a fresh verdict is the second half of a double tap on
  // `Athuga`, and must not fold "Af hverju?" shut unread.
  const armed = useArmedAfter(400, run.armKey);

  const clear = () => {
    setCation(null);
    setAnion(null);
    setCationCount(1);
    setAnionCount(1);
    setVerdict(null);
  };

  const check = () => {
    if (!cation || !anion) return;
    const v = judgeFormula(item, cation, anion, cationCount, anionCount);
    setVerdict(v);
    run.check(v === 'right');
  };

  if (done) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white p-4 phone:p-2">
        <ResultScreen
          title={TITLE}
          correct={correctCount}
          total={total}
          onMenu={onBack}
          onAgain={() => {
            if (run.restart().fresh) setItems(deal());
            clear();
          }}
        />
      </div>
    );
  }

  const charge = cation && anion ? cation.charge * cationCount + anion.charge * anionCount : null;
  const built =
    (cation ? ionPart(cation, cationCount) : '') + (anion ? ionPart(anion, anionCount) : '');

  const ionRadios = (
    list: Ion[],
    picked: Ion | null,
    pick: (ion: Ion) => void,
    labelId: string
  ) => (
    <div role="radiogroup" aria-labelledby={labelId} className="flex flex-wrap gap-2">
      {list.map((ion) => (
        <button
          type="button"
          key={ion.id}
          role="radio"
          aria-checked={picked?.id === ion.id}
          disabled={answered}
          onClick={() => pick(ion)}
          className={`min-h-[44px] min-w-[4.5rem] rounded-lg border-2 px-3 py-2.5 font-mono text-base font-semibold transition-colors disabled:cursor-not-allowed ${
            picked?.id === ion.id
              ? 'border-kvenno-orange bg-orange-50 text-warm-900'
              : 'border-warm-300 bg-white text-warm-700 hover:border-warm-500 disabled:hover:border-warm-300'
          }`}
        >
          {ionLabel(ion)}
        </button>
      ))}
    </div>
  );

  // Before an ion is picked the two rows are told apart by their kind.
  // At its limit a button is `aria-disabled`, not `disabled`: a button that
  // switches itself off under the finger drops keyboard focus to the page.
  const stepper = (
    ion: Ion | null,
    kind: 'katjónir' | 'anjónir',
    count: number,
    set: (n: number) => void
  ) => (
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label={`Færri ${ion ? ionLabel(ion) : kind}`}
        disabled={answered || !ion}
        aria-disabled={count <= 1}
        onClick={() => set(Math.max(1, count - 1))}
        className="h-11 w-11 rounded-lg bg-warm-100 text-xl font-bold text-warm-700 disabled:opacity-40 aria-disabled:opacity-40"
      >
        −
      </button>
      <span className="w-6 text-center text-lg font-bold text-warm-800" aria-live="polite">
        {count}
      </span>
      <button
        type="button"
        aria-label={`Fleiri ${ion ? ionLabel(ion) : kind}`}
        disabled={answered || !ion}
        aria-disabled={count >= MAX_COUNT}
        onClick={() => set(Math.min(MAX_COUNT, count + 1))}
        className="h-11 w-11 rounded-lg bg-warm-100 text-xl font-bold text-warm-700 disabled:opacity-40 aria-disabled:opacity-40"
      >
        +
      </button>
      <span className="font-mono text-sm text-warm-600">× {ion ? ionLabel(ion) : '?'}</span>
    </div>
  );

  // The formula and what the name says are out once it was right or tried twice.
  const out = answered && (run.isRight || run.showAnswer);
  const explanation =
    verdict === null
      ? ''
      : out || verdict === 'right'
        ? explainVerdict(verdict, item, cationCount, anionCount)
        : nudgeVerdict(verdict, item, cationCount, anionCount);

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white p-4 phone:p-2">
      <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-lg'}`}>
        <SectionBar title={TITLE} onBack={onBack} position={{ current: index + 1, total }} />

        <div className="rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3">
          <PracticeFrame
            itemKey={String(index)}
            answered={answered}
            retries={retries}
            retryFocus={() => controlsRef.current}
            prompt={
              <div className="text-center">
                <p className="text-sm font-bold text-warm-700">Hver er formúlan?</p>
                <p className="text-2xl font-bold text-warm-800 sm:text-3xl">{item.compound.name}</p>
                <p className="mt-2 flex min-h-[2rem] items-baseline justify-center gap-2">
                  <span className="text-sm text-warm-600">Formúlan þín:</span>
                  <span className="font-mono text-2xl text-warm-800">{built || '?'}</span>
                </p>
                {/* Kept in place before both ions are picked, so the controls
                    under it do not move at the second pick. */}
                <p className={`text-sm text-warm-600 ${charge === null ? 'invisible' : ''}`}>
                  Heildarhleðsla:{' '}
                  {charge === null
                    ? '0'
                    : charge > 0
                      ? `+${charge}`
                      : charge < 0
                        ? `−${-charge}`
                        : '0'}
                </p>
              </div>
            }
            control={
              <div
                ref={controlsRef}
                tabIndex={-1}
                role="group"
                aria-label="Veldu jónir og fjölda"
                className={`space-y-3 outline-none phone:space-y-2 ${answered ? 'phone:hidden' : ''}`}
              >
                <div>
                  <div id="nf-cation" className="mb-1 text-xs text-warm-600">
                    Katjón (jákvæð jón):
                  </div>
                  {ionRadios(choices.cations, cation, setCation, 'nf-cation')}
                </div>
                <div>
                  <div id="nf-anion" className="mb-1 text-xs text-warm-600">
                    Anjón (neikvæð jón):
                  </div>
                  {ionRadios(choices.anions, anion, setAnion, 'nf-anion')}
                </div>
                <div>
                  <div className="mb-1 text-xs text-warm-600">Hve margar af hvorri?</div>
                  {/* Hreinsa stands beside the counts, not on a row of its own:
                      on a small phone that row put Athuga under the fold. */}
                  <div className="flex items-end justify-between gap-2">
                    <div className="space-y-2 phone:space-y-1">
                      {stepper(cation, 'katjónir', cationCount, setCationCount)}
                      {stepper(anion, 'anjónir', anionCount, setAnionCount)}
                    </div>
                    {/* The game's own control: it empties what has been set. */}
                    <button
                      type="button"
                      onClick={clear}
                      disabled={answered}
                      aria-disabled={!cation && !anion}
                      className="rounded-lg bg-warm-200 px-3 py-1 text-xs font-bold text-warm-700 transition-colors hover:bg-warm-300 disabled:opacity-50 aria-disabled:opacity-50 pointer-coarse:min-h-11"
                    >
                      Hreinsa
                    </button>
                  </div>
                </div>
              </div>
            }
            verdict={
              verdict !== null && answered ? (
                <div className="space-y-2" onClickCapture={dropEarlyClicks(armed)}>
                  <FeedbackPanel
                    key={`${index}-${run.attempts}`}
                    feedback={{
                      isCorrect: run.isRight,
                      explanation,
                      misconception:
                        verdict === 'lowest'
                          ? 'Formúla jónaefnis segir hlutfall jónanna, ekki fjölda þeirra.'
                          : undefined,
                    }}
                    config={{ showExplanation: true }}
                  />
                  {run.showAnswer && !run.isRight && (
                    <VerdictDetail>
                      Rétt formúla:{' '}
                      <span className="font-mono">{formulaOf(item.cation, item.anion)}</span>
                    </VerdictDetail>
                  )}
                </div>
              ) : null
            }
            actions={
              <PracticeActions
                run={run}
                onCheck={check}
                onRetry={() => {
                  setVerdict(null);
                  run.retry();
                  setRetries((n) => n + 1);
                }}
                onNext={() => {
                  clear();
                  run.next();
                }}
                canCheck={cation !== null && anion !== null}
              />
            }
          />
        </div>
      </div>
    </div>
  );
}
