import { useEffect, useRef } from 'react';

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
  choiceReason,
  usePracticeRun,
} from '@shared/components';
import { useKept, useKeptMemo } from '@shared/hooks';
import {
  focusTarget,
  revealSpan,
  shuffleArray,
  useIsPhone,
  useIsWide,
  useScreenTop,
} from '@shared/utils';

import { SCENARIOS } from '../data/scenarios';
import { SolutionPicture, TemperaturePicture } from './Part2Pictures';
import {
  KANNA_LEYSNI_TITLE,
  SolubilityExplorer,
  useSolubilityExplorer,
} from './SolubilityExplorer';

interface Level2Props {
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

const TITLE = '2. Hvað breytir styrk og leysni?';

/** Marks each number with its unit for `Unbroken`, so that `20 °C` never breaks between lines. */
const keepUnits = (text: string) =>
  text.replace(/\d[\d,]* (?:°C|mL|mól|g|M)(?![\wáéíóúýþæðö])/g, '{$&}');

const GREY =
  'rounded-lg bg-warm-200 px-4 py-2 text-sm font-semibold text-warm-800 transition-colors hover:bg-warm-300 pointer-coarse:min-h-11';

/**
 * Part 2 — twelve "what happens if…" questions in one practice run
 * (`docs/game-ux-standard.md`), ending in `N af M rétt`. No calculating: the
 * student reasons from particles and volume, or from a solubility curve.
 *
 * A wrong first try is given the reason its own option fails and nothing
 * else: the "after" picture stays a question mark, since it is the answer
 * drawn. A right second try counts. The right option, the picture with its
 * numbers and the rule to take away are shown with a right answer and after a
 * second wrong one.
 *
 * `Kanna leysni` is the level's own control, in grey: it opens the solubility
 * curves over the question, to read an answer off rather than recall it. The
 * same curves are a page of their own on the menu (`KannaLeysni.tsx`).
 */
export function Level2({ onComplete, onBack }: Level2Props) {
  const run = usePracticeRun(SCENARIOS.length, {
    question: (i) => `${SCENARIOS[i].setup} ${SCENARIOS[i].question}`,
  });
  const { index, answered, done, correctCount, total } = run;
  const [selected, setSelected] = useKept<string | null>('Level2.selected', null);
  const [showHint, setShowHint] = useKept('Level2.showHint', false);
  const [retries, setRetries] = useKept('Level2.retries', 0);
  // Counts runs, so `Æfa aftur` deals each question's options afresh.
  const [round, setRound] = useKept('Level2.round', 0);
  const [showExplorer, setShowExplorer] = useKept('Level2.showExplorer', false);
  // Held here, so the dialog opens where the student left it.
  const explorer = useSolubilityExplorer();

  const cardRef = useRef<HTMLDivElement>(null);
  const optionsRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);
  const explorerButtonRef = useRef<HTMLButtonElement>(null);
  const explorerHeadingRef = useRef<HTMLHeadingElement>(null);
  const wide = useIsWide();
  const phone = useIsPhone();

  // The practice and its result each replace the screen: it opens at its heading.
  useScreenTop(done ? 'done' : 'play', { anyWidth: true });

  // The result is recorded as its screen opens; there is no button to finish.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  // Opening the hint removes the button that opened it, so focus moves to the
  // hint itself, and a phone keeps Athuga on screen with it.
  useEffect(() => {
    if (!showHint) return;
    const id = requestAnimationFrame(() => {
      const actions = cardRef.current?.querySelector<HTMLElement>('[data-practice-actions]');
      revealSpan(actions ?? null, [hintRef.current]);
      focusTarget(hintRef.current);
    });
    return () => cancelAnimationFrame(id);
  }, [showHint]);

  // The explorer opens over the question: focus goes into it, and comes back
  // to the button that opened it.
  const explorerWasOpen = useRef(false);
  useEffect(() => {
    if (showExplorer) focusTarget(explorerHeadingRef.current);
    else if (explorerWasOpen.current) explorerButtonRef.current?.focus();
    explorerWasOpen.current = showExplorer;
  }, [showExplorer]);

  const scenario = SCENARIOS[Math.min(index, SCENARIOS.length - 1)];

  // The options are dealt once per question and run.
  const options = useKeptMemo(
    'Level2.options',
    () => shuffleArray(scenario.options).map((opt, i) => ({ ...opt, id: String(i) })),

    [index, round, scenario.options]
  );

  if (done) {
    return (
      <ResultScreen
        title={TITLE}
        correct={correctCount}
        total={total}
        onMenu={onBack}
        onAgain={() => {
          setSelected(null);
          setShowHint(false);
          setRound((n) => n + 1);
          run.restart();
        }}
      />
    );
  }

  const chosen = options.find((o) => o.id === selected);
  const known = run.isRight || run.showAnswer;

