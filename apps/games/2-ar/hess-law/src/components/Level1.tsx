import { useEffect, useMemo, useRef } from 'react';

import {
  ActionButton,
  choiceReason,
  FeedbackPanel,
  HintButton,
  InfoBox,
  OptionList,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { Unknown } from '@shared/components/Shaded';
import { useKept, useKeptMemo } from '@shared/hooks';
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

export const LEVEL1_TITLE = '1. Formerki ΔH og reglurnar tvær';

// The mistake behind each item's wrong options, printed with the answer after a last wrong try.
// It names the mistake: the rule itself is the reason that stands above it.
const MISCONCEPTIONS: Record<number, string> = {
  1: 'Að lesa mínusinn eins og eitthvað kólni. Mínusinn þýðir að efnin sjálf missa orku og að hún fer út í umhverfið.',
  2: 'Að halda formerkinu þegar jöfnunni er snúið við. Talan er sú sama en orkan fer í hina áttina.',
  3: 'Að breyta formerkinu um leið og margfaldað er. Margföldun breytir stærðinni en ekki áttinni.',
  4: 'Að gera aðeins annað af tvennu. Niðurbrot snýr formerkinu við og 4 mól af NH₃ eru tvöföld jafnan.',
  5: 'Að leggja ΔH-gildin saman án þess að snúa fyrst við jöfnunni sem gengur í öfuga átt.',
  6: 'Að sleppa skrefi eða missa formerki þegar skrefin eru lögð saman.',
};

const signed = (deltaH: number): string => `${deltaH > 0 ? '+' : ''}${printDecimal(deltaH)}`;

/** The equation as the student has set it: turned round, multiplied through, with its ΔH. */
function asSet(equation: Equation): { left: string; right: string; deltaH: number } {
  const { reactants, products, isReversed, multiplier } = equation;
  return {
    left: multiplyEquationCoefficients(isReversed ? products : reactants, multiplier),
    right: multiplyEquationCoefficients(isReversed ? reactants : products, multiplier),
    deltaH: equation.deltaH * multiplier * (isReversed ? -1 : 1),
  };
}

/** The two levels' colours are the equation's: hvarfefni blue, myndefni green. */
const REACTANT = '#1d4ed8';
const PRODUCT = '#15803d';

/**
 * The equation as two levels of vermi with an arrow between them, drawn as the panel under the
 * item draws its paths. The arrow's length follows the multiplier, so twice the equation is
 * twice the arrow, and each level is labelled with the side of the equation as it now stands.
 *
 * Where ΔH is the question, the second level is left out: drawn, it would show the sign.
 */
function EnergyDiagram({
  equation,
  hideDeltaH = false,
}: {
  equation: Equation;
  hideDeltaH?: boolean;
}) {
  const { left, right, deltaH } = asSet(equation);
  const down = deltaH < 0;
  const middle = 78;
  const half = 17 * equation.multiplier;
  const y1 = hideDeltaH ? middle : down ? middle - half : middle + half;
  const y2 = down ? middle + half : middle - half;
  const colour = down ? '#dc2626' : '#2563eb';
  const way = down ? 1 : -1;
  const deltaText = hideDeltaH ? 'ΔH = ? kJ' : `ΔH = ${signed(deltaH)} kJ`;
  return (
    <div className="rounded-xl border-2 border-warm-200 bg-white p-2 phone:p-1">
      <svg
        viewBox="0 0 300 156"
        className="mx-auto block h-auto w-full max-w-[24rem] phone:max-w-[19rem]"
        role="img"
        aria-label={
          hideDeltaH
            ? `Vermi: ${left} verður að ${right}. Spurt er hvort vermið hækkar eða lækkar og um hve mikið.`
            : `Vermi: ${left} verður að ${right}. Vermið ${down ? 'lækkar' : 'hækkar'}, ${deltaText}.`
        }
      >
        <g stroke="#8a8178" fill="#8a8178">
          <line x1="8" x2="8" y1="146" y2="16" strokeWidth="1.5" />
          <path d="M4 17 h8 l-4 -7 z" stroke="none" />
        </g>
        <text
          x="22"
          y="80"
          fontSize="12"
          fill="#5c534a"
          textAnchor="middle"
          transform="rotate(-90 22 80)"
        >
          Vermi
        </text>
        <g strokeLinecap="round" strokeWidth="4">
          <line x1="34" x2="134" y1={y1} y2={y1} stroke={REACTANT} />
          {!hideDeltaH && <line x1="190" x2="290" y1={y2} y2={y2} stroke={PRODUCT} />}
        </g>
        <g fontSize="12" fontWeight="600" textAnchor="middle">
          <text x="84" y={hideDeltaH || down ? y1 - 9 : y1 + 18} fill={REACTANT}>
            {left}
          </text>
          <text x="240" y={hideDeltaH ? middle + 32 : down ? y2 + 18 : y2 - 9} fill={PRODUCT}>
            {right}
          </text>
        </g>
        {hideDeltaH ? (
          <>
            <Unknown x={240} y={middle} size={34} />
            <text
              x="162"
              y={middle + 4}
              fontSize="13"
              fontWeight="700"
              fill="#5c534a"
              textAnchor="middle"
            >
              →
            </text>
          </>
        ) : (
          <>
            {/* The level the arrow leaves, carried across to it */}
            <line x1="134" x2="162" y1={y1} y2={y1} stroke="#8a8178" strokeDasharray="3 3" />
            <line x1="162" x2="190" y1={y2} y2={y2} stroke="#8a8178" strokeDasharray="3 3" />
            <g data-arrow={down ? 'down' : 'up'} stroke={colour} fill={colour}>
              <line x1="162" x2="162" y1={y1} y2={y2 - way * 9} strokeWidth="3" />
              <path d={`M156 ${y2 - way * 9} h12 l-6 ${way * 9} z`} stroke="none" />
            </g>
            <text
              x="172"
              y={middle + 5}
              fontSize="13"
              fontWeight="700"
              fill={colour}
              className="tabular-nums"
            >
              {deltaText}
            </text>
          </>
        )}
      </svg>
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
  const { left, right, deltaH } = asSet(equation);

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
          <span className="text-blue-700">{left}</span>
          <span className="mx-2 text-warm-600">→</span>
          <span className="text-green-700">{right}</span>
        </span>
      </div>

      {/* ΔH value */}
      <div className="text-center mb-4 phone:mb-2">
        {hideDeltaH ? (
          <span className="font-bold text-xl text-warm-700">ΔH = ? kJ</span>
        ) : (
          <span className={`font-bold text-xl ${deltaH < 0 ? 'text-red-600' : 'text-blue-600'}`}>
            ΔH = {signed(deltaH)} kJ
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
                ? 'bg-blue-600 text-white'
                : 'bg-warm-200 hover:bg-blue-100 text-warm-700'
            }`}
          >
            Snúa við
          </button>

          <div className="flex items-center gap-2 phone:gap-1">
            {[1, 2, 3].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => onMultiply?.(n)}
                aria-pressed={equation.multiplier === n}
                aria-label={`Margfalda með ${n}`}
                className={`w-10 h-10 pointer-coarse:w-11 pointer-coarse:h-11 rounded-lg font-bold transition-colors ${
                  equation.multiplier === n
                    ? 'bg-blue-600 text-white'
                    : 'bg-warm-200 hover:bg-blue-100 text-warm-700'
                }`}
              >
                ×{n}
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
  const [showIntro, setShowIntro] = useKept('Level1.showIntro', !visit);
  // One item at a time, one second try, then the answer (docs/game-ux-standard.md).
  const run = usePracticeRun(items.length);
  const { index, answered, done, correctCount, total } = run;
  const [equation, setEquation] = useKept<Equation>('Level1.equation', items[0].equation);
  const [selected, setSelected] = useKept<string | null>('Level1.selected', null);
  const [showHint, setShowHint] = useKept('Level1.showHint', false);
  // Set only by the hint button, so the hint takes focus when it is asked for.
  const [hintAsked, setHintAsked] = useKept('Level1.hintAsked', false);
  const [retrying, setRetrying] = useKept('Level1.retrying', false);
  const [round, setRound] = useKept('Level1.round', 0);
  const phone = useIsPhone();
  const wide = useIsWide();

  const challenge = items[index];

  // Shuffled once per item, and again on a new run. Each option's own `correct` flag
  // travels with it; the id is its place in the data, so it survives the shuffle.
  const options = useKeptMemo(
    'Level1.options',
    () => shuffleArray(items[index].options.map((option, i) => ({ ...option, id: String(i) }))),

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

  // Each item starts from the equation as its data gives it. The one on screen from the start
  // does already, or is as the student had set it before a reload.
  const equationFor = useRef(`${round}:${index}`);
  useEffect(() => {
    if (equationFor.current === `${round}:${index}`) return;
    equationFor.current = `${round}:${index}`;
    setEquation({ ...items[index].equation });
  }, [items, index, round, setEquation]);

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
            <h2 className="text-xl font-bold text-warm-800">Leiðin skiptir ekki máli</h2>

            <p className="text-warm-700">
              <strong>Vermi (H)</strong> er orka sem efnin geyma. Þegar þau hvarfast breytist vermið
              um <strong>ΔH</strong>. Neikvætt ΔH þýðir að varmi fer út í umhverfið, jákvætt ΔH að
              efnin taka varma til sín.
            </p>

            <InfoBox level={3} heading="Ástandsfall">
              Kolefni getur brunnið alveg og orðið strax að CO₂. Það getur líka fyrst orðið að CO og
              svo að CO₂. ΔH er það sama á báðum leiðum, af því að þær byrja og enda á sömu efnum.
              Þess vegna er vermi kallað <strong>ástandsfall</strong> og þess vegna má leggja jöfnur
              saman til að finna ΔH sem erfitt er að mæla beint. Það er <strong>lögmál Hess</strong>
              .
            </InfoBox>

            <InfoBox kind="remember">
              <ul className="space-y-1">
                <li>
                  <strong>Jöfnu snúið við:</strong> formerkið á ΔH snýst líka við, til dæmis úr −286
                  kJ í +286 kJ.
                </li>
                <li>
                  <strong>Jafna margfölduð með 2:</strong> ΔH margfaldast líka með 2, til dæmis úr
                  −286 kJ í −572 kJ.
                </li>
                <li>
                  ΔH í kJ á við jöfnuna eins og hún er skrifuð, með stuðlunum sem í henni standa.
                </li>
              </ul>
            </InfoBox>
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
            <InfoBox kind="remember" className="mb-4 phone:mb-2 phone:p-2">
              {challenge.concept}
            </InfoBox>

            <div className="mb-4 phone:mb-2">
              <EnergyDiagram equation={equation} hideDeltaH={hideDeltaH} />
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
            withheldExampleIds={withheldExample ? [withheldExample] : []}
          />
        </div>
      </div>
    </div>
  );
}

export default Level1;
