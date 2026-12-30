/**
 * Part 3 — independent problems, including the ones where the rule fails.
 *
 * No scaffolding: one question, one field. The mix is one of each kind (pH from
 * Ka, Ka from a measured pH, Kb of the conjugate base, klofnunarhlutfall) and
 * then every pair in the pool where the 5 % rule breaks.
 *
 * The rule-breakers are the point of the phase. A student who substitutes
 * √(Ka·C) without checking lands on a specific wrong number, and because it is
 * predictable the first verdict can say so: each problem lists the numbers its
 * known mistakes produce (`slips`), and a wrong answer that is one of them is
 * told which mistake it is. Any other wrong number gets the problem's method.
 * Neither gives the answer; a second wrong try prints it, with the worked line.
 *
 * The loop is the shared one (`docs/game-ux-standard.md`): a right second try
 * counts, and what was typed stays in the field for the second try.
 *
 * Grading goes through `gradeApply`, so the comparison is the one the problem
 * declares. Each screen inventing its own is how a game comes to disagree with
 * itself about the same answer.
 */

import { useRef } from 'react';

import {
  EntryAlert,
  InfoBox,
  PracticeActions,
  ResultScreen,
  SectionBar,
  useRetryFocus,
  usePracticeRun,
  Verdict,
  VerdictDetail,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  DECIMAL_INPUT_PROPS,
  parseStudentNumber,
  useColumns,
  useCommitReveal,
  useItemTop,
  useScreenTop,
  type InvalidReason,
  isEnterPress,
} from '@shared/utils';

import { APPLY_PROBLEMS, gradeApply } from '../data/problems';
import { percentDissociation } from '../engine/grade';
import { matchSlip } from '../engine/slips';
import { KlofnunBar } from './KlofnunBar';
import { Prose, proseText } from './Prose';
import { ScientificKeys } from './ScientificKeys';

const EMPTY = 'Sláðu svarið inn í reitinn áður en þú athugar.';
const UNREADABLE =
  'Þetta er ekki hægt að lesa sem tölu. Skrifaðu svarið með tölustöfum, t.d. 3,45.';
const UNREADABLE_SCIENTIFIC =
  'Þetta er ekki hægt að lesa sem tölu. Skrifaðu svarið með e fyrir tíuveldið, t.d. 2,5e-6 fyrir 2,5 × 10⁻⁶.';

