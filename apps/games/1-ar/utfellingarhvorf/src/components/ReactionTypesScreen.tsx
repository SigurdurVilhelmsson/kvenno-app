import { useEffect, useRef } from 'react';

import {
  EquationText,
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
  COMBUSTION_TOO,
  REACTION_ITEMS,
  TYPE_LABEL,
  TYPE_ORDER,
  TYPE_SIGN,
  type ReactionType,
} from '../data/reaction-types';

interface Props {
  /** Called once per run, as the result opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

const TITLE = 'Hvers konar hvarf?';

const ORANGE =
  'w-full rounded-xl bg-kvenno-orange-600 px-3 py-3 text-lg font-bold text-white transition-colors hover:bg-kvenno-orange-700';

/**
 * "Hvers konar hvarf?": recognising the four kinds of reaction in book
 * ch04/m68710 (Siggi's Phase 4 ruling, 2026-11-15). A practice beside the
 * phases, not a fifth one: the student names each equation's kind, and the
 * feedback says what in the equation shows it.
 *
 * It opens on a short teaching page, the four kinds and what gives each away,
 * since nothing else in the game says what a redox-hvarf or a brunaefnahvarf
 * is before this practice asks. Then one practice loop
 * (`docs/game-ux-standard.md`): `Athuga`, a wrong first try is asked whether
 * the sign of the kind it chose is in the equation, a right second try counts,
 * and a second wrong try prints the answer.
 */
export function ReactionTypesScreen({ onComplete, onBack }: Props) {
  const items = REACTION_ITEMS;
  const [showIntro, setShowIntro] = useKept('ReactionTypesScreen.showIntro', true);
  const run = usePracticeRun(items.length);
  const { index, answered, done, correctCount, total } = run;
  const item = items[index];
  const right = item.type;

  const [picked, setPicked] = useKept<ReactionType | null>('ReactionTypesScreen.picked', null);
  const [retries, setRetries] = useKept('ReactionTypesScreen.retries', 0);
  const choicesRef = useRef<HTMLDivElement>(null);

  const wide = useIsWide();
  useScreenTop(showIntro ? 'intro' : done ? 'done' : 'play', { anyWidth: true });

  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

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

  if (showIntro) {
    return (
      <div className={`mx-auto ${wide ? 'max-w-2xl' : 'max-w-lg'}`}>
        <SectionBar title={TITLE} onBack={onBack} />
        <div className="mb-4 rounded-xl bg-white p-4 shadow-md sm:p-6 phone:mb-3 phone:p-3">
          <p className="text-sm text-warm-700">
            Hvert efnahvarf hér fellur í einn af fjórum flokkum. Hvað í jöfnunni segir til um
            flokkinn?
          </p>
          {/* Close-set on a phone, so the four kinds and `Byrja` share the
              smallest screen (375 by 548); two by two on a laptop, so they
              share that screen too. */}
          <dl
            className={`mt-3 phone:mt-2 phone:space-y-1.5 ${wide ? 'grid grid-cols-2 gap-3' : 'space-y-3'}`}
          >
            {TYPE_ORDER.map((type) => (
              <div
                key={type}
                className="rounded-lg border-2 border-warm-200 bg-warm-50 p-3 phone:px-2 phone:py-1"
              >
                <dt className="font-bold text-warm-800">{TYPE_LABEL[type]}</dt>
                <dd className="mt-1 text-sm text-warm-700 phone:mt-0">{TYPE_SIGN[type]}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-sm text-warm-700 phone:mt-2">{COMBUSTION_TOO}</p>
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

  // The panel prints the verdict itself, `Rétt!` or `Rangt`; this is the reason
  // under it. A first wrong try is asked about the kind it chose, never told
  // the answer.
  const why = [TYPE_SIGN[right], item.note].filter(Boolean).join(' ');
  const explanation = run.isRight
    ? why
    : run.showAnswer
      ? `Rétt svar: ${TYPE_LABEL[right]}. ${why}`
      : picked === 'redox' && right === 'bruni'
        ? 'Þetta er líka redox-hvarf, en annar flokkur lýsir því betur.'
        : picked
          ? `${TYPE_LABEL[picked]}: ${TYPE_SIGN[picked]} Sést það hér?`
          : '';

  return (
    <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-lg'}`}>
      <SectionBar title={TITLE} onBack={onBack} position={{ current: index + 1, total }} />

      <div className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
        <PracticeFrame
          itemKey={String(index)}
          answered={answered}
          retries={retries}
          retryFocus={() => choicesRef.current}
          prompt={
            <>
              {item.context && (
                <p className="mb-1 text-center text-sm text-warm-500">{item.context}</p>
              )}
              <p className="break-words text-center font-mono text-lg text-warm-800 sm:text-xl">
                <EquationText equation={item.equation} />
              </p>
            </>
          }
          control={
            <div
              ref={choicesRef}
              role="radiogroup"
              tabIndex={-1}
              aria-label={TITLE}
              className="grid grid-cols-2 gap-2 outline-none"
            >
              {TYPE_ORDER.map((type) => (
                <button
                  key={type}
                  type="button"
                  role="radio"
                  aria-checked={picked === type}
                  disabled={answered}
                  onClick={() => setPicked(type)}
                  className={`min-h-[44px] rounded-lg border-2 px-3 py-2 text-left text-sm font-semibold transition-colors disabled:cursor-not-allowed sm:text-base phone:px-2 phone:py-1.5 ${
                    picked === type
                      ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                      : 'border-warm-200 bg-white text-warm-700 hover:border-warm-400'
                  } ${
                    // Once the verdict shows, a phone keeps only the kind that was picked.
                    answered && picked !== type ? 'phone:hidden' : ''
                  }`}
                >
                  {TYPE_LABEL[type]}
                </button>
              ))}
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
              canCheck={picked !== null}
            />
          }
        />
      </div>
    </div>
  );
}