  const check = () => {
    if (!chosen) return;
    run.check(chosen.correct);
  };
  const retry = () => {
    setSelected(null);
    run.retry();
    setRetries((n) => n + 1);
  };
  const next = () => {
    setSelected(null);
    setShowHint(false);
    run.next();
  };

  return (
    <div className={`mx-auto ${wide ? 'max-w-5xl' : 'max-w-lg'}`}>
      <SectionBar title={TITLE} onBack={onBack} position={{ current: index + 1, total }} />

      <div ref={cardRef} className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
        <PracticeFrame
          itemKey={`${round}:${index}`}
          answered={answered}
          retries={retries}
          retryFocus={() => optionsRef.current}
          prompt={
            <>
              <p className="text-sm font-semibold text-warm-500">{scenario.title}</p>
              <p className="mt-1 rounded-lg bg-warm-50 px-3 py-2 text-warm-800">
                <Unbroken text={keepUnits(scenario.setup)} />
              </p>

              {/* Its "after" half is the answer drawn, so it stays a question
                  mark until the answer is right or has been given. */}
              {scenario.type === 'concentration' ? (
                <SolutionPicture scenario={scenario} showAfter={known} />
              ) : (
                <TemperaturePicture
                  compound={scenario.compound}
                  tempBefore={scenario.tempBefore}
                  tempAfter={scenario.tempAfter}
                  showAfter={known}
                />
              )}
            </>
          }
          control={
            <>
              {/* The question sits with its options: on a laptop that is the
                  right-hand column, beside the picture it asks about. */}
              <p
                id="lausnir-l2-question"
                className="mb-3 text-lg font-semibold text-warm-800 phone:mb-2"
              >
                <Unbroken text={keepUnits(scenario.question)} />
              </p>
              {showHint && (
                <p
                  ref={hintRef}
                  className="mb-3 rounded-lg border border-yellow-300 bg-yellow-50 p-3 text-sm text-yellow-900 phone:mb-2 phone:p-2"
                >
                  <span className="font-semibold">Vísbending:</span> {scenario.hint}
                </p>
              )}
              <OptionList
                groupRef={optionsRef}
                label={scenario.question}
                // Once the verdict shows, a phone keeps only the option that was picked.
                options={options
                  .filter((option) => !(phone && answered) || option.id === selected)
                  .map(({ id, text }) => ({ id, label: text }))}
                selected={selected}
                onSelect={setSelected}
                disabled={answered}
              />
            </>
          }
          verdict={
            answered && chosen ? (
              <div className="space-y-3 phone:space-y-2">
                <FeedbackPanel
                  key={`${index}-${run.attempts}`}
                  feedback={{
                    isCorrect: run.isRight,
                    explanation: choiceReason(chosen, options, run.showAnswer),
                  }}
                  config={{ showExplanation: true }}
                />
                {known && <InfoBox kind="remember">{scenario.concept}</InfoBox>}
              </div>
            ) : null
          }
          actions={
            <PracticeActions
              run={run}
              onCheck={check}
              onRetry={retry}
              onNext={next}
              canCheck={selected !== null}
              secondary={!showHint ? <HintButton onClick={() => setShowHint(true)} /> : undefined}
            />
          }
        />
      </div>

      {/* The level's own control, in grey: the solubility curves, to read from. */}
      <div className="mt-4 flex justify-center phone:mt-3">
        <button
          ref={explorerButtonRef}
          type="button"
          onClick={() => setShowExplorer(true)}
          className={GREY}
        >
          {KANNA_LEYSNI_TITLE}
        </button>
      </div>

      {/* Temperature Explorer Modal */}
      {showExplorer && (
        // Full screen on a phone (design §3, Modal).
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-2 sm:p-4 phone:p-0">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="lausnir-l2-explorer"
            className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl phone:h-[100dvh] phone:max-h-[100dvh] phone:max-w-none phone:rounded-none"
          >
            <div className="p-4 sm:p-6 phone:p-3">
              <div className="mb-4 flex items-center justify-between gap-2 phone:mb-2">
                <h2
                  ref={explorerHeadingRef}
                  id="lausnir-l2-explorer"
                  tabIndex={-1}
                  className="text-2xl font-bold text-warm-800 outline-none phone:text-xl"
                >
                  {KANNA_LEYSNI_TITLE}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowExplorer(false)}
                  aria-label="Loka"
                  className="shrink-0 text-2xl text-warm-500 hover:text-warm-700 pointer-coarse:min-h-11 pointer-coarse:min-w-11"
                >
                  ×
                </button>
              </div>

              <SolubilityExplorer state={explorer} />

              <button
                type="button"
                onClick={() => setShowExplorer(false)}
                className={`mt-4 w-full py-3 ${GREY}`}
              >
                Loka
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Level2;
