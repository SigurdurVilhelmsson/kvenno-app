import { useEffect, useRef } from 'react';

import {
  FeedbackPanel,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  VerdictDetail,
  usePracticeRun,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { shuffleArray, useArmedSince, useIsWide, useScreenTop, isEnterPress } from '@shared/utils';

import { REACTIONS } from '../data/reactions';
import type { Reaction } from '../types';
import { calculateCorrectAnswer, generateReactantCounts } from '../utils/calculations';
import {
  PRODUCTS_METHOD,
  TIMES_METHOD,
  countAnswer,
  countSlip,
  type CountQuestion,
} from '../utils/slips';
import { Molecule } from './Molecule';

interface Level2Props {
  /** The section's name, as its menu card has it. */
  title: string;
  /** Called when the result opens, with what the run came to. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

interface Question {
  type: CountQuestion;
  reaction: Reaction;
  r1Count: number;
  r2Count: number;
}

const TOTAL = 8;
/** The reactions part 2 deals from: one product, so one count to ask for. */
export const LEVEL2_REACTIONS = REACTIONS.filter(
  (r) => (r.difficulty === 'easy' || r.difficulty === 'medium') && r.products.length === 1
);

/** How many balls a reactant draws before it says `+N`. */
const BALLS_SHOWN = 8;

/** Build 8 questions alternating between the two types */
function buildQuestions(): Question[] {
  const pool = shuffleArray(LEVEL2_REACTIONS);
  const questions: Question[] = [];

  for (let i = 0; i < TOTAL; i++) {
    const reaction = pool[i % pool.length];
    const { r1Count, r2Count } = generateReactantCounts(reaction.difficulty, reaction);
    const type: CountQuestion = i % 2 === 0 ? 'times' : 'products';
    questions.push({ type, reaction, r1Count, r2Count });
  }
  return questions;
}

/** A question in one line, for the result's list of what was missed. */
function asked({ type, reaction, r1Count, r2Count }: Question): string {
  const given = `${r1Count} ${reaction.reactant1.formula} og ${r2Count} ${reaction.reactant2.formula}`;
  return type === 'times'
    ? `${reaction.equation}, ${given}: hve oft getur hvarfið gerst?`
    : `${reaction.equation}, ${given}: hve margar eindir af ${reaction.products[0].formula} myndast?`;
}

/** Said under the field for an entry that is no count. It is not a try. */
export const NOT_A_COUNT = 'Svarið er heil tala, stærri en núll.';

const FIELD_ID = 'takmarkandi-l2-answer';

/**
 * Part 2: eight counts, by turns how many times the reaction can run and how
 * many particles of the product form (`docs/game-ux-standard.md`, the practice
 * loop).
 *
 * A wrong first try is told the mistake its number makes (`countSlip`): the
 * higher of the two quotients, a count of particles left undivided, the number
 * of times left unmultiplied. It never gives the answer, and the worked sum
 * waits until the answer is out: after a right answer, or a second wrong one.
 * An entry that is no count is asked for again and is not a try.
 */
export function Level2({ title, onBack, onComplete }: Level2Props) {
  const [questions, setQuestions] = useKept('Level2.questions', buildQuestions);
  const run = usePracticeRun(TOTAL, { question: (i) => asked(questions[i]) });
  const { index, answered, done } = run;
  const q = questions[index];

  const [input, setInput] = useKept('Level2.input', '');
  // The number the verdict on screen is about.
  const [given, setGiven] = useKept<number | null>('Level2.given', null);
  const [alert, setAlert] = useKept<string | null>('Level2.alert', null);
  const [retries, setRetries] = useKept('Level2.retries', 0);

  const wide = useIsWide();
  const inputRef = useRef<HTMLInputElement>(null);

  // The questions and the result each open at the top of the page, at every
  // width: the button that brought them has gone.
  useScreenTop(done, { anyWidth: true });

  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(run.correctCount, TOTAL);
  }, [done, run.correctCount]);

  // `Reyna aftur` hands focus back to the field with the answer still in it:
  // Enter there within 400 ms would check the same answer again.
  const afterRetry = useArmedSince(400);

  const clearItem = () => {
    setInput('');
    setGiven(null);
    setAlert(null);
  };

  // ==================== RESULT ====================
  if (done) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white p-4 phone:p-2">
        <ResultScreen
          title={title}
          correct={run.correctCount}
          total={TOTAL}
          onMenu={onBack}
          onAgain={() => {
            // A new set: the worked solution to every question in the old one
            // has just been shown, so replaying it would test memory.
            if (run.restart().fresh) setQuestions(buildQuestions());
            clearItem();
          }}
        />
      </div>
    );
  }

  // ==================== PRACTICE ====================
  const { reactant1, reactant2 } = q.reaction;
  const product = q.reaction.products[0];
  const answer = calculateCorrectAnswer(q.reaction, q.r1Count, q.r2Count);
  const correctValue = countAnswer(q.type, q.reaction, answer);
  const times = answer.timesReactionRuns;

  const check = () => {
    if (answered || input.trim() === '') return;
    const value = Number(input);
    if (!Number.isInteger(value) || value <= 0) {
      setAlert(NOT_A_COUNT);
      return;
    }
    setAlert(null);
    setGiven(value);
    run.check(value === correctValue);
  };

  // The answer is out: after a right answer, or a second wrong one.
  const known = run.isRight || run.showAnswer;
  const solution =
    q.type === 'times'
      ? `Hvarfið getur gerst ${times} sinnum. Þá er ${answer.limitingReactant} búið.`
      : `${correctValue} eindir af ${product.formula} myndast.`;
  const explanation = !answered
    ? ''
    : run.isRight
      ? solution
      : run.showAnswer
        ? `Rétt svar: ${correctValue}.`
        : countSlip(q.type, q.reaction, q.r1Count, q.r2Count, answer, given ?? 0);

  const questionTitle =
    q.type === 'times'
      ? 'Hve oft getur hvarfið gerst?'
      : `Hve margar eindir af ${product.formula} myndast?`;
  const questionGiven =
    q.type === 'times'
      ? `Í hvert skipti eyðast ${reactant1.coeff} ${reactant1.formula} og ${reactant2.coeff} ${reactant2.formula}.`
      : `Hvarfið getur gerst ${times} sinnum. Stuðull ${product.formula} er ${product.coeff}.`;

  // The worked sum states the answer, so it comes with it: under the verdict on a phone, and
  // on a laptop under the action row, beside the verdict, so both show without a scroll.
  const worked = known ? (
    <VerdictDetail>
      <h2 className="mb-1 font-semibold">Útreikningur</h2>
      <div className="space-y-1">
        <div>
          {reactant1.formula}: {q.r1Count} ÷ {reactant1.coeff} = {answer.timesFromR1} skipti
        </div>
        <div>
          {reactant2.formula}: {q.r2Count} ÷ {reactant2.coeff} = {answer.timesFromR2} skipti
        </div>
        <div>
          Lægri talan er hjá <strong>{answer.limitingReactant}</strong>, svo það er takmarkandi og
          hvarfið gerist <strong>{times}</strong> sinnum.
        </div>
        {q.type === 'products' && (
          <div>
            {product.formula}: {times} × {product.coeff} = <strong>{correctValue}</strong> eindir
          </div>
        )}
      </div>
    </VerdictDetail>
  ) : null;

  // The method stands over the counts, not between them and the field: what the answer is
  // typed from then stays against the field when a phone's keyboard is up. On a laptop it
  // is over the field, in the column beside the counts.
  const method = (
    <p className="rounded-xl border border-warm-200 bg-warm-50 p-3 text-sm text-warm-700 phone:p-2">
      <strong>Aðferð:</strong> {q.type === 'times' ? TIMES_METHOD : PRODUCTS_METHOD}
    </p>
  );

  const reactantCard = (reactant: Reaction['reactant1'], count: number) => (
    // Close-set on a phone, so five balls stand in a row of a 360 px screen.
    <div className="rounded-xl border border-warm-200 bg-warm-50 p-3 text-center phone:px-0.5 phone:py-2">
      <div className="mb-2 text-lg font-bold phone:mb-1">{reactant.formula}</div>
      <div className="mb-2 flex flex-wrap justify-center gap-1 phone:mb-1 phone:gap-0.5">
        {Array.from({ length: Math.min(count, BALLS_SHOWN) }).map((_, i) => (
          <Molecule key={i} formula={reactant.formula} color={reactant.color} size={28} />
        ))}
        {count > BALLS_SHOWN && (
          <span className="self-center text-sm text-warm-500">+{count - BALLS_SHOWN}</span>
        )}
      </div>
      {/* Balanced on a phone, so it breaks before the brackets, not inside them. */}
      <div className="text-sm text-warm-600 phone:text-balance">
        Eindir: {count} (stuðull: {reactant.coeff})
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white p-4 phone:p-2">
      <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-lg phone-land:max-w-none'}`}>
        <SectionBar title={title} onBack={onBack} position={{ current: index + 1, total: TOTAL }} />

        <div className="rounded-2xl bg-white p-4 shadow-lg sm:p-6 phone:p-3">
          <PracticeFrame
            itemKey={String(index)}
            answered={answered}
            retries={retries}
            retryFocus={() => inputRef.current}
            prompt={
              <div className="space-y-3 phone:space-y-2">
                <div
                  id="takmarkandi-l2-equation"
                  className="rounded-lg bg-warm-50 p-3 text-center font-mono text-xl phone:p-2"
                >
                  {q.reaction.equation}
                </div>
                {!wide && method}
                <div id="takmarkandi-l2-counts" className="grid grid-cols-2 gap-3 phone:gap-2">
                  {reactantCard(reactant1, q.r1Count)}
                  {reactantCard(reactant2, q.r2Count)}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-warm-800 phone:text-lg">{questionTitle}</h2>
                  <p className="text-sm text-warm-600">{questionGiven}</p>
                </div>
              </div>
            }
            control={
              <div className="space-y-2">
                {wide && <div className="pb-2">{method}</div>}
                {/* The label on the field's row: a line saved on a phone. */}
                <div className="flex items-center gap-3">
                  <label htmlFor={FIELD_ID} className="shrink-0 text-sm font-medium text-warm-700">
                    {q.type === 'times' ? 'Svar (fjöldi skipta):' : 'Svar (fjöldi einda):'}
                  </label>
                  {/* A count, so a number field: there is no decimal comma to lose. */}
                  <input
                    id={FIELD_ID}
                    ref={inputRef}
                    type="number"
                    inputMode="numeric"
                    enterKeyHint="done"
                    value={input}
                    readOnly={answered}
                    onChange={(e) => {
                      setInput(e.target.value);
                      setAlert(null);
                    }}
                    // Not while an input method is still composing, and not once a verdict shows.
                    onKeyDown={(e) => {
                      if (isEnterPress(e) && !answered) {
                        afterRetry.guard(check)();
                      }
                    }}
                    autoComplete="off"
                    aria-invalid={alert ? true : undefined}
                    aria-describedby={alert ? `${FIELD_ID}-alert` : undefined}
                    className={`w-full min-w-0 flex-1 rounded-xl border-2 px-4 py-3 text-center font-mono text-lg focus:outline-none read-only:bg-warm-50 phone:px-3 ${
                      alert ? 'border-amber-500' : 'border-warm-300 focus:border-kvenno-orange'
                    }`}
                  />
                </div>
                {alert && (
                  <p id={`${FIELD_ID}-alert`} role="alert" className="text-sm text-amber-800">
                    {alert}
                  </p>
                )}
              </div>
            }
            verdict={
              answered ? (
                <div className="space-y-3 phone:space-y-2">
                  <FeedbackPanel
                    key={`${index}-${run.attempts}`}
                    feedback={{ isCorrect: run.isRight, explanation }}
                    config={{ showExplanation: true }}
                  />
                  {!wide && worked}
                </div>
              ) : null
            }
            actions={
              <div className="space-y-4">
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
                />
                {wide && worked}
              </div>
            }
          />
        </div>
      </div>
    </div>
  );
}

export default Level2;
