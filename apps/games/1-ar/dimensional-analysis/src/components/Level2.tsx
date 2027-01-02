import { useEffect, useMemo, useCallback, useRef, useState } from 'react';

import {
  DragDropBuilder,
  FeedbackPanel,
  HintButton,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import type { DraggableItemData, DropZoneData, DropResult, ZoneState } from '@shared/components';
import { useKept, useKeptMemo } from '@shared/hooks';
import {
  DECIMAL_INPUT_PROPS,
  formatDecimal,
  shuffleArray,
  useArmedSince,
  useIsWide,
  useRevealAfterCommit,
  useScreenTop,
  isEnterPress,
} from '@shared/utils';

import { level2Problems, type Level2Problem } from '../data/problems';
import {
  applyFactorPath,
  dotReadAsDecimal,
  dotReadAsDecimalNote,
  isAnswerCorrect,
  parseStudentNumber,
} from '../utils/grading';
import { UnitBlock, ConversionFactorBlock } from './UnitBlock';
import { UnitCancellationVisualizer, chainUnits } from './UnitCancellationVisualizer';

const TITLE = '2. Stuðlar í keðju';

// The one drop zone. Its contents are the chain — see `selectedFactors` below.
const CHAIN_ZONE = 'conversion-chain';

const ORANGE =
  'w-full rounded-xl bg-kvenno-orange-600 px-3 py-3 font-bold text-white transition-colors hover:bg-kvenno-orange-700';

/** Print a computed value as a student reads it: decimal comma, no float noise. */
function printNumber(value: number): string {
  return formatDecimal(Number(value.toPrecision(12)));
}

/** A factor's text as a student reads it: the data keeps a point, which the grader reads. */
const withDecimalComma = (text: string) => text.replace(/(\d)\.(\d)/g, '$1,$2');

/** `"1000 mg / 1 g"` read backwards: `"1 g / 1000 mg"`. */
function invertFactor(factor: string): string {
  const [num, den] = factor.split(' / ');
  return `${den} / ${num}`;
}

/** `"1 g / 1000 mg"` as the numbers and units a factor block prints. */
function factorParts(factor: string) {
  const [numPart, denPart] = factor.split(' / ');
  return {
    numeratorValue: parseFloat(numPart.split(' ')[0]),
    numeratorUnit: numPart.split(' ').slice(1).join(' '),
    denominatorValue: parseFloat(denPart.split(' ')[0]),
    denominatorUnit: denPart.split(' ').slice(1).join(' '),
  };
}

/**
 * Is the chain built from exactly the right factors? In any order: multiplying
 * commutes, so the order cannot change the value or the unit that is left. B11
 * (`CURRICULUM_REVIEW.md`): comparing position by position marked a reordered
 * right chain wrong — on L2-8, 90 km/klst × (1 klst / 3600 s) × (1000 m / 1 km)
 * is 25 m/s all the same.
 */
function usesRightFactors(chain: string[], correctPath: string[]): boolean {
  if (chain.length !== correctPath.length) return false;
  const left = [...chain].sort();
  const right = [...correctPath].sort();
  return left.every((factor, idx) => factor === right[idx]);
}

// What a wrong chain shows, named only where the chain shows it.
const MISCONCEPTIONS: Record<string, string> = {
  wrong_direction:
    'Stuðullinn snýr öfugt: einingin sem þú vilt losna við þarf að vera hinum megin við brotastrikið (ef g er í teljara, settu g í nefnara stuðulsins).',
  missing_step: 'Þú þarft fleiri umreiknistuðla til að komast frá upphafseiningu til markeiningar.',
  extra_step: 'Þú notar of marga stuðla. Reyndu að finna beinni leið.',
};
/** A wrong chain that shows none of the three. */
const CHECK_UNITS = 'Athugaðu hvort einingarnar styttist rétt út í hverju skrefi.';
/** The right chain with a wrong number after it (decisions item 28 (a)). */
const RIGHT_CHAIN_WRONG_VALUE = 'Keðjan er rétt en lokagildið ekki. Reiknaðu það aftur.';

/**
 * What is wrong with a chain, or nothing where the chain is the right one. It
 * used to default to an inverted factor, so a student who built exactly the
 * right chain and slipped on the arithmetic was told a factor was upside down.
 */
function chainNote(chain: string[], correctPath: string[]): string | null {
  if (usesRightFactors(chain, correctPath)) return null;
  if (chain.length < correctPath.length) return MISCONCEPTIONS.missing_step;
  if (chain.length > correctPath.length) return MISCONCEPTIONS.extra_step;
  if (correctPath.some((step) => chain.includes(invertFactor(step)))) {
    return MISCONCEPTIONS.wrong_direction;
  }
  return CHECK_UNITS;
}

interface Level2Props {
  /** The run is over: how many of its problems were answered right. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
  /** The problems of the run, in order: all of the level's unless fewer are named. */
  problems?: Level2Problem[];
  onCorrectAnswer?: () => void;
  onIncorrectAnswer?: () => void;
}

// Generate distractor factors for a problem
function generateDistractors(problem: (typeof level2Problems)[0]): string[] {
  const distractors: string[] = [];
  const correctFactors = new Set(problem.correctPath);

  // Common conversion factors to use as distractors
  const commonFactors = [
    '1000 g / 1 kg',
    '1 kg / 1000 g',
    '1000 mL / 1 L',
    '1 L / 1000 mL',
    '100 cm / 1 m',
    '1 m / 100 cm',
    '1000 m / 1 km',
    '1 km / 1000 m',
    '1000 mg / 1 g',
    '1 g / 1000 mg',
    '60 s / 1 mín',
    '1 mín / 60 s',
    '3600 s / 1 klst',
    '1 klst / 3600 s',
    '1000 mm / 1 m',
    '1 m / 1000 mm',
  ];

  // A problem's own wrong factors first: the un-squared 100 cm² per m².
  for (const factor of problem.distractors ?? []) {
    if (!correctFactors.has(factor)) distractors.push(factor);
  }

  // Add inverted versions of correct factors as distractors
  for (const factor of problem.correctPath) {
    const [num, den] = factor.split(' / ');
    const inverted = `${den} / ${num}`;
    if (!correctFactors.has(inverted)) {
      distractors.push(inverted);
    }
  }

  // Add some common factors that aren't correct
  for (const factor of commonFactors) {
    if (!correctFactors.has(factor) && !distractors.includes(factor)) {
      distractors.push(factor);
      if (distractors.length >= 3) break;
    }
  }

  return distractors.slice(0, 3);
}

/**
 * Part 2 — Stuðlar í keðju: build a chain of conversion factors and give the value it
 * ends on. One practice loop on the shared parts (`docs/game-ux-standard.md`):
 * a wrong first try says what the chain or the number shows and keeps the
 * answer back; a right second try counts; a second wrong try prints the chain
 * and its value. The run ends in the result screen every counted section has.
 */
export function Level2({
  onComplete,
  onBack,
  problems = level2Problems,
  onCorrectAnswer,
  onIncorrectAnswer,
}: Level2Props) {
  const [showIntro, setShowIntro] = useKept('Level2.showIntro', true);
  const run = usePracticeRun(problems.length, { question: (i) => problems[i].context });
  const { index, answered, done, correctCount, total } = run;
  const wide = useIsWide();

  const [userAnswer, setUserAnswer] = useKept('Level2.userAnswer', '');
  const [hintOpen, setHintOpen] = useKept('Level2.hintOpen', false);
  const [zoneState, setZoneState] = useKept<ZoneState>('Level2.zoneState', {});
  const [useDragDrop, setUseDragDrop] = useKept('Level2.useDragDrop', true);
  const [showCancellationAnimation, setShowCancellationAnimation] = useState(false);
  const [retries, setRetries] = useKept('Level2.retries', 0);
  /** Runs started: a new run mounts a new builder, even on the same problem. */
  const [round, setRound] = useKept('Level2.round', 0);
  const answerRef = useRef<HTMLInputElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);

  // The hint button goes when it is pressed: focus moves to the hint, and a phone keeps the
  // hint and `Athuga` on screen. Keyed on the hint alone, so a new try does not run it again.
  useRevealAfterCommit(hintOpen, () => ({
    bottom: checkRef.current,
    tops: [hintRef.current],
    focus: hintRef.current,
  }));

  // The intro, the practice and the result each replace the screen: it opens
  // at its heading. A new problem is brought up by the frame below.
  useScreenTop(showIntro ? 'intro' : done ? 'done' : 'play', { anyWidth: true });

  // `Reyna aftur` hands focus back to the field with the answer still in it:
  // a second Enter within 400 ms would check the same answer and spend the
  // second try, as a second tap on the button would but for its own guard.
  const afterRetry = useArmedSince(400);

  // The run is recorded as its result screen opens; there is no button to finish.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  const problem = problems[index];

  // The factors on offer and the zone they go to. Drawn once per problem: both
  // modes offer the same factors under the same ids, so a chain built in one
  // reads in the other, and a resized window does not deal them again.
  const { dropZones, options } = useKeptMemo(
    'Level2.chain',
    () => {
      if (!problem) return { dropZones: [], options: [] };

      // Combine correct path with distractors and shuffle.
      const distractors = generateDistractors(problem);
      const shuffled = shuffleArray([...problem.correctPath, ...distractors]);
      const opts = shuffled.map((factor, idx) => ({ id: `factor-${idx}`, factor }));

      const zones: DropZoneData[] = [
        {
          id: CHAIN_ZONE,
          label: 'Keðjan þín',
          // The pool sits above the zone at every width (the builder is a column).
          placeholder: 'Settu stuðlana hingað',
        },
      ];

      return { dropZones: zones, options: opts };
    },
    [problem]
  );

  // The same factors as items for the DragDropBuilder.
  const draggableItems = useMemo<DraggableItemData[]>(
    () =>
      options.map(({ id, factor }) => {
        const [numPart, denPart] = factor.split(' / ');
        return {
          id,
          content: (
            <div
              className={`flex flex-col items-center ${
                // On a laptop five of them fit one row of the pool.
                wide ? 'min-w-[68px]' : 'p-2 min-w-[88px] sm:min-w-[100px]'
              } phone:p-0 phone:min-w-[64px]`}
            >
              <div className="font-bold text-blue-600 text-sm">{withDecimalComma(numPart)}</div>
              <div className="w-full h-0.5 bg-warm-800 my-1" />
              <div className="font-bold text-green-700 text-sm">{withDecimalComma(denPart)}</div>
            </div>
          ),
          data: { factor, numPart, denPart },
        };
      }),
    [options, wide]
  );

  // The chain is `zoneState[CHAIN_ZONE]`, and nothing else records it. Drag
  // mode writes it through the builder's onDrop/onReorder/onRemove; click mode
  // through `toggleFactor`. The builder keeps its own copy, seeded from
  // `zoneState` when it mounts — and it mounts on every switch into drag mode,
  // since click mode renders something else in its place, and on every problem,
  // since it is keyed by the problem. So whichever mode the student is in, the
  // chain on screen is the path `selectedFactors` grades.
  const selectedFactors = useMemo(
    () =>
      (zoneState[CHAIN_ZONE] ?? [])
        .map((id) => options.find((o) => o.id === id)?.factor)
        .filter((f): f is string => typeof f === 'string'),
    [zoneState, options]
  );
  const chainKey = selectedFactors.join(' × ');

  // Click mode: a factor's button adds it to the end of the chain, and takes it
  // back out if it is already there.
  const toggleFactor = (itemId: string) => {
    if (answered) return;
    setZoneState((prev) => {
      const current = prev[CHAIN_ZONE] ?? [];
      return {
        ...prev,
        [CHAIN_ZONE]: current.includes(itemId)
          ? current.filter((id) => id !== itemId)
          : [...current, itemId],
      };
    });
  };

  // Handle drag-drop events
  const handleDrop = (result: DropResult) => {
    const { itemId, zoneId, index: at } = result;

    // Update zone state manually
    setZoneState((prev) => {
      const newState = { ...prev };
      // Remove item from pool/other zones
      for (const key of Object.keys(newState)) {
        newState[key] = newState[key].filter((id) => id !== itemId);
      }
      // Add item to target zone at the specified index
      if (!newState[zoneId]) {
        newState[zoneId] = [];
      }
      newState[zoneId].splice(at, 0, itemId);
      return newState;
    });
  };

  // Handle reordering within a zone
  const handleReorder = (zoneId: string, newOrder: string[]) => {
    setZoneState((prev) => ({
      ...prev,
      [zoneId]: newOrder,
    }));
  };

  // A factor sent back to the pool (dragged, or tapped and then the pool
  // tapped) has to leave the chain too. `selectedFactors` is derived from
  // `zoneState`, so taking it out here takes it out of the graded path.
  const handleRemove = (itemId: string, fromZoneId: string) => {
    setZoneState((prev) => ({
      ...prev,
      [fromZoneId]: (prev[fromZoneId] || []).filter((id) => id !== itemId),
    }));
  };

  // Trigger cancellation animation when factors change
  // The timer is cleared when the level unmounts: left running, it set state
  // after the page was gone (seen as a stray error at the end of a test run).
  const cancellationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (cancellationTimer.current) clearTimeout(cancellationTimer.current);
    },
    []
  );
  const triggerCancellationAnimation = useCallback(() => {
    setShowCancellationAnimation(true);
    // Reset animation flag after animation completes
    if (cancellationTimer.current) clearTimeout(cancellationTimer.current);
    cancellationTimer.current = setTimeout(() => {
      setShowCancellationAnimation(false);
    }, 1500);
  }, []);

  // Auto-trigger animation whenever the chain changes. The visualiser below is
  // keyed on the chain, so each new chain is drawn, and cancelled, from scratch.
  useEffect(() => {
    if (selectedFactors.length > 0) {
      triggerCancellationAnimation();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: only re-run animation when the chain changes
  }, [chainKey]);

  /** A new problem, or a new run, starts with nothing built and nothing typed. */
  const clearItem = () => {
    // The chain holds ids, and ids are only meaningful against one problem's
    // options, so it is cleared in the same render that changes the problem.
    setZoneState({});
    setUserAnswer('');
    setHintOpen(false);
    setRetries(0);
  };

  if (showIntro) {
    return (
      <div className="mx-auto max-w-3xl">
        <SectionBar title={TITLE} onBack={onBack} />
        <div className="mb-4 space-y-4 rounded-xl bg-white p-4 shadow-md sm:p-6 phone:mb-3 phone:space-y-3 phone:p-3">
          <h2 className="text-center text-xl font-bold text-warm-800 sm:text-2xl">
            Af hverju virkar einingagreining?
          </h2>

          {/* Core principle: WHY */}
          <div className="rounded-xl bg-blue-50 p-4 sm:p-5 phone:p-3">
            <h3 className="mb-2 font-bold text-blue-900">Grunnhugmyndin</h3>
            <p className="mb-3 text-warm-700">
              Umreiknistuðull er <strong>brot sem jafngildir 1</strong>. Til dæmis:
            </p>
            <div className="my-3 flex justify-center">
              <div className="inline-flex flex-col items-center rounded-lg border border-blue-200 bg-white px-6 py-3 shadow-sm">
                <span className="text-lg font-bold text-blue-600">1000 mL</span>
                <div className="my-1 h-0.5 w-full bg-warm-800" />
                <span className="text-lg font-bold text-green-700">1 L</span>
              </div>
              <span className="mx-4 self-center text-xl text-warm-600">= 1</span>
            </div>
            <p className="text-warm-700">
              Brotið er jafnt og 1 vegna þess að 1000 mL og 1 L eru{' '}
              <strong>nákvæmlega sama magnið</strong>. Þegar þú margfaldar með 1 breytist magnið
              ekki, aðeins talan og einingin sem það er skrifað með.
            </p>
          </div>

          {/* HOW: Unit cancellation */}
          <div className="rounded-xl bg-warm-50 p-4 sm:p-5 phone:p-3">
            <h3 className="mb-2 font-bold text-warm-800">Hvernig einingar styttast út</h3>
            <p className="mb-3 text-warm-700">
              Einingar hegða sér eins og breytur í stærðfræði. Sama einingin í teljara og nefnara
              styttist út:
            </p>
            <div className="rounded-lg bg-white p-4 text-center font-mono text-lg">
              <span>500 </span>
              <span className="text-warm-500 line-through decoration-2">mg</span>
              <span> × </span>
              <span className="mx-2 inline-flex flex-col items-center">
                <span>1 g</span>
                <span className="h-0.5 w-full bg-warm-800" />
                <span>
                  1000 <span className="text-warm-500 line-through decoration-2">mg</span>
                </span>
              </span>
              <span> = </span>
              <span className="font-bold text-warm-900">0,5 g</span>
            </div>
            <p className="mt-3 text-sm text-warm-700">
              mg er bæði í teljara (úr byrjunargildinu) og í nefnara stuðulsins. Því styttist mg út
              og g verður eftir.
            </p>
          </div>

          {/* Connection to other subjects */}
          <div className="rounded-xl bg-warm-50 p-4 sm:p-5 phone:p-3">
            <h3 className="mb-2 font-bold text-warm-800">Stærðfræði og eðlisfræði</h3>
            <p className="text-warm-700">
              Þetta er nákvæmlega sama regla og þegar þú styttir brot í stærðfræði. Í eðlisfræði
              notar þú sömu aðferð til að breyta t.d. km/klst í m/s. Í efnafræði umbreytir þú
              millilítrum í lítra, grömmum í kílógrömm, o.s.frv.
            </p>
          </div>

          {/* What they'll practice */}
          <div className="rounded-xl bg-warm-50 p-4 sm:p-5 phone:p-3">
            <h3 className="mb-2 font-bold text-warm-800">Hvað gerist í þessum hluta?</h3>
            <p className="text-warm-700">
              Þú velur umreiknistuðla og raðar þeim í keðjur til að breyta einingum. Byrjað er á
              einföldum (eitt skref) og síðan flóknari (tvö skref).
            </p>
          </div>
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
          clearItem();
          setRound((n) => n + 1);
          run.restart();
        }}
      />
    );
  }

  if (!problem) return null;

  const expectedAnswer = applyFactorPath(problem.startValue, problem.correctPath);
  const canCheck = selectedFactors.length > 0 && userAnswer.trim() !== '';

  const handleCheck = () => {
    if (answered || !canCheck) return;
    // The chain uses the right factors, in whatever order, and the value is right.
    const right =
      usesRightFactors(selectedFactors, problem.correctPath) &&
      isAnswerCorrect(parseStudentNumber(userAnswer), expectedAnswer);
    if (right) onCorrectAnswer?.();
    else onIncorrectAnswer?.();
    run.check(right);
  };

  /** The reason under the verdict; the answer is in it only once it may be. */
  const explanation = (): string => {
    const start = `${printNumber(problem.startValue)} ${problem.startUnit}`;
    const end = `${printNumber(expectedAnswer)} ${problem.targetUnit}`;
    if (run.isRight) return `${start} = ${end}.`;
    const userNum = parseStudentNumber(userAnswer);
    const chain = chainNote(selectedFactors, problem.correctPath);
    // A full stop typed as a thousands separator reads as a decimal point
    // (decisions item 5): say so where that is exactly what happened.
    const dot = dotReadAsDecimal(userAnswer, userNum, expectedAnswer, isAnswerCorrect)
      ? dotReadAsDecimalNote(userAnswer)
      : null;
    const notes = [chain, dot].filter(Boolean).join(' ');
    if (run.showAnswer) {
      // The value the right chain gives, after it (decisions item 28 (a)).
      const answer = `Rétt svar: ${start} × ${problem.correctPath.map((f) => `(${withDecimalComma(f)})`).join(' × ')} = ${end}.`;
      return notes ? `${answer} ${notes}` : answer;
    }
    return notes || RIGHT_CHAIN_WRONG_VALUE;
  };

  // Units for the visualiser. A compound start unit such as km/klst is split
  // across the fraction bar, or its parts could never cancel against a factor.
  const { numerator: numeratorUnits, denominator: denominatorUnits } = chainUnits(
    problem.startUnit,
    selectedFactors
  );

  // The chain as built, in the order it was built.
  const usedFactors =
    selectedFactors.length > 0 ? (
      <div
        className={`rounded-xl bg-warm-50 ${
          wide ? 'flex flex-wrap items-center gap-x-3 gap-y-1 p-2' : 'p-4'
        } phone:flex phone:flex-wrap phone:items-center phone:gap-x-3 phone:gap-y-1 phone:p-2`}
      >
        {/* On a phone, and beside the view on a laptop, the label and the chain share a row. */}
        <p className={`text-sm font-semibold text-warm-700 ${wide ? '' : 'mb-3'} phone:mb-0`}>
          Stuðlar notaðir:
        </p>
        <div className={`flex flex-wrap justify-center ${wide ? 'gap-2' : 'gap-3'} phone:gap-2`}>
          {selectedFactors.map((factor, idx) => (
            // Neutral: this is the student's chain, not a verdict on it.
            <div key={idx} className="flex items-center gap-2">
              {idx > 0 && <span className="text-xl text-warm-500">×</span>}
              <ConversionFactorBlock {...factorParts(factor)} size="small" />
            </div>
          ))}
        </div>
      </div>
    ) : null;

  // The units the chain leaves, with animated cancellation, redrawn per chain.
  const unitView = (
    <UnitCancellationVisualizer
      key={`${problem.id}|${chainKey}`}
      numeratorUnits={numeratorUnits}
      denominatorUnits={denominatorUnits}
      enhancedAnimation={true}
      autoAnimate={showCancellationAnimation}
      dense={wide}
    />
  );

  return (
    // Wider than the other sections on a laptop: five factors fit one row of the
    // pool, and the item then fits a 1366 by 768 screen under the bar.
    <div className={`mx-auto ${wide ? 'max-w-6xl' : 'max-w-2xl'}`}>
      <SectionBar title={TITLE} onBack={onBack} position={{ current: index + 1, total }} />

      <div className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
        <PracticeFrame
          itemKey={`${index}`}
          answered={answered}
          retries={retries}
          retryFocus={() =>
            // The right chain with a wrong number: the number is what to change.
            usesRightFactors(selectedFactors, problem.correctPath) ? answerRef.current : null
          }
          prompt={
            <div className={`${wide ? 'space-y-3' : 'space-y-4'} phone:space-y-3`}>
              <div className={`rounded-lg bg-blue-50 ${wide ? 'p-3' : 'p-4'} phone:p-3`}>
                <p className="mb-1 text-sm text-warm-600 phone:mb-0">Verkefni:</p>
                <p className="font-semibold">{problem.context}</p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-xl bg-warm-50 p-3 text-center phone:p-2">
                <p className="text-sm text-warm-600">Byrjunargildi:</p>
                <UnitBlock
                  value={problem.startValue}
                  unit={problem.startUnit}
                  color="blue"
                  size="large"
                />
                <div className="flex items-center justify-center gap-2 text-warm-600">
                  <span className="text-2xl" aria-hidden="true">
                    →
                  </span>
                  <span className="rounded-lg bg-warm-200 px-4 py-2 font-bold text-warm-900">
                    {problem.targetUnit}
                  </span>
                </div>
              </div>

              {hintOpen && (
                <div
                  ref={hintRef}
                  role="group"
                  aria-label="Vísbending"
                  tabIndex={-1}
                  className="rounded-xl border-2 border-yellow-300 bg-yellow-50 p-4 text-yellow-900 phone:p-3"
                >
                  <span className="font-semibold">Vísbending:</span> {problem.hint}
                </div>
              )}

              {/* On a laptop the units are on the left, under the problem and
                  beside the controls that change them. */}
              {wide && unitView}
            </div>
          }
          control={
            <div className={`${wide ? 'space-y-3' : 'space-y-4'} phone:space-y-3`}>
              {/* On a laptop the pool and the chain are close-set, and the chain
                  is as tall empty as with factors in it, so the first factor
                  moves nothing under it. */}
              <div
                className={
                  wide
                    ? '[&_.drag-drop-builder]:gap-3 [&_.drop-zone]:min-h-[9.125rem] [&_.items-pool]:p-3'
                    : undefined
                }
              >
                <div
                  className={`${wide ? 'mb-2' : 'mb-3'} flex items-center justify-between gap-2 phone:mb-2`}
                >
                  <p className="text-sm font-semibold">
                    {useDragDrop
                      ? 'Dragðu umreiknistuðla eða ýttu á þá til að setja saman keðju:'
                      : 'Ýttu á umreiknistuðla til að setja saman keðju og aftur til að taka þá út:'}
                  </p>
                  {/* The game's own control, in grey. Named for the layout it
                      switches to: tapping works in both, so "click" and "drag"
                      no longer named a difference (decision 27 (a), 2026-10-23). */}
                  <button
                    type="button"
                    onClick={() => setUseDragDrop(!useDragDrop)}
                    disabled={answered}
                    className="shrink-0 rounded-full bg-warm-100 px-3 py-1 text-xs text-warm-700 hover:bg-warm-200 disabled:opacity-50"
                  >
                    {useDragDrop ? 'Skipta yfir í hnappalista' : 'Skipta yfir í keðjusmíð'}
                  </button>
                </div>

                {useDragDrop ? (
                  <DragDropBuilder
                    key={`${round}:${problem.id}`}
                    items={draggableItems}
                    zones={dropZones}
                    initialState={zoneState}
                    onDrop={handleDrop}
                    onReorder={handleReorder}
                    onRemove={handleRemove}
                    orientation="horizontal"
                    itemsPoolClassName="phone:p-3"
                    disabled={answered}
                    compact
                    poolLabel="Stuðlar í boði"
                  />
                ) : (
                  <div className="flex flex-wrap justify-center gap-4 phone:gap-2">
                    {options.map(({ id, factor }) => {
                      const isUsed = (zoneState[CHAIN_ZONE] ?? []).includes(id);
                      return (
                        <ConversionFactorBlock
                          key={id}
                          {...factorParts(factor)}
                          onClick={() => toggleFactor(id)}
                          size="medium"
                          isSelected={isUsed}
                          pressed={isUsed}
                        />
                      );
                    })}
                  </div>
                )}
              </div>

              {/* On a phone the chain and its units sit BELOW the controls that
                  build them: above them, the panel appearing on the first factor
                  pushed the button just tapped 170 px down under the finger. On
                  a laptop the drop zone shows the chain, so it is repeated only
                  for the list of buttons, which has no zone. */}
              {(!wide || !useDragDrop) && usedFactors}
              {!wide && unitView}

              <div
                className={`rounded-xl bg-warm-50 ${
                  wide ? 'flex items-center gap-3 p-3' : 'p-3 sm:p-4'
                } phone:p-2`}
              >
                <label
                  htmlFor="da-l2-answer"
                  className={`${
                    wide ? 'shrink-0' : 'mb-2 block'
                  } font-semibold text-warm-800 phone:mb-1`}
                >
                  Hvert er lokagildið?
                </label>
                <div className={`flex items-center gap-2 sm:gap-3 ${wide ? 'min-w-0 flex-1' : ''}`}>
                  <input
                    {...DECIMAL_INPUT_PROPS}
                    id="da-l2-answer"
                    ref={answerRef}
                    autoComplete="off"
                    value={userAnswer}
                    readOnly={answered}
                    onChange={(e) => setUserAnswer(e.target.value)}
                    onKeyDown={(e) => {
                      if (!isEnterPress(e)) return;
                      e.preventDefault();
                      afterRetry.guard(handleCheck)();
                    }}
                    enterKeyHint="done"
                    placeholder="Sláðu inn svar"
                    className="min-w-0 flex-1 rounded-xl border-2 border-warm-300 p-3 font-mono text-lg outline-hidden transition-all focus:border-kvenno-orange focus:ring-2 focus:ring-orange-200"
                  />
                  <div className="shrink-0 whitespace-nowrap rounded-xl bg-warm-200 px-3 py-2 text-base font-bold text-warm-900 sm:px-4 sm:text-lg">
                    {problem.targetUnit}
                  </div>
                </div>
              </div>
            </div>
          }
          verdict={
            answered ? (
              <FeedbackPanel
                key={`${index}-${run.attempts}`}
                feedback={{ isCorrect: run.isRight, explanation: explanation() }}
                config={{ showExplanation: true }}
              />
            ) : null
          }
          actions={
            <PracticeActions
              run={run}
              onCheck={handleCheck}
              onRetry={() => {
                afterRetry.mark();
                run.retry();
                setRetries((n) => n + 1);
              }}
              onNext={() => {
                clearItem();
                run.next();
              }}
              canCheck={canCheck}
              checkRef={checkRef}
              secondary={hintOpen ? null : <HintButton onClick={() => setHintOpen(true)} />}
            />
          }
        />
      </div>
    </div>
  );
}
