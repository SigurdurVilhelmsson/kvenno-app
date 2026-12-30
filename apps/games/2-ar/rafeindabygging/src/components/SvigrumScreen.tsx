import { useEffect, useRef } from 'react';

import {
  FeedbackPanel,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { useIsWide, useScreenTop } from '@shared/utils';

import { SVIGRUM_INTRO, SVIGRUM_ITEMS, SVIGRUM_TITLE, configText, slipText } from '../data/svigrum';
import {
  electronCount,
  emptyFilling,
  expectedFilling,
  isRight,
  slipOf,
  tap,
  wrongRows,
  type Filling,
} from '../engine/svigrum';
import { OrbitalDiagram } from './SvigrumViews';

interface Props {
  /** Called once per run, as the result opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

const ORANGE =
  'w-full rounded-xl bg-kvenno-orange-600 px-3 py-3 text-lg font-bold text-white transition-colors hover:bg-kvenno-orange-700';

/**
 * Svigrúmsmyndir: the student fills the orbital diagram of six atoms, box by box. Part 2 has
 * the student type a configuration and then shows its diagram; here the diagram is the answer,
 * so regla Hunds is something done and not something read.
 *
 * One practice loop (`docs/game-ux-standard.md`). A first wrong try is told which rule the
 * diagram breaks and keeps the diagram, so it is mended and not redrawn. A second wrong try
 * shows the atom's diagram in the same boxes, with the subshells that were another marked.
 */
export function SvigrumScreen({ onComplete, onBack }: Props) {
  const items = SVIGRUM_ITEMS;
  const [showIntro, setShowIntro] = useKept('SvigrumScreen.showIntro', true);
  const run = usePracticeRun(items.length);
  const { index, answered, done, correctCount, total } = run;
  const item = items[index];

  const [filling, setFilling] = useKept<Filling>('SvigrumScreen.filling', emptyFilling);
  const [retries, setRetries] = useKept('SvigrumScreen.retries', 0);
  const diagramRef = useRef<HTMLDivElement>(null);

  const wide = useIsWide();
  useScreenTop(showIntro ? 'intro' : done ? 'done' : 'play', { anyWidth: true });

  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  const placed = electronCount(filling);
  const check = () => {
    if (placed === 0) return;
    run.check(isRight(filling, item.z));
  };
  const retry = () => {
    run.retry();
    setRetries((n) => n + 1);
  };
  const next = () => {
    setFilling(emptyFilling());
    run.next();
  };

  if (showIntro) {
    return (
      <div className={`mx-auto ${wide ? 'max-w-2xl' : 'max-w-lg'}`}>
        <SectionBar title={SVIGRUM_TITLE} onBack={onBack} />
        <div className="mb-4 rounded-xl bg-white p-4 shadow-md sm:p-6 phone:mb-3 phone:p-3">
          <p className="text-sm text-warm-700">{SVIGRUM_INTRO.lead}</p>
          <dl className="mt-3 space-y-2 phone:mt-2 phone:space-y-1.5">
            {SVIGRUM_INTRO.rules.map((rule) => (
              <div
                key={rule.name}
                className="rounded-lg border-2 border-warm-200 bg-warm-50 p-3 phone:px-2 phone:py-1"
              >
                <dt className="font-bold text-warm-800">{rule.name}</dt>
                <dd className="mt-1 text-sm text-warm-700 phone:mt-0">{rule.text}</dd>
              </div>
            ))}
          </dl>
        </div>
        <button type="button" onClick={() => setShowIntro(false)} className={ORANGE}>
          Byrja
        </button>
      </div>
    );
  }

  if (done) {
    return (
      <ResultScreen
        title={SVIGRUM_TITLE}
        correct={correctCount}
        total={total}
        onMenu={onBack}
        onAgain={() => {
          setFilling(emptyFilling());
          run.restart();
        }}
      />
    );
  }

  // The panel prints the verdict itself, `Rétt!` or `Rangt`; this is what follows it. A first
  // wrong try gets the rule the diagram breaks and nothing of where.
  const slip = answered && !run.isRight ? slipOf(filling, item.z) : null;
  const shown = run.showAnswer ? expectedFilling(item.z) : filling;
  const marked = run.showAnswer ? wrongRows(filling, item.z) : [];
  const explanation = run.isRight
    ? `Rafeindaskipan: ${configText(item.z)}. ${item.note}`
    : run.showAnswer
      ? `Myndin sýnir nú rétta svigrúmsmynd og undirhvolfin sem voru öðruvísi hjá þér eru merkt. Rafeindaskipan: ${configText(item.z)}. ${item.note}`
      : slip
        ? slipText(slip, filling)
        : '';

  return (
    <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-lg'}`}>
      <SectionBar title={SVIGRUM_TITLE} onBack={onBack} position={{ current: index + 1, total }} />

      <div className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
        <PracticeFrame
          itemKey={String(index)}
          answered={answered}
          retries={retries}
          retryFocus={() => diagramRef.current}
          prompt={
            <>
              <p className="text-center text-xl font-bold text-warm-800">
                {item.name} ({item.symbol})
              </p>
              <p className="mt-1 text-center text-sm text-warm-600">
                Sætistala {item.z}. Settu rafeindirnar í svigrúmin.
              </p>
            </>
          }
          control={
            <div
              ref={diagramRef}
              role="group"
              tabIndex={-1}
              aria-label={`Svigrúmsmynd: ${item.name}`}
              className="outline-none"
            >
              <OrbitalDiagram
                filling={shown}
                disabled={answered}
                marked={marked}
                onTap={(row, box) => setFilling((now) => tap(now, row, box))}
              />
              <div className="mt-2 flex items-center justify-between gap-3">
                <p className="text-sm text-warm-700" aria-live="polite" data-placed>
                  Rafeindir í myndinni: <strong>{electronCount(shown)}</strong>
                </p>
                {!answered && (
                  <button
                    type="button"
                    onClick={() => setFilling(emptyFilling())}
                    disabled={placed === 0}
                    className="rounded-lg border-2 border-warm-300 bg-white px-3 py-1.5 text-sm font-semibold text-warm-700 transition-colors enabled:hover:border-warm-500 disabled:opacity-50 pointer-coarse:min-h-11"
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
              canCheck={placed > 0}
            />
          }
        />
      </div>
    </div>
  );
}
