import { useEffect, useRef } from 'react';

import {
  FeedbackPanel,
  HintButton,
  OptionList,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { useKept, useKeptMemo } from '@shared/hooks';
import {
  revealSpan,
  shuffleArray,
  useIsPhone,
  useIsWide,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import { PART1_QUESTIONS, type Part1Question } from '../data/part1';
import { shapeOf } from '../data/shapes';
import { LewisFormula } from './LewisFormula';
import { ShapesPage } from './ShapesPage';
import { RegionView } from './ShapeView';

interface Level1Props {
  /**
   * Called once, when the result opens: how many of the questions were answered right, out
   * of how many. A right second try counts. The hint never changes it.
   */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

export const LEVEL1_TITLE = '1. VSEPR-kenning';

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

/**
 * The picture beside a question. A molecule's Lewis formula is what the student counts from;
 * its shape, with the angle, takes the formula's place once the question is settled.
 */
function QuestionPicture({
  picture,
  settled,
}: {
  picture: Part1Question['picture'];
  settled: boolean;
}) {
  if (picture === 'angles') {
    return (
      <div className="grid grid-cols-2 items-end gap-2">
        {(['tetrahedral', 'bent-4'] as const).map((shapeId) => {
          const { example, bondAngle } = shapeOf(shapeId);
          return (
            <figure key={shapeId}>
              <RegionView
                shapeId={shapeId}
                formula={example}
                label={`${example}: tengihornið er ${bondAngle}.`}
                still
              />
              <figcaption className="mt-1 text-center text-sm font-medium text-warm-700">
                {example}
              </figcaption>
            </figure>
          );
        })}
      </div>
    );
  }
  if (!settled) return <LewisFormula formula={picture.formula} />;
  const { name, bondAngle } = shapeOf(picture.shapeId);
  return (
    <RegionView
      shapeId={picture.shapeId}
      formula={picture.formula}
      label={`${picture.formula}: ${name}. Tengihorn: ${bondAngle}.`}
      still
    />
  );
}

export function Level1({ onComplete, onBack }: Level1Props) {
  // Teach before test: the level opens on the shapes to explore, and the questions follow.
  const [page, setPage] = useKept<'explore' | 'practice'>('Level1.page', 'explore');
  // One item at a time, one second try, then the answer (docs/game-ux-standard.md).
  const run = usePracticeRun(PART1_QUESTIONS.length);
  const { index, answered, done, correctCount, total } = run;
  const [selected, setSelected] = useKept<string | null>('Level1.selected', null);
  const [showHint, setShowHint] = useKept('Level1.showHint', false);
  // Set only by the hint button, so the hint takes focus when it is asked for.
  const [hintAsked, setHintAsked] = useKept('Level1.hintAsked', false);
  const [retrying, setRetrying] = useKept('Level1.retrying', false);
  const [round, setRound] = useKept('Level1.round', 0);
  const phone = useIsPhone();
  const wide = useIsWide();

  const challenge = PART1_QUESTIONS[index];

  // The options are shuffled once per question and hold still while the student answers.
  // Each option's own `correct` flag travels with it.
  const options = useKeptMemo(
    'Level1.options',
    () => shuffleArray([...PART1_QUESTIONS[index].options]),

    [index, round]
  );
  const picked = options.find((option) => option.id === selected);
  const right = options.find((option) => option.correct);
  // The verdict on screen is the last one for this question.
  const settled = answered && (run.isRight || run.showAnswer);

  // A screen swap (the shapes, the questions, the result, a new run) starts at the top with
  // the section's name focused. Each new question brings the card's top back and focuses the
  // question.
  useScreenTop(page === 'practice' ? (done ? 'done' : `play-${round}`) : page, { anyWidth: true });
  // On a phone the card's top comes back in one jump, so the reveal below measures the page
  // where it has come to rest and not half-way through a smooth scroll.
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true, gap: 0, instant: phone });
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
  // options.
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

  // Each question, on a phone: the section bar, the molecule, the question and Athuga can be
  // more than a small screen holds, so the page moves just far enough to show Athuga with the
  // card above it, or with the question above it when the card is too tall. `useItemTop`
  // alone leaves a card whose top is on screen where it is. A laptop stays put.
  useEffect(() => {
    if (page === 'practice' && !done) {
      revealSpan(checkRef.current, [cardRef.current, questionRef.current]);
    }
  }, [page, round, done, index, cardRef]);

  // The result is recorded when its screen opens: there is no button to "finish" a level.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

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

  /**
   * The reason under the verdict. A first wrong try is told what is wrong with the option
   * chosen, and the right one is kept back for the second try.
   */
  const reason = (): string => {
    if (!right) return '';
    if (run.isRight) return right.explanation;
    if (!settled) return picked?.explanation ?? '';
    return `Rétt svar: ${right.text}\n${right.explanation}`;
  };

  // --- The shapes to explore: the teaching page the level opens on ---
  if (page === 'explore') {
    return (
      <div className={PAGE}>
        <ShapesPage title={LEVEL1_TITLE} onBack={onBack} onStart={() => setPage('practice')} />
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
            correct={correctCount}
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

        {/* A laptop, and a phone on its side: the molecule | the question, the options, the
            verdict and the action row, so the row is on screen with the molecule. */}
        <div
          ref={cardRef}
          className={`bg-white rounded-2xl shadow-lg p-4 sm:p-6 phone:p-3 ${
            wide
              ? 'grid grid-cols-2 gap-6 items-start'
              : 'phone-land:grid phone-land:grid-cols-2 phone-land:gap-x-4 phone-land:items-start'
          }`}
        >
          <div className="mb-6 rounded-xl border border-warm-200 bg-white p-3 sm:p-4 phone:mb-3 phone:p-2">
            <QuestionPicture picture={challenge.picture} settled={settled} />
          </div>

          <div>
            <p
              ref={questionRef}
              data-item-start
              className="text-warm-800 text-lg font-medium mb-4 phone:text-base phone:mb-3"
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
              className="mb-4 phone:mb-3"
            />

            {showHint && !answered && (
              <div
                ref={hintRef}
                tabIndex={-1}
                className="bg-yellow-50 border border-yellow-200 p-4 rounded-xl mb-4 focus:outline-none phone:p-3 phone:mb-3"
              >
                <span className="font-bold text-yellow-800">Vísbending: </span>
                <span className="text-yellow-900">{challenge.hint}</span>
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
                `Rétt!` or `Rangt` itself. The slip the question looks for comes with
                the answer, after the second wrong try. */}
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
                    explanation: reason(),
                    misconception: run.showAnswer ? challenge.slip : undefined,
                  }}
                  config={{
                    showExplanation: true,
                    showMisconceptions: run.showAnswer,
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
    </div>
  );
}
