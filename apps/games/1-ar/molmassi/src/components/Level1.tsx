import { useEffect, useRef, useState } from 'react';

import {
  FeedbackPanel,
  HintButton,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { useEscapeKey } from '@shared/hooks';
import {
  formatDecimal,
  parseStudentNumber,
  shuffleArray,
  useArmedSince,
  useIsWide,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import { AnswerField, ToolButton } from './AnswerField';
import { CalculationBreakdown } from './CalculationBreakdown';
import { PeriodicTable } from './PeriodicTable';
import { COMPOUNDS, type Compound } from '../data/compounds';
import { molarMassSlip } from '../utils/slips';

export { diagnoseMistake } from '../utils/slips';

function pickRandom<T>(arr: T[], n: number): T[] {
  return shuffleArray(arr).slice(0, n);
}

interface Level1Props {
  /** The section's name, as its menu card shows it. */
  title: string;
  onBack: () => void;
  /** Called as the result screen opens. */
  onComplete: (correct: number, total: number) => void;
}

/** Pick 4 easy + 4 medium + 2 hard, shuffled */
function selectProblems(): Compound[] {
  const easy = pickRandom(
    COMPOUNDS.filter((c) => c.difficulty === 'easy'),
    4
  );
  const medium = pickRandom(
    COMPOUNDS.filter((c) => c.difficulty === 'medium'),
    4
  );
  const hard = pickRandom(
    COMPOUNDS.filter((c) => c.difficulty === 'hard'),
    2
  );
  return shuffleArray([...easy, ...medium, ...hard]);
}

/** How far from the molar mass an answer may be, in g/mól. Printed with each compound. */
export function getTolerance(difficulty: Compound['difficulty']): number {
  if (difficulty === 'easy') return 0.5;
  if (difficulty === 'medium') return 1.0;
  return 2.0;
}

const TOTAL = 10;

const DIFFICULTY_WORD: Record<Compound['difficulty'], string> = {
  easy: 'Auðvelt',
  medium: 'Miðlungs',
  hard: 'Erfitt',
};

/** Shown when an answer cannot be read as a number; the example is the placeholder's. */
export const UNREADABLE_ANSWER = 'Ógilt gildi. Skrifaðu tölu, t.d. 18,02';
/** A molar mass of nothing or less is no answer to check: it is asked for again. */
export const NOT_POSITIVE = 'Mólmassi er alltaf stærri en núll. Skrifaðu tölu, t.d. 18,02';

/** The hint: masses to reckon with, for a student without the table open. */
export const HINT = 'Algengir atómmassar: H≈1, C≈12, N≈14, O≈16, Na≈23, S≈32, Cl≈35,5, K≈39, Ca≈40';

/**
 * Font size for the formula headline. At text-5xl the hydrates are wider than a
 * phone (Na₂CO₃·10H₂O is ~380px) and split mid-formula, so longer formulas start
 * smaller and grow back to text-5xl by sm. Exported for its test.
 */
export function formulaSizeClass(formula: string): string {
  const length = [...formula].length;
  if (length >= 10) return 'text-3xl min-[360px]:text-4xl sm:text-5xl';
  if (length >= 7) return 'text-4xl min-[360px]:text-5xl';
  return 'text-5xl';
}

const TEACH_BUTTON =
  'w-full rounded-xl bg-kvenno-orange px-3 py-3 font-bold text-white transition-colors hover:bg-kvenno-orange-600';

/**
 * Stig 1: three teaching pages, then ten molar masses
 * (`docs/game-ux-standard.md`, the practice loop).
 *
 * A wrong first try is told the mistake its number makes (`molarMassSlip`):
 * the crystal water left out, a bracket's number skipped, one atom too many.
 * It never gives the molar mass, and the worked sum waits until the answer is
 * out: after a right answer, or a second wrong one. An entry that is no number
 * is asked for again and is not a try.
 */
export function Level1({ title, onBack, onComplete }: Level1Props) {
  const [phase, setPhase] = useState<'teach' | 'practice'>('teach');
  useEscapeKey(onBack, phase === 'teach');
  const [teachStep, setTeachStep] = useState(0);

  const [problems, setProblems] = useState<Compound[]>(selectProblems);
  const run = usePracticeRun(TOTAL);
  const { index, answered, done } = run;
  const compound = problems[index];
  const tolerance = getTolerance(compound.difficulty);
  const longFormula = [...compound.formula].length >= 10;

  const [input, setInput] = useState('');
  // The number the verdict on screen is about.
  const [given, setGiven] = useState<number | null>(null);
  const [alert, setAlert] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [showPeriodicTable, setShowPeriodicTable] = useState(false);
  const [retries, setRetries] = useState(0);

  const wide = useIsWide();
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);
  const tableButtonRef = useRef<HTMLDivElement>(null);

  // Each page of the section (a teaching step, the practice, the result) opens
  // at the top with its heading focused, at every width: the button that
  // brought it has gone. A teaching step's heading is its own, not the bar's.
  useScreenTop(`${phase}:${teachStep}:${done}`, {
    anyWidth: true,
    focus: phase === 'teach' ? stepHeadingRef : undefined,
  });

  // The hint button goes when it is pressed: focus moves to the hint, and a
  // phone shows it with `Athuga` under it. Keyed on the hint alone, so it does
  // not run again when `Reyna aftur` takes the verdict away.
  useRevealAfterCommit(showHint, () => ({
    bottom: cardRef.current?.querySelector('[data-practice-actions]') ?? null,
    tops: [inputRef.current, hintRef.current],
    focus: hintRef.current,
  }));

  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(run.correctCount, TOTAL);
  }, [done, run.correctCount]);

  // `Reyna aftur` hands focus back to the field with the answer still in it:
  // Enter there within 400 ms would check the same answer again.
  const afterRetry = useArmedSince(400);

  const check = () => {
    if (answered || !input.trim()) return;
    const value = parseStudentNumber(input);
    if (Number.isNaN(value)) {
      setAlert(UNREADABLE_ANSWER);
      return;
    }
    if (value <= 0) {
      setAlert(NOT_POSITIVE);
      return;
    }
    setAlert(null);
    setGiven(value);
    run.check(Math.abs(value - compound.molarMass) <= tolerance);
  };

  const clearItem = () => {
    setInput('');
    setGiven(null);
    setAlert(null);
    setShowHint(false);
  };

  // ==================== TEACHING ====================
  if (phase === 'teach') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white p-4 phone:p-2">
        <div className="max-w-lg mx-auto">
          <SectionBar title={title} onBack={onBack} />

          {/* Step 0: What is molar mass? */}
          {teachStep === 0 && (
            <div className="bg-white rounded-xl shadow-lg p-6 space-y-4 animate-fade-in-up phone:p-4">
              <h2 ref={stepHeadingRef} className="text-xl font-bold text-warm-800">
                Hvað er mólmassi?
              </h2>
              <p className="text-warm-700">
                <strong>Mólmassi (M)</strong> er massi eins móls af efni, mældur í g/mól. Hann segir
                okkur hversu þungar 6,022 × 10²³ eindir (atóm eða sameindir) eru.
              </p>
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <p className="text-blue-800 font-mono text-center text-lg">
                  M = Σ (fjöldi atóma × atómmassi)
                </p>
                <p className="text-sm text-blue-600 text-center mt-1">
                  Leggðu saman massa allra atóma í formúlunni
                </p>
              </div>
              <p className="text-warm-600 text-sm">
                Til dæmis: Vatn (H₂O) hefur 2 vetnisatóm og 1 súrefnisatóm. Mólmassi vatns er massi
                þessara atóma samanlagður.
              </p>
              <button type="button" onClick={() => setTeachStep(1)} className={TEACH_BUTTON}>
                Áfram
              </button>
            </div>
          )}

          {/* Step 1: Walkthrough with H₂O */}
          {teachStep === 1 && (
            <div className="bg-white rounded-xl shadow-lg p-6 space-y-4 animate-fade-in-up phone:p-4">
              <h2 ref={stepHeadingRef} className="text-xl font-bold text-warm-800">
                Dæmi: H₂O (Vatn)
              </h2>
              <p className="text-warm-700">Reiknum mólmassa vatns skref fyrir skref:</p>

              <div className="bg-warm-50 p-4 rounded-lg space-y-3">
                <div>
                  <p className="font-semibold text-warm-800">Skref 1: Teldu atómin</p>
                  <p className="text-warm-600 ml-4">
                    H₂O hefur <strong>2 H</strong> og <strong>1 O</strong>
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-warm-800">Skref 2: Flettu upp atómmassa</p>
                  <p className="text-warm-600 ml-4">
                    <span className="whitespace-nowrap">H ≈ 1,008 g/mól</span> &bull;{' '}
                    <span className="whitespace-nowrap">O ≈ 16,00 g/mól</span>
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-warm-800">
                    Skref 3: Margfaldaðu og leggðu saman
                  </p>
                  <div className="ml-4 font-mono text-warm-700 space-y-1">
                    <p>
                      H: 2 × 1,008 <span className="whitespace-nowrap">= 2,016 g/mól</span>
                    </p>
                    <p>
                      O: 1 × 16,00 <span className="whitespace-nowrap">= 16,00 g/mól</span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-teal-50 border-2 border-teal-300 p-4 rounded-lg text-center">
                <p className="text-sm text-teal-700 font-semibold">Heildarmólmassi:</p>
                {/* The sum of the two terms shown, to the fewest decimals among
                    them, as the CO₂ example below does. It said 18,015 — the
                    total with O at 15,999, not the 16,00 this screen uses. */}
                <p className="text-2xl font-bold text-teal-800">
                  2,016 + 16,00 = <span className="text-3xl">18,02 g/mól</span>
                </p>
              </div>

              <button type="button" onClick={() => setTeachStep(2)} className={TEACH_BUTTON}>
                Áfram
              </button>
            </div>
          )}

          {/* Step 2: Second example — CO₂ */}
          {teachStep === 2 && (
            <div className="bg-white rounded-xl shadow-lg p-6 space-y-4 animate-fade-in-up phone:p-4">
              <h2 ref={stepHeadingRef} className="text-xl font-bold text-warm-800">
                Dæmi: CO₂ (Koldíoxíð)
              </h2>
              <p className="text-warm-700">
                Nú geturðu reynt sjálf/ur. CO₂ hefur 1 kolefnisatóm og 2 súrefnisatóm.
              </p>

              <div className="bg-warm-50 p-4 rounded-lg space-y-3">
                <div>
                  <p className="font-semibold text-warm-800">Skref 1: Teldu atómin</p>
                  <p className="text-warm-600 ml-4">
                    <strong>1 C</strong> og <strong>2 O</strong>
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-warm-800">Skref 2: Atómmassi</p>
                  <p className="text-warm-600 ml-4">
                    <span className="whitespace-nowrap">C ≈ 12,01 g/mól</span> &bull;{' '}
                    <span className="whitespace-nowrap">O ≈ 16,00 g/mól</span>
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-warm-800">Skref 3: Reiknaðu</p>
                  <div className="ml-4 font-mono text-warm-700 space-y-1">
                    <p>
                      C: 1 × 12,01 <span className="whitespace-nowrap">= 12,01 g/mól</span>
                    </p>
                    <p>
                      O: 2 × 16,00 <span className="whitespace-nowrap">= 32,00 g/mól</span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-teal-50 border-2 border-teal-300 p-4 rounded-lg text-center">
                <p className="text-sm text-teal-700 font-semibold">Heildarmólmassi:</p>
                <p className="text-2xl font-bold text-teal-800">
                  12,01 + 32,00 = <span className="text-3xl">44,01 g/mól</span>
                </p>
              </div>

              <div className="bg-blue-50 p-3 rounded-lg text-sm text-blue-800">
                <strong>Aðferðin er alltaf sú sama:</strong> Telja → fletta upp → margfalda → leggja
                saman.
              </div>

              <button type="button" onClick={() => setPhase('practice')} className={TEACH_BUTTON}>
                Byrja
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==================== RESULT ====================
  if (done) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white p-4 phone:p-2">
        <ResultScreen
          title={title}
          correct={run.correctCount}
          total={TOTAL}
          onMenu={onBack}
          onAgain={() => {
            setProblems(selectProblems());
            clearItem();
            run.restart();
          }}
        />
      </div>
    );
  }

  // ==================== PRACTICE ====================
  // The answer is out: after a right answer, or a second wrong one.
  const known = run.isRight || run.showAnswer;
  const explanation = !answered
    ? ''
    : known
      ? `Mólmassi ${compound.nameGenitive} er ${formatDecimal(compound.molarMass, 3)} g/mól.`
      : molarMassSlip(compound, given ?? 0, tolerance);

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white p-4 phone:p-2">
      <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-lg phone-land:max-w-none'}`}>
        <SectionBar title={title} onBack={onBack} position={{ current: index + 1, total: TOTAL }} />

        <div ref={cardRef} className="rounded-2xl bg-white p-4 shadow-lg sm:p-6 phone:p-3">
          <PracticeFrame
            itemKey={String(index)}
            answered={answered}
            retries={retries}
            retryFocus={() => inputRef.current}
            prompt={
              <div className="space-y-3 phone:space-y-2">
                <p className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800 phone:py-2">
                  <strong>Aðferð:</strong> Telja atóm → fletta upp atómmassa → margfalda → leggja
                  saman
                </p>
                <div
                  id="molmassi-compound"
                  className="rounded-xl bg-warm-100 p-4 text-center sm:p-6 phone:p-3"
                >
                  <p className="mb-1 text-sm text-warm-600">Reiknaðu mólmassa:</p>
                  {/* On a phone on its side, and beside the answer on a laptop,
                      the card has half the width, where the longest formulas at
                      text-5xl split mid-formula. */}
                  <div
                    className={`${
                      !longFormula
                        ? formulaSizeClass(compound.formula)
                        : wide
                          ? 'text-4xl'
                          : `${formulaSizeClass(compound.formula)} phone-land:text-4xl`
                    } mb-2 font-bold text-warm-800 phone:mb-1`}
                  >
                    {compound.formula}
                  </div>
                  <p className="text-warm-700">{compound.name}</p>
                  {/* How close the answer must be. Grey: green and red are a verdict's. */}
                  <span className="mt-2 inline-block rounded-full border border-warm-300 bg-white px-2 py-0.5 text-xs font-medium text-warm-700 phone:mt-1">
                    {DIFFICULTY_WORD[compound.difficulty]} (±{formatDecimal(tolerance)} g/mól)
                  </span>
                </div>
              </div>
            }
            control={
              <AnswerField
                id="molmassi-l1-answer"
                unit="g/mól"
                value={input}
                onChange={(value) => {
                  setInput(value);
                  setAlert(null);
                }}
                onEnter={afterRetry.guard(check)}
                inputRef={inputRef}
                inputMode="decimal"
                placeholder="t.d. 18,02"
                readOnly={answered}
                alert={alert}
              >
                {showHint && (
                  <p
                    ref={hintRef}
                    role="note"
                    tabIndex={-1}
                    className="rounded-xl border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-900 outline-none phone:p-2.5"
                  >
                    {HINT}
                  </p>
                )}
                <div ref={tableButtonRef}>
                  <ToolButton onClick={() => setShowPeriodicTable(true)}>Lotukerfið</ToolButton>
                </div>
              </AnswerField>
            }
            verdict={
              answered ? (
                <div className="space-y-3 phone:space-y-2">
                  <FeedbackPanel
                    key={`${index}-${run.attempts}`}
                    feedback={{ isCorrect: run.isRight, explanation }}
                    config={{ showExplanation: true }}
                  />
                  {/* The worked sum states the molar mass, so it comes with it. */}
                  {known && <CalculationBreakdown compound={compound} />}
                </div>
              ) : null
            }
            actions={
              <PracticeActions
                run={run}
                onCheck={check}
                onRetry={() => {
                  afterRetry.mark();
                  run.retry();
                  setRetries((n) => n + 1);
                }}
                onNext={() => {
                  clearItem();
                  run.next();
                }}
                canCheck={input.trim() !== ''}
                secondary={showHint ? undefined : <HintButton onClick={() => setShowHint(true)} />}
              />
            }
          />
        </div>
      </div>

      {/* The table is the game's own tool: it opens over the page and closes
          back to the button that opened it. */}
      {showPeriodicTable && (
        <PeriodicTable
          onClose={() => {
            setShowPeriodicTable(false);
            tableButtonRef.current?.querySelector('button')?.focus();
          }}
          showApproximate={true}
          highlightElements={compound.elements.map((e) => e.symbol)}
        />
      )}
    </div>
  );
}

export default Level1;
