import { type ReactNode, useId, useRef } from 'react';

import {
  FeedbackPanel,
  HintButton,
  InfoBox,
  OptionList,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  Unbroken,
  usePracticeRun,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { shuffleArray, useIsWide, useRevealAfterCommit, useScreenTop } from '@shared/utils';

import {
  JAFNA_MYND_ITEMS,
  JAFNA_MYND_TITLE,
  PICK,
  TEACH,
  framesOf,
  optionsOf,
  pickedText,
  pictureLabel,
  questionOf,
  slipText,
  whyText,
  writtenAs,
  type JafnaMyndItem,
  type Sides,
} from '../data/jafna-mynd';
import { MoleculeUnit } from './MoleculeTray';

/**
 * Jafna og mynd: eight items on what an equation says about molecules. Two on a coefficient and a
 * subscript alone, then an equation to a picture and a picture to an equation by turns. The shared
 * practice loop (`docs/game-ux-standard.md`). A first wrong try is shown what the student's own
 * pick means, written out for a picture and drawn for an equation, never the answer.
 */

interface Props {
  /** Called with the count as the result screen opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

export function JafnaMyndScreen({ onComplete, onBack }: Props) {
  const [page, setPage] = useKept<'teach' | 'play'>('JafnaMyndScreen.page', 'teach');
  const [result, setResult] = useKept<number | null>('JafnaMyndScreen.result', null);
  const [round, setRound] = useKept('JafnaMyndScreen.round', 0);

  // Each of the three opens at its top with its heading focused.
  useScreenTop(result !== null ? 'done' : `${page}-${round}`, { anyWidth: true });

  if (result !== null) {
    return (
      <Page>
        <ResultScreen
          title={JAFNA_MYND_TITLE}
          correct={result}
          total={JAFNA_MYND_ITEMS.length}
          onMenu={onBack}
          onAgain={() => {
            setResult(null);
            setRound((n) => n + 1);
          }}
        />
      </Page>
    );
  }

  return (
    <Page>
      {page === 'teach' ? (
        <Teach onStart={() => setPage('play')} onBack={onBack} />
      ) : (
        <Run
          key={round}
          onBack={onBack}
          onDone={(correct) => {
            setResult(correct);
            onComplete(correct, JAFNA_MYND_ITEMS.length);
          }}
        />
      )}
    </Page>
  );
}

function Page({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 to-white px-3 py-4 sm:p-4 phone:pt-2">
      {children}
    </div>
  );
}

/**
 * The molecules of an equation, one frame for each, with the arrow between the two sides; or of
 * one term. Drawn with `span`s, since it stands in a button and in the verdict's sentence.
 */
function Mynd({ sides, small }: { sides: Sides; small: boolean }) {
  const equation = sides.right.length > 0;
  const group = (terms: Sides['left']) => (
    <span
      className={`flex min-w-0 flex-wrap items-center gap-1 ${equation ? 'flex-1' : 'justify-center'}`}
    >
      {framesOf(terms).map((molecule, i) => (
        <MoleculeUnit key={i} molecule={molecule} small={small} />
      ))}
    </span>
  );
  return (
    <span
      role="img"
      aria-label={pictureLabel(sides)}
      data-mynd
      className={`flex items-center gap-1.5 phone:gap-1 ${equation ? '' : 'justify-center'}`}
    >
      {group(sides.left)}
      {equation && (
        <>
          <span className="text-lg font-bold leading-none text-warm-500">→</span>
          {group(sides.right)}
        </>
      )}
    </span>
  );
}

/** What the two numbers count. */
function Rules() {
  return (
    <ul className="space-y-1.5">
      {TEACH.rules.map(({ name, text }) => (
        <li key={name}>
          <strong>{name}</strong> {text}
        </li>
      ))}
    </ul>
  );
}

function Teach({ onStart, onBack }: { onStart: () => void; onBack: () => void }) {
  const headings = useId();
  return (
    <div className="mx-auto max-w-lg">
      <SectionBar title={JAFNA_MYND_TITLE} onBack={onBack} />
      <div className="space-y-4 rounded-xl bg-white p-4 text-sm text-warm-800 shadow-lg sm:p-6 sm:text-base phone:space-y-3 phone:p-3">
        <section aria-labelledby={`${headings}-rules`} className="space-y-3 phone:space-y-2">
          <h2 id={`${headings}-rules`} className="text-lg font-bold text-warm-900">
            {TEACH.heading}
          </h2>
          <p>{TEACH.why}</p>
          <InfoBox kind="remember">
            <Rules />
          </InfoBox>
        </section>
        <section aria-labelledby={`${headings}-example`}>
          <h2 id={`${headings}-example`} className="font-bold text-warm-900">
            {TEACH.exampleHeading}
          </h2>
          <InfoBox className="mt-2 space-y-2 text-center">
            <p className="text-xl font-bold text-warm-900">{writtenAs(TEACH.example)}</p>
            <Mynd sides={TEACH.example} small={false} />
          </InfoBox>
          <p className="mt-2">
            <Unbroken text={TEACH.exampleText} />
          </p>
        </section>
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

/** An item in one line, for the result's list of what was missed. A picture is named by its reactants. */
function asked({ kind, sides }: JafnaMyndItem): string {
  if (kind === 'term') return `Hvaða mynd sýnir ${writtenAs(sides)}?`;
  if (kind === 'toPicture') return `Hvaða mynd á við jöfnuna ${writtenAs(sides)}?`;
  return `Hvaða jafna á við myndina af ${sides.left.map((term) => term.formula).join(' og ')}?`;
}

/** One round of the eight items. Each item's options are shuffled once, as the round opens. */
function Run({ onBack, onDone }: { onBack: () => void; onDone: (correct: number) => void }) {
  const run = usePracticeRun(JAFNA_MYND_ITEMS.length, {
    question: (i) => asked(JAFNA_MYND_ITEMS[i]),
  });
  const wide = useIsWide();
  const [orders] = useKept('Run.orders', () =>
    JAFNA_MYND_ITEMS.map((item) => shuffleArray(optionsOf(item)))
  );
  const [picked, setPicked] = useKept<string | null>('Run.picked', null);
  const [hint, setHint] = useKept('Run.hint', false);
  const [retries, setRetries] = useKept('Run.retries', 0);
  const optionsRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);

  // The hint opens between the options and Athuga, and its button goes: focus follows to the
  // text, and a phone keeps the hint and Athuga on screen.
  useRevealAfterCommit(hint, () => ({
    bottom: checkRef.current,
    tops: [optionsRef.current, hintRef.current],
    focus: hintRef.current,
  }));

  const item = JAFNA_MYND_ITEMS[run.index];
  const options = orders[run.index];
  const pick = options.find(({ id }) => id === picked);
  const toEquation = item.kind === 'toEquation';
  const label = toEquation ? PICK.equation : PICK.picture;
  const small = !wide;

  const next = () => {
    if (run.isLast) {
      onDone(run.correctCount);
      return;
    }
    run.next();
    setPicked(null);
    setHint(false);
  };

  // The panel prints `Rétt!` or `Rangt` itself; this is the reason under it. The equation a
  // student picked is drawn, so that it can be held against the picture above.
  const reason = run.isRight ? (
    <Unbroken text={whyText(item)} />
  ) : run.showAnswer ? (
    <>
      {'Rétt svar: '}
      {item.kind === 'toPicture' ? (
        <span className="my-1 block">
          <Mynd sides={item.sides} small={small} />
        </span>
      ) : (
        toEquation && <Unbroken text={`{${writtenAs(item.sides)}}. `} />
      )}
      <Unbroken text={whyText(item)} />
      {pick && pick.slip !== null && (
        <span className="mt-1.5 block" data-picked>
          <Unbroken text={pickedText(item, pick)} />
        </span>
      )}
    </>
  ) : pick && pick.slip !== null ? (
    <>
      <Unbroken text={slipText(item, pick)} />
      {toEquation && (
        <span className="mt-1.5 block">
          <Mynd sides={pick.sides} small={small} />
        </span>
      )}
    </>
  ) : null;

  return (
    <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-lg phone-land:max-w-2xl'}`}>
      <SectionBar
        title={JAFNA_MYND_TITLE}
        onBack={onBack}
        position={{ current: run.index + 1, total: run.total }}
      />
      <div className="rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3">
        <PracticeFrame
          itemKey={String(run.index)}
          answered={run.answered}
          retries={retries}
          retryFocus={() => optionsRef.current}
          prompt={
            <div
              className="rounded-xl border-2 border-warm-200 bg-warm-50 p-4 text-center phone:p-2.5"
              data-mynd-item={item.id}
            >
              <p
                className={
                  item.kind === 'term' ? 'text-lg font-bold text-warm-900' : 'text-warm-800'
                }
              >
                <Unbroken text={questionOf(item)} />
              </p>
              {item.kind === 'toPicture' && (
                <p className="mt-1 whitespace-nowrap text-lg font-bold text-warm-900">
                  {writtenAs(item.sides)}
                </p>
              )}
              {toEquation && (
                <div className="mt-2 text-left">
                  <Mynd sides={item.sides} small={small} />
                </div>
              )}
            </div>
          }
          control={
            <div className="space-y-3 phone:space-y-2">
              <OptionList
                options={options.map(({ id, sides }) => ({
                  id,
                  label: toEquation ? (
                    <span className="whitespace-nowrap">{writtenAs(sides)}</span>
                  ) : (
                    <Mynd sides={sides} small={small} />
                  ),
                }))}
                label={label}
                selected={picked}
                onSelect={setPicked}
                disabled={run.answered}
                groupRef={optionsRef}
                className="phone-land:gap-1.5"
                optionClassName="phone:px-2"
              />
              {hint && !run.answered && (
                <div
                  ref={hintRef}
                  role="group"
                  aria-label="Vísbending"
                  tabIndex={-1}
                  className="rounded-lg border border-yellow-300 bg-yellow-50 p-3 text-sm text-yellow-900 phone:p-2"
                  data-mynd-hint
                >
                  <Rules />
                </div>
              )}
            </div>
          }
          verdict={
            run.answered ? (
              <FeedbackPanel
                key={`${run.index}-${run.attempts}`}
                feedback={{ isCorrect: run.isRight, explanation: reason }}
                config={{ showExplanation: true }}
              />
            ) : null
          }
          actions={
            <PracticeActions
              run={run}
              onCheck={() => pick && run.check(pick.slip === null)}
              onRetry={() => {
                run.retry();
                setRetries((n) => n + 1);
              }}
              onNext={next}
              canCheck={picked !== null}
              secondary={hint ? null : <HintButton onClick={() => setHint(true)} />}
              checkRef={checkRef}
            />
          }
        />
      </div>
    </div>
  );
}
