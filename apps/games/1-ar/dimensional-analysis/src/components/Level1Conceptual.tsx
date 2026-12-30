import { useEffect, useRef } from 'react';

import {
  FeedbackPanel,
  HintButton,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { useItemTop, useRevealAfterCommit, useScreenTop } from '@shared/utils';

import { CancellationChallenge } from './challenges/CancellationChallenge';
import { challenges, cancellationVariants, successMessages } from './challenges/challengeData';
import { EquivalenceChallenge } from './challenges/EquivalenceChallenge';
import { FactorBuildingChallenge } from './challenges/FactorBuildingChallenge';
import { OrientationChallenge } from './challenges/OrientationChallenge';

interface Level1Props {
  /** Every challenge has been solved: the level cannot end wrong, so there is no count. */
  onComplete: () => void;
  onBack: () => void;
  onCorrectAnswer?: () => void;
  onIncorrectAnswer?: () => void;
}

const TITLE = '1. Umreiknistuðlar';

/** The four tiers of a challenge's hint, in the order they open. */
const TIERS = ['topic', 'strategy', 'method', 'solution'] as const;

/** Wrong tries after which the first hint opens by itself (decisions item 24 (a)). */
const AUTO_HINT_AFTER = 3;

const ORANGE =
  'w-full rounded-xl bg-kvenno-orange-600 px-3 py-3 font-bold text-white transition-colors hover:bg-kvenno-orange-700';

/**
 * Part 1 — Umreiknistuðlar: visual learning with no calculations. The student works
 * each challenge's own controls until it is solved; nothing is committed with
 * `Athuga` and nothing can be answered wrong, so the level ends `Lokið`, with
 * no count (decisions item 23, ruled 2026-10-02).
 *
 * The screens are the standard's (`docs/game-ux-standard.md`): a teaching page
 * that ends in `Byrja`, each challenge under the section bar with `Vísbending`
 * below it, the verdict in the shared panel once it is solved, and `Næsta`.
 */
export function Level1Conceptual({
  onComplete,
  onBack,
  onCorrectAnswer,
  onIncorrectAnswer,
}: Level1Props) {
  const [showIntro, setShowIntro] = useKept('Level1Conceptual.showIntro', true);
  const run = usePracticeRun(challenges.length);
  const { index, answered, done } = run;
  /** How many tiers of this challenge's hint are open. */
  const [hintsOpen, setHintsOpen] = useKept('Level1Conceptual.hintsOpen', 0);
  const [wrongTries, setWrongTries] = useKept('Level1Conceptual.wrongTries', 0);

  const challenge = challenges[index];

  // The intro, the challenges and the result each replace the screen: it opens
  // at its heading. Each new challenge opens at its top with focus on its
  // title, at any width, as the level's own helper did before.
  useScreenTop(showIntro ? 'intro' : done ? 'done' : 'play', { anyWidth: true });
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true });

  // Once a challenge is solved: the challenge through `Næsta` if it fits, else
  // the verdict at the top; focus moves to the verdict, not to `Næsta`.
  const challengeRef = useRef<HTMLDivElement>(null);
  const verdictRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  useRevealAfterCommit(
    answered,
    () => ({
      bottom: actionsRef.current,
      tops: [challengeRef.current, verdictRef.current],
      focus: verdictRef.current,
    }),
    { anyWidth: true }
  );

  // The level is recorded as its result screen opens; there is no button to finish.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current();
  }, [done]);

  // Challenges already counted, so each one counts once. C4 and the chains
  // report success from timers, and C4 leaves its factors clickable once
  // solved, so a double tap reported twice — and a timer still pending from a
  // finished challenge would otherwise mark the next one solved before it is
  // played. The count is held here rather than trusted to every caller.
  const counted = useRef(new Set<number>());

  const handleSuccess = () => {
    if (counted.current.has(index)) return;
    counted.current.add(index);
    onCorrectAnswer?.();
    run.check(true);
  };

  // Every challenge reports every tap, but only a wrong one counts towards the
  // automatic hint (decisions item 24 (a)). Counting every tap opened the hint
  // on a student exploring as told — C4 says to try both factors — while the
  // intro promises help to one who has tried a few times.
  const handleAttempt = (isIncorrect: boolean = false) => {
    if (!isIncorrect) return;
    onIncorrectAnswer?.();
    const tries = wrongTries + 1;
    setWrongTries(tries);
    if (tries >= AUTO_HINT_AFTER) setHintsOpen((open) => Math.max(open, 1));
  };

  const next = () => {
    setHintsOpen(0);
    setWrongTries(0);
    run.next();
  };

  if (showIntro) {
    return (
      <div className="mx-auto max-w-2xl">
        <SectionBar title={TITLE} onBack={onBack} />
        <div className="mb-4 rounded-xl bg-white p-4 shadow-md sm:p-6 phone:mb-3 phone:p-3">
          <h2 className="mb-4 text-center text-xl font-bold text-warm-800 sm:text-2xl phone:mb-3">
            Velkomin í Einingagreiningu!
          </h2>
          <div className="space-y-3">
            <div className="flex items-start gap-4 rounded-lg bg-warm-50 p-4 phone:gap-3 phone:p-3">
              <span className="text-2xl" aria-hidden="true">
                👆
              </span>
              <div>
                <p className="font-semibold text-warm-800">Engir útreikningar!</p>
                <p className="text-sm text-warm-700">
                  Þú lærir með því að prófa og sjá hvað gerist.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-4 rounded-lg bg-warm-50 p-4 phone:gap-3 phone:p-3">
              <span className="text-2xl" aria-hidden="true">
                🎯
              </span>
              <div>
                <p className="font-semibold text-warm-800">{challenges.length} áskoranir</p>
                <p className="text-sm text-warm-700">
                  Hver áskorun sýnir eitt atriði um einingar og umreiknistuðla.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-4 rounded-lg bg-yellow-50 p-4 phone:gap-3 phone:p-3">
              <span className="text-2xl" aria-hidden="true">
                💡
              </span>
              <div>
                <p className="font-semibold text-yellow-900">Vísbendingar</p>
                <p className="text-sm text-yellow-900">
                  Þú getur alltaf beðið um vísbendingu. Hún birtist líka sjálf ef þú reynir nokkrum
                  sinnum.
                </p>
              </div>
            </div>
          </div>
        </div>
        <button type="button" onClick={() => setShowIntro(false)} className={ORANGE}>
          Byrja
        </button>
      </div>
    );
  }

  if (done) {
    // No part 1 challenge can be answered wrong — each waits until it is solved — so the
    // result reports completion, not a score that could only ever read full marks
    // (decisions item 23, ruled 2026-10-02).
    return (
      <ResultScreen
        title={TITLE}
        onMenu={onBack}
        onAgain={() => {
          counted.current.clear();
          setHintsOpen(0);
          setWrongTries(0);
          run.restart();
        }}
      >
        <p className="mb-2 font-semibold text-warm-800">
          Þú kláraðir allar {challenges.length} áskoranirnar. Þetta lærðir þú:
        </p>
        <ul className="space-y-1 text-left">
          <li>
            Mismunandi tölur með mismunandi einingum geta táknað <strong>sama magn</strong>.
          </li>
          <li>
            Umreiknistuðlar <strong>jafngilda 1</strong>: þeir breyta ekki magninu.
          </li>
          <li>
            Eins einingar <strong>styttast út</strong> (teljari og nefnari).
          </li>
          <li>
            Einingin sem á að hverfa þarf að vera í <strong>nefnara</strong>.
          </li>
        </ul>
        <p className="mt-3">
          <strong>Næsta skref: Stuðlar í keðju.</strong> Þar raðar þú umreiknistuðlum í keðjur.
        </p>
      </ResultScreen>
    );
  }

  if (!challenge) return null;

  const openTiers = TIERS.slice(0, hintsOpen);

  return (
    <div className="mx-auto max-w-4xl">
      <SectionBar
        title={TITLE}
        onBack={onBack}
        position={{ current: index + 1, total: challenges.length }}
      />

      <div ref={cardRef} className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
        <h2
          data-item-start
          className="mb-2 text-xl font-bold text-warm-800 sm:text-2xl phone:mb-1 phone:text-lg"
        >
          {challenge.title}
        </h2>
        <p className="mb-6 text-base text-warm-600 sm:text-lg phone:mb-3">
          {challenge.instruction}
        </p>

        {/* Challenge content. Keyed by challenge so each one mounts fresh: C5
            and C6 both render ChainCancellation here, and without a key C6
            inherited C5's finished chain. */}
        <div ref={challengeRef} className="mb-6 phone:mb-3" key={challenge.id}>
          {challenge.id === 'C1' && (
            <EquivalenceChallenge onComplete={handleSuccess} onAttempt={handleAttempt} />
          )}
          {challenge.id === 'C2' && (
            <FactorBuildingChallenge onComplete={handleSuccess} onAttempt={handleAttempt} />
          )}
          {challenge.id === 'C4' && (
            <OrientationChallenge onComplete={handleSuccess} onAttempt={handleAttempt} />
          )}
          {challenge.type === 'cancellation' && cancellationVariants[challenge.id] && (
            <CancellationChallenge
              variant={cancellationVariants[challenge.id]}
              onComplete={handleSuccess}
              onAttempt={handleAttempt}
            />
          )}
        </div>

        {/* The hint: yellow, as help is everywhere. Its tiers open one at a
            time, and using them costs nothing. */}
        {!answered && openTiers.length > 0 && (
          <div
            role="status"
            className="mb-4 space-y-1 rounded-xl border-2 border-yellow-300 bg-yellow-50 p-4 text-yellow-900 phone:mb-3 phone:p-3"
          >
            {openTiers.map((tier, i) => (
              <p key={tier}>
                <span className="font-semibold">Vísbending {i + 1}:</span> {challenge.hints[tier]}
              </p>
            ))}
          </div>
        )}
        {!answered && hintsOpen < TIERS.length && (
          <div className="flex gap-3 phone:gap-2">
            <HintButton onClick={() => setHintsOpen((open) => open + 1)} />
          </div>
        )}

        {answered && (
          <div className="space-y-4 phone:space-y-3">
            {/* The verdict region focus moves to once the challenge is solved. */}
            <div
              ref={verdictRef}
              tabIndex={-1}
              role="group"
              aria-label="Niðurstaða"
              className="focus:outline-none"
            >
              <FeedbackPanel
                feedback={{
                  isCorrect: true,
                  explanation: `${successMessages[challenge.type]} ${challenge.whyExplanation}.`,
                }}
                config={{ showExplanation: true }}
              />
            </div>
            <div ref={actionsRef}>
              <PracticeActions run={run} onCheck={() => {}} onRetry={() => {}} onNext={next} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Level1Conceptual;
