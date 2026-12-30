import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';

import {
  EntryAlert,
  ExtraMark,
  FeedbackPanel,
  HintButton,
  InfoBox,
  PhoneDisclosure,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  useRunWithExtras,
  VerdictDetail,
  type PracticeRun,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  DECIMAL_INPUT_PROPS,
  focusTarget,
  formatDecimal,
  formatScientific,
  parseStudentNumber,
  revealSpan,
  useScreenTop,
  isEnterPress,
} from '@shared/utils';

import { formatMolarity } from '../data/level2-puzzles';
import {
  isAnswerCorrect,
  LEVEL3_EXTRAS,
  LEVEL3_TAUGHT,
  type Level3Challenge,
} from '../data/level3-challenges';
import { answerText, matchSlip } from '../data/level3-slips';
import { Symbols } from './Symbols';

const TITLE = '3. Styrkur og pH í títrun';

const PAGE =
  'min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100 p-4 md:p-8 phone:px-3 phone:py-3';

const EMPTY = 'Sláðu svarið inn í reitinn áður en þú athugar.';
const UNREADABLE =
  'Þetta er ekki hægt að lesa sem tölu. Skrifaðu svarið með tölustöfum, t.d. 4,57.';

// These labels were this game's only `t()` call. The i18n wiring was stripped
// 2026-09-19 (Siggi's ruling) and the Icelandic here is the same string the
// lookup already fell back to.
const TYPE_LABEL: Record<Level3Challenge['type'], string> = {
  'find-concentration': 'Styrkur',
  'find-volume': 'Rúmmál',
  polyprotic: 'Fjölvirk sýra',
  'henderson-hasselbalch': 'Stuðpúði',
  combined: 'Hálfjafngildispunktur',
  'titration-curve': 'Títrunarferill',
};

/** Table D.1 of Brown, to two decimals: the constants the platform uses. */
const PKA_TABLE = [
  ['HF', '3,17'],
  ['HCOOH', '3,74'],
  ['CH₃COOH', '4,74'],
  ['H₂CO₃', '6,37 og 10,25'],
  ['H₃PO₄', '2,12; 7,21 og 12,38'],
  ['NH₄⁺', '9,26'],
] as const;

interface Level3Props {
  /** Called with the count as the result screen opens. The hint never changes it. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

/**
 * Part 3: nine calculations as one practice loop (`docs/game-ux-standard.md`). A
 * number is typed and checked with `Athuga`. A wrong first try is told which
 * mistake its number is, where it is one the problem knows
 * (`data/level3-slips.ts`), and otherwise how to set the problem up; neither
 * gives the answer. What was typed stays in the field for the second try, a
 * right second try counts, and a second wrong try prints the answer with the
 * worked steps. The level ends in the shared result.
 *
 * The count is over the taught problems. The two on fjölvirkar sýrur are
 * Ítarefni (Siggi's ruling, 2026-12-23): the result offers them, each carries
 * the mark at its heading, and they lead back to the same result uncounted.
 */
export function Level3({ onComplete, onBack }: Level3Props) {
  const parts = useRunWithExtras(LEVEL3_TAUGHT.length, LEVEL3_EXTRAS.length);
  const { showResult, correctCount, total } = parts;

  // The result opens at its top with its heading focused, and so do a new round
  // and the Ítarefni problems.
  useScreenTop(parts.screenKey, { anyWidth: true });

  // The result is recorded as its screen opens. It is the taught problems'
  // result, so coming back from the Ítarefni ones records nothing new.
  const taughtDone = showResult || parts.inExtras;
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (taughtDone) report.current(correctCount, total);
  }, [taughtDone, correctCount, total]);

  if (showResult) {
    return (
      <div className={PAGE}>
        <ResultScreen
          title={TITLE}
          correct={correctCount}
          total={total}
          onMenu={onBack}
          onAgain={parts.restart}
          onExtras={parts.extraCount > 0 ? parts.openExtras : undefined}
        />
      </div>
    );
  }

  return (
    <div className={PAGE}>
      <Level3Run
        key={parts.screenKey}
        run={parts.run}
        challenges={parts.inExtras ? LEVEL3_EXTRAS : LEVEL3_TAUGHT}
        onBack={onBack}
      />
    </div>
  );
}

