import { useEffect, useMemo, useRef, useState } from 'react';

import {
  ActionButton,
  choiceReason,
  FeedbackPanel,
  HintButton,
  OptionList,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import {
  printDecimal,
  revealSpan,
  shuffleArray,
  useIsPhone,
  useIsWide,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import { CHALLENGES } from '../data/challenges';
import type { Equation } from '../data/challenges';
import { multiplyEquationCoefficients } from '../utils/equation-math';
import { StatePathComparison } from './StatePathComparison';

export const LEVEL1_TITLE = 'Stig 1: Skilningur';

// The rule behind each item, printed with the answer after a last wrong try. It names the
// answer's rule, so a first wrong verdict does not carry it.
const MISCONCEPTIONS: Record<number, string> = {
  1: 'Neikvætt ΔH þýðir að orka fer ÚT úr kerfinu (útvermið), ekki inn. Jákvætt þýðir að orka fer inn (innvermið).',
  2: 'Þegar þú snýrð við hvörfum, snýrðu við FORMERKINU á ΔH. Ef ΔH = −X, þá verður öfugt hvarf ΔH = +X.',
  3: 'Við margföldun breytist formerkið EKKI. Ef ΔH = −X, þá er 2×ΔH = −2X (enn neikvætt).',
  4: 'Hér þarf hvort tveggja: snúa við (sundrun breytir formerkinu) OG margfalda (4 mól NH₃ = 2× jafnan). Röðin skiptir ekki máli.',
  5: 'Til að nota Hess, þarftu að stilla jöfnur þannig að hvarfefni og myndefni styttist út rétt.',
  6: 'Orkubraut: leiðin skiptir ekki máli, aðeins upphafs- og lokastaða. Heildar-ΔH er summa allra skrefa.',
};

// Energy diagram component
function EnergyDiagram({
  equation,
  showPath = true,
  hideDeltaH = false,
  short = false,
}: {
  equation: Equation;
  showPath?: boolean;
  hideDeltaH?: boolean;
  /** Beside the question on a laptop: lower, so the equation under it is on screen too. */
  short?: boolean;
}) {
  const effectiveDeltaH = equation.deltaH * equation.multiplier * (equation.isReversed ? -1 : 1);
  const isExothermic = effectiveDeltaH < 0;

  // Calculate positions based on ΔH magnitude
  // Base gap (at multiplier=1) is 20% from center, scales with multiplier
  // Center is at 50%, so positions range from ~20% to ~80%
  const baseGap = 15; // Base distance from center (%)
  const gapPerMultiplier = 10; // Additional gap per multiplier level
  const totalGap = baseGap + (equation.multiplier - 1) * gapPerMultiplier;

  // Clamp the gap to keep bars within visible range (max 35% from center)
  const clampedGap = Math.min(totalGap, 35);

  // Calculate positions (0-100 scale, lower value = higher on screen = higher energy)
  // For exothermic: reactants high (small top%), products low (large top%)
  // For endothermic: reactants low (large top%), products high (small top%)
  const reactantLevel = isExothermic ? 50 - clampedGap : 50 + clampedGap;
  const productLevel = isExothermic ? 50 + clampedGap : 50 - clampedGap;

  return (
    // The labels switch layout on the diagram's own width (`@sm:`), not the
    // viewport's: in landscape the diagram sits in half the screen. From 640 px
    // up the diagram is always wider than `@sm` (384 px), so desktop is unchanged.
    <div
      className={`@container relative bg-gradient-to-b from-red-50 via-white to-blue-50 rounded-xl p-4 sm:p-6 phone:h-44 border-2 border-warm-200 ${
        short ? 'h-52' : 'h-64'
      }`}
    >
      {/* Y-axis label */}
      <div className="absolute left-2 top-1/2 -translate-y-1/2 -rotate-90 text-xs text-warm-500 font-semibold">
        Orka
      </div>

      {/* Energy levels */}
      <div className="relative h-full ml-6 sm:ml-8">
        {/* Reactants level */}
        <div
          className="absolute left-0 w-1/3 h-3 bg-blue-500 rounded-full flex items-center justify-center transition-all duration-500"
          style={{ top: `${reactantLevel}%` }}
        >
          <span
            className={`absolute left-0 @sm:left-auto @sm:-top-6 whitespace-nowrap text-xs font-semibold text-blue-700 ${
              reactantLevel > productLevel ? 'top-4' : '-top-6'
            }`}
          >
            {equation.isReversed ? equation.products : equation.reactants}
          </span>
        </div>

        {/* Products level */}
        <div
          className="absolute right-0 w-1/3 h-3 bg-green-500 rounded-full flex items-center justify-center transition-all duration-500"
          style={{ top: `${productLevel}%` }}
        >
          <span
            className={`absolute right-0 @sm:right-auto @sm:-top-6 whitespace-nowrap text-xs font-semibold text-green-700 ${
              productLevel > reactantLevel ? 'top-4' : '-top-6'
            }`}
          >
            {equation.isReversed ? equation.reactants : equation.products}
          </span>
        </div>

        {/* Arrow showing energy change */}
        {showPath && (
          <div
            className="absolute left-1/2 -translate-x-1/2 flex flex-col items-center"
            style={{
              top: `${Math.min(reactantLevel, productLevel) + 5}%`,
              height: `${Math.abs(productLevel - reactantLevel) - 10}%`,
            }}
          >
            <div className={`w-1 flex-1 ${isExothermic ? 'bg-red-400' : 'bg-blue-400'}`} />
            <div className={`text-2xl ${isExothermic ? 'text-red-500' : 'text-blue-500'}`}>
              {isExothermic ? '↓' : '↑'}
            </div>
          </div>
        )}

        {/* ΔH label */}
        <div className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 whitespace-nowrap bg-white px-2 sm:px-3 py-1 rounded-lg border-2 border-warm-300 shadow-sm">
          {hideDeltaH ? (
            <span className="font-bold text-base sm:text-lg text-purple-600">ΔH = ? kJ</span>
          ) : (
            <span
              className={`font-bold text-base sm:text-lg ${effectiveDeltaH < 0 ? 'text-red-600' : 'text-blue-600'}`}
            >
              ΔH = {effectiveDeltaH > 0 ? '+' : ''}
              {printDecimal(effectiveDeltaH)} kJ
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// Equation display with controls
function EquationDisplay({
  equation,
  onReverse,
  onMultiply,
  showControls = true,
  hideDeltaH = false,
}: {
  equation: Equation;
  onReverse?: () => void;
  onMultiply?: (factor: number) => void;
  showControls?: boolean;
  hideDeltaH?: boolean;
}) {
  const effectiveDeltaH = equation.deltaH * equation.multiplier * (equation.isReversed ? -1 : 1);

  // Get the displayed reactants and products with multiplied coefficients
  const displayReactants = multiplyEquationCoefficients(
    equation.isReversed ? equation.products : equation.reactants,
    equation.multiplier
  );
  const displayProducts = multiplyEquationCoefficients(
    equation.isReversed ? equation.reactants : equation.products,
    equation.multiplier
  );

  return (
    <div
      className={`p-4 phone:p-3 rounded-xl border-2 transition-all ${
        // A changed equation is marked in blue. Red and green are a verdict's colours.
        equation.isReversed || equation.multiplier !== 1
          ? 'bg-blue-50 border-blue-300'
          : 'bg-white border-warm-300'
      }`}
    >
      {/* Equation */}
      <div className="text-center mb-3 phone:mb-1">
        <span className="font-mono text-lg">
          <span className="text-blue-700">{displayReactants}</span>
          <span className="mx-2 text-warm-600">→</span>
          <span className="text-green-700">{displayProducts}</span>
        </span>
      </div>

      {/* ΔH value */}
      <div className="text-center mb-4 phone:mb-2">
        {hideDeltaH ? (
          <span className="font-bold text-xl text-purple-600">ΔH = ? kJ/mól</span>
        ) : (
          <span
            className={`font-bold text-xl ${effectiveDeltaH < 0 ? 'text-red-600' : 'text-blue-600'}`}
          >
            ΔH = {effectiveDeltaH > 0 ? '+' : ''}
            {printDecimal(effectiveDeltaH)} kJ/mól
          </span>
        )}
      </div>

      {/* Controls */}
      {showControls && (
        // One row on a phone: Snúa við beside ×1/2/3.
        <div className="flex flex-wrap justify-center gap-3 sm:gap-4 phone:flex-nowrap phone:gap-2">
          <button
            type="button"
            onClick={onReverse}
            aria-pressed={equation.isReversed}
            className={`px-4 phone:px-3 py-2 whitespace-nowrap pointer-coarse:min-h-11 rounded-lg font-semibold transition-colors ${
              equation.isReversed
                ? 'bg-blue-500 text-white'
                : 'bg-warm-200 hover:bg-blue-100 text-warm-700'
            }`}
          >
            Snúa við
          </button>

          <div className="flex items-center gap-2 phone:gap-1">
            <span className="text-sm text-warm-600">×</span>
            {[1, 2, 3].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => onMultiply?.(n)}
                aria-pressed={equation.multiplier === n}
                aria-label={`Margfalda með ${n}`}
                className={`w-10 h-10 pointer-coarse:w-11 pointer-coarse:h-11 rounded-lg font-bold transition-colors ${
                  equation.multiplier === n
                    ? 'bg-blue-500 text-white'
                    : 'bg-warm-200 hover:bg-blue-100 text-warm-700'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface Level1Props {
  /**
   * Called once, when the result opens: how many of the items were answered right, out of
   * how many. A right second try counts. The hint never changes it.
   */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
  /**
   * One item alone, by its number in the level (1 is the first): the level opened by an
   * address for a teacher who wants that item on the board (Siggi, 2026-12-24). The teaching
   * page is skipped, the bar shows the item's own place in the level, and nothing is counted
   * or reported: the visit ends `Lokið`.
   */
  only?: number;
}

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

export function Level1({ onComplete, onBack, only }: Level1Props) {
  const visit = only !== undefined;
  // The items of this run: the whole level, or the one item an address asked for.
  const items = useMemo(() => (only === undefined ? CHALLENGES : [CHALLENGES[only - 1]]), [only]);
  const [showIntro, setShowIntro] = useState(!visit);
  // One item at a time, one second try, then the answer (docs/game-ux-standard.md).
  const run = usePracticeRun(items.length);
  const { index, answered, done, correctCount, total } = run;
  const [equation, setEquation] = useState<Equation>(items[0].equation);
  const [selected, setSelected] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  // Set only by the hint button, so the hint takes focus when it is asked for.
  const [hintAsked, setHintAsked] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [round, setRound] = useState(0);
  const phone = useIsPhone();
  const wide = useIsWide();

  const challenge = items[index];

  // Shuffled once per item, and again on a new run. Each option's own `correct` flag
  // travels with it; the id is its place in the data, so it survives the shuffle.
  const options = useMemo(
    () => shuffleArray(items[index].options.map((option, i) => ({ ...option, id: String(i) }))),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new run shuffles again
    [items, index, round]
  );
  const picked = options.find((option) => option.id === selected);
  // With two options a wrong first try leaves one, so there is no second try: the answer is
  // printed at once (docs/game-ux-standard.md).
  const twoOptions = options.length === 2;
  const showAnswer = run.showAnswer || (twoOptions && answered && !run.isRight);
  // The verdict on screen is the last one for this item: what names the answer may show.
  const settled = answered && (run.isRight || showAnswer);

  // A screen swap (the teaching page, the items, the result, a new run) starts at the top
  // with the section's name focused. Each new item brings the card's top back and focuses
  // its title.
  useScreenTop(done ? 'done' : showIntro ? 'intro' : `play-${round}`, { anyWidth: true });
  // On a phone the card's top comes back in one jump, so the reveal below measures the page
  // where it has come to rest and not half-way through a smooth scroll.
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true, gap: 0, instant: phone });
  const titleRef = useRef<HTMLHeadingElement>(null);
  const questionRef = useRef<HTMLParagraphElement>(null);
  const optionsRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // After Athuga: the question through Næsta if it fits, else the verdict at the top, and
  // focus on the verdict, never on Næsta, so a second Enter lands on nothing (design P3).
  useRevealAfterCommit(
    answered,
    () => ({
      bottom: nextRef.current,
      tops: [questionRef.current, feedbackRef.current],
      focus: feedbackRef.current,
    }),
    { anyWidth: true }
  );
  // "Reyna aftur" takes the verdict away and clears the wrong choice: focus returns to the
  // options, and the question shows with Athuga below it.
  useRevealAfterCommit(
    retrying && !answered,
    () => ({
      bottom: checkRef.current,
      tops: [questionRef.current],
      focus: optionsRef.current,
    }),
    { anyWidth: true }
  );
  // The hint opens above the action row and pushes Athuga down: keep the hint and the button
  // on screen together, and focus the hint (the hint button has unmounted).
  useRevealAfterCommit(
    hintAsked,
    () => ({
      bottom: checkRef.current,
      tops: [questionRef.current, hintRef.current],
      focus: hintRef.current,
    }),
    { anyWidth: true }
  );
  // The drawing and the equation stand above the question, so on a phone Athuga is under the
  // fold when an item opens. A choice brings the question, the options and Athuga on screen
  // together; the drawing has been read by then.
  useEffect(() => {
    if (selected !== null) revealSpan(checkRef.current, [questionRef.current]);
  }, [selected]);

  // Each item starts from the equation as its data gives it.
  useEffect(() => {
    setEquation({ ...items[index].equation });
  }, [items, index, round]);

  // The result is recorded when its screen opens: there is no button to "finish" a level.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done && !visit) report.current(correctCount, total);
  }, [done, visit, correctCount, total]);

  const handleCheck = () => {
    if (answered || !picked) return;
    run.check(picked.correct);
  };
  const handleRetry = () => {
    setSelected(null);
    setRetrying(true);
    setHintAsked(false);
    run.retry();
  };
  const clearItem = () => {
    setSelected(null);
    setShowHint(false);
    setHintAsked(false);
    setRetrying(false);
  };
  const handleNext = () => {
    clearItem();
    run.next();
  };
  const handleAgain = () => {
    clearItem();
    setRound((n) => n + 1);
    run.restart();
  };

  // --- Teaching page ---
  if (showIntro) {
    return (
      <div className={PAGE}>
        <div className="max-w-3xl mx-auto">
          <SectionBar title={LEVEL1_TITLE} onBack={onBack} />
          <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 phone:p-3 space-y-4 mb-4 phone:mb-3">
            <h2 className="text-xl font-bold text-warm-800">Lögmál Hess — Af hverju?</h2>

            <p className="text-warm-700">
              <strong>Vermi (ΔH)</strong> er <em>ástandsfall</em> — það þýðir að heildarorkubreyting
              fer eftir upphafs- og lokaástandi, <strong>ekki hvaða leið er farin</strong>.
            </p>

            <div className="bg-blue-50 p-4 rounded-lg">
              <h3 className="font-bold text-blue-800 mb-2">Hvað þýðir þetta?</h3>
              <p className="text-sm text-blue-700">
                Ef þú ferð frá A til B, skiptir ekki máli hvort þú ferð beina leið eða í gegnum C og
                D. Heildar-ΔH er sú sama. Við getum því <em>sameinað</em> jöfnur til að finna ΔH sem
                erfitt er að mæla beint.
              </p>
            </div>

            <div className="bg-teal-50 p-4 rounded-lg">
              <h3 className="font-bold text-teal-800 mb-2">Tvær reglur</h3>
              <div className="text-sm text-teal-800 space-y-2">
                <p>
                  <strong>1. Snúa við hvörfum:</strong> Ef þú snýrð við jöfnunni, breytist formerkið
                  á ΔH. (t.d. −286 → +286)
                </p>
                <p>
                  <strong>2. Margfalda jöfnu:</strong> Ef þú margfaldar jöfnu með 2, margfaldast ΔH
                  líka. (t.d. −286 → −572)
                </p>
              </div>
            </div>

            <div className="bg-warm-50 p-3 rounded-lg text-sm text-warm-700">
              Í þessu stigi muntu sjá hvernig þessar reglur virka gagnvirkt — prófaðu að snúa við og
              margfalda jöfnur og sjáðu hvað gerist.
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
            title={LEVEL1_TITLE}
            correct={visit ? undefined : correctCount}
            total={visit ? undefined : total}
            onMenu={onBack}
            onAgain={handleAgain}
          />
        </div>
      </div>
    );
  }

  // Items 2 to 4 hand the student the two rules as a tool: the equation can be turned round
  // and multiplied, and its ΔH follows. Item 4 needs both rules, and choosing them is the
  // question, so its tool is live until the item is checked. On items 2 and 3 one press prints
  // the answer's number, so there the tool opens with the last verdict, to try the rule on: a
  // first wrong verdict leaves a second try, and the tool waits for that one too.
  const showEquationControls =
    challenge.tool === 'afterVerdict' ? settled : challenge.tool === 'live' && !answered;
  // Where the question asks for the drawn equation's ΔH, it stays "?" until the last verdict.
  const hideDeltaH = !!challenge.asksForShownDeltaH && !settled;
  const withheldExample = settled ? undefined : challenge.answeredByPathExample;

  // --- Practice ---
  return (
    <div className={PAGE}>
      <div className={`${wide ? 'max-w-5xl' : 'max-w-3xl'} mx-auto`}>
        <SectionBar
          title={LEVEL1_TITLE}
          onBack={onBack}
          position={
            only === undefined
              ? { current: index + 1, total }
              : { current: only, total: CHALLENGES.length }
          }
        />

        {/* A laptop, and a phone on its side: the idea, the drawing and the equation | the
            question, the options, the verdict and the action row, so the row is on screen
            with what it is about. */}
        <div
          ref={cardRef}
          className={`bg-white rounded-2xl shadow-lg p-4 sm:p-6 phone:p-3 ${
            wide
              ? 'grid grid-cols-2 gap-6 items-start'
              : 'phone-land:grid phone-land:grid-cols-2 phone-land:gap-x-4 phone-land:items-start'
          }`}
        >
          <div>
            <h2
              ref={titleRef}
              data-item-start
              className="text-xl font-bold text-warm-800 mb-2 phone:text-lg phone:mb-1"
            >
              {challenge.title}
            </h2>
            <p className="text-warm-700 mb-2 phone:text-sm">{challenge.description}</p>
            <div className="bg-purple-50 p-3 rounded-lg border border-purple-200 mb-4 phone:p-2 phone:mb-2">
              <p className="text-sm text-purple-800">
                <strong>Lykilhugtak:</strong> {challenge.concept}
              </p>
            </div>

            <div className="mb-4 phone:mb-2">
              <EnergyDiagram equation={equation} hideDeltaH={hideDeltaH} short={wide} />
            </div>

            <div className="mb-4 phone:mb-3">
              <EquationDisplay
                equation={equation}
                onReverse={() => setEquation((prev) => ({ ...prev, isReversed: !prev.isReversed }))}
                onMultiply={(factor) => setEquation((prev) => ({ ...prev, multiplier: factor }))}
                showControls={showEquationControls}
                hideDeltaH={hideDeltaH}
              />
            </div>
          </div>

          <div>
            <p
              ref={questionRef}
              className="text-warm-800 text-lg font-medium mb-4 phone:text-base phone:mb-2"
            >
              {challenge.question}
            </p>

            <OptionList
              options={options.map((option) => ({ id: option.id, label: option.text }))}
              label={challenge.question}
              selected={selected}
              onSelect={setSelected}
              disabled={answered}
              groupRef={optionsRef}
              className="mb-4 phone:mb-2"
            />

            {showHint && !answered && (
              <div
                ref={hintRef}
                tabIndex={-1}
                className="bg-yellow-50 border border-yellow-200 p-4 rounded-xl mb-4 focus:outline-none phone:p-3 phone:mb-3"
              >
                <span className="font-bold text-yellow-800">Vísbending: </span>
                <span className="text-yellow-900">{challenge.hints?.method ?? ''}</span>
              </div>
            )}

            {/* Athuga and Næsta are separate elements, never one button relabelled: the row
                after a check mounts with the verdict, and ignores a press for 400 ms. */}
            {!answered && (
              <PracticeActions
                run={run}
                onCheck={handleCheck}
                onRetry={handleRetry}
                onNext={handleNext}
                canCheck={selected !== null}
                checkRef={checkRef}
                secondary={
                  showHint ? undefined : (
                    <HintButton
                      onClick={() => {
                        setShowHint(true);
                        setHintAsked(true);
                      }}
                    />
                  )
                }
              />
            )}

            {/* The verdict: the region focus moves to after Athuga (P3). The panel prints
                `Rétt!` or `Rangt` itself; under it is the chosen option's own reason, and the
                answer with the rule behind it only after the last wrong try. */}
            {answered && (
              <div
                ref={feedbackRef}
                tabIndex={-1}
                role="group"
                aria-label="Niðurstaða"
                className="mb-4 focus:outline-none phone:mb-3"
              >
                <FeedbackPanel
                  feedback={{
                    isCorrect: run.isRight,
                    explanation: picked ? choiceReason(picked, options, showAnswer) : '',
                    misconception:
                      !run.isRight && showAnswer ? MISCONCEPTIONS[challenge.id] : undefined,
                  }}
                  config={{
                    showExplanation: true,
                    showMisconceptions: !run.isRight && showAnswer,
                    showRelatedConcepts: false,
                    showNextSteps: false,
                  }}
                />
              </div>
            )}

            {answered && (
              <PracticeActions
                run={twoOptions ? { ...run, canRetry: false } : run}
                onCheck={handleCheck}
                onRetry={handleRetry}
                onNext={handleNext}
                nextRef={nextRef}
              />
            )}
          </div>
        </div>

        {/* The same law as paths between two states: reference under the item. An example
            whose steps print this item's answer is left out until the last verdict. */}
        <div className="mt-6 phone:mt-3">
          <StatePathComparison
            // Remounted when the withheld example changes, so it cannot stay selected.
            key={withheldExample ?? 'all'}
            compact={true}
            withheldExampleIds={withheldExample ? [withheldExample] : []}
          />
        </div>
      </div>
    </div>
  );
}

export default Level1;
