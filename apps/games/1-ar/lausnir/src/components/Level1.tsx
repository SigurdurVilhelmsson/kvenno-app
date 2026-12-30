import { useEffect, useRef, type ReactNode } from 'react';

import {
  FeedbackPanel,
  HintButton,
  InfoBox,
  PracticeActions,
  PracticeFrame,
  PredictionStep,
  ResultScreen,
  SectionBar,
  usePracticeRun,
  type PracticeRun,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  counted,
  focusTarget,
  formatDecimal,
  revealSpan,
  useArmedAfter,
  useIsWide,
  useScreenTop,
} from '@shared/utils';

import {
  CHALLENGES,
  MOL_PER_PARTICLE,
  PREDICTION_OPTIONS,
  predictionFor,
  type Challenge,
} from '../data/part1';
import { Beaker } from './Beaker';
import { StyrkurPicture } from './StyrkurPicture';

/** The beaker on the teaching page, which shows what a drawn particle stands for. */
const EXAMPLE = { name: '20 eindir í 200 mL', molecules: 20, volumeML: 200 };

/**
 * The molarity the beaker stands at, in words and on a bar with the target marked. It turns yellow
 * when it is near and green when it will be accepted, before `Athuga`. Far off is grey, not red:
 * nothing has been answered yet.
 */
function ConcentrationIndicator({
  current,
  target,
  tolerance,
  start,
  compact = false,
}: {
  current: number;
  target: number;
  tolerance: number;
  /** The molarity the beaker had at first: the bar is long enough to show it. */
  start: number;
  /** The phone's tighter spacing at any width: a laptop has the height of a phone to spare. */
  compact?: boolean;
}) {
  const percentOff = (Math.abs(current - target) / target) * 100;
  const isCorrect = percentOff <= tolerance;
  const isClose = percentOff <= tolerance * 2;
  const side = current < target ? 'lágur' : 'hár';
  const word = isCorrect ? 'passar' : isClose ? `aðeins of ${side}` : `of ${side}`;
  const look = isCorrect
    ? { box: 'bg-green-100 border-green-400', text: 'text-green-700', bar: 'bg-green-500' }
    : isClose
      ? { box: 'bg-yellow-100 border-yellow-400', text: 'text-yellow-800', bar: 'bg-yellow-500' }
      : { box: 'bg-warm-50 border-warm-300', text: 'text-warm-800', bar: 'bg-warm-400' };
  const full = Math.max(target * 2, start);
  const share = (molar: number) => `${Math.min(100, (molar / full) * 100)}%`;

  return (
    <div
      data-concentration-indicator
      className={`${compact ? 'p-3' : 'p-4'} phone:p-2 rounded-xl border-2 ${look.box} text-center transition-all duration-300`}
    >
      <div className="text-sm text-warm-600">Styrkurinn núna</div>
      <div className={`${compact ? 'text-xl' : 'text-2xl'} phone:text-xl font-bold ${look.text}`}>
        {formatDecimal(current, 2)} M <span className="text-base font-semibold">{word}</span>
      </div>

      {/* The bar runs from 0 M. The dark line is the target. */}
      <div
        className={`${compact ? 'mt-2 h-3' : 'mt-3 h-4'} phone:mt-1 phone:h-3 relative rounded-full bg-warm-200`}
      >
        <div
          className={`absolute h-full rounded-full transition-all duration-300 ${look.bar}`}
          style={{ width: share(current) }}
        />
        <div
          className="absolute -top-0.5 -bottom-0.5 -ml-0.5 w-1 rounded-full bg-warm-900"
          style={{ left: share(target) }}
        />
      </div>
      <div className="mt-1.5 text-sm text-warm-700">
        <span
          aria-hidden="true"
          className="mr-1.5 inline-block h-3.5 w-1 rounded-full bg-warm-900 align-[-0.15em]"
        />
        Markmið: {formatDecimal(target, 2)} M (má muna {tolerance} %)
      </div>
    </div>
  );
}

interface Level1Props {
  onComplete: () => void;
  onBack: () => void;
}

const TITLE = '1. Styrkur lausnar';

const molarity = (molecules: number, volumeML: number) =>
  (molecules * MOL_PER_PARTICLE) / (volumeML / 1000);

