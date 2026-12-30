import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';

import {
  EntryAlert,
  HintButton,
  LabAction,
  LabBench,
  LabField,
  PracticeActions,
  ResultScreen,
  SectionBar,
  STEP_CHIP,
  usePracticeRun,
  Verdict,
  VerdictDetail,
} from '@shared/components';
import { useKept, useKeptMemo } from '@shared/hooks';
import {
  focusTarget,
  formatDecimal,
  isPhone,
  parseStudentNumber,
  revealSpan,
  revealTop,
  useIsWide,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import { indicators } from '../data/indicators';
import {
  acceptableIndicatorsFor,
  colourChangeWindow,
  CONCENTRATION_TOLERANCE,
  ENDPOINT_WINDOW_ML,
  LEVEL2_PUZZLES,
  formatMolarity,
  molarityFromEndpoint,
  randomMolarity,
  sampleOf,
} from '../data/level2-puzzles';
import { getTitrationById } from '../data/titrations';
import type { MonoproticTitration, IndicatorType } from '../types';
import { calculatePH, generateTitrationCurve } from '../utils/ph-calculations';
import { BenchReadings } from './BenchReadings';
import { IndicatorSelector } from './IndicatorSelector';
import { Symbols } from './Symbols';
import { TitrationApparatus } from './TitrationApparatus';
import { TitrationCurve } from './TitrationCurve';

const TITLE = '2. Títrun með litvísi';

const PAGE =
  'min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100 p-4 md:p-8 phone:px-3 phone:py-3';

const EMPTY = 'Sláðu styrkinn inn í reitinn áður en þú athugar.';
const UNREADABLE =
  'Þetta er ekki hægt að lesa sem tölu. Skrifaðu styrkinn með tölustöfum, t.d. 0,0950.';

interface Level2Props {
  /** Called with the count as the result screen opens. The hint never changes it. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
  /**
   * Draws the sample's concentration for a puzzle. Random by default, so a
   * classmate's answer does not carry over; tests pass a fixed one.
   */
  drawMolarity?: (base: MonoproticTitration) => number;
}

type Stage = 'choose' | 'titrating' | 'calculate';

const STAGES: [Stage, string][] = [
  ['choose', 'Litvísir'],
  ['titrating', 'Títra'],
  ['calculate', 'Reikna'],
];

/** What a held pour adds as it starts, and again every twentieth of a second, mL. */
const HELD_POUR_ML = 0.1;

/** Which of the three things a titration is graded on were right. */
interface Parts {
  endpoint: boolean;
  indicator: boolean;
  concentration: boolean;
}

/** A pour button: something done at the bench, so sky blue like a `LabAction`. */
const POUR =
  'flex-1 min-h-11 whitespace-nowrap rounded-xl border-2 border-sky-300 bg-sky-50 px-3 py-2 text-sm font-semibold text-sky-900 transition-colors hover:bg-sky-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700';

/**
 * Part 2 runs as a titration in the lab does (2026-11-14, Siggi's go-ahead):
 * choose the litvísir, titrate until it changes colour and read the burette
 * (the endpoint), then work out the sample's concentration, which the task
 * does not give.
 *
 * It is a lab bench (`docs/game-ux-standard.md`): the apparatus, the controls
 * beside it on a laptop and under it on a phone, and the curve a pH meter in
 * the flask would draw. What is done with the hands is sky blue (the litvísir
 * into the flask, the pouring, recording the endpoint); the concentration is
 * the one thing typed, and `Athuga` checks the whole titration.
 *
 * A puzzle is right when the endpoint is within the puzzle's tolerance of the
 * equivalence volume, the litvísir changes colour there (Siggi's rule,
 * `acceptableIndicatorsFor`), and the concentration follows from the student's
 * own endpoint. A wrong first try says which of the three was wrong and gives
 * none of the answers; `Reyna aftur` reopens only what was wrong, on the same
 * sample, and a right second try counts. A second wrong try prints the
 * equivalence volume and the concentration.
 */
export function Level2({ onComplete, onBack, drawMolarity = randomMolarity }: Level2Props) {
  const [result, setResult] = useKept<number | null>('Level2.result', null);
  const [round, setRound] = useKept('Level2.round', 0);
  const total = LEVEL2_PUZZLES.length;

  // The result opens at its top with its heading focused, and so does a new round.
  useScreenTop(result !== null ? 'done' : `play-${round}`, { anyWidth: true });

  if (result !== null) {
    return (
      <div className={PAGE}>
        <ResultScreen
          title={TITLE}
          correct={result}
          total={total}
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
    <div className={PAGE}>
      <Level2Run
        key={round}
        onBack={onBack}
        drawMolarity={drawMolarity}
        onDone={(correct) => {
          setResult(correct);
          onComplete(correct, total);
        }}
      />
    </div>
  );
}

function Level2Run({
  onBack,
  onDone,
  drawMolarity,
}: {
  onBack: () => void;
  onDone: (correct: number) => void;
  drawMolarity: (base: MonoproticTitration) => number;
}) {
  const run = usePracticeRun(LEVEL2_PUZZLES.length);
  const puzzle = LEVEL2_PUZZLES[run.index];
  const base = getTitrationById(puzzle.titrationId) as MonoproticTitration | undefined;
  // From a laptop up the curve sits in the apparatus, beside the burette, and the
  // controls beside both. Below that it follows the controls, so on a phone the
  // flask and the pour buttons are on one screen.
  const wide = useIsWide();

  const [stage, setStage] = useKept<Stage>('Level2Run.stage', 'choose');
  // Every arrival at a stage after the first, and how it came about.
  const [arrival, setArrival] = useKept('Level2Run.arrival', { n: 0, retry: false });
  const [volumeAdded, setVolumeAdded] = useKept('Level2Run.volumeAdded', 0);
  const [selectedIndicator, setSelectedIndicator] = useKept<IndicatorType | null>(
    'Level2Run.selectedIndicator',
    null
  );
  const [isPouring, setIsPouring] = useKept('Level2Run.isPouring', false);
  const [isSwirling, setIsSwirling] = useKept('Level2Run.isSwirling', false);
  const [endpoint, setEndpoint] = useKept<number | null>('Level2Run.endpoint', null);
  const [entry, setEntry] = useKept('Level2Run.entry', '');
  // An entry that is not a number is asked again, and is not a try.
  const [unreadable, setUnreadable] = useKept('Level2Run.unreadable', false);
  const [parts, setParts] = useKept<Parts>('Level2Run.parts', {
    endpoint: true,
    indicator: true,
    concentration: true,
  });
  const [hintOpen, setHintOpen] = useKept('Level2Run.hintOpen', false);

  // One sample for the puzzle: a second try titrates the same one.

  const molarity = useKeptMemo('Level2Run.molarity', () => (base ? drawMolarity(base) : 0), [
    run.index,
  ]);
  const titration = useMemo(
    () => (base ? sampleOf(base, molarity) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the sample follows the drawn molarity
    [base?.id, molarity]
  );
  const acceptable = useMemo(
    () => (titration ? acceptableIndicatorsFor(titration) : []),
    [titration]
  );
  const curveData = useMemo(
    () => (titration ? generateTitrationCurve(titration, 60) : []),
    [titration]
  );
  const currentPH = titration ? calculatePH(titration, volumeAdded) : 7;

  const rootRef = useRef<HTMLDivElement>(null);
  const taskRef = useRef<HTMLDivElement>(null);
  const chooseRef = useRef<HTMLDivElement>(null);
  const putRef = useRef<HTMLDivElement>(null);
  const pourRef = useRef<HTMLDivElement>(null);
  const calcRef = useRef<HTMLDivElement>(null);
  const calcHeadingRef = useRef<HTMLHeadingElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const verdictRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);

  const region = (name: 'apparatus' | 'controls') =>
    rootRef.current?.querySelector<HTMLElement>(`[data-lab-${name}]`) ?? null;
  const field = () => calcRef.current?.querySelector<HTMLInputElement>('input') ?? null;

  // The level's name takes focus as the level opens (the menu card that opened
  // it has gone).
  useLayoutEffect(() => {
    focusTarget(rootRef.current?.querySelector<HTMLElement>('h1'));
  }, []);

  // Næsta: the new task from its start, focused.
  const benchRef = useItemTop<HTMLDivElement>(run.index, { anyWidth: true });

  // Each stage is brought on screen as it opens, and focus goes to what the
  // student does next: the pour buttons, the calculation, or after
  // `Reyna aftur` whatever has to be done again.
  const shownArrival = useRef(arrival.n);
  useLayoutEffect(() => {
    if (shownArrival.current === arrival.n) return;
    shownArrival.current = arrival.n;
    if (stage === 'choose') {
      revealTop(taskRef.current, { anyWidth: true });
      focusTarget(chooseRef.current?.querySelector<HTMLElement>('h3'));
    } else if (stage === 'titrating') {
      // On a phone the apparatus comes to the top, with the pour buttons under
      // it. Wider, the whole apparatus is brought on screen by the least scroll,
      // so the flask is never cut off.
      if (isPhone()) revealTop(region('apparatus'));
      else revealSpan(region('apparatus'), [region('apparatus')], { anyWidth: true });
      focusTarget(pourRef.current?.querySelector<HTMLElement>('button'));
    } else if (arrival.retry) {
      // Only the concentration was wrong: the field again, with what was typed.
      revealSpan(actionsRef.current, [calcHeadingRef.current]);
      focusTarget(field());
    } else {
      // The burette has been read: the calculation, with the endpoint in it.
      if (isPhone()) revealTop(region('controls'), { always: true });
      else revealSpan(actionsRef.current, [region('controls')], { anyWidth: true });
      focusTarget(calcHeadingRef.current);
    }
  }, [arrival, stage]);

  // The list is taller than a small phone's screen, and on a laptop it ends
  // below the fold: once a litvísir is picked, the button under the list comes
  // up with the list's heading, or with the chosen card, where they fit.
  useEffect(() => {
    if (stage !== 'choose' || !selectedIndicator) return;
    const list = chooseRef.current;
    revealSpan(
      putRef.current,
      [list?.querySelector('h3') ?? null, list?.querySelector('[aria-pressed="true"]') ?? null],
      { anyWidth: true }
    );
  }, [stage, selectedIndicator]);

  // After Athuga: the verdict with the action row, and focus on the verdict,
  // never on the button that follows it. On a laptop the verdict opens under
  // the apparatus, below the action row, so it is the foot of what must show.
  const verdictTargets = () => {
    const actions = actionsRef.current;
    const panel = verdictRef.current;
    const panelIsFoot =
      wide &&
      panel !== null &&
      actions !== null &&
      panel.getBoundingClientRect().bottom > actions.getBoundingClientRect().bottom;
    return {
      bottom: panelIsFoot ? panel : actions,
      tops: panelIsFoot ? [region('apparatus'), actions, panel] : [calcHeadingRef.current, panel],
      focus: panel,
    };
  };
  useRevealAfterCommit(run.answered, verdictTargets, { anyWidth: true });
  // With reduced motion every style change is a transition of a hundredth of
  // a millisecond, so the gap between the apparatus and the verdict under it
  // is applied a frame after the verdict is drawn. On a laptop the verdict is
  // measured once more when that has settled, or its last line ends below the
  // screen.
  const settleVerdict = useRef(verdictTargets);
  settleVerdict.current = verdictTargets;
  useEffect(() => {
    if (!run.answered || !wide) return;
    const id = setTimeout(() => {
      const t = settleVerdict.current();
      revealSpan(t.bottom, t.tops, { anyWidth: true });
    }, 80);
    return () => clearTimeout(id);
  }, [run.answered, wide]);

  // The hint takes focus as it opens, since its button has gone, and a phone
  // brings it on screen.
  const shownHint = useRef(hintOpen);
  useLayoutEffect(() => {
    if (shownHint.current === hintOpen) return;
    shownHint.current = hintOpen;
    if (!hintOpen) return;
    revealSpan(hintRef.current, [hintRef.current]);
    focusTarget(hintRef.current);
  }, [hintOpen]);

  // The message about an entry that cannot be read opens under the field: a
  // phone keeps Athuga on screen with it, and focus stays in the field.
  useLayoutEffect(() => {
    if (unreadable) revealSpan(checkRef.current, [calcHeadingRef.current, alertRef.current]);
  }, [unreadable]);

  // Pouring while the button is held.
  useEffect(() => {
    if (!isPouring || !titration) return;
    const interval = setInterval(() => {
      setVolumeAdded((prev) => Math.round(Math.min(prev + HELD_POUR_ML, 60) * 100) / 100);
      setIsSwirling(true);
    }, 50);
    return () => {
      clearInterval(interval);
      setIsSwirling(false);
    };
  }, [isPouring, setIsSwirling, setVolumeAdded, titration]);

  if (!titration) {
    return <div className="p-8 text-center text-warm-800">Villa: Títrun fannst ekki</div>;
  }

  const pour = (ml: number, swirlMs: number) => {
    if (stage !== 'titrating') return;
    setVolumeAdded((prev) => Math.round(Math.min(prev + ml, 60) * 1000) / 1000);
    setIsSwirling(true);
    setTimeout(() => setIsSwirling(false), swirlMs);
  };

  // The first of it runs at once, so a short press pours too: until 2026-12-27
  // a click on the button did nothing.
  const startPouring = () => {
    pour(HELD_POUR_ML, 200);
    setIsPouring(true);
  };

  // The hint is about the step it was opened on, so it closes as the bench
  // moves to another step; its button is there again to open it.
  const arrive = (next: Stage, retry = false) => {
    setStage(next);
    setHintOpen(false);
    setArrival((a) => ({ n: a.n + 1, retry }));
  };

  const putIndicator = () => {
    if (selectedIndicator) arrive('titrating');
  };

  const recordEndpoint = () => {
    setIsPouring(false);
    setEndpoint(volumeAdded);
    arrive('calculate');
  };

  /** A fresh flask of the same sample. */
  const refill = () => {
    setVolumeAdded(0);
    setEndpoint(null);
    setEntry('');
    setUnreadable(false);
  };

  const check = () => {
    if (run.answered || endpoint === null || !selectedIndicator || entry.trim() === '') return;
    const value = parseStudentNumber(entry);
    if (!Number.isFinite(value)) {
      setUnreadable(true);
      return;
    }
    setUnreadable(false);
    const fromEndpoint = molarityFromEndpoint(titration, endpoint);
    const next: Parts = {
      endpoint: Math.abs(endpoint - titration.equivalenceVolume) <= puzzle.volumeTolerance + 1e-9,
      indicator: acceptable.includes(selectedIndicator),
      concentration: Math.abs(value - fromEndpoint) <= CONCENTRATION_TOLERANCE * fromEndpoint,
    };
    setParts(next);
    run.check(next.endpoint && next.indicator && next.concentration);
  };

  // `Reyna aftur` reopens only what was wrong, on the same sample: the choice
  // of litvísir, the titration, or the calculation alone.
  const retry = () => {
    run.retry();
    if (!parts.indicator) {
      setSelectedIndicator(null);
      refill();
      arrive('choose', true);
    } else if (!parts.endpoint) {
      refill();
      arrive('titrating', true);
    } else {
      arrive('calculate', true);
    }
  };

  const next = () => {
    if (run.isLast) {
      onDone(run.correctCount);
      return;
    }
    setSelectedIndicator(null);
    refill();
    setHintOpen(false);
    setStage('choose');
    run.next();
  };

  const chosen = indicators.find((i) => i.id === selectedIndicator);
  const fromEndpoint = endpoint !== null ? molarityFromEndpoint(titration, endpoint) : null;
  const sampleWord = titration.type === 'strong-weak' ? 'basans' : 'sýrunnar';
  // The answer is out: right, or printed after a second wrong try.
  const final = run.answered && (run.isRight || run.showAnswer);
  const tolerance = formatDecimal(puzzle.volumeTolerance, 1);

  // What was wrong, in words that give none of the answers. A litvísir that
  // does not suit is chosen again and the flask titrated again, so its endpoint
  // is not judged beside it.
  const wrong: string[] = [];
  if (run.answered && !run.isRight) {
    if (!parts.indicator) {
      wrong.push(
        `${chosen?.name ?? 'Litvísirinn'} skiptir um lit of langt frá jafngildispunktinum í þessari títrun. Veldu litvísi sem skiptir um lit þar sem ferillinn er brattastur.`
      );
    } else if (!parts.endpoint && endpoint !== null) {
      wrong.push(
        endpoint < titration.equivalenceVolume
          ? `Endapunkturinn er meira en ${tolerance} mL frá jafngildispunktinum. Þú hættir of snemma: títraðu þar til liturinn hefur breyst og helst.`
          : `Endapunkturinn er meira en ${tolerance} mL frá jafngildispunktinum. Þú fórst fram yfir hann: farðu dropa fyrir dropa (+0,05 mL) þegar liturinn fer að breytast.`
      );
    }
    if (!parts.concentration) {
      wrong.push(
        'Styrkurinn kemur ekki heim og saman við endapunktinn sem þú skráðir. Mólfjöldi títrantsins er styrkur hans sinnum rúmmálið úr búrettunni í lítrum og hvarfið gengur 1:1.'
      );
    }
  }
  const answerLine = `Rétt svar: jafngildisrúmmálið er ${formatDecimal(titration.equivalenceVolume, 2)} mL og styrkur ${sampleWord} er ${formatMolarity(molarity)} M.`;
  const reason = run.isRight
    ? puzzle.explanationIs
    : run.showAnswer
      ? [...wrong, answerLine].join(' ')
      : wrong.join(' ');

  // Beside a litvísir that does not suit, the verdict judges the litvísir alone. If the
  // student also poured past its colour change, or stopped short of it, that is said here,
  // where the window it changes in is printed.
  let stoppedOff = '';
  if (final && !parts.indicator && chosen && endpoint !== null) {
    const poured = endpoint - titration.equivalenceVolume;
    const [from, to] = colourChangeWindow(titration, chosen.id);
    if (poured > to + puzzle.volumeTolerance) {
      stoppedOff = ` Þú fórst ${formatDecimal(poured - to, 2)} mL fram yfir litaskiptin.`;
    } else if (poured < from - puzzle.volumeTolerance) {
      stoppedOff = ` Þú hættir ${formatDecimal(from - poured, 2)} mL áður en litaskiptin byrjuðu.`;
    }
  }

  // The curve a pH meter in the flask would draw, as far as poured. The
  // equivalence point is drawn on it only once the answer is out.
  const curve = (
    <TitrationCurve
      curveData={curveData.filter((p) => p.volume <= volumeAdded)}
      currentVolume={volumeAdded}
      currentPH={currentPH}
      titration={titration}
      showEquivalencePoints={final}
      markedVolume={stage === 'calculate' ? endpoint : null}
      markedLabel="Endapunktur"
      width={600}
      height={300}
    />
  );

  const hintButton = hintOpen ? undefined : <HintButton onClick={() => setHintOpen(true)} />;

  const verdict = run.answered ? (
    <Verdict groupRef={verdictRef} right={run.isRight} reason={reason} />
  ) : null;

  // What the titration found, once the answer is out. It follows the bench as
  // a region of its own, so the verdict and Næsta stay on one screen and this
  // is read below them.
  const details = final ? (
    <section
      aria-labelledby="ph-l2-details"
      data-titration-details
      className="rounded-xl bg-white p-4 shadow-lg phone:p-3"
    >
      <h3 id="ph-l2-details" className="mb-2 font-bold text-warm-800">
        Títrunin þín
      </h3>
      <div className={wide ? 'grid auto-cols-fr grid-flow-col items-start gap-3' : 'space-y-2'}>
        {run.showAnswer && (
          <VerdictDetail>
            <Symbols text={puzzle.explanationIs} />
          </VerdictDetail>
        )}
        <VerdictDetail>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
            <dt className="font-semibold">Endapunkturinn þinn:</dt>
            <dd>{endpoint !== null ? formatDecimal(endpoint, 2) : '?'} mL</dd>
            <dt className="font-semibold">Jafngildisrúmmál:</dt>
            <dd>{formatDecimal(titration.equivalenceVolume, 2)} mL</dd>
            <dt className="font-semibold">Styrkurinn sem þú reiknaðir:</dt>
            <dd>{entry} M</dd>
            <dt className="font-semibold">Út frá endapunktinum þínum:</dt>
            <dd>{fromEndpoint !== null ? formatMolarity(fromEndpoint) : '?'} M</dd>
            <dt className="font-semibold">Raunverulegur styrkur:</dt>
            <dd>{formatMolarity(molarity)} M</dd>
            <dt className="font-semibold">Þinn litvísir:</dt>
            <dd>
              {chosen?.name}. {chosen?.description}.
            </dd>
            {!parts.indicator && (
              <>
                <dt className="font-semibold">Góðir litvísar hér:</dt>
                <dd>
                  {indicators
                    .filter((i) => acceptable.includes(i.id))
                    .map((i) => i.name)
                    .join(', ')}
                </dd>
              </>
            )}
          </dl>
        </VerdictDetail>
        {chosen && (
          <VerdictDetail>
            <h4 className="mb-1 font-bold">Endapunktur er ekki jafngildispunktur</h4>
            <strong>Jafngildispunktur</strong> er þar sem mólfjöldi sýru og basa er jafn. Hér er
            hann við {formatDecimal(titration.equivalenceVolume, 2)} mL og pH{' '}
            {formatDecimal(calculatePH(titration, titration.equivalenceVolume), 1)}.
            <br />
            <strong>Endapunktur</strong> er þar sem litvísirinn skiptir um lit. {chosen.name} gerir
            það við pH {chosen.pHRange.map((pH) => formatDecimal(pH, 1)).join('–')} og þar er þessi
            ferill á milli{' '}
            {colourChangeWindow(titration, chosen.id)
              .map((dv) => formatDecimal(titration.equivalenceVolume + dv, 2))
              .join(' og ')}{' '}
            mL.{stoppedOff}
            <br />
            Góður litvísir skiptir um lit innan við {formatDecimal(ENDPOINT_WINDOW_ML, 1)} mL frá
            jafngildispunktinum.
          </VerdictDetail>
        )}
      </div>
    </section>
  ) : null;

  const controls = (
    <>
      <ol className="flex flex-wrap gap-2 text-xs" aria-label="Skref títrunarinnar">
        {STAGES.map(([name, label], i) => (
          <li
            key={name}
            aria-current={name === stage ? 'step' : undefined}
            className={`rounded-full border px-2.5 py-0.5 ${
              name === stage ? STEP_CHIP.open : STEP_CHIP.other
            }`}
          >
            {i + 1}. {label}
          </li>
        ))}
      </ol>

      {hintOpen && !run.answered && (
        <div
          ref={hintRef}
          data-hints
          tabIndex={-1}
          className="animate-fade-in rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-900 outline-none phone:p-2.5"
        >
          <span className="font-bold">Vísbending:</span> {puzzle.hintIs}
        </div>
      )}

      {/* Stage 1: the litvísir goes in first, as in the lab. */}
      {stage === 'choose' && (
        <div ref={chooseRef} className="space-y-3 phone:space-y-2">
          <IndicatorSelector
            selectedIndicator={selectedIndicator}
            onSelect={setSelectedIndicator}
            intro="Litvísirinn fer í flöskuna áður en þú títrar. Þú hættir þegar hann skiptir um lit."
          />
          <div ref={putRef}>
            <LabAction onClick={putIndicator} disabled={!selectedIndicator}>
              Setja litvísinn í flöskuna
            </LabAction>
          </div>
        </div>
      )}

      {/* Stage 2: pour until the colour changes, then read the burette. */}
      {stage === 'titrating' && (
        <div ref={pourRef} className="space-y-2">
          <p className="rounded-lg border border-warm-200 bg-warm-50 p-2 text-sm text-warm-800 phone:leading-snug">
            Bættu við títranti, dropa fyrir dropa (+0,05 mL) þegar pH fer að breytast hratt. Þegar
            liturinn í flöskunni breytist og helst er komið að endapunktinum: skráðu hann.{' '}
            <span className="whitespace-nowrap">Skekkjumörk: ±{tolerance} mL</span> frá
            jafngildispunktinum.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => pour(0.05, 200)}
              aria-label="Bæta við 0,05 mL títrants"
              className={POUR}
            >
              +0,05 mL
            </button>
            <button
              type="button"
              onClick={() => pour(1, 300)}
              aria-label="Bæta við 1 mL títrants"
              className={POUR}
            >
              +1 mL
            </button>
            <button
              type="button"
              onClick={() => pour(5, 500)}
              aria-label="Bæta við 5 mL títrants"
              className={POUR}
            >
              +5 mL
            </button>
          </div>
          {/* Pointer events cover mouse, touch and pen in one path, and
              pointercancel stops a hold the browser cancelled. */}
          <button
            type="button"
            onPointerDown={() => startPouring()}
            onPointerUp={() => setIsPouring(false)}
            onPointerLeave={() => setIsPouring(false)}
            onPointerCancel={() => setIsPouring(false)}
            onContextMenu={(e) => e.preventDefault()}
            onKeyDown={(e) => {
              if (e.code === 'Space' || e.code === 'Enter') {
                e.preventDefault();
                if (!e.repeat) startPouring();
              }
            }}
            onKeyUp={(e) => {
              if (e.code === 'Space' || e.code === 'Enter') setIsPouring(false);
            }}
            onBlur={() => setIsPouring(false)}
            aria-label="Halda inni til að hella títranti samfellt"
            className={`${POUR} w-full touch-none select-none`}
          >
            Halda inni til að hella
          </button>
          <LabAction onClick={recordEndpoint} disabled={volumeAdded <= 0}>
            Skrá endapunkt
          </LabAction>
        </div>
      )}

      {/* Stage 3: the concentration from the endpoint. */}
      {stage === 'calculate' && (
        <div ref={calcRef} className="space-y-2">
          <h3
            ref={calcHeadingRef}
            tabIndex={-1}
            data-item-start
            className="font-bold text-warm-800 outline-none"
          >
            Reiknaðu styrk {sampleWord}
          </h3>
          <ul className="space-y-0.5 text-sm text-warm-800">
            <li>
              Endapunktur:{' '}
              <strong>{endpoint !== null ? formatDecimal(endpoint, 2) : '?'} mL</strong> af{' '}
              {formatDecimal(titration.titrant.molarity, 3)} M {titration.titrant.formula}
            </li>
            <li>
              Sýni: {formatDecimal(titration.analyte.volume, 1)} mL af {titration.analyte.formula}
            </li>
            <li>Hvarfið gengur 1:1.</li>
          </ul>
          <LabField
            label={`Styrkur ${titration.analyte.formula}`}
            unit="M"
            value={entry}
            onChange={(value) => {
              setEntry(value);
              setUnreadable(false);
            }}
            onEnter={() => checkRef.current?.click()}
            disabled={run.answered}
          />
          <p className="text-xs text-warm-600">
            Skekkjumörk: ±{formatDecimal(CONCENTRATION_TOLERANCE * 100, 0)} % frá þeim styrk sem
            endapunkturinn þinn gefur.
          </p>
          {unreadable && !run.answered && (
            <EntryAlert
              alertRef={alertRef}
              reason="olaesilegt"
              empty={EMPTY}
              unreadable={UNREADABLE}
            />
          )}
        </div>
      )}
    </>
  );

  const actions =
    stage === 'calculate' ? (
      <div ref={actionsRef}>
        <PracticeActions
          run={run}
          onCheck={check}
          onRetry={retry}
          onNext={next}
          canCheck={entry.trim() !== ''}
          checkRef={checkRef}
          secondary={hintButton}
        />
      </div>
    ) : (
      hintButton
    );

  return (
    <div ref={rootRef} className="mx-auto max-w-6xl">
      <SectionBar
        title={TITLE}
        onBack={onBack}
        position={{ current: run.index + 1, total: run.total }}
      />

      <div ref={benchRef} className="space-y-4 phone:space-y-2">
        {/* The task at this station. It is where a new task starts; once the
            calculation is open, that is. */}
        <div
          ref={taskRef}
          data-item-start={stage === 'calculate' ? undefined : ''}
          tabIndex={-1}
          className="rounded-xl bg-white p-4 text-warm-800 shadow-md outline-none phone:p-3 phone:text-sm"
        >
          <h2 className="mb-1 text-lg font-bold text-warm-800 phone:mb-0.5 phone:text-base">
            {titration.name}
          </h2>
          <p>
            <Symbols text={puzzle.taskIs} />
          </p>
          {/* The names are nominative, so they stand after the colon. */}
          <p className="mt-2 text-sm text-warm-700 phone:mt-1">
            <span className="font-semibold">Sýni:</span> {titration.analyte.name} (
            {titration.analyte.formula}),{' '}
            <span className="whitespace-nowrap">
              {formatDecimal(titration.analyte.volume, 1)} mL
            </span>
            , <span className="whitespace-nowrap">styrkur óþekktur</span>
            <br />
            <span className="font-semibold">Títrantur:</span> {titration.titrant.name} (
            {titration.titrant.formula}),{' '}
            <span className="whitespace-nowrap">
              {formatDecimal(titration.titrant.molarity, 3)} M
            </span>
            {chosen && stage !== 'choose' && (
              <>
                <br />
                <span className="font-semibold">Litvísir:</span> {chosen.name}
              </>
            )}
          </p>
        </div>

        <LabBench
          apparatus={
            <div
              className={
                wide
                  ? 'grid grid-cols-[auto_1fr] items-start gap-6'
                  : 'grid grid-cols-[auto_1fr] items-center gap-x-4 md:items-start md:gap-x-8 phone:gap-x-3'
              }
            >
              <div className="flex justify-center">
                <TitrationApparatus
                  volumeAdded={volumeAdded}
                  maxVolume={60}
                  volumeAnalyte={titration.analyte.volume}
                  pH={currentPH}
                  selectedIndicator={stage === 'choose' ? null : selectedIndicator}
                  colourless={stage === 'choose'}
                  isPouring={isPouring || isSwirling}
                />
              </div>
              <div className="min-w-0 space-y-4 md:pt-4">
                <BenchReadings
                  volumeAdded={volumeAdded}
                  totalVolume={titration.analyte.volume + volumeAdded}
                  pH={currentPH}
                />
                {wide && curve}
              </div>
            </div>
          }
          controls={controls}
          feedback={verdict}
          actions={actions}
          record={
            <>
              {details}
              {!wide && (
                <section
                  aria-label="Títrunarferill"
                  className="rounded-xl bg-white p-3 shadow-lg phone:p-2"
                >
                  {curve}
                </section>
              )}
            </>
          }
        />
      </div>
    </div>
  );
}
