import { useEffect, useRef, useState } from 'react';

import {
  ActionButton,
  FeedbackPanel,
  HintButton,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import {
  useArmedSince,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
  isEnterPress,
} from '@shared/utils';

import {
  METHOD_HINTS,
  problems,
  STEPS,
  type HalfReaction,
  type HalfReactionStep,
} from '../data/half-reactions';
import { HINT_GAVE_ANSWER, matchesSpecies, parseWholeNumber } from '../utils/answers';
import { electronSlip, identifySlip, multiplierSlip } from '../utils/slips';

interface Level3Props {
  /**
   * Called once, when the result opens: how many steps were answered right, out of how many.
   * Four per problem (identify, the two half-reactions, the multipliers). A right second try
   * counts. A right answer given with a hint open that states it does not (REVIEW-QUEUE C3).
   */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

const FIELD =
  'w-full p-3 border-2 border-warm-300 rounded-xl focus:border-kvenno-orange focus:outline-none disabled:bg-warm-100';

const EMPTY = {
  oxidized: '',
  reduced: '',
  oxElectrons: '',
  redElectrons: '',
  oxMultiplier: '',
  redMultiplier: '',
};

/** A half-reaction with its electrons written in: `Zn → Zn²⁺ + 2e⁻`. */
function written(half: HalfReaction): string {
  return half.isOxidation
    ? `${half.speciesDisplay} → ${half.productDisplay} + ${half.electrons}e⁻`
    : `${half.speciesDisplay} + ${half.electrons}e⁻ → ${half.productDisplay}`;
}

/** The section's name, on its menu card, its bar and its result. */
export const LEVEL3_TITLE = 'Stig 3: Stilla redox-jöfnur';

export function Level3({ onComplete, onBack }: Level3Props) {
  const title = LEVEL3_TITLE;
  // Taught before it is asked: the half-reaction method, on a worked example.
  const [showIntro, setShowIntro] = useState(true);
  // One step at a time, one second try, then the answer (docs/game-ux-standard.md).
  const run = usePracticeRun(problems.length * STEPS.length);
  const { index, answered, done, correctCount, total } = run;
  const [answers, setAnswers] = useState(EMPTY);
  // 1: the step's method, free. 2: the problem's hint too, which states the step's answer.
  const [hintTier, setHintTier] = useState<0 | 1 | 2>(0);
  // The right answer on screen was one the open hint had stated: said, and not counted.
  const [gaveAway, setGaveAway] = useState(false);
  const [uncounted, setUncounted] = useState(0);
  // Said in place of a verdict where a count is not a whole number: no try is used.
  const [invalid, setInvalid] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [round, setRound] = useState(0);

  const currentProblem = Math.floor(index / STEPS.length);
  const stepIndex = index % STEPS.length;
  const step: HalfReactionStep = STEPS[stepIndex];
  const problem = problems[currentProblem];
  const { oxidationHalf, reductionHalf } = problem;
  const counted = correctCount - uncounted;
  // The answer is printed after a right answer or a second wrong one, never after the first.
  const final = answered && (run.isRight || run.showAnswer);

  // A screen swap (the teaching page, the questions, the result, a new run) starts at the top
  // with the section's name focused. Each step brings the problem back if it is off screen
  // and focuses the problem (its first step) or the new step's heading.
  useScreenTop(showIntro ? 'intro' : done ? 'done' : `play-${round}`, { anyWidth: true });
  const itemRef = useItemTop<HTMLDivElement>(index, { anyWidth: true });
  const stepRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const verdictRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // After Athuga: the step through Næsta if it fits, else the verdict at the top, and focus
  // on the verdict, not on Næsta, so a second Enter lands on nothing (design P3).
  useRevealAfterCommit(
    answered,
    () => ({
      bottom: nextRef.current,
      tops: [stepRef.current, verdictRef.current],
      focus: verdictRef.current,
    }),
    { anyWidth: true }
  );
  // "Reyna aftur" takes the verdict away: focus returns to the step's first field, which
  // still holds what was typed, to be corrected.
  useRevealAfterCommit(
    retrying && !answered,
    () => ({
      bottom: checkRef.current,
      tops: [stepRef.current],
      focus: stepRef.current?.querySelector('input') ?? null,
    }),
    { anyWidth: true }
  );
  // The hint opens above the action row: focus it, and keep it and Athuga on screen. The
  // second joins the first, and the same is done again.
  const revealHint = () => ({
    bottom: checkRef.current,
    tops: [stepRef.current, hintRef.current],
    focus: hintRef.current,
  });
  useRevealAfterCommit(hintTier >= 1, revealHint, { anyWidth: true });
  useRevealAfterCommit(hintTier === 2, revealHint, { anyWidth: true });

  // The result is recorded when its screen opens: there is no button to "finish" a level.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(counted, total);
  }, [done, counted, total]);

  const set = (field: keyof typeof EMPTY) => (value: string) =>
    setAnswers((prev) => ({ ...prev, [field]: value }));

  const oxElectrons = parseWholeNumber(answers.oxElectrons);
  const redElectrons = parseWholeNumber(answers.redElectrons);
  const oxMultiplier = parseWholeNumber(answers.oxMultiplier);
  const redMultiplier = parseWholeNumber(answers.redMultiplier);
  const oxidisedRight = matchesSpecies(answers.oxidized, oxidationHalf.species);
  const reducedRight = matchesSpecies(answers.reduced, reductionHalf.species);

  /** What the step's fields hold: nothing yet, something that is not a count, or an answer. */
  const reading = (): { filled: boolean; readable: boolean; right: boolean } => {
    switch (step) {
      case 'identify':
        return {
          filled: answers.oxidized.trim() !== '' && answers.reduced.trim() !== '',
          readable: true,
          right: oxidisedRight && reducedRight,
        };
      case 'write-ox':
        return {
          filled: answers.oxElectrons.trim() !== '',
          readable: !Number.isNaN(oxElectrons),
          right: oxElectrons === oxidationHalf.electrons,
        };
      case 'write-red':
        return {
          filled: answers.redElectrons.trim() !== '',
          readable: !Number.isNaN(redElectrons),
          right: redElectrons === reductionHalf.electrons,
        };
      case 'balance':
        return {
          filled: answers.oxMultiplier.trim() !== '' && answers.redMultiplier.trim() !== '',
          readable: !Number.isNaN(oxMultiplier) && !Number.isNaN(redMultiplier),
          right: oxMultiplier === problem.multiplierOx && redMultiplier === problem.multiplierRed,
        };
    }
  };
  const { filled, readable, right } = reading();

  // The row under the verdict is a second <PracticeActions>, so its guard against a double
  // press does not reach the Athuga that comes back above it, nor Enter in the field, where
  // focus goes after "Reyna aftur". What was typed stays for the second try, so the screen
  // drops a check within 400 ms of "Reyna aftur" itself: it would spend that try unchanged.
  const afterRetry = useArmedSince();
  const handleCheck = afterRetry.guard(() => {
    if (answered || !filled) return;
    // A count that is not a whole number is asked for again, not marked wrong.
    if (!readable) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    // A hint that states this step's answer makes a right answer a revealed one (C3).
    const stated = right && hintTier === 2;
    setGaveAway(stated);
    if (stated) setUncounted((n) => n + 1);
    run.check(right);
  });
  const handleRetry = () => {
    afterRetry.mark();
    run.retry();
    setRetrying(true);
  };
  // `Sýna svarið` stands where `Vísbending` stood. The second tap of a double tap on the free
  // hint must not open the one that costs the count.
  const afterHint = useArmedSince();
  const statesAnswer = problem.hintReveals.includes(step);
  const openHint = afterHint.guard(() => {
    afterHint.mark();
    setHintTier(hintTier === 0 ? 1 : 2);
  });
  const clearStep = () => {
    setHintTier(0);
    setGaveAway(false);
    setInvalid(false);
    setRetrying(false);
  };
  const handleNext = () => {
    clearStep();
    // A new problem starts with empty fields; inside a problem the earlier answers stay.
    if (stepIndex === STEPS.length - 1) setAnswers(EMPTY);
    run.next();
  };
  const handleAgain = () => {
    clearStep();
    setAnswers(EMPTY);
    setUncounted(0);
    setRound((n) => n + 1);
    run.restart();
  };
  const onEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isEnterPress(e)) return;
    e.preventDefault();
    handleCheck();
  };

  /** The reason under the verdict. A first wrong try says what is wrong, not the answer. */
  const reason = (): string => {
    const lines: string[] = [];
    if (step === 'identify') {
      if (run.isRight) lines.push('Þú greindir hvað oxast og hvað afoxast.');
      else if (!run.showAnswer) {
        lines.push(identifySlip(oxidisedRight, reducedRight));
        // The product typed where the reactant is asked for: a slip worth naming.
        if (
          (!oxidisedRight && matchesSpecies(answers.oxidized, oxidationHalf.product)) ||
          (!reducedRight && matchesSpecies(answers.reduced, reductionHalf.product))
        ) {
          lines.push('Spurt er um efnin vinstra megin við örina, ekki myndefnin.');
        }
      } else {
        lines.push(
          `Rétt svar: ${oxidationHalf.speciesDisplay} oxast (gefur e⁻) og ${reductionHalf.speciesDisplay} afoxast (tekur e⁻).`
        );
      }
    } else if (step === 'write-ox' || step === 'write-red') {
      const half = step === 'write-ox' ? oxidationHalf : reductionHalf;
      const typed = step === 'write-ox' ? oxElectrons : redElectrons;
      if (run.isRight) lines.push(written(half));
      else if (!run.showAnswer) lines.push(electronSlip(half, typed));
      else lines.push(`Rétt svar: ${half.electrons} e⁻`, written(half));
    } else {
      const moved = problem.multiplierOx * oxidationHalf.electrons;
      if (run.isRight) lines.push('Þú stilltir rafeindirnar rétt.');
      else if (!run.showAnswer) lines.push(multiplierSlip(problem, oxMultiplier, redMultiplier));
      else {
        lines.push(
          `Rétt svar: ${problem.multiplierOx} fyrir oxun og ${problem.multiplierRed} fyrir afoxun.`,
          `Þá flytjast ${moved} e⁻ í hvoru hálfhvarfi.`
        );
      }
    }
    if (run.isRight && gaveAway) lines.push(HINT_GAVE_ANSWER);
    return lines.join('\n');
  };

  const renderStep = () => {
    switch (step) {
      case 'identify':
        return (
          <div className="space-y-4 phone:space-y-3">
            <div className="bg-purple-50 p-4 rounded-xl phone:p-3">
              <h2 className="font-bold text-purple-800 mb-2 phone:mb-1">
                Skref 1: Greindu hvað oxast og afoxast
              </h2>
              <p className="text-purple-700 text-sm">Mundu: Oxun = tapar e⁻, Afoxun = öðlast e⁻</p>
            </div>

            <div className="grid grid-cols-2 gap-4 phone:gap-3">
              <div>
                <label
                  className="block text-sm font-medium text-warm-700 mb-1"
                  htmlFor="oxidized-input"
                >
                  Hvað oxast?
                </label>
                <input
                  id="oxidized-input"
                  type="text"
                  value={answers.oxidized}
                  onChange={(e) => set('oxidized')(e.target.value)}
                  onKeyDown={onEnter}
                  disabled={answered}
                  placeholder="t.d. Na"
                  autoCapitalize="none"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  className={FIELD}
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-warm-700 mb-1"
                  htmlFor="reduced-input"
                >
                  Hvað afoxast?
                </label>
                <input
                  id="reduced-input"
                  type="text"
                  value={answers.reduced}
                  onChange={(e) => set('reduced')(e.target.value)}
                  onKeyDown={onEnter}
                  disabled={answered}
                  placeholder="t.d. Na"
                  autoCapitalize="none"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  className={FIELD}
                />
              </div>
            </div>
          </div>
        );

      case 'write-ox':
        return (
          <div className="space-y-4 phone:space-y-3">
            <div className="bg-blue-50 p-4 rounded-xl phone:p-3">
              <h2 data-item-start className="font-bold text-blue-800 mb-2 phone:mb-1">
                Skref 2: Oxunarhálfhvarf
              </h2>
              <div className="font-mono text-blue-800">
                {oxidationHalf.speciesDisplay} → {oxidationHalf.productDisplay} + ?e⁻
              </div>
            </div>

            <div>
              <label
                className="block text-sm font-medium text-warm-700 mb-1"
                htmlFor="ox-electrons-input"
              >
                Hversu margar rafeindir tapar {oxidationHalf.speciesDisplay}?
              </label>
              <input
                id="ox-electrons-input"
                type="number"
                inputMode="numeric"
                value={answers.oxElectrons}
                onChange={(e) => set('oxElectrons')(e.target.value)}
                onKeyDown={onEnter}
                disabled={answered}
                placeholder="Fjöldi rafeinda"
                className={FIELD}
              />
            </div>
          </div>
        );

      case 'write-red':
        return (
          <div className="space-y-4 phone:space-y-3">
            <div className="bg-amber-50 p-4 rounded-xl phone:p-3">
              <h2 data-item-start className="font-bold text-amber-900 mb-2 phone:mb-1">
                Skref 3: Afoxunarhálfhvarf
              </h2>
              <div className="font-mono text-amber-900">
                {reductionHalf.speciesDisplay} + ?e⁻ → {reductionHalf.productDisplay}
              </div>
            </div>

            <div>
              <label
                className="block text-sm font-medium text-warm-700 mb-1"
                htmlFor="red-electrons-input"
              >
                Hversu margar rafeindir öðlast {reductionHalf.speciesDisplay}?
              </label>
              <input
                id="red-electrons-input"
                type="number"
                inputMode="numeric"
                value={answers.redElectrons}
                onChange={(e) => set('redElectrons')(e.target.value)}
                onKeyDown={onEnter}
                disabled={answered}
                placeholder="Fjöldi rafeinda"
                className={FIELD}
              />
            </div>
          </div>
        );

      case 'balance':
        return (
          <div className="space-y-4 phone:space-y-3">
            <div className="bg-purple-50 p-4 rounded-xl phone:p-3">
              <h2 data-item-start className="font-bold text-purple-800 mb-2 phone:mb-1">
                Skref 4: Stilla rafeindirnar
              </h2>
              <p className="text-purple-700 text-sm mb-3 phone:mb-2">
                Margfaldaðu hálfhvörfin svo rafeindir sem ein tegund tapar = rafeindir sem önnur
                öðlast
              </p>
              <div className="grid grid-cols-2 gap-4 text-sm phone:gap-3">
                <div className="bg-blue-100 text-blue-900 p-2 rounded">
                  Oxun: {oxidationHalf.electrons}e⁻
                </div>
                <div className="bg-amber-100 text-amber-900 p-2 rounded">
                  Afoxun: {reductionHalf.electrons}e⁻
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 phone:gap-3">
              <div>
                <label
                  className="block text-sm font-medium text-warm-700 mb-1"
                  htmlFor="ox-multiplier-input"
                >
                  Margfaldari fyrir oxun:
                </label>
                <input
                  id="ox-multiplier-input"
                  type="number"
                  inputMode="numeric"
                  value={answers.oxMultiplier}
                  onChange={(e) => set('oxMultiplier')(e.target.value)}
                  onKeyDown={onEnter}
                  disabled={answered}
                  placeholder="x?"
                  className={FIELD}
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-warm-700 mb-1"
                  htmlFor="red-multiplier-input"
                >
                  Margfaldari fyrir afoxun:
                </label>
                <input
                  id="red-multiplier-input"
                  type="number"
                  inputMode="numeric"
                  value={answers.redMultiplier}
                  onChange={(e) => set('redMultiplier')(e.target.value)}
                  onKeyDown={onEnter}
                  disabled={answered}
                  placeholder="x?"
                  className={FIELD}
                />
              </div>
            </div>
          </div>
        );
    }
  };

  // --- Teaching page ---
  if (showIntro) {
    return (
      <div className={PAGE}>
        <div className="max-w-3xl mx-auto">
          <SectionBar title={title} onBack={onBack} />
          <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 space-y-5 mb-4 phone:p-3 phone:space-y-3 phone:mb-3">
            <div className="bg-teal-50 border-l-4 border-teal-500 rounded-lg p-4">
              <h2 className="font-bold text-teal-900 mb-2">Af hverju hálfhvörf?</h2>
              <p className="text-warm-700 text-sm leading-relaxed">
                Rafeindir <strong>hverfa ekki</strong> í efnahvörfum. Fjöldi rafeinda sem ein tegund
                tapar verður að vera <em>jafn</em> fjölda sem önnur öðlast. Með því að aðskilja
                redox-hvarf í tvö hálfhvörf getum við stillt rafeindafjölda beint.
              </p>
            </div>

            <div className="bg-white border border-warm-200 rounded-lg p-4 space-y-3">
              <h3 className="font-bold text-warm-800">Dæmi: 2Al + 3Cu²⁺ → 2Al³⁺ + 3Cu</h3>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm">
                <p className="font-bold text-blue-800 mb-1">Skref 1 — Oxunarhálfhvarf</p>
                <p className="font-mono text-blue-900">Al → Al³⁺ + 3e⁻</p>
                <p className="text-xs text-blue-700 mt-1">Al fer úr 0 í +3 og tapar 3 rafeindum.</p>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm">
                <p className="font-bold text-amber-900 mb-1">Skref 2 — Afoxunarhálfhvarf</p>
                <p className="font-mono text-amber-950">Cu²⁺ + 2e⁻ → Cu</p>
                <p className="text-xs text-amber-800 mt-1">
                  Cu²⁺ fer úr +2 í 0 og öðlast 2 rafeindir.
                </p>
              </div>

              <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 text-sm">
                <p className="font-bold text-purple-800 mb-1">Skref 3 — Stilla rafeindir</p>
                <p className="text-warm-700">
                  Oxun gefur <strong>3 rafeindir</strong>, afoxun þarfnast{' '}
                  <strong>2 rafeinda</strong>. Minnsta sameiginlega margfeldi talnanna 3 og 2 er 6.
                  Margföldum oxun með 2 og afoxun með 3.
                </p>
                <p className="font-mono text-warm-800 mt-1">
                  2 × (Al → Al³⁺ + 3e⁻) = 2Al → 2Al³⁺ + 6e⁻
                </p>
                <p className="font-mono text-warm-800">3 × (Cu²⁺ + 2e⁻ → Cu) = 3Cu²⁺ + 6e⁻ → 3Cu</p>
              </div>

              <div className="bg-teal-50 border border-teal-200 rounded-lg p-3 text-sm">
                <p className="font-bold text-teal-800 mb-1">Skref 4 — Leggja saman</p>
                <p className="font-mono text-teal-900">2Al + 3Cu²⁺ → 2Al³⁺ + 3Cu</p>
                <p className="text-xs text-teal-700 mt-1">
                  6 rafeindir vinstra megin = 6 rafeindir hægra megin ✓
                </p>
              </div>
            </div>
          </div>
          <div className="flex">
            <ActionButton onClick={() => setShowIntro(false)}>Byrja</ActionButton>
          </div>
        </div>
      </div>
    );
  }

  // --- Result ---
  if (done) {
    return (
      <div className={`${PAGE} flex items-center justify-center`}>
        <div className="w-full">
          <ResultScreen
            title={title}
            correct={counted}
            total={total}
            onMenu={onBack}
            onAgain={handleAgain}
          />
        </div>
      </div>
    );
  }

  // --- Practice ---
  return (
    <div className={PAGE}>
      <div className="max-w-3xl lg:max-w-5xl mx-auto">
        <SectionBar title={title} onBack={onBack} position={{ current: index + 1, total }} />

        {/* A laptop: the problem and the step | the hint, the verdict and the action row, so
            Næsta is where Athuga was. A phone stacks them. */}
        <div
          ref={itemRef}
          className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 phone:p-3 lg:grid lg:grid-cols-2 lg:gap-6 lg:items-start"
        >
          <div>
            <div
              data-item-start={step === 'identify' ? '' : undefined}
              className="bg-warm-50 p-4 rounded-xl mb-4 text-center phone:p-3 phone:mb-3"
            >
              <div className="text-sm text-warm-500 mb-1">
                Dæmi {currentProblem + 1} af {problems.length}: {problem.description}
              </div>
              <div className="text-xl md:text-2xl font-mono font-bold text-warm-800">
                {problem.overallDisplay}
              </div>
            </div>

            {/* Where the student is in the problem's four steps. */}
            <div
              className="flex justify-center gap-2 mb-4 phone:mb-3"
              role="img"
              aria-label={`Skref ${stepIndex + 1} af ${STEPS.length}`}
            >
              {STEPS.map((s, idx) => (
                <div
                  key={s}
                  className={`w-8 h-2 rounded-full ${
                    idx === stepIndex
                      ? 'bg-kvenno-orange'
                      : idx < stepIndex
                        ? 'bg-warm-500'
                        : 'bg-warm-300'
                  }`}
                />
              ))}
            </div>

            <div ref={stepRef} className="mb-4 lg:mb-0 phone:mb-3">
              {renderStep()}
            </div>
          </div>

          <div>
            {hintTier > 0 && (
              <div
                ref={hintRef}
                tabIndex={-1}
                className="mb-4 bg-yellow-50 p-4 rounded-xl border border-yellow-200 focus:outline-none phone:p-3 phone:mb-3"
              >
                <div className="flex items-center gap-2">
                  <span className="text-xl" aria-hidden="true">
                    💡
                  </span>
                  <div className="space-y-2 text-yellow-900">
                    <p>{METHOD_HINTS[step]}</p>
                    {hintTier === 2 && <p>{problem.hint}</p>}
                  </div>
                </div>
              </div>
            )}

            {!answered && invalid && (
              <p role="alert" className="mb-3 text-sm font-semibold text-amber-800">
                Skrifaðu heila tölu, t.d. 2.
              </p>
            )}

            {/* Athuga and Næsta are separate elements, never one button relabelled: the row
                after a check mounts with the verdict, and ignores a press for 400 ms. */}
            {!answered && (
              <PracticeActions
                run={run}
                onCheck={handleCheck}
                onRetry={handleRetry}
                onNext={handleNext}
                canCheck={filled}
                checkRef={checkRef}
                secondary={
                  hintTier === 0 || (hintTier === 1 && statesAnswer) ? (
                    <HintButton
                      // The step's method first, free (Siggi, 2026-12-25). Behind it the
                      // problem's hint, which states the answer: its button says so, and
                      // that the answer will not count, before it opens (2026-12-24).
                      costs={hintTier === 1 ? 'answer' : undefined}
                      onClick={openHint}
                    />
                  ) : undefined
                }
              />
            )}

            {/* The verdict: the region focus moves to after Athuga (P3). The panel prints
                `Rétt!` or `Rangt` itself. The balanced equation is the last step's answer, so
                it waits for that step's last verdict. */}
            {answered && (
              <div
                ref={verdictRef}
                tabIndex={-1}
                role="group"
                aria-label="Niðurstaða"
                data-testid="step-feedback"
                className="mb-4 focus:outline-none phone:mb-3"
              >
                <FeedbackPanel
                  feedback={{ isCorrect: run.isRight, explanation: reason() }}
                  config={{
                    showExplanation: true,
                    showMisconceptions: false,
                    showRelatedConcepts: false,
                    showNextSteps: false,
                  }}
                />
                {final && step === 'balance' && (
                  <div className="mt-4 bg-teal-50 p-4 rounded-xl border border-teal-200 phone:p-3 phone:mt-3">
                    <h3 className="font-bold text-teal-900 mb-1">Stillt efnajafna</h3>
                    <div className="text-xl font-mono text-teal-900 mb-3 phone:mb-2">
                      {problem.finalDisplay}
                    </div>
                    <ul className="space-y-1 text-sm text-warm-700">
                      <li>
                        Oxun: {problem.multiplierOx} × ({written(oxidationHalf)})
                      </li>
                      <li>
                        Afoxun: {problem.multiplierRed} × ({written(reductionHalf)})
                      </li>
                      <li className="font-bold text-teal-800">
                        Rafeindir: {problem.multiplierOx * oxidationHalf.electrons} tapað ={' '}
                        {problem.multiplierRed * reductionHalf.electrons} öðlast
                      </li>
                    </ul>
                  </div>
                )}
              </div>
            )}

            {answered && (
              <PracticeActions
                run={run}
                onCheck={handleCheck}
                onRetry={handleRetry}
                onNext={handleNext}
                nextRef={nextRef}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
