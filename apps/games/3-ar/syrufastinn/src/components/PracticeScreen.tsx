/**
 * Part 2 — the method, in steps, with the check built into the sequence.
 *
 * Three steps per problem, in the order the method is actually run: compute x,
 * **check the assumption**, then report pH. The check is a step of its own
 * rather than a footnote, because in part 3 it is the step that decides whether
 * the answer is right.
 *
 * Every problem here is inside the 5 % rule (`PRACTICE_PROBLEMS` guarantees it,
 * and a test pins it), so the check always passes. That is deliberate: the
 * phase teaches the method, and meeting the exception while still learning the
 * method teaches neither. Part 3 breaks it.
 *
 * **One item, its steps opening under each other** (`docs/game-ux-standard.md`):
 *
 * - x must stand before the check opens, since the check is made on it. So a
 *   wrong x has "Reyna aftur" and no way on, and a second wrong one prints x.
 * - The check has no answer to give here: it shows the share that came apart
 *   on the bar, under the 5 % line, and the pH step opens with it.
 * - pH is the item's last step and takes the practice loop's row: a wrong
 *   first try has "Reyna aftur" and "Næsta", a second wrong one prints pH.
 * - The item counts when both numbers were right before either was printed.
 *
 * Only the step just checked shows a verdict panel; x's outcome stays on
 * screen as a plain line once pH has been tried. A first wrong verdict names
 * the slip when the number typed is one (`engine/slips.ts`) and the method
 * otherwise, never the answer. Hints cost nothing.
 */

import { useLayoutEffect, useRef } from 'react';

import {
  ActionButton,
  EntryAlert,
  HintButton,
  PracticeActions,
  ResultScreen,
  SectionBar,
  Unbroken,
  useRetryFocus,
  usePracticeRun,
  Verdict,
  VerdictDetail,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  formatDecimal,
  DECIMAL_INPUT_PROPS,
  focusTarget,
  formatScientific,
  parseStudentNumber,
  revealSpan,
  useArmedAfter,
  useArmedSince,
  useColumns,
  useCommitReveal,
  useItemTop,
  useScreenTop,
  type InvalidReason,
  isEnterPress,
} from '@shared/utils';

import { PRACTICE_PROBLEMS } from '../data/problems';
import { PH_TOLERANCE, isRelativelyClose, isAbsolutelyClose } from '../engine/grade';
import { solveWeakAcid } from '../engine/ka';
import {
  PH_METHOD,
  PH_SLIP_TEXT,
  X_METHOD,
  X_SLIP_TEXT,
  phSlip,
  xSlip,
  type PHSlip,
  type XSlip,
} from '../engine/slips';
import { KlofnunBar, formatPercent } from './KlofnunBar';
import { ScientificKeys } from './ScientificKeys';

const fmt = formatDecimal;
/** Ka at its source's two figures, x at three, the figures the x step is graded to (decision 108). */
const kaText = (n: number) => formatScientific(n, 2);
const xText = (n: number) => formatScientific(n, 3);

const X_EMPTY = 'Sláðu x inn í reitinn, t.d. 2,5e-4 fyrir 2,5 × 10⁻⁴.';
const X_UNREADABLE =
  'Þetta er ekki hægt að lesa sem tölu. Skrifaðu x með e fyrir tíuveldið, t.d. 2,5e-4 fyrir 2,5 × 10⁻⁴.';
const PH_EMPTY = 'Sláðu pH inn í reitinn, t.d. 3,45.';
const PH_UNREADABLE =
  'Þetta er ekki hægt að lesa sem tölu. Skrifaðu pH með tveimur aukastöfum, t.d. 3,45.';

/** The standard's sentence for a hint that leaves only arithmetic. */
const HINT_COST = 'Vísbendingin sýndi útreikninginn, svo svarið telst ekki með.';

