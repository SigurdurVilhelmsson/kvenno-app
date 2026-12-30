/**
 * Formerki ΔS: what an equation says of the sign of ΔS, taught on one page and practised on
 * twelve equations.
 *
 * The opening finds what entropy counts, and the levels then hand the student ΔS° as a given
 * number. Between them stands what the book does in ch. 16.2 and the game had nowhere: reading
 * the sign off the equation, before any table. Each item asks for the reason and the sign
 * together, so a lucky guess at the sign is not a right answer.
 *
 * The items are the shared practice loop (`docs/game-ux-standard.md`). A first wrong try is told
 * what is wrong with the student's own reading and never the answer; a second prints it, with
 * the count and the book's value. The hint is the rule itself and costs nothing.
 */

import { useId, useRef } from 'react';

import {
  FeedbackPanel,
  HintButton,
  OptionList,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  Unbroken,
  usePracticeRun,
  VerdictDetail,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { useIsWide, useRevealAfterCommit, useScreenTop } from '@shared/utils';

import {
  CHANGE_QUESTION,
  CHANGES,
  EVEN_NOTE,
  HINT,
  ITEMS,
  PICTURE_CAPTION,
  PICTURED,
  RESULT,
  SIGN_QUESTION,
  SIGN_SLIP,
  SIGNS,
  TEACH,
  TITLE,
  answerText,
  countText,
  equationOf,
  slipText,
  sumText,
} from '../data/formerki';
import { changeOf, changeSlip, signOf, type Change, type Sign } from '../utils/entropy-sign';
import { ChangePicture, EntropyBars, EntropyScale } from './FormerkiViews';

interface Props {
  /** Called with the count as the result screen opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

export function FormerkiScreen({ onComplete, onBack }: Props) {
  const [page, setPage] = useKept<'teach' | 'play'>('FormerkiScreen.page', 'teach');
  const [result, setResult] = useKept<number | null>('FormerkiScreen.result', null);
  const [round, setRound] = useKept('FormerkiScreen.round', 0);

  // Each of the three opens at its top with its heading focused.
  useScreenTop(result !== null ? 'done' : `${page}-${round}`, { anyWidth: true });

  if (result !== null) {
    return (
      <div className="mx-auto max-w-3xl">
        <ResultScreen
          title={TITLE}
          correct={result}
          total={ITEMS.length}
          onMenu={onBack}
          onAgain={() => {
            setResult(null);
            setRound((n) => n + 1);
          }}
        >
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-warm-800">
              <Unbroken text={RESULT.heading} />
            </h3>
            <EntropyScale />
            <p className="text-warm-700">
              <Unbroken text={RESULT.closing} />
            </p>
          </div>
        </ResultScreen>
      </div>
    );
  }

  return page === 'teach' ? (
    <Teach onStart={() => setPage('play')} onBack={onBack} />
  ) : (
    <Run
      key={round}
      onBack={onBack}
      onDone={(correct) => {
        setResult(correct);
        onComplete(correct, ITEMS.length);
      }}
    />
  );
}

/** Why gas is counted first, and the three questions in their order. Not graded. */
function Teach({ onStart, onBack }: { onStart: () => void; onBack: () => void }) {
  const wide = useIsWide();
  const headings = useId();
  return (
    <div className="mx-auto max-w-5xl">
      <SectionBar title={TITLE} onBack={onBack} />
      <div className="space-y-4 rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:space-y-3 phone:p-3">
        <div className={wide ? 'grid grid-cols-2 items-start gap-6' : 'space-y-4 phone:space-y-3'}>
          <section aria-labelledby={`${headings}-gas`} className="space-y-3 phone:space-y-2">
            <h2 id={`${headings}-gas`} className="text-lg font-bold text-warm-900">
              {TEACH.gasHeading}
            </h2>
            {TEACH.gas.map((text) => (
              <p key={text} className="text-sm text-warm-800 sm:text-base">
                <Unbroken text={text} />
              </p>
            ))}
            <EntropyBars caption={<Unbroken text={TEACH.chart} />} />
          </section>
          <section
            aria-labelledby={`${headings}-rules`}
            className="rounded-xl border border-warm-200 bg-warm-50 p-4 text-warm-900 phone:p-3"
          >
            <h2 id={`${headings}-rules`} className="text-lg font-bold text-warm-900">
              {TEACH.ruleHeading}
            </h2>
            <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm sm:text-base">
              {TEACH.rules.map(({ question, answer }) => (
                <li key={question}>
                  <strong>{question}</strong>{' '}
                  <span className="block">
                    <Unbroken text={answer} />
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </div>
        <button
          type="button"
          onClick={onStart}
          className="game-btn w-full rounded-xl bg-kvenno-orange-600 px-4 py-3 font-bold text-white hover:bg-kvenno-orange-700"
        >
          Byrja
        </button>
      </div>
    </div>
  );
}

/** One round of the twelve equations. */
function Run({ onBack, onDone }: { onBack: () => void; onDone: (correct: number) => void }) {
  const run = usePracticeRun(ITEMS.length);
  const [change, setChange] = useKept<Change | null>('Run.change', null);
  const [sign, setSign] = useKept<Sign | null>('Run.sign', null);
  // What the last wrong try was told: kept, since the picks can change under it.
  const [said, setSaid] = useKept('Run.said', '');
  const [hint, setHint] = useKept('Run.hint', false);
  const [retries, setRetries] = useKept('Run.retries', 0);
  const firstRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);

  // The hint opens between the options and Athuga, and its button goes: focus follows to the
  // text, and a phone keeps the hint and Athuga on screen.
  useRevealAfterCommit(hint, () => ({
    bottom: checkRef.current,
    tops: [firstRef.current, hintRef.current],
    focus: hintRef.current,
  }));

  const item = ITEMS[run.index];
  const right = changeOf(item);
  /** The answer is out: right, or printed after a second wrong try. */
  const final = run.answered && (run.isRight || run.showAnswer);

  const check = () => {
    if (run.answered || change === null || sign === null) return;
    const slip = changeSlip(item, change);
    setSaid(slip ? slipText(slip) : SIGN_SLIP);
    run.check(slip === null && sign === signOf(right));
  };

  // Both picks stay, so the student changes the one that was wrong.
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
    setChange(null);
    setSign(null);
    setSaid('');
    setHint(false);
  };

  const explanation = run.isRight ? '' : run.showAnswer ? answerText(item) : said;

  return (
    <div className="mx-auto max-w-5xl">
      <SectionBar
        title={TITLE}
        onBack={onBack}
        position={{ current: run.index + 1, total: run.total }}
      />
      <div
        className="rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3"
        data-formerki-item={item.id}
      >
        <PracticeFrame
          itemKey={String(run.index)}
          answered={run.answered}
          retries={retries}
          retryFocus={() => firstRef.current}
          prompt={
            <div className="space-y-2 rounded-xl border-2 border-warm-200 bg-warm-50 p-4 phone:space-y-1 phone:p-2.5">
              <p className="text-sm text-warm-700" data-item-name>
                <Unbroken text={item.name} />
              </p>
              <p
                className="text-center font-mono text-lg font-semibold text-warm-900 phone:text-base phone-land:text-sm"
                data-item-equation
              >
                {equationOf(item)}
              </p>
              {run.index < PICTURED && <ChangePicture equation={item} caption={PICTURE_CAPTION} />}
            </div>
          }
          control={
            <div className="space-y-3 phone:space-y-2">
              <div>
                <p
                  aria-hidden="true"
                  className="mb-1.5 text-sm font-semibold text-warm-800 phone:mb-1"
                >
                  {CHANGE_QUESTION}
                </p>
                <OptionList
                  options={CHANGES}
                  label={CHANGE_QUESTION}
                  selected={change}
                  onSelect={(id) => setChange(id as Change)}
                  disabled={run.answered}
                  groupRef={firstRef}
                  className="grid-cols-2 [&>*:last-child]:col-span-2"
                />
              </div>
              <div>
                <p
                  aria-hidden="true"
                  className="mb-1.5 text-sm font-semibold text-warm-800 phone:mb-1"
                >
                  {SIGN_QUESTION}
                </p>
                <OptionList
                  options={SIGNS}
                  label={SIGN_QUESTION}
                  selected={sign}
                  onSelect={(id) => setSign(id as Sign)}
                  disabled={run.answered}
                  className="grid-cols-3"
                  centered
                />
              </div>
              {hint && !run.answered && (
                <div
                  ref={hintRef}
                  role="group"
                  aria-label="Vísbending"
                  tabIndex={-1}
                  className="space-y-1 rounded-lg border border-yellow-300 bg-yellow-50 p-3 text-sm text-yellow-900 phone:p-2"
                  data-formerki-hint
                >
                  {HINT.map((line) => (
                    <p key={line}>
                      <Unbroken text={line} />
                    </p>
                  ))}
                </div>
              )}
            </div>
          }
          verdict={
            run.answered ? (
              <div className="space-y-2">
                <FeedbackPanel
                  key={`${run.index}-${run.attempts}`}
                  feedback={{ isCorrect: run.isRight, explanation }}
                  config={{ showExplanation: true }}
                />
                {final && (
                  <VerdictDetail>
                    <p>
                      <Unbroken text={countText(item)} />{' '}
                      {right === 'gasEven' ? EVEN_NOTE : item.note}
                    </p>
                    <p className="mt-1 font-mono text-xs sm:text-sm" data-formerki-sum>
                      <Unbroken text={sumText(item)} />
                    </p>
                  </VerdictDetail>
                )}
              </div>
            ) : null
          }
          actions={
            <PracticeActions
              run={run}
              onCheck={check}
              onRetry={retry}
              onNext={next}
              canCheck={change !== null && sign !== null}
              secondary={hint ? null : <HintButton onClick={() => setHint(true)} />}
              checkRef={checkRef}
            />
          }
        />
      </div>
    </div>
  );
}
