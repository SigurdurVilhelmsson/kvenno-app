import { useEffect, useMemo, useRef, useState } from 'react';

import {
  ActionButton,
  FeedbackPanel,
  HintSystem,
  OptionList,
  PhoneDisclosure,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import {
  focusTarget,
  revealSpan,
  shuffleArray,
  useArmedSince,
  useIsWide,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
  isEnterPress,
} from '@shared/utils';

import { LewisLegend } from './LewisLegend';
import { LewisStructure } from './LewisStructure';
import { challenges, HINT_GAVE_ANSWER } from '../data/level1';
import { parseWholeNumber } from '../utils/answers';
import type { LewisDrawing } from '../utils/lewisLayout';
import { countSlip } from '../utils/slips';

export { challenges, HINT_GAVE_ANSWER } from '../data/level1';

interface Level1Props {
  /**
   * Called once, when the result opens: how many of the questions were answered right, out
   * of how many. A right second try counts. Hints never lower the count, except that a right
   * answer given with a hint open that states it is not counted (REVIEW-QUEUE C3).
   */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

export const LEVEL1_TITLE = 'Stig 1: Gildisrafeindir';

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

/** The first Lewis formula a student meets. No section asks for it. */
const FLUORINE: LewisDrawing = {
  central: { symbol: 'F', lonePairs: 3 },
  outer: [{ symbol: 'F', bond: 'single', lonePairs: 3 }],
};

/** Valence electrons from the group number: taught on the first page, kept under the questions. */
function GroupRule() {
  return (
    <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
      <li className="bg-warm-50 p-3 rounded-lg border border-warm-200">
        <div className="font-bold text-warm-800">Flokkar 1 og 2</div>
        <div className="text-warm-600">gildisrafeindir = flokksnúmer</div>
      </li>
      <li className="bg-warm-50 p-3 rounded-lg border border-warm-200">
        <div className="font-bold text-warm-800">Flokkar 13–18</div>
        <div className="text-warm-600">gildisrafeindir = flokksnúmer − 10</div>
      </li>
      <li className="bg-warm-50 p-3 rounded-lg border border-warm-200">
        <div className="font-bold text-warm-800">Undantekning</div>
        <div className="text-warm-600">He hefur 2, þótt það sé í flokki 18</div>
      </li>
    </ul>
  );
}

export function Level1({ onComplete, onBack }: Level1Props) {
  // Taught before it is asked: what a Lewis structure is and how valence electrons are
  // counted. This stood on the menu, above the level cards, until 2026-12-22.
  const [page, setPage] = useState<'intro' | 'practice'>('intro');
  // One item at a time, one second try, then the answer (docs/game-ux-standard.md).
  const run = usePracticeRun(challenges.length);
  const { index, answered, done, correctCount, total } = run;
  const [userAnswer, setUserAnswer] = useState('');
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [hintsUsedTier, setHintsUsedTier] = useState(0);
  // The right answer on screen was one an open hint had stated: said, and not counted.
  const [gaveAway, setGaveAway] = useState(false);
  const [uncounted, setUncounted] = useState(0);
  const [invalid, setInvalid] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [round, setRound] = useState(0);

  const challenge = challenges[index];
  const counted = correctCount - uncounted;
  const wide = useIsWide();

  // The options in a new order for each question, held still while it is answered.
  const options = useMemo(
    () => shuffleArray(challenges[index].options ?? []),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new run shuffles again
    [index, round]
  );
  const picked = options.find((option) => option.id === selectedOption);

  // A screen swap (the teaching page, the questions, the result, a new run) starts at the
  // top with the section's name focused. Each new question brings the card's top back and
  // focuses the question's title.
  useScreenTop(page === 'practice' ? (done ? 'done' : `play-${round}`) : page, { anyWidth: true });
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true, gap: 0 });
  const questionRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const optionsRef = useRef<HTMLDivElement>(null);
  const hintsRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // After Athuga: the question through Næsta if it fits, else the verdict at the top, and
  // focus on the verdict, not on Næsta, so a second Enter lands on nothing (design P3).
  useRevealAfterCommit(
    answered,
    () => ({
      bottom: nextRef.current,
      tops: [questionRef.current, feedbackRef.current],
      focus: feedbackRef.current,
    }),
    { anyWidth: true }
  );
  // "Reyna aftur" takes the verdict away: focus returns to the field, which still holds
  // what was typed, or to the options, where the wrong choice has been cleared.
  useRevealAfterCommit(
    retrying && !answered,
    () => ({
      bottom: checkRef.current,
      tops: [questionRef.current],
      focus: fieldRef.current ?? optionsRef.current,
    }),
    { anyWidth: true }
  );
  // Opening a hint grows the hints above Athuga and pushes it down: on a phone, bring the
  // newest hint through the button into view. When the last tier's button goes, focus moves
  // to that hint rather than to <body>.
  useEffect(() => {
    if (hintsUsedTier === 0) return;
    const tiers = hintsRef.current?.querySelector('.hint-system > div');
    const newest = (tiers?.lastElementChild as HTMLElement | null) ?? null;
    revealSpan(checkRef.current, [newest]);
    if (!document.activeElement || document.activeElement === document.body) {
      focusTarget(newest);
    }
  }, [hintsUsedTier]);

  // The result is recorded when its screen opens: there is no button to "finish" a level.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(counted, total);
  }, [done, counted, total]);

  // A hint that states the answer counts as a revealed answer (C3).
  const revealTier = challenge.revealsAt ?? 4;
  const answerShown = hintsUsedTier >= revealTier;
  const value = parseWholeNumber(userAnswer);
  const isChoice = options.length > 0;

  // The row under the verdict is a second <PracticeActions>, so its guard against a double
  // press does not reach the Athuga that comes back above it, nor Enter in the field, where
  // focus goes after "Reyna aftur". What was typed stays for the second try, so the screen
  // drops a check within 400 ms of "Reyna aftur" itself: it would spend that try unchanged.
  const afterRetry = useArmedSince();
  const handleCheck = afterRetry.guard(() => {
    if (answered) return;
    let right: boolean;
    if (isChoice) {
      if (!picked) return;
      right = picked.correct;
    } else {
      if (userAnswer.trim() === '') return;
      // A count is a whole number: anything else is asked for again, not marked wrong.
      if (Number.isNaN(value)) {
        setInvalid(true);
        return;
      }
      right = value === challenge.correctAnswer;
    }
    setInvalid(false);
    const stated = right && answerShown;
    setGaveAway(stated);
    if (stated) setUncounted((n) => n + 1);
    run.check(right);
  });
  const handleRetry = () => {
    afterRetry.mark();
    // What was typed stays, to be corrected. A wrong choice is cleared.
    setSelectedOption(null);
    setRetrying(true);
    run.retry();
  };
  const clearItem = () => {
    setUserAnswer('');
    setSelectedOption(null);
    setHintsUsedTier(0);
    setGaveAway(false);
    setInvalid(false);
    setRetrying(false);
  };
  const handleNext = () => {
    clearItem();
    run.next();
  };
  const handleAgain = () => {
    clearItem();
    setUncounted(0);
    setRound((n) => n + 1);
    run.restart();
  };

  /**
   * The reason under the verdict. A first wrong try is told what is wrong with the answer
   * given, and the right one is kept back for the second try.
   */
  const reason = (): string => {
    if (run.isRight) {
      return gaveAway
        ? `${HINT_GAVE_ANSWER[revealTier]}\n${challenge.explanation}`
        : challenge.explanation;
    }
    if (!run.showAnswer) {
      if (isChoice) return picked?.explanation ?? '';
      return countSlip(challenge, value);
    }
    const key = isChoice
      ? (options.find((option) => option.correct)?.text ?? '')
      : String(challenge.correctAnswer);
    return `Rétt svar: ${key}\n${challenge.explanation}`;
  };
  // The working, drawn under the formula, is the answer: it comes with the last verdict.
  const showWorking = answered && (run.isRight || run.showAnswer);

  // --- Teaching page ---
  if (page === 'intro') {
    return (
      <div className={PAGE}>
        <div className="max-w-3xl mx-auto">
          <SectionBar title={LEVEL1_TITLE} onBack={onBack} />
          <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 space-y-4 mb-4 phone:p-3 phone:space-y-3 phone:mb-3">
            <h2 className="text-xl font-bold text-warm-800">Hvað eru Lewis-formúlur?</h2>
            <p className="text-warm-700">
              <strong>Lewis-formúla</strong> sýnir hvar gildisrafeindir atómanna eru í sameind: í
              tengjum milli atóma eða í stökum pörum á einu atómi. Eitt strik er eintengi, tvö eru
              tvítengi og þrjú þrítengi. Hér er formúla flúorsameindar, F₂:
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 rounded-xl bg-warm-50 p-3 phone:p-2">
              <LewisStructure
                drawing={FLUORINE}
                label="Lewis-formúla F₂: eitt eintengi milli atómanna og 3 stök pör á hvoru þeirra"
                maxWidth={180}
              />
              <LewisLegend className="flex-col text-sm text-warm-700" />
            </div>
            <p className="text-warm-700">
              <strong>Áttureglan:</strong> flest atóm mynda tengi þannig að þau hafi 8 rafeindir í
              ysta hvolfi. Hvort F-atóm á myndinni hefur 2 í tenginu og 6 í stökum pörum. Vetni er
              undantekning: ysta hvolf þess er fullt með 2 rafeindum.
            </p>
            <h3 className="font-bold text-warm-800">Gildisrafeindir og flokksnúmer</h3>
            <p className="text-warm-700">
              Gildisrafeindir eru rafeindirnar í ysta hvolfi atóms. Fjöldi þeirra ræðst af flokknum
              sem frumefnið er í.
            </p>
            <GroupRule />
            <h3 className="font-bold text-warm-800">Gildisrafeindir í sameind eða jón</h3>
            <p className="text-warm-700">
              Leggðu saman gildisrafeindir allra atómanna. Neikvæð jón hefur fengið rafeindir, svo
              einni er bætt við fyrir hverja neikvæða hleðslu. Jákvæð jón hefur misst rafeindir, svo
              ein er dregin frá fyrir hverja jákvæða hleðslu.
            </p>
            <ul className="space-y-1 rounded-lg border border-warm-200 bg-warm-50 p-3 text-sm text-warm-800 phone:p-2">
              <li>
                <strong>NO₃⁻:</strong> 5 + 3 × 6 + 1 = 24 gildisrafeindir
              </li>
              <li>
                <strong>NH₄⁺:</strong> 5 + 4 × 1 − 1 = 8 gildisrafeindir
              </li>
            </ul>
          </div>
          <div className="flex">
            <ActionButton onClick={() => setPage('practice')}>Byrja</ActionButton>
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
            correct={counted}
            total={total}
            onMenu={onBack}
            onAgain={handleAgain}
          />
        </div>
      </div>
    );
  }

  // --- Practice ---
  return (
    <div className={PAGE}>
      <div className={`${wide ? 'max-w-5xl' : 'max-w-3xl'} mx-auto`}>
        <SectionBar title={LEVEL1_TITLE} onBack={onBack} position={{ current: index + 1, total }} />

        <div ref={cardRef} className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 phone:p-3">
          {/* A laptop, and a phone on its side: the question | the answer, the hints, the
              verdict and the action row, so the row is on screen with the question. */}
          <div
            className={
              wide
                ? 'grid grid-cols-2 gap-6 items-start'
                : 'phone-land:grid phone-land:grid-cols-2 phone-land:gap-x-4 phone-land:items-start'
            }
          >
            <div ref={questionRef}>
              <h2
                data-item-start
                className="text-2xl font-bold text-warm-800 mb-4 phone:text-xl phone:mb-2"
              >
                {challenge.title}
              </h2>

              {challenge.molecule && (
                <div className="bg-warm-50 p-4 rounded-xl mb-4 phone:p-2 phone:mb-3">
                  <div
                    className="text-center font-mono text-3xl font-bold text-warm-800 phone:text-2xl"
                    role="img"
                    aria-label={`Sameind: ${challenge.molecule}`}
                  >
                    {challenge.molecule}
                  </div>
                  {showWorking && challenge.elements && (
                    <div className="flex justify-center gap-4 mt-3 phone:mt-1">
                      {challenge.elements.map((el) => (
                        <div key={el.symbol} className="text-center">
                          <div className="font-bold text-warm-800">{el.symbol}</div>
                          <div className="text-sm text-warm-600">
                            {el.count} × {el.valence} = {el.count * el.valence}
                          </div>
                        </div>
                      ))}
                      {/* What the charge adds, in the words of the opening page: electrons gained
                          or lost. */}
                      {challenge.charge !== undefined && challenge.charge !== 0 && (
                        <div className="text-center">
                          <div className="font-bold text-warm-800">
                            Hleðslan {challenge.charge > 0 ? '+' : '−'}
                            {Math.abs(challenge.charge)}
                          </div>
                          <div className="text-sm text-warm-600">
                            {challenge.charge > 0 ? '−' : '+'} {Math.abs(challenge.charge)}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <p className="text-warm-700 text-lg mb-6 phone:text-base phone:mb-3">
                {challenge.question}
              </p>
            </div>

            <div>
              {isChoice ? (
                <OptionList
                  options={options.map((option) => ({ id: option.id, label: option.text }))}
                  label={challenge.question}
                  selected={selectedOption}
                  onSelect={setSelectedOption}
                  disabled={answered}
                  groupRef={optionsRef}
                  className="mb-4 phone:mb-3"
                />
              ) : (
                /* A count. Enter checks it, as Athuga does; what was typed stays in the field
                   for the second try. */
                <div className="mb-4 phone:mb-3">
                  <div className="flex gap-4 items-center phone:gap-3">
                    <input
                      ref={fieldRef}
                      type="number"
                      value={userAnswer}
                      onChange={(e) => setUserAnswer(e.target.value)}
                      onKeyDown={(e) => {
                        if (!isEnterPress(e)) return;
                        e.preventDefault();
                        handleCheck();
                      }}
                      enterKeyHint="done"
                      disabled={answered}
                      aria-label="Fjöldi rafeinda"
                      className="flex-1 p-4 border-2 border-warm-300 rounded-xl focus:border-kvenno-orange focus:outline-none text-2xl font-mono text-center disabled:bg-warm-100 phone:p-2 phone:min-w-0"
                      placeholder="?"
                    />
                    <span className="text-warm-600 font-medium">rafeindir</span>
                  </div>
                </div>
              )}

              {!answered && invalid && (
                <p role="alert" className="mb-3 text-sm font-semibold text-amber-800">
                  Skrifaðu fjöldann sem heila tölu, t.d. 12.
                </p>
              )}

              <div ref={hintsRef} className="mb-4 phone:mb-3">
                <HintSystem
                  hints={challenge.hints}
                  showPointCost={false}
                  onHintUsed={(tier) => setHintsUsedTier(tier)}
                  // The tier that states the answer says on its button that the answer
                  // will then not count (Siggi, 2026-12-24).
                  costsAtTier={revealTier}
                  disabled={answered}
                  resetKey={index + round * challenges.length}
                />
              </div>

              {/* Athuga and Næsta are separate elements, never one button relabelled: the
                  row after a check mounts with the verdict, and ignores a press for 400 ms. */}
              {!answered && (
                <PracticeActions
                  run={run}
                  onCheck={handleCheck}
                  onRetry={handleRetry}
                  onNext={handleNext}
                  canCheck={isChoice ? selectedOption !== null : userAnswer.trim() !== ''}
                  checkRef={checkRef}
                />
              )}

              {/* The verdict: the region focus moves to after Athuga (P3). The panel prints
                  `Rétt!` or `Rangt` itself. */}
              {answered && (
                <div
                  ref={feedbackRef}
                  tabIndex={-1}
                  role="group"
                  aria-label="Niðurstaða"
                  className="mb-4 focus:outline-none phone:mb-3"
                >
                  <FeedbackPanel
                    feedback={{ isCorrect: run.isRight, explanation: reason() }}
                    config={{
                      showExplanation: true,
                      showMisconceptions: false,
                      showRelatedConcepts: false,
                      showNextSteps: false,
                    }}
                  />
                </div>
              )}

              {answered && (
                <PracticeActions
                  run={run}
                  onCheck={handleCheck}
                  onRetry={handleRetry}
                  onNext={handleNext}
                  nextRef={nextRef}
                />
              )}
            </div>
          </div>
        </div>

        {/* The rule, to look up while answering: closed on a phone until opened (P9), always
            open elsewhere. It names no element's count, since questions 1 and 2 ask for one. */}
        <PhoneDisclosure
          summary="Gildisrafeindir og flokksnúmer"
          className="mt-6 bg-white rounded-xl p-4 shadow-sm phone:mt-3 phone:p-2"
          buttonClassName="text-warm-700 border-transparent"
        >
          <h3 className="font-bold text-warm-700 mb-3 phone:sr-only">
            Gildisrafeindir og flokksnúmer
          </h3>
          <GroupRule />
        </PhoneDisclosure>
      </div>
    </div>
  );
}
