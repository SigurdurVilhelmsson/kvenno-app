import { useEffect, useRef, type ReactNode, type Ref } from 'react';

import {
  FeedbackPanel,
  HintButton,
  InfoBox,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { useKept } from '@shared/hooks';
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

import { COMPOUNDS, type Compound } from '../data/compounds';
import { molarMassSlip } from '../utils/slips';
import { AnswerField, ToolButton } from './AnswerField';
import { CalculationBreakdown } from './CalculationBreakdown';
import { PeriodicTable } from './PeriodicTable';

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

/** Shown when an answer cannot be read as a number. The example is no compound's molar mass. */
export const UNREADABLE_ANSWER = 'Þetta er ekki hægt að lesa sem tölu. Skrifaðu tölu, t.d. 12,5.';
/** A molar mass of nothing or less is no answer to check: it is asked for again. */
export const NOT_POSITIVE = 'Mólmassi er alltaf stærri en núll.';

/** The hint: masses to reckon with, for a student without the table open. */
export const HINT =
  'Námundaðir atómmassar: H 1, C 12, N 14, O 16, Na 23, S 32, Cl 35,5, K 39 og Ca 40. Hinir standa í lotukerfinu.';

/** What the dot in a hydrate's formula is, for a student meeting one for the first time. */
export const HYDRATE_NOTE = 'Punkturinn merkir að vatnssameindir (kristalvatn) fylgja saltinu.';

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
  'w-full rounded-xl bg-kvenno-orange-600 px-3 py-3 font-bold text-white transition-colors hover:bg-kvenno-orange-700';

interface TeachAtom {
  symbol: string;
  count: number;
  mass: string;
  product: string;
}

/** One worked molar mass on a teaching page. Both examples lay the same three steps out alike. */
function TeachExample({
  headingRef,
  name,
  formula,
  intro,
  atoms,
  total,
  children,
}: {
  headingRef: Ref<HTMLHeadingElement>;
  name: string;
  formula: string;
  intro: string;
  atoms: TeachAtom[];
  total: string;
  children: ReactNode;
}) {
  return (
    <div className="bg-white rounded-xl shadow-lg p-6 space-y-4 animate-fade-in-up phone:p-4">
      <h2 ref={headingRef} className="text-xl font-bold text-warm-800">
        Dæmi: {name}, {formula}
      </h2>
      <p className="text-warm-700">{intro}</p>
      <InfoBox>
        <ol className="space-y-3 text-base">
          <li>
            <p className="font-semibold text-warm-800">Skref 1: Teldu atómin</p>
            <p className="ml-4">
              {atoms.map((atom, i) => (
                <span key={atom.symbol}>
                  {i > 0 && ' og '}
                  <strong>
                    {atom.count} {atom.symbol}
                  </strong>
                </span>
              ))}
            </p>
          </li>
          <li>
            <p className="font-semibold text-warm-800">Skref 2: Flettu upp atómmassa</p>
            {atoms.map((atom) => (
              <p key={atom.symbol} className="ml-4 font-mono">
                {atom.symbol}: {atom.mass} g/mól
              </p>
            ))}
          </li>
          <li>
            <p className="font-semibold text-warm-800">Skref 3: Margfaldaðu og leggðu saman</p>
            {atoms.map((atom) => (
              <p key={atom.symbol} className="ml-4 font-mono">
                {atom.symbol}: {atom.count} × {atom.mass}{' '}
                <span className="whitespace-nowrap">= {atom.product} g/mól</span>
              </p>
            ))}
          </li>
        </ol>
        <p className="mt-3 border-t border-warm-300 pt-3 text-base font-semibold text-warm-800">
          Mólmassi {formula}: {atoms.map((atom) => atom.product).join(' + ')}{' '}
          <span className="whitespace-nowrap">= {total} g/mól</span>
        </p>
      </InfoBox>
      {children}
    </div>
  );
}

/**
 * Part 1: three teaching pages, then ten molar masses
 * (`docs/game-ux-standard.md`, the practice loop).
 *
 * A wrong first try is told the mistake its number makes (`molarMassSlip`):
 * the crystal water left out, a bracket's number skipped, one atom too many.
 * It never gives the molar mass, and the worked sum waits until the answer is
 * out: after a right answer, or a second wrong one. An entry that is no number
 * is asked for again and is not a try.
 */
export function Level1({ title, onBack, onComplete }: Level1Props) {
  const [phase, setPhase] = useKept<'teach' | 'practice'>('Level1.phase', 'teach');
  useEscapeKey(onBack, phase === 'teach');
  const [teachStep, setTeachStep] = useKept('Level1.teachStep', 0);

  const [problems, setProblems] = useKept<Compound[]>('Level1.problems', selectProblems);
  const run = usePracticeRun(TOTAL, {
    question: (i) => `Reiknaðu mólmassa: ${problems[i].formula}`,
  });
  const { index, answered, done } = run;
  const compound = problems[index];
  const tolerance = getTolerance(compound.difficulty);
  const longFormula = [...compound.formula].length >= 10;

  const [input, setInput] = useKept('Level1.input', '');
  // The number the verdict on screen is about.
  const [given, setGiven] = useKept<number | null>('Level1.given', null);
  const [alert, setAlert] = useKept<string | null>('Level1.alert', null);
  const [showHint, setShowHint] = useKept('Level1.showHint', false);
  const [showPeriodicTable, setShowPeriodicTable] = useKept('Level1.showPeriodicTable', false);
  const [retries, setRetries] = useKept('Level1.retries', 0);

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
                <strong>Mólmassi</strong> er massi eins móls af efni, mældur í g/mól. Hann segir
                okkur hversu þungar 6,022 × 10²³ eindir (atóm eða sameindir) eru.
              </p>
              <InfoBox kind="remember">
                <p className="text-base">
                  Mólmassi efnis er atómmassar allra atómanna í formúlunni, lagðir saman.
                </p>
              </InfoBox>
              <p className="text-warm-700">
                Atómmassarnir standa í lotukerfinu. Atómmassi kolefnis er til dæmis 12,01: eitt atóm
                vegur 12,01 amu (atómmassaeiningar) og eitt mól af kolefnisatómum vegur 12,01 g.
              </p>
              <button type="button" onClick={() => setTeachStep(1)} className={TEACH_BUTTON}>
                Áfram
              </button>
            </div>
          )}

          {/* Step 1: Walkthrough with H₂O */}
          {teachStep === 1 && (
            <TeachExample
              headingRef={stepHeadingRef}
              name="vatn"
              formula="H₂O"
              intro="Reiknum mólmassa vatns skref fyrir skref."
              atoms={[
                { symbol: 'H', count: 2, mass: '1,008', product: '2,016' },
                { symbol: 'O', count: 1, mass: '16,00', product: '16,00' },
              ]}
              // The sum of the two terms shown, to the fewest decimals among them, as the CO₂
              // example does. It said 18,015: the total with O at 15,999, not the 16,00 shown.
              total="18,02"
            >
              <button type="button" onClick={() => setTeachStep(2)} className={TEACH_BUTTON}>
                Áfram
              </button>
            </TeachExample>
          )}

          {/* Step 2: Second example, CO₂ */}
          {teachStep === 2 && (
            <TeachExample
              headingRef={stepHeadingRef}
              name="koldíoxíð"
              formula="CO₂"
              intro="Eins með koldíoxíð, en hér eru O-atómin tvö."
              atoms={[
                { symbol: 'C', count: 1, mass: '12,01', product: '12,01' },
                { symbol: 'O', count: 2, mass: '16,00', product: '32,00' },
              ]}
              total="44,01"
            >
              <p className="text-warm-700">
                Nú reiknar þú mólmassa tíu efna. Lotukerfið opnast með hnappi undir svarinu.
              </p>
              <button type="button" onClick={() => setPhase('practice')} className={TEACH_BUTTON}>
                Byrja
              </button>
            </TeachExample>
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
            if (run.restart().fresh) setProblems(selectProblems());
            clearItem();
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
                <p className="rounded-xl border border-warm-200 bg-warm-50 p-3 text-sm text-warm-700 phone:py-2">
                  <strong>Aðferð:</strong> Teldu atómin, flettu upp atómmassa, margfaldaðu og leggðu
                  saman.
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
                  {compound.formula.includes('·') && (
                    <p className="mt-1 text-xs text-warm-600">{HYDRATE_NOTE}</p>
                  )}
                </div>
              </div>
            }
            control={
              <AnswerField
                id="molmassi-l1-answer"
                unit="g/mól"
                tolerance={`±${formatDecimal(tolerance)} g/mól`}
                value={input}
                onChange={(value) => {
                  setInput(value);
                  setAlert(null);
                }}
                onEnter={afterRetry.guard(check)}
                inputRef={inputRef}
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
          highlightLabel={compound.formula}
        />
      )}
    </div>
  );
}

export default Level1;
