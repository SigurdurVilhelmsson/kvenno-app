import { useMemo, useRef } from 'react';

import {
  ActionButton,
  FeedbackPanel,
  HintButton,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  Unbroken,
  usePracticeRun,
} from '@shared/components';
import { LineView } from '@shared/components/LineDrawing';
import { useKept } from '@shared/hooks';
import { useIsWide, useItemTop, useRevealAfterCommit, useScreenTop } from '@shared/utils';

import {
  answer,
  carbonInWords,
  describe,
  ENDINGS,
  EXAMPLE,
  EXAMPLE_NAME,
  HINT,
  isRight,
  press,
  reshape,
  slip,
  START,
  STRUCTURE_TITLE,
  STRUCTURES,
  targetName,
  toolLine,
  TOOLS,
  whyRight,
  type Change,
  type Tool,
} from '../data/structure-practice';
import { build, type Structure } from '../utils/structure';
import { WholeNames } from './WholeNames';

/**
 * Frá nafni til byggingar: eight names, each built as a line drawing. The student settles the
 * chain or the ring and its number of carbons, picks a group and presses the carbon it goes on.
 *
 * A teaching page reads one name from its end, then the shared practice loop
 * (`docs/game-ux-standard.md`). A first wrong structure is told its own name, and stays as
 * built for the second try. Any drawing of the right molecule is right, whichever way its
 * carbons are counted.
 */

