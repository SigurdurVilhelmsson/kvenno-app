/**
 * Teiknaðu ferilinn: the practice that stands before Nærmynd and the three levels.
 *
 * The student sketches a titration curve before seeing one: six points, set where they
 * think the pH will be. The real curve is then drawn over the sketch, with no right or
 * wrong, and the sketch stays on the graph through the rest of the round. A second sketch,
 * of the same amount of saltsýra, sets the question the items answer: why the curves
 * differ until the jump and not after it.
 *
 * The items stop at four places on the curve of ediksýra and ask two things at each: what
 * is in the flask, and how the pH is worked out from that. They are the shared practice
 * loop. Part 3 asks for the pH itself at four such places, in another titration.
 *
 * The sketches are predictions (`docs/game-ux-standard.md`): never counted, and asked in
 * the first round of a visit only. Every word comes from `data/ferill.ts` and every number
 * from `utils/ferill.ts`.
 */

import { useId, useLayoutEffect, useRef } from 'react';

import {
  FeedbackPanel,
  OptionList,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  usePracticeRun,
  VerdictDetail,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { focusTarget, useArmedAfter, useRevealAfterCommit, useScreenTop } from '@shared/utils';

import {
  answerOf,
  CLOSING,
  FERILL_TITLE,
  GLASS_NOTE,
  ITEMS,
  PLACE_NAMES,
  placedLine,
  SKETCH_AFTER,
  SKETCH_HOW,
  SKETCH_TASKS,
  sketchSummary,
  type FerillItem,
  type SketchTask,
} from '../data/ferill';
import {
  EMPTY_SKETCH,
  isComplete,
  placedCount,
  placePoint,
  PLACES,
  SKETCH_VOLUMES,
  type CurveId,
  type Sketch,
} from '../utils/ferill';
import { FerillGraph } from './FerillGraph';
import { FlaskGlass } from './FlaskGlass';
import { Symbols } from './Symbols';

const PAGE =
  'min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100 p-4 md:p-8 phone:px-3 phone:py-3';

const ORANGE =
  'w-full rounded-xl bg-kvenno-orange-600 px-3 py-3 font-bold text-white transition-colors hover:bg-kvenno-orange-700 disabled:cursor-not-allowed disabled:opacity-50';

interface FerillScreenProps {
  /** Called with the count as the result screen opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

export function FerillScreen({ onComplete, onBack }: FerillScreenProps) {
  const [result, setResult] = useKept<number | null>('FerillScreen.result', null);
  const [round, setRound] = useKept('FerillScreen.round', 0);
  /** The sketch of ediksýra, kept for the items of every round of the visit. */
  const [kept, setKept] = useKept<Sketch | null>('FerillScreen.kept', null);
  const total = ITEMS.length;

  useScreenTop(result !== null ? 'done' : `play-${round}`, { anyWidth: true });

  if (result !== null) {
    return (
      <ResultScreen
        title={FERILL_TITLE}
        correct={result}
        total={total}
        onMenu={onBack}
        onAgain={() => {
          setResult(null);
          setRound((n) => n + 1);
        }}
      >
        <p>{CLOSING}</p>
      </ResultScreen>
    );
  }

  return (
    <FerillRun
      key={round}
      sketches={round === 0 ? SKETCH_TASKS : []}
      kept={kept}
      onSketched={setKept}
      onBack={onBack}
      onDone={(correct) => {
        setResult(correct);
        onComplete(correct, total);
      }}
    />
  );
}

// ─────────────────────────────────────── the run ───────────────────────────────────────

interface FerillRunProps {
  sketches: readonly SketchTask[];
  kept: Sketch | null;
  /** The sketch of ediksýra is done. */
  onSketched: (sketch: Sketch) => void;
  onBack: () => void;
  onDone: (correct: number) => void;
}

function FerillRun({ sketches, kept, onSketched, onBack, onDone }: FerillRunProps) {
  const run = usePracticeRun(ITEMS.length);
  /** How many of the sketches have been read. */
  const [passed, setPassed] = useKept('FerillRun.passed', 0);
  const task = passed < sketches.length ? sketches[passed] : null;

  // Each sketch is a page of its own, and so are the items together.
  const pageKey = task ? `skissa-${task.curve}` : 'lidir';
  useScreenTop(pageKey, { anyWidth: true });
  // The card that opened the screen has gone with the menu, so its name takes focus.
  const boxRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    focusTarget(boxRef.current?.querySelector<HTMLElement>('h1'));
  }, []);

  return (
    <div className={PAGE}>
      <div ref={boxRef} className="mx-auto max-w-5xl" data-ferill-page={pageKey}>
        <SectionBar
          title={FERILL_TITLE}
          onBack={onBack}
          position={task ? undefined : { current: run.index + 1, total: run.total }}
        />
        {task ? (
          <SketchPage
            key={task.curve}
            task={task}
            behind={sketches.slice(0, passed).map((earlier) => earlier.curve)}
            onDone={(sketch) => {
              if (task.curve === 'ediksyra') onSketched(sketch);
              setPassed((n) => n + 1);
            }}
          />
        ) : (
          <Item
            item={ITEMS[run.index]}
            run={run}
            sketch={kept}
            onNext={() => (run.isLast ? onDone(run.correctCount) : run.next())}
          />
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────── a sketch ───────────────────────────────────────

interface SketchPageProps {
  task: SketchTask;
  /** The curves already seen, which stay on the graph behind this one. */
  behind: readonly CurveId[];
  onDone: (sketch: Sketch) => void;
}

/**
 * One sketch, laid out as the shared prediction is: on a laptop the graph stands on the
 * left and the words and the button on the right, on a phone the question, the graph and
 * the button follow each other. A phone on its side takes the laptop's two columns.
 */
function SketchPage({ task, behind, onDone }: SketchPageProps) {
  const [sketch, setSketch] = useKept<Sketch>('SketchPage.sketch', EMPTY_SKETCH);
  const [revealed, setRevealed] = useKept('SketchPage.revealed', false);
  const questionId = useId();
  const resultId = useId();
  const promptRef = useRef<HTMLDivElement>(null);
  const graphRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef<HTMLButtonElement>(null);

  // As after a prediction: focus goes to what happened, and a phone shows Áfram with as
  // much above it as fits.
  useRevealAfterCommit(revealed, () => ({
    bottom: doneRef.current,
    tops: [promptRef.current, graphRef.current, resultRef.current],
    focus: resultRef.current,
  }));
  const armed = useArmedAfter(400, revealed);

  return (
    <div
      className="mx-auto grid max-w-4xl gap-x-6 gap-y-3 rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:gap-y-2 phone:p-3 max-lg:max-w-lg lg:grid-cols-[3fr_2fr] lg:grid-rows-[auto_1fr] phone-land:max-w-none phone-land:grid-cols-[3fr_2fr] phone-land:grid-rows-[auto_1fr]"
      data-prediction
    >
      <div ref={promptRef} data-item-start>
        <p className="text-xs font-semibold uppercase tracking-wide text-kvenno-orange-700">Spá</p>
        <h2
          id={questionId}
          data-prediction-question
          className="mt-1 text-base font-semibold text-warm-800 sm:text-lg"
        >
          {task.question}
        </h2>
        <p className={`mt-1 text-sm text-warm-700 ${revealed ? 'phone:hidden' : ''}`}>
          {task.setup}
        </p>
      </div>
      <div
        ref={graphRef}
        className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1 phone-land:col-start-1 phone-land:row-span-2 phone-land:row-start-1"
      >
        <FerillGraph
          sketch={sketch}
          curves={revealed ? [...behind, task.curve] : behind}
          onPlace={
            revealed ? undefined : (index, pH) => setSketch((old) => placePoint(old, index, pH))
          }
        />
      </div>
      <div>
        {/* Two keys, so that the result is a new element: under reduced motion a reused one
            takes its padding a frame late, after the page has scrolled to its bottom. */}
        {revealed ? (
          <div
            key="result"
            ref={resultRef}
            role="group"
            tabIndex={-1}
            aria-labelledby={resultId}
            className="rounded-xl border-2 border-blue-200 bg-blue-50 p-3 text-sm text-blue-900 outline-none"
            data-sketch-result
          >
            <p id={resultId} className="font-bold">
              {SKETCH_AFTER}
            </p>
            <p className="mt-1">{sketchSummary(sketch, task.curve)}</p>
            <p className="mt-1">{task.explanation}</p>
          </div>
        ) : (
          <div key="how" className="text-sm text-warm-700">
            <p>{SKETCH_HOW}</p>
            <p className="mt-1 font-semibold text-warm-800" role="status">
              {placedLine(placedCount(sketch), SKETCH_VOLUMES.length)}
            </p>
          </div>
        )}
        {revealed ? (
          <button
            key="done"
            type="button"
            ref={doneRef}
            onClick={armed(() => onDone(sketch))}
            className={`mt-4 phone:mt-3 ${ORANGE}`}
          >
            Áfram
          </button>
        ) : (
          <button
            key="reveal"
            type="button"
            disabled={!isComplete(sketch)}
            onClick={() => setRevealed(true)}
            className={`mt-4 phone:mt-3 ${ORANGE}`}
          >
            Sjá hvað gerist
          </button>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────── an item ───────────────────────────────────────

interface ItemProps {
  item: FerillItem;
  run: ReturnType<typeof usePracticeRun>;
  /** The student's sketch, still on the graph; none where the round had none. */
  sketch: Sketch | null;
  onNext: () => void;
}

/** A method's name with its formula, which never breaks in the middle. */
function Method({ label }: { label: string }) {
  const [name, formula] = label.split(': ');
  return formula ? (
    <>
      <Symbols text={name} />:{' '}
      <span className="inline-block">
        <Symbols text={formula} />
      </span>
    </>
  ) : (
    name
  );
}

function Item({ item, run, sketch, onNext }: ItemProps) {
  const [picked, setPicked] = useKept<string | null>('Item.picked', null);
  /** What the last wrong try was told about itself. */
  const [said, setSaid] = useKept('Item.said', '');
  const [retries, setRetries] = useKept('Item.retries', 0);
  const groupRef = useRef<HTMLDivElement>(null);

  const drawn = item.options.some((option) => option.particles);

  const check = () => {
    if (picked === null || run.answered) return;
    const right = picked === item.right;
    setSaid(right ? '' : (item.options.find((option) => option.id === picked)?.look ?? ''));
    run.check(right);
  };

  const final = run.answered && (run.isRight || run.showAnswer);
  const explanation = !run.answered || run.isRight ? '' : run.showAnswer ? answer(item) : said;

  return (
    <div className="rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3" data-ferill-item={item.id}>
      <PracticeFrame
        itemKey={String(run.index)}
        answered={run.answered}
        retries={retries}
        retryFocus={() => groupRef.current}
        prompt={
          <div className="space-y-2 phone:space-y-1">
            <p className="text-sm font-semibold text-warm-600">{PLACE_NAMES[item.place]}</p>
            <FerillGraph
              height={168}
              sketch={sketch ?? undefined}
              curves={['ediksyra']}
              mark={PLACES[item.place]}
            />
            <h2 className="text-base font-semibold text-warm-900 sm:text-lg" data-item-question>
              {item.question}
            </h2>
          </div>
        }
        control={
          <div>
            <OptionList
              options={item.options.map(({ id, label, particles }) => ({
                id,
                label: particles ? <FlaskGlass particles={particles} /> : <Method label={label} />,
              }))}
              label={item.question}
              selected={picked}
              onSelect={setPicked}
              disabled={run.answered}
              groupRef={groupRef}
            />
            {drawn && <p className="mt-2 text-xs text-warm-600 phone:mt-1">{GLASS_NOTE}</p>}
          </div>
        }
        verdict={
          run.answered ? (
            <div className="space-y-2">
              <FeedbackPanel
                key={`${run.index}-${run.attempts}`}
                feedback={{ isCorrect: run.isRight, explanation }}
                explanationView={<Symbols text={explanation} />}
                config={{ showExplanation: true }}
              />
              {final && (
                <VerdictDetail>
                  <Symbols text={item.why} />
                </VerdictDetail>
              )}
            </div>
          ) : null
        }
        actions={
          <PracticeActions
            run={run}
            onCheck={check}
            onRetry={() => {
              run.retry();
              setRetries((n) => n + 1);
            }}
            onNext={() => {
              setPicked(null);
              setSaid('');
              onNext();
            }}
            canCheck={picked !== null}
          />
        }
      />
    </div>
  );
}

const answer = (item: FerillItem) => `Rétt svar: ${answerOf(item)}`;
