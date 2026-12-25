/**
 * A level of teaching pages and choice questions (Stig 1 and Stig 3), as
 * docs/game-ux-standard.md lays a level out: pages that end `Áfram` and then `Byrja`, one
 * question at a time on the shared practice loop, and the shared result.
 *
 * A question's options each carry their own reason. A first wrong try is told what is
 * wrong with the option chosen and gets one second try; a second wrong try also prints the
 * answer. A right second try counts. Nothing is coloured right or wrong but the verdict.
 *
 * A level may end in items beyond the course (`extras`, Stig 3). They are no part of its
 * count: the result comes after the taught questions and offers them, they are taught on
 * pages of their own first, each carries the mark at its heading, and they lead back to the
 * same result (Siggi, 2026-12-23).
 */

import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';

import {
  ActionButton,
  ExtraMark,
  FeedbackPanel,
  OptionList,
  PracticeActions,
  ResultScreen,
  SectionBar,
  choiceReason,
  useRunWithExtras,
  type ReasonedOption,
} from '@shared/components';
import {
  useArmedAfter,
  revealSpan,
  shuffleArray,
  useIsPhone,
  useIsWide,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import { WholeNames } from './WholeNames';

/** One question of a level. */
export interface ChoiceItem {
  id: number;
  /** What kind of question it is, in a few words over it (`Nefna sameind`). */
  kind?: string;
  question: string;
  /** The formula the question is about, drawn large under it. */
  formula?: string;
  options: readonly ReasonedOption[];
}

/** One teaching page of a level. */
export interface TeachingPage {
  content: ReactNode;
  /**
   * A page whose point is to try things: until this is true, `waiting` stands where the
   * button will, saying what is left to try.
   */
  ready?: boolean;
  waiting?: string;
}

/** The part of a level that goes beyond the course: its own pages, then its own questions. */
export interface ChoiceExtras {
  pages: readonly TeachingPage[];
  items: readonly ChoiceItem[];
  /** The reference table under these questions, where it differs from the level's. */
  reference?: ReactNode;
}

/** What the menu gives every level. */
export interface LevelProps {
  /** Called once a run, when the result first opens. A right second try counts. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

interface ChoiceLevelProps extends LevelProps {
  /** The level's name: on its menu card, in its bar and on its result. */
  title: string;
  /** Taught before it is asked: the pages, in order. */
  pages: readonly TeachingPage[];
  items: readonly ChoiceItem[];
  /** A reference table under the questions. It must not hold an answer. */
  reference?: ReactNode;
  /** Questions beyond the course, opened from the result and never counted. */
  extras?: ChoiceExtras;
}

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

export function ChoiceLevel({
  title,
  pages,
  items,
  reference,
  extras,
  onBack,
  onComplete,
}: ChoiceLevelProps) {
  // The teaching pages come first, forward only; `pages.length` means the questions.
  const [page, setPage] = useState(0);
  // One item at a time, one second try, then the answer. The taught questions are one run
  // and the Ítarefni questions a second, uncounted one, opened from the result.
  const parts = useRunWithExtras(items.length, extras?.items.length ?? 0);
  const { run, showResult, correctCount, total } = parts;
  const { index, answered } = run;
  // The Ítarefni has pages of its own, read when it is opened; past the last, its questions.
  const extraPages = extras?.pages ?? [];
  const [extraPage, setExtraPage] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const phone = useIsPhone();
  const wide = useIsWide();

  const shownPage =
    page < pages.length
      ? pages[page]
      : parts.inExtras && extraPage < extraPages.length
        ? extraPages[extraPage]
        : null;
  const lastPage = parts.inExtras ? extraPage === extraPages.length - 1 : page === pages.length - 1;
  // What is on screen: a page, the result, or one of the two runs. A new run has a new key.
  const screen =
    page < pages.length ? `page-${page}` : shownPage ? `extra-page-${extraPage}` : parts.screenKey;
  const playing = !shownPage && !showResult;

  const asked = parts.inExtras && extras ? extras.items : items;
  const item = asked[index];
  // The data lists the answer first in most questions, so the options are shuffled once per
  // question and hold still while the student answers. An option's id is its place in the
  // shuffled list; its `correct` flag and its reason travel with it.
  const options = useMemo(
    () =>
      shuffleArray([...asked[index].options]).map((option, i) => ({ ...option, id: String(i) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new run shuffles again
    [asked, index, parts.screenKey]
  );
  const picked = options.find((option) => option.id === selected) ?? null;

  // A screen swap (a teaching page, the questions, the result, a new run) starts at the top
  // with the section's name focused. Each new question brings the card's top back and focuses
  // the question; on a phone in one jump, so the reveal below measures the page at rest.
  useScreenTop(screen, { anyWidth: true });
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true, gap: 0, instant: phone });
  const questionRef = useRef<HTMLDivElement>(null);
  const optionsRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // After Athuga: the question through Næsta if it fits, else the verdict at the top, and
  // focus on the verdict, never on Næsta, so a second Enter lands on nothing.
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
  // options, with the question over them.
  useRevealAfterCommit(
    retrying && !answered,
    () => ({
      bottom: checkRef.current,
      tops: [cardRef.current, questionRef.current],
      focus: optionsRef.current,
    }),
    { anyWidth: true }
  );
  // Each question, on a phone: the page moves just far enough to show Athuga with the
  // question over it.
  useEffect(() => {
    if (playing) revealSpan(checkRef.current, [cardRef.current, questionRef.current]);
  }, [playing, screen, index, cardRef]);

  // The result is recorded when its screen first opens: there is no button to "finish" a
  // level. The Ítarefni questions lead back to the same result, which is not recorded twice.
  const taughtDone = showResult || parts.inExtras;
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (taughtDone) report.current(correctCount, total);
  }, [taughtDone, correctCount, total]);

  // Áfram stands where the next page's button will, so the second tap of a double tap would
  // turn a page nobody has read. A press within 400 ms of a page opening is dropped.
  const armedPage = useArmedAfter(400, screen);

  const handleCheck = () => {
    if (answered || !picked) return;
    run.check(picked.correct);
  };
  const clearItem = () => {
    setSelected(null);
    setRetrying(false);
  };
  // The wrong choice is cleared, so Athuga is closed until another option is picked.
  const handleRetry = () => {
    setSelected(null);
    setRetrying(true);
    run.retry();
  };
  const handleNext = () => {
    clearItem();
    run.next();
  };
  const handleAgain = () => {
    clearItem();
    parts.restart();
  };
  const handleExtras = () => {
    clearItem();
    setExtraPage(0);
    parts.openExtras();
  };
  const turnPage = () => (parts.inExtras ? setExtraPage((n) => n + 1) : setPage((n) => n + 1));

  // --- Teaching pages ---
  if (shownPage) {
    const shown = shownPage;
    const waiting = shown.ready === false;
    return (
      <div className={PAGE}>
        <div className="mx-auto max-w-3xl">
          <SectionBar title={title} onBack={onBack} />
          <div className="mb-4 space-y-5 rounded-xl bg-white p-4 shadow-lg sm:p-6 md:p-8 phone:mb-3 phone:space-y-3 phone:p-3">
            {shown.content}
          </div>
          {waiting ? (
            <p role="status" data-waiting className="text-center text-sm text-warm-600">
              {shown.waiting}
            </p>
          ) : (
            <div className="flex">
              <ActionButton onClick={armedPage(turnPage)}>
                {lastPage ? 'Byrja' : 'Áfram'}
              </ActionButton>
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- Result ---
  if (showResult) {
    return (
      <div className={`${PAGE} flex items-center justify-center`}>
        <div className="w-full">
          <ResultScreen
            title={title}
            correct={correctCount}
            total={total}
            onMenu={onBack}
            onAgain={handleAgain}
            onExtras={parts.extraCount > 0 ? handleExtras : undefined}
          />
        </div>
      </div>
    );
  }

  // Short options (a prefix, a name, a formula) stand two by two; sentences one to a row.
  const short = options.every((option) => option.text.length <= 24);

  // --- Questions ---
  return (
    <div className={PAGE}>
      <div className={`mx-auto ${wide ? 'max-w-5xl' : 'max-w-3xl'}`}>
        <SectionBar
          title={title}
          onBack={onBack}
          position={{ current: index + 1, total: run.total }}
        />

        {/* A laptop, and a phone on its side: the question | the options, the verdict and the
            action row, so the row is on screen with the question. */}
        <div
          ref={cardRef}
          className={`rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3 ${
            wide
              ? 'grid grid-cols-2 items-start gap-6'
              : 'space-y-4 phone:space-y-3 phone-land:grid phone-land:grid-cols-2 phone-land:items-start phone-land:gap-x-4 phone-land:space-y-0'
          }`}
        >
          <div
            ref={questionRef}
            data-item-start
            className="rounded-xl border-2 border-warm-200 bg-warm-50 p-4 text-center focus:outline-none sm:p-6 phone:p-3"
          >
            {(item.kind || parts.inExtras) && (
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-warm-500">
                {item.kind}
                {parts.inExtras && (
                  <ExtraMark afterWords className="ml-2 align-middle normal-case tracking-normal" />
                )}
              </p>
            )}
            <h2 className="text-xl font-bold text-warm-800 md:text-2xl phone:text-lg">
              {item.question}
            </h2>
            {item.formula && (
              <p className="mt-2 break-words font-mono text-3xl font-bold text-warm-800 phone:text-2xl">
                {item.formula}
              </p>
            )}
          </div>

          <div className="space-y-4 phone:space-y-3">
            <OptionList
              groupRef={optionsRef}
              options={options.map(({ id, text }) => ({ id, label: text }))}
              label={item.question}
              selected={selected}
              onSelect={setSelected}
              disabled={answered}
              className={short ? 'grid-cols-2' : ''}
              centered={short}
            />

            {/* Athuga and Næsta are separate elements, never one button relabelled: the row
                after a check mounts with the verdict, and ignores a press for 400 ms. */}
            {!answered && (
              <PracticeActions
                run={run}
                onCheck={handleCheck}
                onRetry={handleRetry}
                onNext={handleNext}
                canCheck={picked !== null}
                checkRef={checkRef}
              />
            )}

            {/* The verdict: the region focus moves to after Athuga. The panel prints `Rétt!`
                or `Rangt` itself. */}
            {answered && picked && (
              <div
                ref={feedbackRef}
                tabIndex={-1}
                role="group"
                aria-label="Niðurstaða"
                className="focus:outline-none"
              >
                <FeedbackPanel
                  feedback={{
                    isCorrect: run.isRight,
                    explanation: choiceReason(picked, options, run.showAnswer),
                  }}
                  explanationView={
                    <WholeNames>{choiceReason(picked, options, run.showAnswer)}</WholeNames>
                  }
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

        {parts.inExtras ? (extras?.reference ?? reference) : reference}
      </div>
    </div>
  );
}