interface ApplyScreenProps {
  /** Called with the count as the result screen opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

export function ApplyScreen({ onComplete, onBack }: ApplyScreenProps) {
  const [result, setResult] = useKept<number | null>('ApplyScreen.result', null);
  const [round, setRound] = useKept('ApplyScreen.round', 0);
  const total = APPLY_PROBLEMS.length;

  // The result opens at its top with its heading focused, and so does a new round.
  useScreenTop(result !== null ? 'done' : `play-${round}`, { anyWidth: true });

  if (result !== null) {
    return (
      <ResultScreen
        title="3. Ka, Kb og klofnunarhlutfall"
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
    <ApplyRun
      key={round}
      onBack={onBack}
      onDone={(correct) => {
        setResult(correct);
        onComplete(correct, total);
      }}
    />
  );
}

function ApplyRun({ onBack, onDone }: { onBack: () => void; onDone: (correct: number) => void }) {
  const run = usePracticeRun(APPLY_PROBLEMS.length);
  const [entry, setEntry] = useKept('ApplyRun.entry', '');
  // What the wrong answer was, where it is one of the problem's known mistakes.
  const [slip, setSlip] = useKept<string | null>('ApplyRun.slip', null);
  // An empty or unreadable check is not a try.
  const [invalid, setInvalid] = useKept<InvalidReason | null>('ApplyRun.invalid', null);
  // Counts every check, so a repeat check that fails the same way still brings
  // its message into view.
  const [commits, setCommits] = useKept('ApplyRun.commits', 0);
  const [retries, setRetries] = useKept('ApplyRun.retries', 0);

  const inputRef = useRef<HTMLInputElement>(null);
  const questionRef = useRef<HTMLParagraphElement>(null);
  const answerRowRef = useRef<HTMLDivElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const liveRef = useRef<HTMLDivElement>(null);
  const verdictRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // One column, or the question beside its answer.
  const { beside } = useColumns();

  const problem = APPLY_PROBLEMS[run.index];
  // Ka and Kb are answered in scientific notation; pH and percent are not.
  const scientific = problem.kind === 'ka' || problem.kind === 'kb';
  // The answer is out: right, or printed after a second wrong try.
  const final = run.answered && (run.isRight || run.showAnswer);

  // Næsta: the new question from its start, focused.
  const cardRef = useItemTop<HTMLDivElement>(run.index);
  useCommitReveal(commits, () =>
    invalid
      ? {
          // Nothing to grade: the message under the field, and focus stays in it.
          bottom: checkRef.current,
          tops: [answerRowRef.current, alertRef.current],
          focus: null,
          desktop: liveRef.current,
        }
      : {
          // Beside its answer, the question is not above the verdict.
          bottom: nextRef.current,
          tops: [
            ...(beside ? [] : [questionRef.current]),
            answerRowRef.current,
            verdictRef.current,
          ],
          focus: verdictRef.current,
          desktop: liveRef.current,
        }
  );
  useRetryFocus(retries, () => ({
    bottom: checkRef.current,
    tops: [beside ? null : questionRef.current, answerRowRef.current],
    focus: inputRef.current,
  }));

  const check = () => {
    if (run.answered) return;
    const value = parseStudentNumber(entry);
    setCommits((n) => n + 1);
    if (!Number.isFinite(value)) {
      setInvalid(entry.trim() === '' ? 'tomt' : 'olaesilegt');
      return;
    }
    setInvalid(null);
    const right = gradeApply(problem, value);
    setSlip(right ? null : (matchSlip(value, problem.slips)?.text ?? null));
    run.check(right);
  };

  // What was typed stays, so the student corrects it.
  const retry = () => {
    run.retry();
    setRetries((n) => n + 1);
  };

  const next = () => {
    if (run.isLast) {
      onDone(run.correctCount);
      return;
    }
    run.next();
    setEntry('');
    setSlip(null);
    setInvalid(null);
  };

  const reason = run.isRight
    ? ''
    : run.showAnswer
      ? `${slip ? `${slip} ` : ''}Rétt svar: ${problem.answerText}.`
      : (slip ?? problem.method);

  // What the answer rests on, once it is out. The bar shows the solution the
  // question is about, so the 5 % verdict is visible next to the answer. Kb is
  // a property of the conjugate base rather than of a solution, and pKa of the
  // acid, so neither gets a bar (no solutionK).
  const worked = final && (
    <>
      {problem.solutionK !== undefined && (
        <KlofnunBar
          percent={percentDissociation(problem.solutionK, problem.concentration)}
          verb={problem.kind === 'basePH' ? 'hvarfast' : undefined}
          valid={problem.approximationValid}
        />
      )}
      <VerdictDetail>
        <h3 className="font-bold">Útreikningur</h3>
        <p>
          <Prose text={problem.explanation} />
        </p>
      </VerdictDetail>
    </>
  );

  const question = (
    <>
      {!problem.approximationValid && (
        <InfoBox kind="watch" className="mb-4 phone:mb-3">
          Ekki er víst að nálgunin dugi hér. Athugaðu klofnunarhlutfallið áður en þú svarar.
        </InfoBox>
      )}
      <p
        ref={questionRef}
        data-item-start
        tabIndex={-1}
        className="mb-5 text-lg text-warm-800 outline-none phone:mb-3 phone:text-base"
      >
        <Prose text={problem.question} />
      </p>
    </>
  );

  const answer = (
    <>
      {/* On a portrait phone the field and the two keys share one row, and the
          answer hint takes the line under them. */}
      <div
        ref={answerRowRef}
        className="mb-4 flex flex-wrap items-center gap-2 max-sm:gap-1.5 phone:mb-3"
      >
        <label htmlFor="apply-answer" className="sr-only">
          Svar
        </label>
        <input
          id="apply-answer"
          ref={inputRef}
          {...DECIMAL_INPUT_PROPS}
          value={entry}
          onChange={(e) => setEntry(e.target.value)}
          onKeyDown={(e) => {
            if (isEnterPress(e) && !run.answered) checkRef.current?.click();
          }}
          enterKeyHint="done"
          disabled={run.answered}
          className="w-36 rounded-lg border border-warm-300 p-3 font-mono text-warm-800 disabled:bg-warm-50 sm:w-48 max-sm:w-auto max-sm:min-w-0 max-sm:flex-[0_1_6.5rem] max-sm:px-2"
        />
        {scientific && !run.answered && (
          <ScientificKeys inputRef={inputRef} value={entry} onChange={setEntry} />
        )}
        <span className="text-sm text-warm-600 max-sm:order-last max-sm:basis-full">
          {problem.answerHint}
        </span>
      </div>

      <div ref={liveRef}>
        {!run.answered && invalid && (
          <EntryAlert
            alertRef={alertRef}
            reason={invalid}
            empty={EMPTY}
            unreadable={scientific ? UNREADABLE_SCIENTIFIC : UNREADABLE}
          />
        )}
        {run.answered && (
          <Verdict
            groupRef={verdictRef}
            right={run.isRight}
            reason={proseText(reason)}
            reasonView={<Prose text={reason} />}
            className="mb-4 phone:mb-3"
          >
            {/* In one column the worked line is read before Næsta. */}
            {!beside && worked}
          </Verdict>
        )}
        <PracticeActions
          run={run}
          onCheck={check}
          onRetry={retry}
          onNext={next}
          checkRef={checkRef}
          nextRef={nextRef}
        />
      </div>
    </>
  );

  return (
    <div className={`mx-auto ${beside ? 'max-w-5xl' : 'max-w-3xl'}`}>
      <SectionBar
        title="3. Ka, Kb og klofnunarhlutfall"
        onBack={onBack}
        position={{ current: run.index + 1, total: run.total }}
      />

      <div ref={cardRef} className="rounded-lg bg-white p-4 shadow-md sm:p-6 phone:p-3">
        {beside ? (
          <div className="grid grid-cols-2 items-start gap-6 phone:gap-3">
            <div>
              {question}
              {/* Beside the answer, the worked line opens under the question it
                  belongs to, and Næsta stays under the verdict. */}
              {worked && <div className="space-y-2">{worked}</div>}
            </div>
            <div>{answer}</div>
          </div>
        ) : (
          <>
            {question}
            {answer}
          </>
        )}

        <p className="mt-6 border-t border-warm-200 pt-4 text-xs text-warm-500 phone:mt-3 phone:pt-2">
          Lítil frávik vegna námundunar gera ekkert til.
        </p>
      </div>
    </div>
  );
}
