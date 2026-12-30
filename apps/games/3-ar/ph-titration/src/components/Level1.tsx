import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';

import {
  ActionButton,
  FeedbackPanel,
  HintButton,
  InfoBox,
  InteractiveGraph,
  OptionList,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  usePracticeRun,
  VerdictDetail,
} from '@shared/components';
import type { DataPoint, DataSeries, MarkerConfig } from '@shared/components';
import { useKept, useKeptMemo } from '@shared/hooks';
import { focusTarget, revealSpan, shuffleArray, useIsPhone, useScreenTop } from '@shared/utils';

import { LEVEL1_CHALLENGES, type Level1Challenge } from '../data/level1-challenges';
import { titrations } from '../data/titrations';
import type { MonoproticTitration } from '../types';
import { CURVE, EQUIVALENCE } from '../utils/curve-colours';
import { calculatePH, generateTitrationCurve } from '../utils/ph-calculations';

const TITLE = '1. Títrunarferlar og litvísar';

const TYPE_HEADING: Record<Level1Challenge['type'], string> = {
  'match-curve': 'Þekktu ferilinn',
  'predict-color': 'Spáðu um litinn',
  'choose-indicator': 'Veldu litvísinn',
  'curve-feature': 'Einkenni ferilsins',
};

/**
 * The hints `Vísbending` opens, one at a time: where to look, how to think about
 * the question, and the method. None states the answer, since the loop prints it
 * itself after a second wrong try (2026-12-22).
 */
const hintsOf = (challenge: Level1Challenge): string[] => [
  challenge.hints.topic,
  challenge.hints.strategy,
  challenge.hints.method,
];