interface Props {
  /** Called once per run, as the result opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

export function StructureScreen({ onComplete, onBack }: Props) {
  // Taught before it is asked, on the first run only.
  const [taught, setTaught] = useKept('StructureScreen.taught', false);
  const [result, setResult] = useKept<number | null>('StructureScreen.result', null);
  const [round, setRound] = useKept('StructureScreen.round', 0);
  useScreenTop(!taught ? 'kennsla' : result !== null ? 'done' : `play-${round}`, {
    anyWidth: true,
  });

  if (!taught) return <Teaching onBack={onBack} onStart={() => setTaught(true)} />;
  if (result !== null) {
    return (
      <div className="mx-auto max-w-2xl">
        <ResultScreen
          title={STRUCTURE_TITLE}
          correct={result}
          total={STRUCTURES.length}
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
      onBack={onBack}
      onDone={(correct) => {
        onComplete(correct, STRUCTURES.length);
        setResult(correct);
      }}
    />
  );
}

/** A structure with its carbons numbered: pressed on, or as a picture. */
function StructureView({
  structure,
  onPress,
  compact,
  rootRef,
}: {
  structure: Structure;
  /** Called with the number of the carbon pressed. Without it, a picture. */
  onPress?: (at: number) => void;
  compact?: boolean;
  rootRef?: React.Ref<HTMLDivElement>;
}) {
  const { mol, carbons } = useMemo(() => build(structure), [structure]);
  const numbers = new Map(carbons.map((id, index) => [id, index + 1]));
  return (
    <div className="overflow-x-auto">
      <LineView
        mol={mol}
        label={describe(structure)}
        numbers={numbers}
        compact={compact}
        rootRef={rootRef}
        {...(onPress
          ? {
              choose: carbons,
              onTap: (id: number) => onPress(numbers.get(id)!),
              carbonLabel: (id: number) => carbonInWords(structure, numbers.get(id)!),
            }
          : { parent: carbons })}
      />
    </div>
  );
}

function Teaching({ onBack, onStart }: { onBack: () => void; onStart: () => void }) {
  return (
    <div className="mx-auto max-w-4xl">
      <SectionBar title={STRUCTURE_TITLE} onBack={onBack} />
      <div className="space-y-5 rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:space-y-4 phone:p-3">
        <div>
          <h2 className="text-xl font-bold text-warm-800 phone:text-lg">Lestu nafnið aftan frá</h2>
          <p className="mt-2 text-warm-700">
            Aftast er það sem ræður mestu í nafninu og fremst eru hliðarhóparnir.
          </p>
        </div>
        <div className="rounded-xl border-2 border-warm-200 bg-warm-50 p-4 phone:p-3">
          <p className="text-center text-2xl font-bold text-warm-800 phone:text-xl">
            {EXAMPLE_NAME}
          </p>
          <div className="mt-2 grid items-center gap-4 md:grid-cols-2 phone:gap-2">
            <ul className="space-y-1 text-sm text-warm-700">
              <li>
                <strong>-2-ól</strong> er aðalhópurinn: <Unbroken text="OH er á {kolefni 2.}" />
              </li>
              <li>
                <strong>hexan</strong> er keðjan: sex kolefni og aðeins eintengi á milli þeirra.
              </li>
              <li>
                <strong>4-metýl</strong> er hliðarhópur: <Unbroken text="CH₃ er á {kolefni 4.}" />
              </li>
              <li>
                <strong>5-klór</strong> er hliðarhópur: <Unbroken text="Cl er á {kolefni 5.}" />
              </li>
            </ul>
            <StructureView structure={EXAMPLE} />
          </div>
        </div>
        <div className="grid gap-5 md:grid-cols-2 phone:gap-4">
          <div>
            <h3 className="font-bold text-warm-800">Svona byggir þú sameindina</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-warm-700">
              <li>Veldu keðju eða hring og fjölda kolefna.</li>
              <li>
                Veldu hóp og ýttu á kolefnið sem hann á að fara á. Ýttu aftur til að taka hann af.
              </li>
              <li>Þú mátt telja kolefnin frá hvorum enda sem er, ef sameindin verður sú sama.</li>
            </ul>
          </div>
          <div>
            <h3 className="font-bold text-warm-800">Það sem endingin segir</h3>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm text-warm-700">
              {ENDINGS.map(({ name, text }) => (
                <div key={name} className="contents">
                  <dt className="font-bold">{name}</dt>
                  <dd>{text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
        <div className="flex">
          <ActionButton onClick={onStart}>Byrja</ActionButton>
        </div>
      </div>
    </div>
  );
}

function Run({ onBack, onDone }: { onBack: () => void; onDone: (correct: number) => void }) {
  const wide = useIsWide();
  const run = usePracticeRun(STRUCTURES.length, { question: (i) => `Byggðu ${targetName(i)}` });
  const cardRef = useItemTop<HTMLDivElement>(run.index, { anyWidth: true, gap: 0 });
  return (
    <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-lg phone-land:max-w-2xl'}`}>
      <SectionBar
        title={STRUCTURE_TITLE}
        onBack={onBack}
        position={{ current: run.index + 1, total: STRUCTURES.length }}
      />
      <div ref={cardRef}>
        <Item
          key={run.index}
          run={run}
          onNext={() => (run.isLast ? onDone(run.correctCount) : run.next())}
        />
      </div>
    </div>
  );
}

const KINDS = [
  { id: 'chain', label: 'Keðja' },
  { id: 'ring', label: 'Hringur' },
] as const;

const BUTTON =
  'min-h-11 min-w-11 rounded-lg border-2 px-2 text-sm font-semibold transition-colors disabled:cursor-default disabled:opacity-60';
const chosen = (on: boolean) =>
  on
    ? 'border-kvenno-orange bg-orange-50 text-warm-900'
    : 'border-warm-200 bg-white text-warm-700 enabled:hover:border-warm-400';
const GREY = 'border-warm-200 bg-warm-100 text-warm-800 enabled:hover:bg-warm-200';

function Item({ run, onNext }: { run: ReturnType<typeof usePracticeRun>; onNext: () => void }) {
  const target = STRUCTURES[run.index];
  const name = targetName(run.index);
  const [structure, setStructure] = useKept<Structure>('Item.structure', START);
  const [tool, setTool] = useKept<Tool>('Item.tool', 'metyl');
  // What the last press did. Null until a press, or once another tool is picked.
  const [said, setSaid] = useKept<string | null>('Item.said', null);
  const [hint, setHint] = useKept('Item.hint', false);
  const [retries, setRetries] = useKept('Item.retries', 0);
  const drawingRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);

  // The hint opens above Athuga and its button goes: focus follows to the text.
  useRevealAfterCommit(hint, () => ({
    bottom: checkRef.current,
    tops: [drawingRef.current, hintRef.current],
    focus: hintRef.current,
  }));

  const make = (change: Change) => {
    setStructure(change.structure);
    setSaid(change.said);
  };

  const reason = run.isRight
    ? whyRight(structure, target)
    : run.showAnswer
      ? answer(structure, target)
      : slip(structure, target);

  return (
    <div className="rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3" data-structure-item>
      <PracticeFrame
        itemKey="item"
        answered={run.answered}
        retries={retries}
        retryFocus={() => drawingRef.current}
        prompt={
          <div className="space-y-2">
            <div className="text-center">
              <p className="text-sm text-warm-700">Byggðu þessa sameind:</p>
              <p
                data-target-name
                className={`font-bold leading-tight text-warm-900 ${
                  // The longest name stands on one line too.
                  name.length > 24 ? 'text-xl phone:text-base' : 'text-2xl phone:text-lg'
                }`}
              >
                {name}
              </p>
            </div>
            {/* As high as most structures get, so that the controls under it stand still. */}
            <div className="flex min-h-44 items-center justify-center rounded-lg bg-warm-50">
              <div className="min-w-0 max-w-full">
                <StructureView
                  structure={structure}
                  rootRef={drawingRef}
                  onPress={run.answered ? undefined : (at) => make(press(structure, tool, at))}
                />
              </div>
            </div>
            {!run.answered && (
              <p role="status" className="min-h-5 text-sm text-warm-700">
                {said ?? toolLine(tool)}
              </p>
            )}
          </div>
        }
        control={
          // Once answered a laptop keeps the controls, so that the action row stands still. On a
          // phone they leave the room to the verdict.
          <div className={`space-y-3 phone:space-y-2 ${run.answered ? 'phone:hidden' : ''}`}>
            <div className="flex items-center justify-between gap-2">
              <div role="group" aria-label="Keðja eða hringur" className="flex gap-1.5">
                {KINDS.map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={structure.kind === id}
                    disabled={run.answered}
                    onClick={() => structure.kind !== id && make(reshape(structure, { kind: id }))}
                    className={`${BUTTON} ${chosen(structure.kind === id)}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div role="group" aria-label="Fjöldi kolefna" className="flex items-center">
                <button
                  type="button"
                  aria-label="Fjarlægja kolefni"
                  disabled={run.answered}
                  onClick={() => make(reshape(structure, { size: structure.size - 1 }))}
                  className={`${BUTTON} ${GREY}`}
                >
                  −
                </button>
                <span className="w-14 text-center text-xs leading-tight text-warm-700">
                  <span className="block text-base font-bold text-warm-900">{structure.size}</span>
                  kolefni
                </span>
                <button
                  type="button"
                  aria-label="Bæta við kolefni"
                  disabled={run.answered}
                  onClick={() => make(reshape(structure, { size: structure.size + 1 }))}
                  className={`${BUTTON} ${GREY}`}
                >
                  +
                </button>
              </div>
            </div>
            <div
              role="group"
              aria-label="Það sem þú setur á kolefni"
              className="grid grid-cols-[1fr_1.3fr_1.5fr_1fr_1fr] gap-1.5 phone:flex phone:flex-wrap"
            >
              {TOOLS.map(({ id, label, spoken }) => (
                <button
                  key={id}
                  type="button"
                  aria-label={spoken}
                  aria-pressed={tool === id}
                  disabled={run.answered}
                  onClick={() => {
                    setTool(id);
                    setSaid(null);
                  }}
                  className={`${BUTTON} grow whitespace-nowrap ${chosen(tool === id)}`}
                >
                  {label}
                </button>
              ))}
            </div>
            {hint && !run.answered && (
              <div
                ref={hintRef}
                role="group"
                aria-label="Vísbending"
                tabIndex={-1}
                className="rounded-lg border border-yellow-300 bg-yellow-50 p-3 text-sm text-yellow-900 phone:p-2"
              >
                {HINT}
              </div>
            )}
          </div>
        }
        verdict={
          run.answered ? (
            <FeedbackPanel
              key={run.attempts}
              feedback={{ isCorrect: run.isRight, explanation: reason }}
              explanationView={
                <>
                  {run.showAnswer && <StructureView structure={target} compact />}
                  <WholeNames>{reason}</WholeNames>
                </>
              }
              config={{ showExplanation: true }}
            />
          ) : null
        }
        actions={
          <PracticeActions
            run={run}
            onCheck={() => run.check(isRight(structure, target))}
            onRetry={() => {
              run.retry();
              setRetries((n) => n + 1);
            }}
            onNext={onNext}
            canCheck={JSON.stringify(structure) !== JSON.stringify(START)}
            secondary={hint ? null : <HintButton onClick={() => setHint(true)} />}
            checkRef={checkRef}
          />
        }
      />
    </div>
  );
}
