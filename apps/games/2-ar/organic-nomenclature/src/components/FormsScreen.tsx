import { useRef } from 'react';

import {
  FeedbackPanel,
  HintButton,
  OptionList,
  PracticeActions,
  PracticeFrame,
  PredictionStep,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { useKept, useKeptMemo } from '@shared/hooks';
import {
  shuffleArray,
  useIsWide,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import {
  drawingQuestion,
  drawingSlip,
  FORMS_ITEMS,
  FORMS_TITLE,
  hintFor,
  judgeLetter,
  LETTER_NOTE,
  LETTER_OPTIONS,
  LETTER_QUESTION,
  NO_PICKS,
  NUMBERS_NEEDED,
  prioritySlip,
  shapelessName,
  twoForms,
  WHICH_NOTE,
  WHICH_QUESTION,
  whichAnswer,
  whichSlip,
  whyDrawing,
  whyLetter,
  whyWhich,
  type LetterPicks,
} from '../data/forms-practice';
import { ATOMIC_NUMBER, letterOf, priorityOn, type Letter } from '../utils/spatial';
import { FORMS_OPENINGS, type FormsOpening } from './FormsOpenings';
import { PriorityPicker, ShapeView } from './ShapeView';
import { WholeNames } from './WholeNames';

/**
 * Cis, trans, E og Z: eight items on the shapes a molecule has when something in it cannot
 * turn, with a prediction before each new idea. Two items on double bonds, two on rings, then
 * four where cis and trans run out and the student settles which group has priority.
 *
 * The shared practice loop (`docs/game-ux-standard.md`). On a letter item a wrong priority has
 * the second try; the letter is one of two, so a wrong letter under a right priority has not.
 */

interface Props {
  /** Called once per run, as the result opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

export function FormsScreen({ onComplete, onBack }: Props) {
  const [result, setResult] = useKept<number | null>('FormsScreen.result', null);
  const [round, setRound] = useKept('FormsScreen.round', 0);
  useScreenTop(result !== null ? 'done' : `play-${round}`, { anyWidth: true });

  if (result !== null) {
    return (
      <div className="mx-auto max-w-2xl">
        <ResultScreen
          title={FORMS_TITLE}
          correct={result}
          total={FORMS_ITEMS.length}
          onMenu={onBack}
          onAgain={() => {
            setResult(null);
            setRound((n) => n + 1);
          }}
        />
      </div>
    );
  }
  return (
    <Run
      key={round}
      // The predictions open a first run only.
      openings={round === 0 ? FORMS_OPENINGS : []}
      onBack={onBack}
      onDone={(correct) => {
        onComplete(correct, FORMS_ITEMS.length);
        setResult(correct);
      }}
    />
  );
}

function Run({
  openings,
  onBack,
  onDone,
}: {
  openings: readonly FormsOpening[];
  onBack: () => void;
  onDone: (correct: number) => void;
}) {
  const wide = useIsWide();
  const run = usePracticeRun(FORMS_ITEMS.length);
  const [seen, setSeen] = useKept('Run.seen', 0);
  const opening = openings[seen]?.before === run.index ? openings[seen] : null;
  const place = run.index + seen;
  const cardRef = useItemTop<HTMLDivElement>(place, { anyWidth: true, gap: 0 });

  return (
    <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-lg phone-land:max-w-2xl'}`}>
      <SectionBar
        title={FORMS_TITLE}
        onBack={onBack}
        position={{ current: place + 1, total: FORMS_ITEMS.length + openings.length }}
      />
      <div ref={cardRef}>
        {opening ? (
          <PredictionStep
            key={place}
            setup={opening.setup}
            question={opening.question}
            options={opening.options}
            outcome={opening.outcome}
            explanation={<WholeNames>{opening.explanation}</WholeNames>}
            onDone={() => setSeen(seen + 1)}
          >
            {opening.shown}
          </PredictionStep>
        ) : (
          <Item
            key={place}
            run={run}
            onNext={() => (run.isLast ? onDone(run.correctCount) : run.next())}
          />
        )}
      </div>
    </div>
  );
}

function Item({ run, onNext }: { run: ReturnType<typeof usePracticeRun>; onNext: () => void }) {
  const item = FORMS_ITEMS[run.index];
  const order = useKeptMemo(
    'Item.order',
    () => (item.kind === 'letter' ? [] : shuffleArray(item.shapes.map((_, index) => index))),
    [item]
  );
  const [ticked, setTicked] = useKept<ReadonlySet<number>>('Item.ticked', new Set());
  const [picked, setPicked] = useKept<number | null>('Item.picked', null);
  const [picks, setPicks] = useKept<LetterPicks>('Item.picks', NO_PICKS);
  const [hint, setHint] = useKept('Item.hint', false);
  const [retries, setRetries] = useKept('Item.retries', 0);
  const controlRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);

  // The hint opens above Athuga and its button goes: focus follows to the text.
  useRevealAfterCommit(hint, () => ({
    bottom: checkRef.current,
    tops: [controlRef.current, hintRef.current],
    focus: hintRef.current,
  }));

  const judged = item.kind === 'letter' ? judgeLetter(item, picks) : null;
  // The letter is one of two: once the priority is right, a wrong letter leaves only the other.
  const settled = run.answered && judged === 'letter';
  const canRetry = run.canRetry && !settled;
  const showAnswer = run.showAnswer || settled;

  const check = () => {
    if (item.kind === 'which')
      run.check(item.shapes.every((shape, index) => twoForms(shape) === ticked.has(index)));
    else if (item.kind === 'drawing') run.check(picked === 0);
    else run.check(judged === 'right');
  };
  const canCheck =
    item.kind === 'which'
      ? ticked.size > 0
      : item.kind === 'drawing'
        ? picked !== null
        : picks.left !== null && picks.right !== null && picks.letter !== null;

  const reason = (): string => {
    if (item.kind === 'which') {
      if (run.isRight) return whyWhich(item);
      return showAnswer
        ? `Rétt svar: ${whichAnswer(item)}. ${whyWhich(item)}`
        : whichSlip(item, ticked);
    }
    if (item.kind === 'drawing') {
      if (run.isRight) return whyDrawing(item);
      const slip = picked === null ? '' : drawingSlip(item.shapes[picked]);
      return showAnswer ? `${slip} Rétta teikningin er hér fyrir ofan. ${whyDrawing(item)}` : slip;
    }
    if (run.isRight) return whyLetter(item);
    return showAnswer
      ? `Rétt svar: ${letterOf(item.bond)}. ${whyLetter(item)}`
      : prioritySlip(item, picks);
  };

  /** The right drawing, or the double bond with the groups that have priority marked. */
  const answerView = !showAnswer ? null : item.kind === 'drawing' ? (
    <ShapeView shape={item.shapes[0]} />
  ) : item.kind === 'letter' && judged === 'priority' ? (
    <ShapeView
      shape={{ bond: item.bond }}
      marked={{ left: priorityOn(item.bond.left), right: priorityOn(item.bond.right) }}
    />
  ) : null;

  const choices =
    item.kind === 'letter' ? (
      <div className="space-y-3 phone:space-y-2">
        <PriorityPicker
          bond={item.bond}
          picks={picks}
          onPick={(side, index) => setPicks({ ...picks, [side]: index })}
          disabled={run.answered}
        />
        <OptionList
          options={LETTER_OPTIONS.map(({ id, label }) => ({ id, label }))}
          label={LETTER_QUESTION}
          selected={picks.letter}
          onSelect={(letter) => setPicks({ ...picks, letter: letter as Letter })}
          disabled={run.answered}
          centered
          className="grid-cols-2"
          optionClassName="phone:px-1"
        />
      </div>
    ) : (
      <OptionList
        options={order.map((index) => ({
          id: String(index),
          label: (
            <>
              <ShapeView shape={item.shapes[index]} />
              {/* Each molecule by the name that says nothing of its shape, so that the reason
                  under the verdict can speak of it. */}
              {item.kind === 'which' && (
                <span className="block text-sm">{shapelessName(item.shapes[index])}</span>
              )}
            </>
          ),
        }))}
        label={item.kind === 'which' ? WHICH_QUESTION : drawingQuestion(item)}
        {...(item.kind === 'which'
          ? {
              multiple: true as const,
              selected: new Set([...ticked].map(String)),
              onSelect: (id: string) => {
                const next = new Set(ticked);
                if (!next.delete(Number(id))) next.add(Number(id));
                setTicked(next);
              },
            }
          : {
              selected: picked === null ? null : String(picked),
              onSelect: (id: string) => setPicked(Number(id)),
            })}
        disabled={run.answered}
        centered
        className="grid-cols-2"
        optionClassName={`phone:px-1 ${item.kind === 'which' ? 'phone:flex-col phone:gap-1' : ''}`}
      />
    );

  return (
    <div className="rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3" data-forms-item={item.kind}>
      <PracticeFrame
        itemKey="item"
        answered={run.answered}
        retries={retries}
        retryFocus={() => controlRef.current}
        prompt={
          <div>
            <p className="text-lg font-bold text-warm-900 phone:text-base">
              <WholeNames>
                {item.kind === 'which'
                  ? WHICH_QUESTION
                  : item.kind === 'drawing'
                    ? drawingQuestion(item)
                    : LETTER_QUESTION}
              </WholeNames>
            </p>
            {item.kind !== 'drawing' && (
              <p className="mt-1 text-sm text-warm-700">
                {item.kind === 'which' ? WHICH_NOTE : LETTER_NOTE}
              </p>
            )}
            {item.kind === 'letter' && (
              <p className="mt-1 text-sm text-warm-700">
                Sætistölur:{' '}
                {NUMBERS_NEEDED.map((symbol, index) => (
                  <span key={symbol} className="whitespace-nowrap">
                    {index > 0 && ' · '}
                    {symbol} {ATOMIC_NUMBER[symbol]}
                  </span>
                ))}
              </p>
            )}
          </div>
        }
        control={
          <div ref={controlRef} tabIndex={-1} className="space-y-3 outline-none phone:space-y-2">
            {choices}
            {hint && !run.answered && (
              <div
                ref={hintRef}
                role="group"
                aria-label="Vísbending"
                tabIndex={-1}
                className="rounded-lg border border-yellow-300 bg-yellow-50 p-3 text-sm text-yellow-900 phone:p-2"
              >
                {hintFor(item)}
              </div>
            )}
          </div>
        }
        verdict={
          run.answered ? (
            <FeedbackPanel
              key={run.attempts}
              feedback={{ isCorrect: run.isRight, explanation: reason() }}
              explanationView={
                <>
                  {answerView}
                  <WholeNames>{reason()}</WholeNames>
                </>
              }
              config={{ showExplanation: true }}
            />
          ) : null
        }
        actions={
          <PracticeActions
            run={{ ...run, canRetry }}
            onCheck={check}
            onRetry={() => {
              run.retry();
              setRetries((n) => n + 1);
            }}
            onNext={onNext}
            canCheck={canCheck}
            secondary={hint ? null : <HintButton onClick={() => setHint(true)} />}
            checkRef={checkRef}
          />
        }
      />
    </div>
  );
}