interface Level1Props {
  /** Called with the count as the result screen opens. Hints never change it. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

// Get sample titration data for curve visualization (only monoprotic)
const strongStrongTitration = titrations.find(
  (t): t is MonoproticTitration => t.type === 'strong-strong'
);
const weakStrongTitration = titrations.find(
  (t): t is MonoproticTitration => t.type === 'weak-strong'
);
const strongWeakTitration = titrations.find(
  (t): t is MonoproticTitration => t.type === 'strong-weak'
);
const TITRATION_BY_CURVE: Record<string, MonoproticTitration | undefined> = {
  'strong-strong': strongStrongTitration,
  'weak-strong': weakStrongTitration,
  'strong-weak': strongWeakTitration,
};

const PAGE =
  'min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100 p-4 md:p-8 phone:px-3 phone:py-3';

/**
 * Part 1: a teaching page, then seven questions on titration curves and
 * litvísar, as one practice loop (`docs/game-ux-standard.md`): an answer is
 * picked and checked with `Athuga`, a wrong first try is told how to think
 * about the question and may be tried again, a right second try counts, and a
 * second wrong try prints the answer. The level ends in the shared result.
 */
export function Level1({ onComplete, onBack }: Level1Props) {
  const phone = useIsPhone();
  const [intro, setIntro] = useKept('Level1.intro', true);
  const [result, setResult] = useKept<number | null>('Level1.result', null);
  const [round, setRound] = useKept('Level1.round', 0);
  const total = LEVEL1_CHALLENGES.length;

  // The practice and the result each open at the top with their heading focused.
  useScreenTop(intro ? 'intro' : result !== null ? 'done' : `play-${round}`, { anyWidth: true });

  // The level opens on its teaching page, whose heading takes focus as it
  // mounts (the menu card that opened it has gone).
  const introHeadingRef = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    focusTarget(introHeadingRef.current);
  }, []);

  if (intro) {
    return (
      <div className={PAGE}>
        <div className="mx-auto max-w-2xl">
          <SectionBar title={TITLE} onBack={onBack} />
          <div className="space-y-4 rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:space-y-3 phone:p-3">
            <h2
              ref={introHeadingRef}
              tabIndex={-1}
              className="text-xl font-bold text-warm-800 outline-none phone:text-lg"
            >
              Um hvað snýst títrun?
            </h2>
            <p className="text-warm-700">
              Í keiluflösku er sýni af sýru eða basa og styrkur þess er óþekktur. Úr búrettu er bætt
              út í það lausn með þekktan styrk sem hvarfast við sýnið. Hún heitir{' '}
              <strong>títrantur</strong>. Á meðan er fylgst með pH í flöskunni. Grafið af pH á móti
              rúmmáli títrantsins heitir <strong>títrunarferill</strong>.
            </p>
            <figure>
              <TitrationCurvePreview curveType="weak-strong" compact={phone} />
              <figcaption className="mt-1 text-center text-sm text-warm-700">
                Ferill þegar 25 mL af 0,1 M ediksýru eru títraðir með 0,1 M NaOH
              </figcaption>
            </figure>
            <InfoBox heading="Punktar á ferlinum">
              <ul className="list-inside list-disc space-y-1">
                <li>
                  <strong>Jafngildispunktur</strong> er þar sem títranturinn hefur einmitt náð að
                  hvarfast við allt sýnið. Þegar hvarfið gengur 1:1 er þá jafnmikið í mólum af sýru
                  og basa. Þar er ferillinn brattastur.
                </li>
                <li>
                  <strong>Endapunktur</strong> er þar sem litvísirinn skiptir um lit og þú hættir að
                  títra. Vel valinn litvísir setur hann mjög nálægt jafngildispunktinum.
                </li>
                <li>
                  <strong>Hálfjafngildispunktur</strong> er þar sem kominn er helmingur af því
                  rúmmáli sem þarf til að ná jafngildispunkti. Þá hefur helmingur sýnisins hvarfast.
                </li>
              </ul>
            </InfoBox>
            <InfoBox heading="Hvert er pH í jafngildispunktinum?">
              <ul className="list-inside list-disc space-y-1">
                <li>
                  <strong>Sterk sýra og sterkur basi:</strong> pH er 7, lausnin er hlutlaus.
                </li>
                <li>
                  <strong>Veik sýra og sterkur basi:</strong> pH er yfir 7, því samoka basinn er
                  eftir í flöskunni.
                </li>
                <li>
                  <strong>Veikur basi og sterk sýra:</strong> pH er undir 7, því samoka sýran er
                  eftir í flöskunni.
                </li>
              </ul>
            </InfoBox>
            <div className="flex">
              <ActionButton onClick={() => setIntro(false)}>Byrja</ActionButton>
            </div>
          </div>
        </div>
      </div>
    );
  }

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
      <Level1Run
        key={round}
        onBack={onBack}
        onDone={(correct) => {
          setResult(correct);
          onComplete(correct, total);
        }}
      />
    </div>
  );
}