interface Level3RunProps {
  /** The run on screen: over the taught problems, or over the Ítarefni ones. */
  run: PracticeRun;
  challenges: Level3Challenge[];
  onBack: () => void;
}

function Level3Run({ run, challenges, onBack }: Level3RunProps) {
  const challenge = challenges[run.index];
  const [entry, setEntry] = useKept('Level3Run.entry', '');
  // What the wrong answer was, where it is one of the problem's known mistakes.
  const [slip, setSlip] = useKept<string | null>('Level3Run.slip', null);
  // An entry that is not a number is asked again, and is not a try.
  const [unreadable, setUnreadable] = useKept('Level3Run.unreadable', false);
  const [retries, setRetries] = useKept('Level3Run.retries', 0);
  const [hintOpen, setHintOpen] = useKept('Level3Run.hintOpen', false);

  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const answerRowRef = useRef<HTMLDivElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);

  // The level's name takes focus as the level opens (the menu card that opened
  // it has gone).
  useLayoutEffect(() => {
    focusTarget(rootRef.current?.querySelector<HTMLElement>('h1'));
  }, []);

  // The level opens at the top of its page. On a small phone that can leave
  // Athuga a few pixels under the screen, so the first problem is then moved by
  // the least that shows it whole (after the screen has been put at its top).
  useEffect(() => {
    const prompt = rootRef.current?.querySelector('[data-item-start]') ?? null;
    revealSpan(checkRef.current, [prompt]);
  }, []);

  // The hint replaces its button: it takes focus, and a phone keeps the field
  // and Athuga on screen with it.
  const shownHint = useRef(hintOpen);
  useLayoutEffect(() => {
    if (shownHint.current === hintOpen) return;
    shownHint.current = hintOpen;
    if (!hintOpen) return;
    revealSpan(checkRef.current, [answerRowRef.current, hintRef.current], { anyWidth: true });
    focusTarget(hintRef.current);
  }, [hintOpen]);

  // The message about an entry that cannot be read opens between the field and
  // Athuga: a phone keeps both on screen, and focus stays in the field.
  useLayoutEffect(() => {
    if (unreadable) revealSpan(checkRef.current, [answerRowRef.current, alertRef.current]);
  }, [unreadable]);

  // The answer is out: right, or printed after a second wrong try.
  const final = run.answered && (run.isRight || run.showAnswer);

  const check = () => {
    if (run.answered || entry.trim() === '') return;
    const value = parseStudentNumber(entry);
    if (!Number.isFinite(value)) {
      setUnreadable(true);
      return;
    }
    setUnreadable(false);
    const right = isAnswerCorrect(challenge, value);
    setSlip(right ? null : (matchSlip(challenge, value)?.text ?? null));
    run.check(right);
  };
  // What was typed stays, so the student corrects it.
  const retry = () => {
    run.retry();
    setRetries((n) => n + 1);
  };
  const next = () => {
    // After the last problem the run is done and the level shows its result.
    if (run.isLast) {
      run.next();
      return;
    }
    setEntry('');
    setSlip(null);
    setUnreadable(false);
    setHintOpen(false);
    run.next();
  };

  // The panel prints `Rétt!` or `Rangt`; this is the reason under it. A first
  // wrong try gets the mistake its number is, or the way into the problem.
  const reason = run.isRight
    ? challenge.explanationIs
    : run.showAnswer
      ? `${slip ? `${slip} ` : ''}Rétt svar: ${answerText(challenge)}.`
      : (slip ?? challenge.hintIs);

  const given = challenge.givenData;

  return (
    <div ref={rootRef} className="mx-auto max-w-5xl">
      <SectionBar
        title={TITLE}
        onBack={onBack}
        position={{ current: run.index + 1, total: run.total }}
      />

      <div className="mb-4 rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:mb-3 phone:p-3">
        <PracticeFrame
          itemKey={String(run.index)}
          answered={run.answered}
          retries={retries}
          retryFocus={() => inputRef.current}
          prompt={
            <>
              <p className="text-sm font-bold uppercase tracking-wide text-warm-600">
                {TYPE_LABEL[challenge.type]}
              </p>
              <h2 className="mb-2 text-lg font-bold text-warm-800 phone:mb-1 phone:text-base">
                {challenge.titleIs}
                {challenge.extra && <ExtraMark afterWords className="ml-2 align-middle" />}
              </h2>
              <p className="mb-3 text-lg text-warm-900 phone:mb-2 phone:text-base phone:leading-snug">
                <Symbols text={challenge.descriptionIs} />
              </p>

              <div
                data-given
                className="rounded-lg border border-warm-200 bg-warm-50 p-3 phone:px-3 phone:py-2"
              >
                <h3 className="mb-1 font-bold text-warm-700">Gefið:</h3>
                {/* Two columns on a phone where a label fits its column whole
                    (from about 375 px); one column below that. */}
                <div className="grid grid-cols-1 gap-x-3 gap-y-1 text-sm sm:grid-cols-2 phone:grid-cols-[repeat(auto-fill,minmax(9rem,1fr))]">
                  {given.analyteVolume && (
                    <Given label="Rúmmál sýnis:">{formatDecimal(given.analyteVolume, 1)} mL</Given>
                  )}
                  {given.analyteMolarity && (
                    <Given label="Styrkur sýnis:">{formatMolarity(given.analyteMolarity)} M</Given>
                  )}
                  {given.titrantMolarity && (
                    <Given label="Styrkur títrants:">
                      {formatMolarity(given.titrantMolarity)} M
                    </Given>
                  )}
                  {given.titrantAdded && (
                    <Given label="Títranti bætt við:">
                      {formatDecimal(given.titrantAdded, 1)} mL
                    </Given>
                  )}
                  {given.equivalenceVolume && (
                    <Given label="Jafngildisrúmmál:">
                      {formatDecimal(given.equivalenceVolume, 1)} mL
                    </Given>
                  )}
                  {given.pKa && <Given label="pKₐ:">{formatDecimal(given.pKa, 2)}</Given>}
                  {given.Ka && <Given label="Kₐ:">{formatScientific(given.Ka, 2)}</Given>}
                  {given.pH && <Given label="pH:">{formatDecimal(given.pH, 2)}</Given>}
                </div>
                {given.formula && (
                  <div className="mt-2 border-t border-warm-200 pt-2 text-sm">
                    <span className="font-semibold text-warm-700">Jafna:</span>{' '}
                    <span className="font-mono text-warm-900">{given.formula}</span>
                  </div>
                )}
              </div>
            </>
          }
          control={
            <>
              <label
                htmlFor="ph-titration-l3-answer"
                className="mb-1 block text-sm font-semibold text-warm-700"
              >
                Svar{challenge.unit ? ` (${challenge.unit})` : ''}:
              </label>
              <div ref={answerRowRef} className="flex items-center gap-2">
                <input
                  id="ph-titration-l3-answer"
                  ref={inputRef}
                  {...DECIMAL_INPUT_PROPS}
                  value={entry}
                  onChange={(e) => {
                    setEntry(e.target.value);
                    setUnreadable(false);
                  }}
                  onKeyDown={(e) => {
                    if (isEnterPress(e) && !run.answered) checkRef.current?.click();
                  }}
                  enterKeyHint="done"
                  disabled={run.answered}
                  aria-invalid={unreadable ? true : undefined}
                  className="min-w-0 flex-1 rounded-lg border-2 border-warm-300 px-4 py-3 font-mono text-lg text-warm-900 outline-none focus:border-kvenno-orange disabled:bg-warm-50 phone:px-3 phone:py-2"
                />
                {challenge.unit && (
                  <span className="font-semibold text-warm-700">{challenge.unit}</span>
                )}
              </div>
              <p className="mt-1 text-xs text-warm-600">
                Skekkjumörk:{' '}
                {challenge.absoluteTolerance !== undefined
                  ? `±${formatDecimal(challenge.absoluteTolerance, 2)}`
                  : `±${formatDecimal(challenge.tolerance * 100, 0)} %`}
              </p>
              {unreadable && !run.answered && (
                <div className="mt-3 phone:mt-2">
                  <EntryAlert
                    alertRef={alertRef}
                    reason="olaesilegt"
                    empty={EMPTY}
                    unreadable={UNREADABLE}
                  />
                </div>
              )}
            </>
          }
          verdict={
            run.answered ? (
              <div className="space-y-2">
                <FeedbackPanel
                  key={`${run.index}-${run.attempts}`}
                  feedback={{ isCorrect: run.isRight, explanation: reason }}
                  explanationView={<Symbols text={reason} />}
                  config={{ showExplanation: true }}
                />
                {run.showAnswer && (
                  <VerdictDetail>
                    <Symbols text={challenge.explanationIs} />
                  </VerdictDetail>
                )}
                {final && (
                  // The worked steps: open under a printed answer, and one tap
                  // away under a right one, which the student worked out.
                  <details
                    open={run.showAnswer}
                    className="rounded-lg border border-warm-200 bg-white p-3 text-sm phone:p-2.5"
                  >
                    <summary className="cursor-pointer font-bold text-warm-700 pointer-coarse:py-2">
                      Útreikningur
                    </summary>
                    <ol className="mt-2 list-inside list-decimal space-y-1 font-mono text-warm-800">
                      {challenge.solutionStepsIs.map((step) => (
                        <li key={step}>
                          <Symbols text={step} />
                        </li>
                      ))}
                    </ol>
                  </details>
                )}
              </div>
            ) : null
          }
          actions={
            <>
              {hintOpen && !run.answered && (
                <div
                  ref={hintRef}
                  data-hints
                  tabIndex={-1}
                  className="mb-3 animate-fade-in rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-900 outline-none phone:mb-2 phone:p-2.5"
                >
                  <p className="font-bold">Vísbending</p>
                  <p>
                    <Symbols text={challenge.hintIs} />
                  </p>
                </div>
              )}
              <PracticeActions
                run={run}
                onCheck={check}
                onRetry={retry}
                onNext={next}
                canCheck={entry.trim() !== ''}
                checkRef={checkRef}
                secondary={hintOpen ? undefined : <HintButton onClick={() => setHintOpen(true)} />}
              />
            </>
          }
        />
      </div>

      {/* Reference tables: a disclosure on a phone, closed at first (design
          P9), always open from sm up. The button carries the heading, so the
          heading itself is kept for screen readers only there. */}
      <PhoneDisclosure
        summary="Uppflettitöflur"
        className="rounded-xl bg-white p-4 shadow-lg phone:p-3"
        buttonClassName="text-warm-700"
      >
        <h2 className="mb-3 font-bold text-warm-700 phone:sr-only">Uppflettitöflur</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <InfoBox heading="pKₐ-gildi nokkurra sýra" level={3}>
            <table className="w-full">
              <thead>
                <tr className="text-left">
                  <th>Sýra</th>
                  <th>pKₐ</th>
                </tr>
              </thead>
              <tbody className="text-warm-800">
                {PKA_TABLE.map(([acid, pKa]) => (
                  <tr key={acid}>
                    <td>{acid}</td>
                    <td>{pKa}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs">
              Fjölvirk sýra hefur eitt pKₐ-gildi fyrir hvert H⁺ sem hún getur gefið frá sér.
            </p>
          </InfoBox>

          <InfoBox heading="Helstu jöfnur" level={3}>
            <div className="space-y-2">
              <div>
                <span className="font-semibold">Í jafngildispunktinum, ef hvarfið gengur 1:1:</span>
                <div className="font-mono text-warm-800">C₁V₁ = C₂V₂</div>
                <div className="text-xs">
                  C er styrkur og V rúmmál, 1 er sýran og 2 er basinn. Ef hlutfallið er annað þarf
                  að reikna með mólfjölda.
                </div>
              </div>
              <div>
                <span className="font-semibold">Henderson-Hasselbalch, fyrir stuðpúða:</span>
                <div className="font-mono text-warm-800">pH = pKₐ + log([A⁻]/[HA])</div>
                <div className="text-xs">HA er veika sýran og A⁻ samoka basi hennar.</div>
              </div>
              <div>
                <span className="font-semibold">Við hálfjafngildispunkt:</span>
                <div className="font-mono text-warm-800">[HA] = [A⁻], svo pH = pKₐ</div>
              </div>
            </div>
          </InfoBox>
        </div>
      </PhoneDisclosure>
    </div>
  );
}

function Given({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <span className="font-semibold">{label}</span> {children}
    </div>
  );
}