const SLIDER =
  'h-2 w-full cursor-pointer appearance-none rounded-lg bg-warm-200 accent-kvenno-orange-600 pointer-coarse:h-11 pointer-coarse:rounded-none pointer-coarse:bg-transparent pointer-coarse:bg-[linear-gradient(var(--color-warm-200),var(--color-warm-200))] pointer-coarse:bg-[length:100%_8px] pointer-coarse:bg-center pointer-coarse:bg-no-repeat';
const ORANGE =
  'w-full rounded-xl bg-kvenno-orange-600 px-3 py-3 font-bold text-white transition-colors hover:bg-kvenno-orange-700';
/* At its limit a button is `aria-disabled`, not `disabled`: a button that switches
   itself off under the finger drops keyboard focus to the page. */
const STEP =
  'rounded-lg bg-warm-200 font-bold text-warm-800 transition-colors hover:bg-warm-300 disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:cursor-not-allowed aria-disabled:opacity-40';

/**
 * Part 1 — six beakers to bring to a target concentration, with no
 * calculating (`docs/game-ux-standard.md`).
 *
 * It opens on a short teaching page: what an "eind" stands for. Each challenge
 * is then two steps. A prediction (`PredictionStep`): what will the change do
 * to the concentration? It is shown on the challenge's own beaker, and never
 * counted. Then the beaker itself: the student changes particles and volume
 * and presses `Athuga`. A miss says which way the concentration is off and
 * leaves the beaker live, so there is no `Reyna aftur`; `Næsta` comes only
 * with the right concentration.
 *
 * The level cannot end wrong, so it reports completion and its result screen
 * says `Lokið`, not a count (decision 58 (b)).
 */