function Level1Run({ onBack, onDone }: { onBack: () => void; onDone: (correct: number) => void }) {
  const phone = useIsPhone();
  const run = usePracticeRun(LEVEL1_CHALLENGES.length);
  const challenge = LEVEL1_CHALLENGES[run.index];
  const [picked, setPicked] = useKept<string | null>('Level1Run.picked', null);
  const [retries, setRetries] = useKept('Level1Run.retries', 0);
  const [hintsOpen, setHintsOpen] = useKept('Level1Run.hintsOpen', 0);
  const optionsRef = useRef<HTMLDivElement>(null);
  const hintListRef = useRef<HTMLUListElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);

  // Shuffled once a question, and lettered a, b, c… by position, so the order
  // is the same on a second try.
  const options = useKeptMemo(
    'Level1Run.options',
    () =>
      shuffleArray(challenge.options ?? []).map((option, i) => ({
        ...option,
        id: String.fromCharCode(97 + i),
      })),
    [challenge]
  );
  const correct = options.find((o) => o.isCorrect);
  const curves = options.some((o) => o.curve);
  // The answer is out: right, or printed after a second wrong try.
  const final = run.answered && (run.isRight || run.showAnswer);

  const hints = hintsOf(challenge);

  // A new hint stays on screen with the options and Athuga, at any width, and
  // takes focus: opening the last one removes the button that was pressed.
  const shownHints = useRef(hintsOpen);
  useLayoutEffect(() => {
    if (shownHints.current === hintsOpen) return;
    shownHints.current = hintsOpen;
    if (hintsOpen === 0) return;
    const hint = hintListRef.current?.lastElementChild ?? null;
    revealSpan(checkRef.current, [optionsRef.current, hint], { anyWidth: true });
    focusTarget(hint as HTMLElement | null);
  }, [hintsOpen]);

  const check = () => {
    if (picked === null || !correct) return;
    run.check(picked === correct.id);
  };
  // The choice is cleared, so the second try is a choice and not a second press.
  const retry = () => {
    setPicked(null);
    run.retry();
    setRetries((n) => n + 1);
  };
  const next = () => {
    if (run.isLast) {
      onDone(run.correctCount);
      return;
    }
    setPicked(null);
    setHintsOpen(0);
    run.next();
  };

  // The panel prints `Rétt!` or `Rangt`; this is the reason under it. A first
  // wrong try gets how to think about the question, in the hints' words: the
  // strategy, or the method where the strategy has been opened already.
  const answerText = !correct
    ? ''
    : correct.curve
      ? `Rétt svar: ferill ${correct.id}.`
      : `Rétt svar: ${correct.labelIs}.`;
  const reason = run.isRight
    ? challenge.explanationIs
    : run.showAnswer
      ? answerText
      : hintsOpen >= 2
        ? challenge.hints.method
        : challenge.hints.strategy;

  // The curve a "which curve" question is about answers it, so it is drawn only
  // once the answer is out. A question about a feature of one curve shows that
  // curve from the start; one with no curve of its own draws none.
  const curveInPrompt = challenge.curveType && challenge.type === 'curve-feature';
  const curveInVerdict = challenge.curveType && challenge.type === 'match-curve' && final;

  const frameRef = useRef<HTMLDivElement>(null);
  // The level opens at the top of its page. On a small phone that can leave
  // Athuga a few pixels under the screen, so the first question is then moved
  // by the least that shows it whole (after the screen has been put at its top).
  useEffect(() => {
    const prompt = frameRef.current?.querySelector('[data-item-start]') ?? null;
    revealSpan(checkRef.current, [prompt]);
  }, []);

  // The shared graph takes its height a moment after the item is drawn, so an
  // item with a curve in its prompt is measured once more then: the question,
  // its options and Athuga on one screen where they fit, at any width.
  const hasPromptCurve = Boolean(curveInPrompt);
  useEffect(() => {
    if (!hasPromptCurve) return;
    const id = setTimeout(() => {
      const prompt = frameRef.current?.querySelector('[data-item-start]') ?? null;
      revealSpan(checkRef.current, [prompt], { anyWidth: true });
    }, 80);
    return () => clearTimeout(id);
  }, [run.index, hasPromptCurve]);
  // The same for the curve drawn under a verdict on a phone: the verdict and
  // Næsta on one screen, with the options above them where those fit too.
  const nextRef = useRef<HTMLButtonElement>(null);
  const hasVerdictCurve = Boolean(curveInVerdict);
  useEffect(() => {
    if (!hasVerdictCurve || !phone) return;
    const id = setTimeout(() => {
      const frame = frameRef.current;
      revealSpan(nextRef.current, [
        optionsRef.current,
        frame?.querySelector('[role="group"][aria-label="Niðurstaða"]') ?? null,
      ]);
    }, 80);
    return () => clearTimeout(id);
  }, [hasVerdictCurve, phone]);

  return (
    <div className="mx-auto max-w-4xl">
      <SectionBar
        title={TITLE}
        onBack={onBack}
        position={{ current: run.index + 1, total: run.total }}
      />

      <div ref={frameRef} className="rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3">
        <PracticeFrame
          itemKey={String(run.index)}
          answered={run.answered}
          retries={retries}
          retryFocus={() => optionsRef.current}
          prompt={
            <>
              <h2 className="mb-1 text-sm font-bold uppercase tracking-wide text-warm-600">
                {TYPE_HEADING[challenge.type]}
              </h2>
              <p className="text-lg text-warm-900 phone:text-base">{challenge.questionIs}</p>
              {curves && (
                <p className="mt-1 text-sm text-warm-600 phone:text-xs">
                  Lóðrétti ásinn er pH, sá lárétti rúmmál títrantsins. Punktalínan er við pH 7.
                </p>
              )}
              {curveInPrompt && (
                <div className="mt-4 phone:mt-2">
                  <TitrationCurvePreview curveType={challenge.curveType} compact={phone} />
                </div>
              )}
            </>
          }
          control={
            <>
              <OptionList
                groupRef={optionsRef}
                label={challenge.questionIs}
                options={options.map((option) => ({
                  id: option.id,
                  label: option.curve ? (
                    // A curve to read, unlabelled. Its description is for a
                    // screen reader until the answer is out, then for everyone.
                    // Three cards abreast on a phone are narrower than the
                    // description's longest word, so a phone prints the three
                    // under the row instead (below).
                    <span className="flex flex-col items-center gap-1">
                      <span className="self-start font-bold text-warm-700">{option.id}.</span>
                      <MiniCurve curveType={option.curve} />
                      <span
                        className={
                          final ? 'text-xs font-normal text-warm-800 phone:sr-only' : 'sr-only'
                        }
                      >
                        {option.labelIs}
                      </span>
                    </span>
                  ) : (
                    <span className="flex items-start gap-3 phone:gap-2">
                      <span className="font-bold text-warm-700">{option.id}.</span>
                      <span>{option.labelIs}</span>
                    </span>
                  ),
                }))}
                selected={picked}
                onSelect={setPicked}
                disabled={run.answered}
                className={
                  curves
                    ? 'grid-cols-3 sm:gap-3'
                    : // Once the verdict shows, a phone keeps only the answer that was picked.
                      run.answered
                      ? 'phone:[&>[aria-checked=false]]:hidden'
                      : ''
                }
                optionClassName="phone:px-2"
              />
              {curves && final && (
                // The same three descriptions each card reads out, so this
                // copy is for the eye alone.
                <ul
                  aria-hidden="true"
                  data-curve-captions
                  className="mt-2 hidden space-y-1 text-xs text-warm-800 phone:block"
                >
                  {options.map((option) => (
                    <li key={option.id} className="flex items-start gap-2">
                      <span className="font-bold text-warm-700">{option.id}.</span>
                      <span className="min-w-0">{option.labelIs}</span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          }
          verdict={
            run.answered ? (
              <div className="space-y-2">
                <FeedbackPanel
                  key={`${run.index}-${run.attempts}`}
                  feedback={{
                    isCorrect: run.isRight,
                    explanation: reason,
                    misconception: run.showAnswer
                      ? options.find((o) => o.id === picked)?.mistake
                      : undefined,
                  }}
                  config={{ showExplanation: true, showMisconceptions: run.showAnswer }}
                />
                {run.showAnswer && <VerdictDetail>{challenge.explanationIs}</VerdictDetail>}
                {curveInVerdict && (
                  <TitrationCurvePreview curveType={challenge.curveType} compact={phone} />
                )}
              </div>
            ) : null
          }
          actions={
            <>
              {hintsOpen > 0 && !run.answered && (
                <ul ref={hintListRef} data-hints className="mb-3 space-y-1 phone:mb-2">
                  {hints.slice(0, hintsOpen).map((hint) => (
                    <li
                      key={hint}
                      tabIndex={-1}
                      className="animate-fade-in rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-900 outline-none phone:p-2.5"
                    >
                      <span className="font-bold">Vísbending:</span> {hint}
                    </li>
                  ))}
                </ul>
              )}
              <PracticeActions
                run={run}
                onCheck={check}
                onRetry={retry}
                onNext={next}
                canCheck={picked !== null}
                checkRef={checkRef}
                nextRef={nextRef}
                secondary={
                  hintsOpen < hints.length ? (
                    <HintButton onClick={() => setHintsOpen((n) => n + 1)} />
                  ) : undefined
                }
              />
            </>
          }
        />
      </div>
    </div>
  );
}

/**
 * The curve a question is about, drawn with the shared graph. `compact` is for
 * the prompt on a phone: a lower graph, so the question, its options and
 * `Athuga` share one screen.
 */
function TitrationCurvePreview({ curveType, compact }: { curveType?: string; compact?: boolean }) {
  const { series, marker, titrant, onSeven } = useMemo(() => {
    let curveData: { volume: number; pH: number }[];
    let equivVolume = 25;
    let equivPH = 7;

    const titration = curveType ? TITRATION_BY_CURVE[curveType] : undefined;
    if (titration) {
      curveData = generateTitrationCurve(titration, 50);
      equivVolume = titration.equivalenceVolume;
      equivPH = calculatePH(titration, equivVolume);
    } else {
      curveData = [];
    }

    const dataPoints: DataPoint[] = curveData.map((pt) => ({ x: pt.volume, y: pt.pH }));

    const curveSeries: DataSeries = {
      id: 'titration',
      data: dataPoints,
      color: CURVE,
      lineWidth: 3,
    };

    const onSeven = Math.abs(equivPH - 7) < 0.05;
    // The game's own colours for a picture, never the verdict's green.
    const equivMarker: MarkerConfig = {
      x: equivVolume,
      y: equivPH,
      color: EQUIVALENCE,
      radius: 6,
      // On the pH 7 line the point says so itself. The line's own name would push the point's
      // onto the curve, which stands upright there.
      label: onSeven ? 'Jafngildispunktur, pH 7' : 'Jafngildispunktur',
    };

    return {
      series: [curveSeries],
      marker: equivMarker,
      titrant: titration?.titrant.formula ?? 'Títranti',
      onSeven,
    };
  }, [curveType]);

  return (
    <div className="rounded-lg border border-warm-200 bg-white p-1 sm:p-2">
      <InteractiveGraph
        width={500}
        height={compact ? 190 : 300}
        series={series}
        xAxis={{ min: 0, max: 50, label: `${titrant} bætt við (mL)`, tickInterval: 10 }}
        yAxis={{ min: 0, max: 14, label: 'pH', tickInterval: 2 }}
        markers={[marker]}
        horizontalLines={
          onSeven
            ? []
            : [
                {
                  y: 7,
                  color: '#94a3b8',
                  lineDash: [5, 5],
                  label: 'pH 7',
                  labelPosition: 'right',
                },
              ]
        }
        ariaLabel="Títrunarferill"
      />
    </div>
  );
}

/**
 * A small curve drawn as an answer option: axes, a dashed pH 7 line and the
 * curve, with no labels, so the student reads the shape (2026-11-14). The
 * titration is the game's own, so it is the curve part 2 draws.
 */
function MiniCurve({ curveType }: { curveType: string }) {
  const path = useMemo(() => {
    const titration = TITRATION_BY_CURVE[curveType];
    if (!titration) return '';
    const x = (v: number) => 6 + (v / 50) * 90;
    const y = (pH: number) => 66 - (pH / 14) * 62;
    return generateTitrationCurve(titration, 50)
      .map(
        (p, i) =>
          `${i ? 'L' : 'M'} ${Math.round(x(p.volume) * 10) / 10} ${Math.round(y(p.pH) * 10) / 10}`
      )
      .join(' ');
  }, [curveType]);
  return (
    <svg viewBox="0 0 100 70" aria-hidden="true" className="w-full max-w-[9rem]">
      <path d="M 6 4 L 6 66 L 96 66" fill="none" stroke="#94a3b8" strokeWidth={1} />
      <line x1={6} x2={96} y1={35} y2={35} stroke="#cbd5e1" strokeDasharray="3 3" />
      <path d={path} fill="none" stroke={CURVE} strokeWidth={2} strokeLinejoin="round" />
    </svg>
  );
}
