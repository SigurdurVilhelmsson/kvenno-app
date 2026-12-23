import { useEffect, useRef, useState } from 'react';

import {
  FeedbackPanel,
  OptionList,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { useEscapeKey } from '@shared/hooks';
import { shuffleArray, useIsWide, useScreenTop } from '@shared/utils';

import { REACTIONS } from '../data/reactions';
import type { Reaction } from '../types';
import { calculateCorrectAnswer } from '../utils/calculations';
import { pickSlip } from '../utils/slips';
import { Molecule } from './Molecule';

interface Level1Props {
  /** The section's name, as its menu card has it. */
  title: string;
  /** Called when the result opens, with what the run came to. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

interface Question {
  reaction: Reaction;
  r1Count: number;
  r2Count: number;
}

const TOTAL = 8;

/**
 * Items per run where the limiting reactant is the one there are more of —
 * 6 H₂ against 4 O₂, say: H₂ runs out after 3 times, O₂ would last 4. The
 * feedback says the limiting reactant is not always the one there is less of,
 * and until 2026-10-23 no item ever showed it (decision 55 (a), February's
 * `FEBRUARY-DECISIONS-RECOVERED.md:358`).
 */
const MORE_NUMEROUS_LIMITING = 3;

/** How many balls an option draws before it says `+N`. */
const BALLS_SHOWN = 8;

/** Pick 8 questions from easy reactions with clear limiting reactants */
function buildQuestions(): Question[] {
  const easy = REACTIONS.filter((r) => r.difficulty === 'easy');
  const pool = shuffleArray(easy);
  const questions: Question[] = [];

  // Which reactant is limiting: half the questions each way, in a shuffled
  // order. It used to alternate left, right, left, … so the level could be
  // scored in full without reading a question (CURRICULUM_REVIEW.md:198).
  const firstIsLimiting = shuffleArray(Array.from({ length: TOTAL }, (_, i) => i < TOTAL / 2));

  // The more numerous reactant can be limiting only when its coefficient is
  // the larger one; in every easy reaction that is the left reactant, so
  // these items take left-limiting slots and the half-each-way split holds.
  const leftSlots = firstIsLimiting.flatMap((left, i) => (left ? [i] : []));
  const switched = new Set(shuffleArray(leftSlots).slice(0, MORE_NUMEROUS_LIMITING));
  const unequal = pool.filter((r) => r.reactant1.coeff > r.reactant2.coeff);
  const forSwitched = unequal.slice(0, MORE_NUMEROUS_LIMITING);
  const rest = pool.filter((r) => !forSwitched.includes(r));

  let nextSwitched = 0;
  let nextRest = 0;
  for (let i = 0; i < TOTAL; i++) {
    const isSwitched = switched.has(i);
    const reaction = isSwitched
      ? forSwitched[nextSwitched++ % forSwitched.length]
      : rest[nextRest++ % rest.length];
    const c1 = reaction.reactant1.coeff;
    const c2 = reaction.reactant2.coeff;

    let r1Count: number, r2Count: number;
    if (isSwitched) {
      // 3 times against 4, with 3·c1 > 4·c2 molecules for a 2:1 reaction.
      r1Count = c1 * 3;
      r2Count = c2 * 4;
    } else if (firstIsLimiting[i]) {
      r1Count = c1 * 2;
      r2Count = c2 * 4;
    } else {
      r1Count = c1 * 4;
      r2Count = c2 * 2;
    }
    questions.push({ reaction, r1Count, r2Count });
  }
  return questions;
}

const QUESTION = 'Hvort hvarfefnið eyðist fyrst?';

const BYRJA =
  'w-full rounded-xl bg-kvenno-orange px-3 py-3 font-bold text-white transition-colors hover:bg-kvenno-orange-600';

/**
 * Stig 1: one teaching page, then eight pictures of two reactants and the
 * question which of them runs out first (`docs/game-ux-standard.md`, the
 * practice loop).
 *
 * The student picks a reactant and commits with `Athuga`. There are two
 * options, so a wrong pick has no second try: the verdict gives the answer and
 * the two divisions behind it at once, and says that fewer is not the same as
 * limiting only to a student who picked the reactant there is less of.
 */
export function Level1({ title, onBack, onComplete }: Level1Props) {
  const [phase, setPhase] = useState<'teach' | 'practice'>('teach');
  useEscapeKey(onBack, phase === 'teach');

  const [questions, setQuestions] = useState(buildQuestions);
  const run = usePracticeRun(TOTAL);
  const { index, answered, done } = run;
  const q = questions[index];
  const [selected, setSelected] = useState<string | null>(null);

  const wide = useIsWide();
  const headingRef = useRef<HTMLHeadingElement>(null);

  // The teaching page, the questions and the result each open at the top of
  // the page with their heading focused, at every width: the button that
  // brought them has gone.
  useScreenTop(`${phase}:${done}`, {
    anyWidth: true,
    focus: phase === 'teach' ? headingRef : undefined,
  });

  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(run.correctCount, TOTAL);
  }, [done, run.correctCount]);

  // ==================== TEACHING ====================
  if (phase === 'teach') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white p-4 phone:p-2">
        <div className="max-w-lg mx-auto">
          <SectionBar title={title} onBack={onBack} />

          <div className="bg-white rounded-xl shadow-lg p-6 space-y-4 animate-fade-in-up phone:p-4 phone:space-y-3">
            <div>
              <h2 ref={headingRef} className="text-xl font-bold text-warm-800">
                Takmarkandi hvarfefni
              </h2>
              <p className="text-warm-600">
                Af hverju skiptir máli hvaða hvarfefni er takmarkandi?
              </p>
            </div>

            {/* The principle. Orange, the game's own colour: red is a verdict's. */}
            <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 phone:p-3">
              <h3 className="font-bold text-warm-800 mb-1">Meginreglan</h3>
              <p className="text-warm-700">
                Þegar eitt hvarfefni klárast, <strong>stöðvast hvarfið</strong> — sama hversu mikið
                er eftir af hinu hvarfefninu. Hvarfefnið sem klárast fyrst kallast{' '}
                <strong>takmarkandi hvarfefni</strong>.
              </p>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 phone:p-3">
              <h3 className="font-bold text-amber-800 mb-1">Samlokudæmið</h3>
              <p className="text-amber-700">
                Ef þú hefur 10 brauðsneiðar og 3 osta, geturðu bara gert 3 samlokur —{' '}
                <strong>osturinn er takmarkandi</strong>. Þú átt 4 brauðsneiðar eftir sem þú getur
                ekki notað.
              </p>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 phone:p-3">
              <h3 className="font-bold text-blue-800 mb-1">Aðferðin</h3>
              <p className="text-blue-700 mb-3 phone:mb-2">
                Deildu fjölda einda með stuðlinum — <strong>lægri talan</strong> segir þér hvað
                rennur fyrst út.
              </p>
              <div className="bg-white rounded-lg p-4 font-mono text-sm text-warm-700 space-y-1 phone:p-3">
                <div>2 Mg + O₂ → 2 MgO</div>
                <div className="mt-2">
                  Mg: 6 ÷ 2 = <strong>3</strong> skipti
                </div>
                <div>
                  O₂: 2 ÷ 1 = <strong>2</strong> skipti
                </div>
                <div className="mt-2 font-bold text-kvenno-orange-700">
                  O₂ er takmarkandi <span className="whitespace-nowrap">(2 &lt; 3)</span>
                </div>
              </div>
            </div>

            <button type="button" onClick={() => setPhase('practice')} className={BYRJA}>
              Byrja
            </button>
          </div>
        </div>
      </div>
    );
  }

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
            // A new set: every answer in the old one has just been shown, so
            // replaying it would test memory, not the method.
            setQuestions(buildQuestions());
            setSelected(null);
            run.restart();
          }}
        />
      </div>
    );
  }

  // ==================== PRACTICE ====================
  const { reactant1, reactant2 } = q.reaction;
  const answer = calculateCorrectAnswer(q.reaction, q.r1Count, q.r2Count);
  const limiting = answer.limitingReactant;

  const check = () => {
    if (answered || selected === null) return;
    run.check(selected === limiting);
  };

  // Built only once there is a verdict to put it under.
  const divisions = `${reactant1.formula}: ${q.r1Count} ÷ ${reactant1.coeff} = ${answer.timesFromR1} skipti. ${reactant2.formula}: ${q.r2Count} ÷ ${reactant2.coeff} = ${answer.timesFromR2} skipti.`;
  const explanation = !answered
    ? ''
    : run.isRight
      ? `${divisions} ${limiting} eyðist fyrst.`
      : `Rétt svar: ${limiting}. ${divisions}`;
  const misconception =
    answered && !run.isRight && selected !== null
      ? pickSlip(q.reaction, q.r1Count, q.r2Count, selected)
      : undefined;

  const option = (reactant: Reaction['reactant1'], count: number) => ({
    id: reactant.formula,
    label: (
      <span className="block text-center">
        <span className="block text-2xl font-bold text-warm-900">{reactant.formula}</span>
        <span className="block text-sm font-normal text-warm-600">{count} eindir</span>
        <span className="block text-xs font-normal text-warm-500">Stuðull: {reactant.coeff}</span>
        {/* The count is said in words above, so the picture stays out of the option's name. */}
        <span aria-hidden="true" className="mt-2 flex flex-wrap justify-center gap-1 phone:mt-1.5">
          {Array.from({ length: Math.min(count, BALLS_SHOWN) }).map((_, i) => (
            <Molecule key={i} formula={reactant.formula} color={reactant.color} size={30} />
          ))}
          {count > BALLS_SHOWN && (
            <span className="self-center text-sm font-normal text-warm-500">
              +{count - BALLS_SHOWN}
            </span>
          )}
        </span>
      </span>
    ),
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white p-4 phone:p-2">
      <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-lg phone-land:max-w-none'}`}>
        <SectionBar title={title} onBack={onBack} position={{ current: index + 1, total: TOTAL }} />

        <div className="rounded-2xl bg-white p-4 shadow-lg sm:p-6 phone:p-3">
          <PracticeFrame
            itemKey={String(index)}
            answered={answered}
            prompt={
              <div className="space-y-3 phone:space-y-2">
                <div
                  id="takmarkandi-l1-equation"
                  className="rounded-lg bg-warm-50 p-3 text-center font-mono text-xl phone:p-2"
                >
                  {q.reaction.equation}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-warm-800 phone:text-lg">{QUESTION}</h2>
                  <p className="text-warm-600 phone:text-sm">
                    Skoðaðu stuðlana og fjölda einda. Hvort hvarfefnið mun klárast fyrst?
                  </p>
                </div>
              </div>
            }
            control={
              <OptionList
                options={[option(reactant1, q.r1Count), option(reactant2, q.r2Count)]}
                label={QUESTION}
                selected={selected}
                onSelect={setSelected}
                disabled={answered}
                className="grid-cols-2 gap-3"
                optionClassName="py-3 sm:p-4"
              />
            }
            verdict={
              answered ? (
                <FeedbackPanel
                  key={index}
                  feedback={{ isCorrect: run.isRight, explanation, misconception }}
                  config={{ showExplanation: true, showMisconceptions: !run.isRight }}
                />
              ) : null
            }
            actions={
              <PracticeActions
                // Two options: the second try could only be the other one.
                run={{ ...run, canRetry: false }}
                onCheck={check}
                onRetry={() => {}}
                onNext={() => {
                  setSelected(null);
                  run.next();
                }}
                canCheck={selected !== null}
              />
            }
          />
        </div>
      </div>
    </div>
  );
}

export default Level1;