export function Level1({ onComplete, onBack }: Level1Props) {
  const [phase, setPhase] = useKept<'intro' | 'predict' | 'bench'>('Level1.phase', 'intro');
  // The run keeps the place and the action row's words. Only a right beaker is
  // ever committed to it, so its count is not a result and is not shown.
  const run = usePracticeRun(CHALLENGES.length);
  const { index, done, total } = run;
  const challenge = CHALLENGES[Math.min(index, CHALLENGES.length - 1)];

  // Each step replaces the screen: it opens at its heading.
  useScreenTop(done ? 'done' : `${phase}:${index}`, { anyWidth: true });
  // The second tap of a double tap on the menu card must not press `Byrja`.
  const armed = useArmedAfter(400);

  // Completion is recorded as the result opens; there is no button to finish.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current();
  }, [done]);

  if (phase === 'intro') {
    return (
      <div className="mx-auto max-w-2xl">
        <SectionBar title={TITLE} onBack={onBack} />
        <div className="mb-4 rounded-xl bg-white p-4 shadow-md sm:p-6 phone:mb-3 phone:p-3">
          <p className="mb-3 text-warm-700">
            Hér breytirðu fjölda einda og rúmmáli í glasi þar til styrkurinn er réttur. Þú þarft
            ekki að reikna, því styrkurinn er sýndur jafnóðum.
          </p>
          <StyrkurPicture
            beakers={[{ ...EXAMPLE, molarity: molarity(EXAMPLE.molecules, EXAMPLE.volumeML) }]}
            revealed
          />
          <InfoBox heading="Eindirnar á myndunum" level={2} className="mt-3">
            Hver doppa í glasinu stendur fyrir 0,01 mól af leysta efninu, um 6 × 10²¹ eindir. Hér er
            hún kölluð eind.
          </InfoBox>
          <InfoBox kind="remember" level={2} className="mt-3">
            <p>
              Mólstyrkur er mól leysta efnisins deilt með rúmmáli lausnarinnar í lítrum. Einingin er
              M, sem er það sama og mól/L.
            </p>
            <p className="mt-2">
              Í glasinu á myndinni eru 20 eindir, eða 0,20 mól, í 0,200 L. Mólstyrkurinn er því 0,20
              mól ÷ 0,200 L = 1,00 M.
            </p>
          </InfoBox>
        </div>
        <button type="button" onClick={armed(() => setPhase('predict'))} className={ORANGE}>
          Byrja
        </button>
      </div>
    );
  }

  if (done) {
    return (
      <ResultScreen
        title={TITLE}
        onMenu={onBack}
        onAgain={() => {
          run.restart();
          setPhase('predict');
        }}
      >
        <ul className="space-y-1 text-left">
          <li>Mólstyrkur er mól leysta efnisins deilt með rúmmáli lausnarinnar í lítrum.</li>
          <li>Fleiri eindir í sama rúmmáli gefa hærri styrk.</li>
          <li>
            Við þynningu bætist aðeins vatn við. Eindirnar eru jafnmargar en rúmmálið meira, svo
            styrkurinn minnkar.
          </li>
          <li>Tvöfalt rúmmál gefur hálfan styrk, þrefalt rúmmál þriðjung.</li>
        </ul>
      </ResultScreen>
    );
  }

  const bar = <SectionBar title={TITLE} onBack={onBack} position={{ current: index + 1, total }} />;
  const task = (
    <div className="rounded-lg bg-warm-50 px-3 py-2">
      <p className="text-sm font-semibold text-warm-500">{challenge.title}</p>
      <p className="mt-1 text-warm-800">{challenge.description}</p>
    </div>
  );

  if (phase === 'predict') {
    const prediction = predictionFor(challenge);
    return (
      <div>
        <div className="mx-auto max-w-4xl">{bar}</div>
        <PredictionStep
          key={index}
          setup={(revealed) => (
            <>
              <div className="mb-2 phone:sr-only">{task}</div>
              <StyrkurPicture
                beakers={prediction.rows.map((row) => ({
                  ...row,
                  molarity: molarity(row.molecules, row.volumeML),
                }))}
                revealed={revealed}
              />
            </>
          )}
          question={prediction.question}
          options={PREDICTION_OPTIONS}
          outcome={prediction.outcome}
          explanation={prediction.explanation}
          onDone={() => setPhase('bench')}
        >
          <table className="w-full text-sm">
            <caption className="sr-only">Styrkurinn fyrir og eftir</caption>
            <thead>
              <tr className="border-b border-warm-200 text-left text-warm-600">
                <td />
                <th scope="col" className="py-1 pr-2 text-right font-normal">
                  Eindir
                </th>
                <th scope="col" className="py-1 pr-2 text-right font-normal">
                  Rúmmál
                </th>
                <th scope="col" className="py-1 text-right font-normal">
                  Styrkur
                </th>
              </tr>
            </thead>
            <tbody>
              {prediction.rows.map((row) => (
                <tr key={row.name} className="border-b border-warm-100 last:border-0">
                  <th scope="row" className="py-1 pr-2 text-left font-normal text-warm-700">
                    {row.name}
                  </th>
                  <td className="py-1 pr-2 text-right font-mono text-warm-900">{row.molecules}</td>
                  <td className="whitespace-nowrap py-1 pr-2 text-right font-mono text-warm-900">
                    {row.volumeML} mL
                  </td>
                  <td className="whitespace-nowrap py-1 text-right font-mono font-bold text-warm-900">
                    {formatDecimal(molarity(row.molecules, row.volumeML), 2)} M
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </PredictionStep>
      </div>
    );
  }

  return (
    <Bench
      key={index}
      bar={bar}
      task={task}
      challenge={challenge}
      run={run}
      onNext={() => {
        run.next();
        setPhase('predict');
      }}
    />
  );
}

/** One challenge's beaker: change particles and volume until the concentration is the target. */
function Bench({
  bar,
  task,
  challenge,
  run,
  onNext,
}: {
  bar: ReactNode;
  task: ReactNode;
  challenge: Challenge;
  run: PracticeRun;
  onNext: () => void;
}) {
  const { constraints, targetConcentration, tolerance } = challenge;
  const [molecules, setMolecules] = useKept('Bench.molecules', challenge.initialState.molecules);
  const [volumeML, setVolumeML] = useKept('Bench.volumeML', challenge.initialState.volumeML);
  const [showHint, setShowHint] = useKept('Bench.showHint', false);
  // Only the right concentration is committed, so a verdict on the run is `Rétt!`.
  const solved = run.answered;
  // A wrong `Athuga` says so, and which way the concentration is off. `missAt`
  // is the concentration it was said about: once the student moves the beaker
  // the message no longer describes it, so it goes.
  const [missAt, setMissAt] = useKept<number | null>('Bench.missAt', null);
  const cardRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);
  const wide = useIsWide();

  const current = molarity(molecules, volumeML);
  const isCorrect =
    (Math.abs(current - targetConcentration) / targetConcentration) * 100 <= tolerance;
  const missShown = !solved && missAt !== null && missAt === current && !isCorrect;

  // Opening the hint removes the button that opened it, so focus moves to the
  // hint itself, and a phone keeps `Athuga` on screen with it.
  useEffect(() => {
    if (!showHint) return;
    const id = requestAnimationFrame(() => {
      const actions = cardRef.current?.querySelector<HTMLElement>('[data-practice-actions]');
      revealSpan(actions ?? null, [hintRef.current]);
      focusTarget(hintRef.current);
    });
    return () => cancelAnimationFrame(id);
  }, [showHint]);

  const changeMolecules = (delta: number) => {
    if (solved || !constraints.canChangeMolecules) return;
    setMolecules((prev) =>
      Math.max(constraints.minMolecules, Math.min(constraints.maxMolecules, prev + delta))
    );
  };
  const changeVolume = (value: number) => {
    if (solved || !constraints.canChangeVolume) return;
    setVolumeML(Math.max(constraints.minVolume, Math.min(constraints.maxVolume, value)));
  };

  const check = () => {
    if (isCorrect) run.check(true);
    else setMissAt(current);
  };

  // What is held fixed in this challenge, and the calculation the readout
  // stands for, live. Under the controls on a phone; on a laptop beside the
  // beaker, so the controls and `Athuga` fit the screen with a hint open.
  const facts = (
    <>
      {!constraints.canChangeMolecules && (
        <div className="rounded-lg bg-warm-100 p-2 text-center text-sm text-warm-700">
          Fjöldi einda breytist ekki, því aðeins vatni er bætt við.
        </div>
      )}
      <div className="rounded-lg bg-warm-50 p-2 text-center">
        <div className="mb-1 text-xs text-warm-600">
          Mólstyrkur = mól ÷ lítrar og ein eind er 0,01 mól
        </div>
        <div className="font-mono text-sm text-warm-700">
          {molecules} × 0,01 mól ÷ {formatDecimal(volumeML / 1000, 3)} L ={' '}
          <span className="whitespace-nowrap font-bold text-blue-700">
            {formatDecimal(current, 2)} M
          </span>
        </div>
      </div>
    </>
  );

  return (
    <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-lg'}`}>
      {bar}
      <div ref={cardRef} className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
        <PracticeFrame
          itemKey={String(challenge.id)}
          answered={solved || missShown}
          prompt={
            <>
              {task}
              <div className={wide ? 'mt-3 flex items-center gap-4 pl-4' : 'mt-3 phone:mt-2'}>
                <div className="shrink-0">
                  <Beaker
                    volume={volumeML}
                    maxVolume={constraints.maxVolume}
                    concentration={current}
                    particles={molecules}
                    label={`${molecules} eindir\n${volumeML} mL\n${formatDecimal(current, 2)} M`}
                    compact={wide}
                    caption={!wide}
                  />
                </div>
                {wide && (
                  <div className="min-w-0 flex-1 space-y-2">
                    <p className="text-center text-sm font-semibold text-warm-700">
                      {counted(molecules, 'eind', 'eindir')} · {volumeML} mL ·{' '}
                      {formatDecimal(current, 2)} M
                    </p>
                    {facts}
                  </div>
                )}
              </div>
            </>
          }
          control={
            <div className="space-y-3 phone:space-y-2">
              <ConcentrationIndicator
                current={current}
                target={targetConcentration}
                tolerance={tolerance}
                start={molarity(challenge.initialState.molecules, challenge.initialState.volumeML)}
                compact={wide}
              />

              {constraints.canChangeMolecules && (
                <div
                  className={`rounded-xl bg-warm-50 p-3 phone:p-2 ${
                    wide ? 'flex items-center justify-between gap-3' : ''
                  }`}
                >
                  <div
                    className={`text-sm font-semibold text-warm-700 ${wide ? '' : 'mb-2 phone:mb-1'}`}
                  >
                    Fjöldi einda
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => changeMolecules(-10)}
                      disabled={solved}
                      aria-disabled={molecules <= constraints.minMolecules}
                      className={`h-11 w-12 ${STEP}`}
                    >
                      −10
                    </button>
                    <button
                      type="button"
                      onClick={() => changeMolecules(-1)}
                      disabled={solved}
                      aria-disabled={molecules <= constraints.minMolecules}
                      className={`h-11 w-11 ${STEP}`}
                    >
                      −1
                    </button>
                    <span className="w-14 text-center text-2xl font-bold text-warm-900">
                      {molecules}
                    </span>
                    <button
                      type="button"
                      onClick={() => changeMolecules(1)}
                      disabled={solved}
                      aria-disabled={molecules >= constraints.maxMolecules}
                      className={`h-11 w-11 ${STEP}`}
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      onClick={() => changeMolecules(10)}
                      disabled={solved}
                      aria-disabled={molecules >= constraints.maxMolecules}
                      className={`h-11 w-12 ${STEP}`}
                    >
                      +10
                    </button>
                  </div>
                </div>
              )}

              {constraints.canChangeVolume && (
                <div className="rounded-xl bg-warm-50 p-3 phone:p-2">
                  <div className="mb-2 text-sm font-semibold text-warm-700 phone:mb-0">
                    Rúmmál lausnar
                  </div>
                  {/* On touch the track itself is 44 px tall, with the thin
                      bar painted as a background stripe. Padding would not
                      do: a drag that starts in a range input's padding does
                      not move the thumb, and a sideways swipe there can
                      become the browser's back gesture. */}
                  <input
                    type="range"
                    min={constraints.minVolume}
                    max={constraints.maxVolume}
                    value={volumeML}
                    disabled={solved}
                    onChange={(e) => changeVolume(parseInt(e.target.value, 10))}
                    aria-label="Rúmmál lausnar í millilítrum"
                    aria-valuetext={`${volumeML} millilítrar af ${constraints.maxVolume}`}
                    className={SLIDER}
                  />
                  <div className="mt-1 flex justify-between text-sm text-warm-600">
                    <span>{constraints.minVolume} mL</span>
                    <span className="font-bold text-warm-900">{volumeML} mL</span>
                    <span>{constraints.maxVolume} mL</span>
                  </div>
                </div>
              )}

              {!wide && facts}

              {showHint && !solved && (
                <p
                  ref={hintRef}
                  className="rounded-lg border border-yellow-300 bg-yellow-50 p-3 text-sm text-yellow-900 phone:p-2"
                >
                  <span className="font-semibold">Vísbending:</span> {challenge.hint}
                </p>
              )}
            </div>
          }
          verdict={
            solved ? (
              <FeedbackPanel
                key="right"
                feedback={{
                  isCorrect: true,
                  explanation:
                    challenge.type === 'dilution'
                      ? 'Eindirnar eru jafnmargar og áður en rúmmálið meira, svo styrkurinn er lægri.'
                      : 'Styrkurinn er mól deilt með lítrum, svo fjöldi einda og rúmmál ráða honum saman.',
                }}
                config={{ showExplanation: true }}
              />
            ) : missShown ? (
              <FeedbackPanel
                key={`miss-${missAt}`}
                feedback={{
                  isCorrect: false,
                  explanation: `Styrkurinn er of ${
                    current < targetConcentration ? 'lágur' : 'hár'
                  }: ${formatDecimal(current, 2)} M, en markmiðið er ${formatDecimal(targetConcentration, 2)} M.`,
                }}
                config={{ showExplanation: true }}
              />
            ) : null
          }
          actions={
            // A miss is not committed: `Athuga` stays, over a beaker that is
            // still live. The right concentration is, and the row then says
            // `Næsta`.
            <PracticeActions
              run={run}
              onCheck={check}
              onRetry={() => {}}
              onNext={onNext}
              secondary={!showHint ? <HintButton onClick={() => setShowHint(true)} /> : undefined}
            />
          }
        />
      </div>
    </div>
  );
}

export default Level1;
