import { useEffect, useRef } from 'react';

import {
  ActionButton,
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
  NONE_LABEL,
  NO_BOND,
  PAIR_ITEMS,
  SHOWN_BOND,
  SLIP_TEXT,
  TURNED,
  VETNISTENGI_INTRO,
  VETNISTENGI_TITLE,
} from '../data/vetnistengi';
import {
  type Answer,
  asBond,
  hydrogenBonds,
  isRight,
  nearestBond,
  slipOf,
  tap,
} from '../engine/vetnistengi';
import { PairView, atomName } from './PairView';

interface Props {
  /** Called once per run, as the result opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';
const GREY =
  'rounded-lg border-2 px-3 py-1.5 text-sm font-semibold transition-colors pointer-coarse:min-h-11';

/**
 * Hvar verkar vetnistengið?: two molecules are drawn and the student marks the two atoms a
 * hydrogen bond joins, or says that none forms. Part 1 has the student name the forces of a
 * substance; here the bond has to be put between a hydrogen on N, O or F and a lone pair, which
 * is where the idea usually goes wrong (a bond inside the molecule, or any hydrogen at all).
 *
 * One practice loop (`docs/game-ux-standard.md`). A first wrong try is told what is wrong with
 * the two atoms marked and keeps the marks. A second wrong try draws the bond, where one forms.
 */
export function VetnistengiScreen({ onComplete, onBack }: Props) {
  const items = PAIR_ITEMS;
  const [showIntro, setShowIntro] = useKept('VetnistengiScreen.showIntro', true);
  const run = usePracticeRun(items.length);
  const { index, answered, done, correctCount, total } = run;
  const item = items[index];

  const [marked, setMarked] = useKept<string[]>('VetnistengiScreen.marked', []);
  const [none, setNone] = useKept('VetnistengiScreen.none', false);
  const [retries, setRetries] = useKept('VetnistengiScreen.retries', 0);
  const drawingRef = useRef<HTMLDivElement>(null);

  const wide = useIsWide();
  useScreenTop(showIntro ? 'intro' : done ? 'done' : 'play', { anyWidth: true });

  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  const clear = () => {
    setMarked([]);
    setNone(false);
  };
  const answer: Answer | null = none
    ? 'ekkert'
    : marked.length === 2
      ? [marked[0], marked[1]]
      : null;
  const check = () => {
    if (answer) run.check(isRight(item.pair, answer));
  };
  const retry = () => {
    run.retry();
    setRetries((n) => n + 1);
  };
  const next = () => {
    clear();
    run.next();
  };

  if (showIntro) {
    return (
      <div className={PAGE}>
        <div className={`mx-auto ${wide ? 'max-w-2xl' : 'max-w-lg'}`}>
          <SectionBar title={VETNISTENGI_TITLE} onBack={onBack} />
          <div className="mb-4 rounded-xl bg-white p-4 shadow-md sm:p-6 phone:mb-3 phone:p-3">
            <p className="text-sm text-warm-700">{VETNISTENGI_INTRO.lead}</p>
            <dl className="mt-3 space-y-2 phone:mt-2 phone:space-y-1.5">
              {VETNISTENGI_INTRO.rules.map((rule) => (
                <div
                  key={rule.name}
                  className="rounded-lg border-2 border-warm-200 bg-warm-50 p-3 phone:px-2 phone:py-1"
                >
                  <dt className="font-bold text-warm-800">{rule.name}</dt>
                  <dd className="mt-1 text-sm text-warm-700 phone:mt-0">{rule.text}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-sm text-warm-700 phone:mt-2">{VETNISTENGI_INTRO.drawing}</p>
          </div>
          <div className="flex">
            <ActionButton onClick={() => setShowIntro(false)}>Byrja</ActionButton>
          </div>
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className={`${PAGE} flex items-center justify-center`}>
        <div className="w-full">
          <ResultScreen
            title={VETNISTENGI_TITLE}
            correct={correctCount}
            total={total}
            onMenu={onBack}
            onAgain={() => {
              clear();
              run.restart();
            }}
          />
        </div>
      </div>
    );
  }

  // What the drawing shows once the item is settled: the student's own bond where it was
  // right, the nearest one after a second wrong try, and nothing where none forms.
  const own = answer ? asBond(item.pair, answer) : null;
  const nearest = nearestBond(item.pair);
  const shownBond = !answered ? null : run.isRight ? own : run.showAnswer ? nearest : null;
  const forms = hydrogenBonds(item.pair).length > 0;

  // The panel prints the verdict itself, `Rétt!` or `Rangt`; this is what follows it. A first
  // wrong try gets what is wrong with the two atoms marked and nothing of where the bond is.
  const slip = answered && !run.isRight && answer ? slipOf(item.pair, answer) : null;
  const turned =
    own && nearest && !(own[0] === nearest[0] && own[1] === nearest[1]) ? ` ${TURNED}` : '';
  const explanation = run.isRight
    ? `${item.why}${turned}`
    : run.showAnswer
      ? `${forms ? SHOWN_BOND : NO_BOND} ${item.why}`
      : slip
        ? SLIP_TEXT[slip]
        : '';

  const status = none
    ? 'Valið: ekkert vetnistengi.'
    : marked.length === 0
      ? 'Ekkert atóm merkt.'
      : `Merkt: ${marked.map((id) => atomName(item.pair, id)).join('; ')}.`;

  return (
    <div className={PAGE}>
      <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-lg'}`}>
        <SectionBar
          title={VETNISTENGI_TITLE}
          onBack={onBack}
          position={{ current: index + 1, total }}
        />

        <div className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
          <PracticeFrame
            itemKey={String(index)}
            answered={answered}
            retries={retries}
            retryFocus={() => drawingRef.current}
            prompt={
              <>
                <p className="text-center text-lg font-bold text-warm-800">{item.title}</p>
                <p className="mt-1 text-center text-sm text-warm-600">
                  Merktu atómin tvö sem vetnistengi verkar á milli.
                </p>
              </>
            }
            control={
              <div
                ref={drawingRef}
                role="group"
                tabIndex={-1}
                aria-label={`Sameindirnar: ${item.title}`}
                className="outline-none"
              >
                <PairView
                  pair={item.pair}
                  label="Atómin í sameindunum tveimur"
                  marked={none ? [] : marked}
                  bond={shownBond}
                  disabled={answered}
                  onTap={(id) => {
                    setNone(false);
                    setMarked((now) => tap(now, id));
                  }}
                />
                <p className="sr-only" aria-live="polite" data-marked>
                  {status}
                </p>
                {shownBond && (
                  <p className="mt-2 text-center text-xs text-warm-600" data-bond-key>
                    Punktalínan er vetnistengi á milli atómanna með grænbláu hringjunum.
                    {run.showAnswer &&
                      !none &&
                      ' Appelsínugulu hringirnir sýna það sem þú merktir.'}
                  </p>
                )}
                <div className="mt-3 flex items-stretch gap-2 phone:mt-2">
                  <button
                    type="button"
                    data-none
                    aria-pressed={none}
                    disabled={answered}
                    onClick={() => {
                      setMarked([]);
                      setNone((now) => !now);
                    }}
                    className={`${GREY} flex-1 ${
                      none
                        ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                        : 'border-warm-300 bg-white text-warm-700 enabled:hover:border-warm-500'
                    }`}
                  >
                    {NONE_LABEL}
                  </button>
                  {!answered && (
                    <button
                      type="button"
                      onClick={clear}
                      disabled={marked.length === 0 && !none}
                      className={`${GREY} border-warm-300 bg-white text-warm-700 enabled:hover:border-warm-500 disabled:opacity-50`}
                    >
                      Hreinsa
                    </button>
                  )}
                </div>
              </div>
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
                canCheck={answer !== null}
              />
            }
          />
        </div>
      </div>
    </div>
  );
}
