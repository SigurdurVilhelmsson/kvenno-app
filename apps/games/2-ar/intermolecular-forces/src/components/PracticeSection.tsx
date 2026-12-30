/**
 * A practice beside the levels (Fasabreytingar og fasarit, Samþynningareiginleikar): a teaching
 * page ending `Byrja`, then one question at a time on the shared practice loop, ending in the
 * shared result (docs/game-ux-standard.md). The questions are typed numbers and choices; what
 * each one asks, its key and its working come from the screen that owns it.
 */

import { type ReactNode, useEffect, useRef } from 'react';

import {
  ActionButton,
  FeedbackPanel,
  OptionList,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { useKept, useKeptMemo } from '@shared/hooks';
import {
  DECIMAL_INPUT_PROPS,
  parseStudentNumber,
  shuffleArray,
  useArmedSince,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
  isEnterPress,
} from '@shared/utils';

interface AskedBase {
  id: string;
  /** What is given, read before the question. */
  setting: string;
  /** Constants and molar masses the working needs, so nobody has to look them up. */
  given?: string;
  question: string;
  /** Where in the book the item is from. */
  source: string;
  /** The working, printed with the last verdict. */
  working: readonly string[];
}

/** A number typed in a unit. */
export interface AskedNumber extends AskedBase {
  kind: 'tala';
  unit: string;
  /** The key as it is printed, without its unit. */
  answer: string;
  isRight: (value: number) => boolean;
  /** The slip behind a wrong number, where it can be told. It never states the key. */
  slip: (value: number) => string | null;
  /** The method, said after a first wrong try whose slip cannot be told. */
  method: string;
}

/** One of a few options. The first is the right one; the screen shuffles them. */
export interface AskedChoice extends AskedBase {
  kind: 'val';
  /** A wrong option's `slip` says what is wrong with it and no more. */
  options: readonly { text: string; slip?: string }[];
}

export type Asked = AskedNumber | AskedChoice;

/** What every practice screen is given by the menu. */
export interface PracticeScreenProps {
  onBack: () => void;
  /** Called once, when the result opens. A right second try counts. */
  onComplete: (correct: number, total: number) => void;
}

interface Props extends PracticeScreenProps {
  /** The section's name: on its menu card, in its bar and on its result. */
  title: string;
  items: readonly Asked[];
  /** The teaching page: what is taught before it is asked. */
  children: ReactNode;
  /** One sentence under the result. */
  summary: string;
}

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

export function PracticeSection({ title, items, children, summary, onBack, onComplete }: Props) {
  // Taught before it is asked: the teaching page, then the questions.
  const [phase, setPhase] = useKept<'skilja' | 'aefa'>('PracticeSection.phase', 'skilja');
  // Opened again from a question, the page leads back to it and starts nothing.
  const [begun, setBegun] = useKept('PracticeSection.begun', false);
  // One item at a time, one second try, then the answer (docs/game-ux-standard.md).
  const run = usePracticeRun(items.length);
  const { index, answered, done, correctCount, total } = run;
  const [typed, setTyped] = useKept('PracticeSection.typed', '');
  const [chosen, setChosen] = useKept<string | null>('PracticeSection.chosen', null);
  const [slip, setSlip] = useKept<string | null>('PracticeSection.slip', null);
  const [invalid, setInvalid] = useKept<string | null>('PracticeSection.invalid', null);
  const [retrying, setRetrying] = useKept('PracticeSection.retrying', false);
  const [round, setRound] = useKept('PracticeSection.round', 0);
  const item = items[index];

  // The data lists the right option first, so the options are shuffled once per question and
  // hold still while the student answers. An option's id is its place in this list.
  const options = useKeptMemo(
    'PracticeSection.options',
    () =>
      item.kind === 'val'
        ? shuffleArray([...item.options]).map((option, i) => ({
            id: String(i),
            text: option.text,
            slip: option.slip,
            correct: option.text === item.options[0].text,
          }))
        : [],

    [item, round]
  );
  const picked = options.find((option) => option.id === chosen) ?? null;
  // Two options leave nothing for a second try but the other one.
  const oneTry = item.kind === 'val' && item.options.length <= 2;
  const actionsRun = { ...run, canRetry: run.canRetry && !oneTry };
  // The verdict on screen is the last one for this question: the answer and its working are
  // printed after a right answer or a second wrong one.
  const settled = answered && (run.isRight || run.showAnswer || oneTry);

  // A screen swap (the teaching page, the questions, the result, a new run) starts at the top
  // with the section's name focused; each new question brings the card's top back and
  // focuses it.
  useScreenTop(phase === 'skilja' ? 'skilja' : done ? 'done' : `aefa-${round}`, {
    anyWidth: true,
  });
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true });
  const questionRef = useRef<HTMLDivElement>(null);
  const answerRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const verdictRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // After Athuga: the question through Næsta if it fits, else the answer, else the verdict at
  // the top; focus on the verdict, not on Næsta. At any width, so a laptop shows the verdict
  // and the action row together.
  useRevealAfterCommit(
    answered,
    () => ({
      bottom: nextRef.current,
      tops: [questionRef.current, answerRef.current, verdictRef.current],
      focus: verdictRef.current,
    }),
    { anyWidth: true }
  );
  // "Reyna aftur" takes the verdict away: focus returns to the answer, not to <body>.
  useRevealAfterCommit(
    retrying && !answered,
    () => ({
      bottom: checkRef.current,
      tops: [questionRef.current],
      focus: fieldRef.current ?? answerRef.current,
    }),
    { anyWidth: true }
  );

  // The result is recorded when its screen opens: there is no button to "finish" the practice.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  // The row under the verdict is a second <PracticeActions>, so its guard against a double
  // press does not reach the Athuga that comes back above it. A typed number stays for the second
  // try, so the screen drops a check within 400 ms of "Reyna aftur" itself: it would spend
  // that try unchanged.
  const afterRetry = useArmedSince();
  const handleCheck = afterRetry.guard(() => {
    if (answered) return;
    if (item.kind === 'val') {
      if (picked) run.check(picked.correct);
      return;
    }
    const value = parseStudentNumber(typed);
    // Text that is not a number is asked for again and uses no try.
    if (!Number.isFinite(value)) {
      setInvalid(`Skrifaðu svarið sem tölu í ${item.unit}, t.d. 12,5.`);
      return;
    }
    setInvalid(null);
    setSlip(item.slip(value));
    run.check(item.isRight(value));
  });
  const clearItem = () => {
    setTyped('');
    setChosen(null);
    setSlip(null);
    setInvalid(null);
    setRetrying(false);
  };
  // A typed answer stays for the second try, to be corrected; a choice is cleared.
  const handleRetry = () => {
    afterRetry.mark();
    run.retry();
    setChosen(null);
    setRetrying(true);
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

  /** The reason under the verdict. The first wrong one says what is wrong, not the answer. */
  const reason = (): string => {
    const worked = item.working.join('\n');
    if (run.isRight) return worked;
    const wrong = item.kind === 'tala' ? slip : (picked?.slip ?? null);
    if (!settled) return wrong ?? (item.kind === 'tala' ? item.method : '');
    const answer = item.kind === 'tala' ? `${item.answer} ${item.unit}` : item.options[0].text;
    return [`Rétt svar: ${answer}${/[.!?]$/.test(answer) ? '' : '.'}`, wrong, worked]
      .filter(Boolean)
      .join('\n');
  };

  // --- Teaching page ---
  if (phase === 'skilja') {
    return (
      <div className={PAGE}>
        <div className="mx-auto max-w-3xl">
          <SectionBar title={title} onBack={onBack} />
          <div className="mb-4 space-y-5 rounded-xl bg-white p-4 shadow-lg sm:p-6 md:p-8 phone:mb-3 phone:space-y-3 phone:p-3">
            {children}
          </div>
          <div className="flex">
            <ActionButton
              onClick={() => {
                setBegun(true);
                setPhase('aefa');
              }}
            >
              {begun ? 'Áfram' : 'Byrja'}
            </ActionButton>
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
            title={title}
            correct={correctCount}
            total={total}
            onMenu={onBack}
            onAgain={handleAgain}
          >
            {summary}
          </ResultScreen>
        </div>
      </div>
    );
  }

  // --- Practice ---
  return (
    <div className={PAGE}>
      <div className="mx-auto max-w-3xl">
        <SectionBar title={title} onBack={onBack} position={{ current: index + 1, total }} />
        <div ref={cardRef} className="space-y-3 rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3">
          {/* The item starts at its setting: two questions in a row may ask the same thing of
              different solutions, so the setting is part of what a new item is. */}
          <div ref={questionRef} data-item-start className="space-y-2 focus:outline-none">
            <p className="text-sm text-warm-700">{item.setting}</p>
            <h2 className="text-lg font-bold text-warm-800">{item.question}</h2>
            {item.given && (
              <p data-given className="text-sm text-warm-600 phone:text-xs">
                <span className="font-semibold">Gefið:</span> {item.given}
              </p>
            )}
          </div>

          {item.kind === 'tala' ? (
            <div ref={answerRef} className="flex flex-wrap items-center gap-2">
              <input
                ref={fieldRef}
                {...DECIMAL_INPUT_PROPS}
                autoComplete="off"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                // Enter presses Athuga itself: an empty field checks nothing, as the disabled
                // button does, and the check is guarded after "Reyna aftur" either way.
                onKeyDown={(e) => {
                  if (!isEnterPress(e)) return;
                  e.preventDefault();
                  checkRef.current?.click();
                }}
                enterKeyHint="done"
                disabled={answered}
                aria-label={`Svar í ${item.unit}`}
                className="w-36 min-w-0 rounded-lg border-2 border-warm-300 px-3 py-2 text-center font-mono text-lg focus:border-kvenno-orange focus:outline-none disabled:bg-warm-100"
              />
              <span className="font-mono text-warm-700">{item.unit}</span>
            </div>
          ) : (
            <OptionList
              groupRef={answerRef}
              options={options.map(({ id, text }) => ({ id, label: text }))}
              selected={chosen}
              onSelect={setChosen}
              disabled={answered}
              label={item.question}
            />
          )}

          {!answered && invalid && (
            <p role="alert" className="text-sm font-semibold text-amber-800">
              {invalid}
            </p>
          )}

          {/* Athuga and Næsta are separate elements, never one button relabelled: the row
              after a check mounts with the verdict, and ignores a press for 400 ms. */}
          {!answered && (
            <PracticeActions
              run={actionsRun}
              onCheck={handleCheck}
              onRetry={handleRetry}
              onNext={handleNext}
              canCheck={item.kind === 'tala' ? typed.trim() !== '' : picked !== null}
              checkRef={checkRef}
            />
          )}

          {/* The verdict: the region focus moves to after Athuga. The panel prints `Rétt!` or
              `Rangt` itself. */}
          {answered && (
            <div
              ref={verdictRef}
              role="group"
              tabIndex={-1}
              aria-label="Niðurstaða"
              className="focus:outline-none"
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
              {settled && <p className="mt-2 text-xs text-warm-600">Heimild: {item.source}.</p>}
            </div>
          )}

          {answered && (
            <PracticeActions
              run={actionsRun}
              onCheck={handleCheck}
              onRetry={handleRetry}
              onNext={handleNext}
              nextRef={nextRef}
            />
          )}
        </div>

        {/* The way back to the teaching page; the run keeps its place. */}
        <div className="mt-3 text-center">
          <button
            type="button"
            onClick={() => setPhase('skilja')}
            className="text-sm text-warm-600 underline hover:text-warm-800 pointer-coarse:-my-3 pointer-coarse:py-3"
          >
            Skýring
          </button>
        </div>
      </div>
    </div>
  );
}