const FIELD =
  'w-36 rounded-lg border border-warm-300 p-3 font-mono text-warm-800 disabled:bg-warm-50 sm:w-44 max-sm:w-auto max-sm:min-w-0 max-sm:flex-[0_1_6.5rem] max-sm:px-2';

interface PracticeScreenProps {
  /** Called with the count as the result screen opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

export function PracticeScreen({ onComplete, onBack }: PracticeScreenProps) {
  const [result, setResult] = useKept<number | null>('PracticeScreen.result', null);
  const [round, setRound] = useKept('PracticeScreen.round', 0);
  const total = PRACTICE_PROBLEMS.length;

  // The result opens at its top with its heading focused, and so does a new round.
  useScreenTop(result !== null ? 'done' : `play-${round}`, { anyWidth: true });

  if (result !== null) {
    return (
      <ResultScreen
        title="2. pH veikrar sýru"
        correct={result}
        total={total}
        onMenu={onBack}
        onAgain={() => {
          setResult(null);
          setRound((n) => n + 1);
        }}
      />
    );
  }

  return (
    <PracticeRun
      key={round}
      onBack={onBack}
      onDone={(correct) => {
        setResult(correct);
        onComplete(correct, total);
      }}
    />
  );
}

/** Where x stands: being typed, checked and wrong with a try left, right, or printed by the game. */
type XState = 'open' | 'wrong' | 'right' | 'printed';

function PracticeRun({
  onBack,
  onDone,
}: {
  onBack: () => void;
  onDone: (correct: number) => void;
}) {
  // The run is the pH step's: it is each item's last, and it moves the run on.
  const run = usePracticeRun(PRACTICE_PROBLEMS.length);
  const [xEntry, setXEntry] = useKept('PracticeRun.xEntry', '');
  const [xState, setXState] = useKept<XState>('PracticeRun.xState', 'open');
  const [xTries, setXTries] = useKept('PracticeRun.xTries', 0);
  const [xWrong, setXWrong] = useKept<XSlip | null>('PracticeRun.xWrong', null);
  const [phEntry, setPhEntry] = useKept('PracticeRun.phEntry', '');
  const [phWrong, setPhWrong] = useKept<PHSlip | null>('PracticeRun.phWrong', null);
  // An empty or unreadable check is not a try.
  const [invalid, setInvalid] = useKept<InvalidReason | null>('PracticeRun.invalid', null);
  const [hintsOpen, setHintsOpen] = useKept('PracticeRun.hintsOpen', 0);
  // Whether a hint has set this item's numbers into a formula, which leaves only arithmetic: a
  // right answer after it is right and is not counted (`docs/game-ux-standard.md`).
  const [substituted, setSubstituted] = useKept('PracticeRun.substituted', false);
  // Counts every check, so a repeat check that fails the same way still brings
  // its message into view.
  const [commits, setCommits] = useKept('PracticeRun.commits', 0);
  const [retries, setRetries] = useKept('PracticeRun.retries', 0);

  const xInputRef = useRef<HTMLInputElement>(null);
  const phInputRef = useRef<HTMLInputElement>(null);
  const problemRef = useRef<HTMLDivElement>(null);
  const xRowRef = useRef<HTMLDivElement>(null);
  const xVerdictRef = useRef<HTMLDivElement>(null);
  const xRetryRef = useRef<HTMLDivElement>(null);
  const checkBlockRef = useRef<HTMLDivElement>(null);
  const phRowRef = useRef<HTMLDivElement>(null);
  const phVerdictRef = useRef<HTMLDivElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const liveRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const hintListRef = useRef<HTMLUListElement>(null);
  // One column, or the problem and what has been worked out beside the step.
  const { beside } = useColumns();

  const problem = PRACTICE_PROBLEMS[run.index];
  const s = solveWeakAcid(problem.acid.ka, problem.concentration);
  const xStands = xState === 'right' || xState === 'printed';
  const step: 'x' | 'ph' = xStands ? 'ph' : 'x';

  // Næsta: the new problem from its start, focused.
  const itemRef = useItemTop<HTMLDivElement>(run.index);
  // What stands above a step in one column, most context first. Beside the
  // step, the problem is not above it.
  const above = (): (Element | null)[] => (beside ? [] : [problemRef.current]);
  useCommitReveal(commits, () => {
    if (invalid) {
      // Nothing to grade: the message under the field, and focus stays in it.
      const row = step === 'x' ? xRowRef.current : phRowRef.current;
      return {
        bottom: checkRef.current,
        tops: [row, alertRef.current],
        focus: null,
        desktop: liveRef.current,
      };
    }
    if (xState === 'wrong') {
      return {
        bottom: xRetryRef.current,
        tops: [...above(), xRowRef.current, xVerdictRef.current],
        focus: xVerdictRef.current,
        desktop: liveRef.current,
      };
    }
    if (!run.answered) {
      // x is right, or printed: the problem, the verdict, the check on x and
      // the pH step where they fit one screen, and otherwise from the verdict
      // down, since a printed x is read before anything is typed under it.
      return {
        bottom: checkRef.current,
        tops: [...above(), xVerdictRef.current],
        focus: xVerdictRef.current,
        desktop: liveRef.current,
      };
    }
    return {
      bottom: nextRef.current,
      tops: [...above(), phRowRef.current, phVerdictRef.current],
      focus: phVerdictRef.current,
      desktop: liveRef.current,
    };
  });
  useRetryFocus(retries, () =>
    step === 'x'
      ? { bottom: checkRef.current, tops: [xRowRef.current], focus: xInputRef.current }
      : { bottom: checkRef.current, tops: [phRowRef.current], focus: phInputRef.current }
  );
  // A double tap on x's Athuga must not press the "Reyna aftur" it brings in
  // under the finger, nor one on "Reyna aftur" the Athuga that comes back in
  // its place: what was typed is kept, so it would spend the second try.
  const armed = useArmedAfter(400, `${run.index}:${xState}:${xTries}`);
  const afterRetry = useArmedSince(400);

  // Opening a hint: the answer row through the new hint and Athuga, at any
  // width, since three hints push Athuga under a laptop screen.
  const shownHints = useRef(hintsOpen);
  useLayoutEffect(() => {
    if (shownHints.current === hintsOpen) return;
    shownHints.current = hintsOpen;
    if (hintsOpen === 0) return;
    const hint = hintListRef.current?.lastElementChild ?? null;
    revealSpan(checkRef.current, [step === 'x' ? xRowRef.current : phRowRef.current, hint], {
      anyWidth: true,
    });
    focusTarget(hint as HTMLElement | null);
  }, [hintsOpen, step]);

  const HINTS: Record<'x' | 'ph', string[]> = {
    x: [
      'Forsendan er að x sé hverfandi miðað við C. Þá er C − x nánast C og Ka ≈ x² / C.',
      'Umraðað: x = √(Ka · C).',
      `Hér: x = {√(${kaText(problem.acid.ka)} · ${fmt(problem.concentration, 3)})}.`,
    ],
    ph: [
      'x er styrkur vetnisjóna, [H⁺].',
      'pH = −log[H⁺].',
      `Hér: pH = {−log(${xText(s.hApprox)})}.`,
    ],
  };

  const checkX = () => {
    if (xStands || xState === 'wrong') return;
    const value = parseStudentNumber(xEntry);
    setCommits((n) => n + 1);
    if (!Number.isFinite(value) || value <= 0) {
      setInvalid(
        xEntry.trim() === '' ? 'tomt' : Number.isFinite(value) ? 'ekki-jakvaett' : 'olaesilegt'
      );
      return;
    }
    setInvalid(null);
    setXTries((n) => n + 1);
    if (isRelativelyClose(value, s.hApprox, 0.02)) {
      setXState('right');
      setXWrong(null);
      setHintsOpen(0);
      return;
    }
    setXWrong(xSlip(value, problem.acid.ka, problem.concentration, s.hApprox));
    // A second wrong try prints x, and the next step opens on it.
    if (xTries >= 1) {
      setXState('printed');
      setHintsOpen(0);
    } else setXState('wrong');
  };

  // What was typed stays, so the student corrects it.
  const retryX = () => {
    afterRetry.mark();
    setXState('open');
    setRetries((n) => n + 1);
  };

  const checkPH = () => {
    if (run.answered) return;
    const value = parseStudentNumber(phEntry);
    setCommits((n) => n + 1);
    if (!Number.isFinite(value)) {
      setInvalid(phEntry.trim() === '' ? 'tomt' : 'olaesilegt');
      return;
    }
    setInvalid(null);
    const right = isAbsolutelyClose(value, problem.answer, PH_TOLERANCE);
    setPhWrong(right ? null : phSlip(value, s.hApprox));
    run.check(right, xState === 'printed' || substituted);
  };

  const retryPH = () => {
    run.retry();
    setRetries((n) => n + 1);
  };

  const next = () => {
    if (run.isLast) {
      onDone(run.correctCount);
      return;
    }
    run.next();
    setXEntry('');
    setXState('open');
    setXTries(0);
    setXWrong(null);
    setPhEntry('');
    setPhWrong(null);
    setInvalid(null);
    setHintsOpen(0);
    setSubstituted(false);
  };

  // The last hint of each step sets the numbers in, so its button says what that costs.
  const lastHint = hintsOpen + 1 >= HINTS[step].length;
  const openHint = () => {
    setHintsOpen((n) => n + 1);
    if (lastHint) setSubstituted(true);
  };
  const hintButton =
    hintsOpen < HINTS[step].length ? (
      <HintButton onClick={openHint} costs={lastHint && !substituted ? 'arithmetic' : undefined} />
    ) : undefined;

  const hints = hintsOpen > 0 && (
    <div className="mb-4 rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-900 phone:mb-3 phone:p-2.5">
      <p className="font-bold">{hintsOpen === 1 ? 'Vísbending' : 'Vísbendingar'}</p>
      <ul ref={hintListRef} className="mt-1 space-y-1">
        {HINTS[step].slice(0, hintsOpen).map((h) => (
          <li key={h} tabIndex={-1} className="fade-in outline-none">
            <Unbroken text={h} />
          </li>
        ))}
      </ul>
    </div>
  );

  const xWorked = (
    <>
      <h3 className="font-bold">Útreikningur</h3>
      <p className="font-mono">
        x = √(Ka · C) ={' '}
        <span className="whitespace-nowrap">
          √({kaText(problem.acid.ka)} · {fmt(problem.concentration, 3)})
        </span>{' '}
        = <span className="whitespace-nowrap">{xText(s.hApprox)} M</span>
      </p>
    </>
  );

  const problemCard = (
    <div
      ref={problemRef}
      data-item-start
      tabIndex={-1}
      className="mb-4 rounded-lg bg-warm-50 p-4 outline-none phone:mb-3 phone:p-3"
    >
      <p className="text-warm-800">
        <strong>{fmt(problem.concentration, 3)} M</strong> lausn af{' '}
        <strong>{problem.acid.nameDative}</strong> ({problem.acid.formula}), Ka ={' '}
        <span className="whitespace-nowrap">{kaText(problem.acid.ka)}</span>.
      </p>
      <p className="mt-1 text-sm text-warm-600">{problem.acid.context}</p>
    </div>
  );

  // Step 2, once x stands: the share that came apart, on the bar.
  const checkBlock = xStands && (
    <div ref={checkBlockRef} className="mb-4 phone:mb-3">
      <p className="mb-2 font-semibold text-warm-700">Skref 2 af 3: hélt forsendan?</p>
      <p className="mb-3 text-sm text-warm-700 phone:mb-2">
        Klofnunarhlutfallið er x / C ={' '}
        {/* The division written out with x in it: the student's own check, done
            the book's way (decision 105 (a)), and x within sight of the pH field
            under it when a phone's keyboard is up. The bar keeps the exact
            root's α. */}
        <span className="whitespace-nowrap">{xText(s.hApprox)}</span> /{' '}
        <span className="whitespace-nowrap">{fmt(problem.concentration, 3)}</span> ={' '}
        <span className="whitespace-nowrap">
          {formatPercent((s.hApprox / problem.concentration) * 100)} %
        </span>
        . Það er undir 5 %, svo x er hverfandi miðað við C. Forsendan hélt og nálgunina má nota.
      </p>
      <KlofnunBar percent={problem.percentDissociated} valid={problem.approximationValid} />
    </div>
  );

  const xStep = !xStands && (
    <div>
      <p className="mb-3 font-semibold text-warm-700 phone:mb-2">
        Skref 1 af 3: reiknaðu x = [H⁺] með nálguninni
      </p>
      {/* On a portrait phone the field and the two keys share one row, and the
          unit takes the line under them. */}
      <div
        ref={xRowRef}
        className="mb-4 flex flex-wrap items-center gap-2 max-sm:gap-1.5 phone:mb-3"
      >
        <label htmlFor="answer-x" className="sr-only">
          x, styrkur vetnisjóna
        </label>
        <input
          id="answer-x"
          ref={xInputRef}
          {...DECIMAL_INPUT_PROPS}
          value={xEntry}
          onChange={(e) => setXEntry(e.target.value)}
          onKeyDown={(e) => {
            if (isEnterPress(e) && xState === 'open') afterRetry.guard(checkX)();
          }}
          enterKeyHint="done"
          disabled={xState !== 'open'}
          placeholder="t.d. 2,5e-4"
          className={FIELD}
        />
        {xState === 'open' && (
          <ScientificKeys inputRef={xInputRef} value={xEntry} onChange={setXEntry} />
        )}
        <span className="text-sm text-warm-600 max-sm:order-last max-sm:basis-full">
          M, þar sem 2,5e-4 er 2,5 × 10⁻⁴
        </span>
      </div>
      <div ref={liveRef}>
        {xState === 'open' && invalid && (
          <EntryAlert
            alertRef={alertRef}
            reason={invalid}
            empty={X_EMPTY}
            unreadable={X_UNREADABLE}
          />
        )}
        {xState === 'wrong' && (
          <Verdict
            groupRef={xVerdictRef}
            right={false}
            reason={xWrong ? X_SLIP_TEXT[xWrong] : X_METHOD}
            className="mb-4 phone:mb-3"
          />
        )}
        {xState === 'open' && hints}
        {/* x must stand before the check on it opens: no way on from a wrong one. */}
        <div ref={xRetryRef} className="flex gap-3 phone:gap-2">
          {xState === 'open' ? (
            <>
              <ActionButton key="check-x" buttonRef={checkRef} onClick={afterRetry.guard(checkX)}>
                Athuga
              </ActionButton>
              {hintButton}
            </>
          ) : (
            <ActionButton key="retry-x" kind="help" onClick={armed(retryX)}>
              Reyna aftur
            </ActionButton>
          )}
        </div>
      </div>
    </div>
  );

  // x's outcome: its verdict until pH has been tried, then a plain line, so the
  // screen never carries two verdict panels.
  const xOutcome =
    xStands &&
    (run.answered ? (
      <div className="mb-4 phone:mb-3">
        <VerdictDetail>{xWorked}</VerdictDetail>
      </div>
    ) : (
      <Verdict
        groupRef={xVerdictRef}
        right={xState === 'right'}
        reason={
          xState === 'right'
            ? ''
            : `${xWrong ? `${X_SLIP_TEXT[xWrong]} ` : ''}Rétt svar: x = ${xText(s.hApprox)} M.`
        }
        className="mb-4 phone:mb-3"
      >
        {/* A right x needs no working shown; a printed one comes with it. */}
        {xState === 'printed' && <VerdictDetail>{xWorked}</VerdictDetail>}
      </Verdict>
    ));

  const phFinal = run.answered && (run.isRight || run.showAnswer);
  const phStep = xStands && (
    <div>
      <p className="mb-3 font-semibold text-warm-700 phone:mb-2">Skref 3 af 3: breyttu [H⁺] í pH</p>
      <div
        ref={phRowRef}
        className="mb-4 flex flex-wrap items-center gap-2 max-sm:gap-1.5 phone:mb-3"
      >
        <label htmlFor="answer-ph" className="sr-only">
          pH
        </label>
        <input
          id="answer-ph"
          ref={phInputRef}
          {...DECIMAL_INPUT_PROPS}
          value={phEntry}
          onChange={(e) => setPhEntry(e.target.value)}
          onKeyDown={(e) => {
            if (isEnterPress(e) && !run.answered) checkRef.current?.click();
          }}
          enterKeyHint="done"
          disabled={run.answered}
          placeholder="t.d. 3,45"
          className={FIELD}
        />
        {/* No keys beside this field, so its note keeps the field's line on a phone. */}
        <span className="text-sm text-warm-600">pH, tveir aukastafir</span>
      </div>
      <div ref={liveRef}>
        {!run.answered && invalid && (
          <EntryAlert
            alertRef={alertRef}
            reason={invalid}
            empty={PH_EMPTY}
            unreadable={PH_UNREADABLE}
          />
        )}
        {run.answered && (
          <Verdict
            groupRef={phVerdictRef}
            right={run.isRight}
            reason={
              run.isRight
                ? substituted
                  ? HINT_COST
                  : ''
                : run.showAnswer
                  ? `${phWrong ? `${PH_SLIP_TEXT[phWrong]} ` : ''}Rétt svar: pH = ${fmt(problem.answer, 2)}.`
                  : phWrong
                    ? PH_SLIP_TEXT[phWrong]
                    : PH_METHOD
            }
            className="mb-4 phone:mb-3"
          >
            {phFinal && (
              <VerdictDetail>
                <h3 className="font-bold">Útreikningur</h3>
                <p className="font-mono">
                  pH = −log(<span className="whitespace-nowrap">{xText(s.hApprox)}</span>) ={' '}
                  {fmt(problem.answer, 2)}
                </p>
              </VerdictDetail>
            )}
          </Verdict>
        )}
        {!run.answered && hints}
        <PracticeActions
          run={run}
          onCheck={checkPH}
          onRetry={retryPH}
          onNext={next}
          checkRef={checkRef}
          nextRef={nextRef}
          secondary={hintButton}
        />
      </div>
    </div>
  );

  return (
    <div className={`mx-auto ${beside ? 'max-w-5xl' : 'max-w-3xl'}`}>
      <SectionBar
        title="2. pH veikrar sýru"
        onBack={onBack}
        position={{ current: run.index + 1, total: run.total }}
      />

      <div ref={itemRef} className="rounded-lg bg-white p-4 shadow-md sm:p-6 phone:p-3">
        {beside ? (
          // The problem and what has been worked out on the left, the step
          // being worked on the right, so its verdict and its buttons stay put.
          <div className="grid grid-cols-2 items-start gap-6 phone:gap-3">
            <div>
              {problemCard}
              {run.answered && xOutcome}
              {checkBlock}
            </div>
            <div>
              {!run.answered && xOutcome}
              {xStep}
              {phStep}
            </div>
          </div>
        ) : (
          <>
            {problemCard}
            {xStep}
            {xOutcome}
            {checkBlock}
            {phStep}
          </>
        )}
      </div>
    </div>
  );
}
