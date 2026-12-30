import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { ActionButton, PhoneDisclosure, PredictionStep, SectionBar } from '@shared/components';
import { PARTICLE_LABEL, ParticleBeaker, ParticleGlyph } from '@shared/components/ParticleBeaker';
import { useKept } from '@shared/hooks';
import {
  focusTarget,
  formatDecimal,
  formatScientific,
  isPhone,
  isWide,
  prefersReducedMotion,
  revealSpan,
  revealTop,
  useIsWide,
  useScreenTop,
} from '@shared/utils';

import { PREDICTION, STEPS, hhPH } from '../data/naermynd-steps';
import {
  ML_PER_PARTICLE,
  PARTICLES_PER_MMOL,
  PKA,
  V_EQ,
  V_ACID,
  V_HALF,
  V_MAX,
  drawnCounts,
  isEquivalence,
  isStart,
  pHAt,
  particleCountsAt,
  speciesAt,
} from '../utils/naermynd';
import { NaOHDissolve } from './NaOHDissolve';
import { OpeningPicture } from './OpeningPicture';
import { ProgressCurve } from './ProgressCurve';

/**
 * Nærmynd: one titration, ediksýra with NaOH, shown three ways at once — the
 * particles in the flask, the equations, and the títrunarferill as it grows.
 * It is the game's Explore phase: nothing is graded and nothing is stored.
 *
 * Seven scenes walk the titration in order (`data/naermynd-steps.tsx`), each
 * dripping in the NaOH from the previous scene's volume so the particles and
 * the curve move together; the eighth hands the student the búretta.
 *
 * Before the scenes the screen asks one prediction, the pH at the equivalence
 * point (`PREDICTION` in the same data file), on every opening. It is never
 * counted and never stored.
 */

const NAERMYND_TITLE = 'Nærmynd';

/** Seconds per particle's worth of NaOH (1,25 mL) while a scene plays. */
const SECONDS_PER_DROP = 0.7;
const EXPLORE = STEPS.length;
const TOTAL = STEPS.length + 1;

interface NaermyndProps {
  onBack: () => void;
}

type SpeciesKey = 'HA' | 'A' | 'H3O' | 'OH' | 'Na';
const ROWS: SpeciesKey[] = ['HA', 'A', 'H3O', 'OH', 'Na'];

/** A second way that is not help: the step back and the game's own replay. */
const GREY_BUTTON =
  'min-w-0 flex-1 rounded-xl bg-warm-200 px-3 py-3 font-bold text-warm-800 transition-colors hover:bg-warm-300 disabled:cursor-not-allowed disabled:opacity-40';

/** What the particle view draws at a volume, in words. */
function beakerLabelAt(volume: number): string {
  const counts = particleCountsAt(volume);
  const drawn = drawnCounts(counts);
  return (
    `Eindirnar í lausninni eftir ${formatDecimal(volume, 2)} mL af NaOH: ` +
    `${drawn.HA} CH₃COOH, ${drawn.A} CH₃COO⁻, ${drawn.H3O} H⁺, ${drawn.OH} OH⁻ og ${drawn.Na} Na⁺.` +
    (counts.flag !== null ? ' Ein jón er ýkt, svo hún sjáist.' : '')
  );
}

export function Naermynd({ onBack }: NaermyndProps) {
  const [predicted, setPredicted] = useKept('Naermynd.predicted', false);
  const topRef = useRef<HTMLDivElement>(null);
  // This game's App leaves focus to the screen it opens: the bar's title takes it.
  useLayoutEffect(() => {
    focusTarget(topRef.current?.querySelector('h1') ?? null);
  }, []);
  useScreenTop(predicted ? 'scenes' : 'prediction', { anyWidth: true });
  // On a laptop the scenes open with the scene itself at the top of the screen, where every
  // step leaves it, so `Áfram` never moves the page. Declared after `useScreenTop`, which
  // puts the page at its top first; both run before the scenes are painted.
  const sceneRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (predicted && isWide()) {
      revealTop(sceneRef.current, { anyWidth: true, always: true, instant: true });
    }
  }, [predicted]);
  if (predicted) return <NaermyndScenes onBack={onBack} sceneRef={sceneRef} />;
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100 p-4 md:p-8 phone:px-3 phone:py-3">
      <div ref={topRef} className="mx-auto max-w-4xl">
        <SectionBar title={NAERMYND_TITLE} onBack={onBack} />
        <PredictionStep
          setup={(revealed) => (
            <>
              <p className="mb-2 text-sm text-warm-700 phone:sr-only">{PREDICTION.setup}</p>
              <OpeningPicture revealed={revealed} />
            </>
          )}
          question={PREDICTION.question}
          options={PREDICTION.options}
          outcome={PREDICTION.outcome}
          explanation={PREDICTION.explanation}
          onDone={() => setPredicted(true)}
        >
          <p className="text-center text-xs text-warm-600">{PREDICTION.caption}</p>
        </PredictionStep>
      </div>
    </div>
  );
}

function NaermyndScenes({
  onBack,
  sceneRef,
}: NaermyndProps & { sceneRef: RefObject<HTMLDivElement | null> }) {
  const wide = useIsWide();
  const [stepIndex, setStepIndex] = useKept('NaermyndScenes.stepIndex', 0);
  const [volume, setVolume] = useKept('NaermyndScenes.volume', 0);
  const [playing, setPlaying] = useState(false);
  const [replay, setReplay] = useKept('NaermyndScenes.replay', 0);
  const [drip, setDrip] = useKept('NaermyndScenes.drip', false);
  // Counts the jumps to another place in the titration, where no particle has reacted. Each
  // draws the flask anew: otherwise every particle that turned back would glow as if it had.
  const [jumps, setJumps] = useKept('NaermyndScenes.jumps', 0);
  const [still] = useKept('NaermyndScenes.still', prefersReducedMotion);
  const fromRef = useRef(0);
  const volumeRef = useRef(0);
  volumeRef.current = volume;

  const headingRef = useRef<HTMLHeadingElement>(null);
  const stepTopRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLDivElement>(null);
  const firstStep = useRef(true);

  useLayoutEffect(() => {
    focusTarget(headingRef.current);
  }, []);

  const step = stepIndex < EXPLORE ? STEPS[stepIndex] : null;

  // Play a scene: drip from where the last one ended to this one's volume.
  useEffect(() => {
    if (!step) {
      setPlaying(false);
      setDrip(false);
      return;
    }
    const to = step.volume;
    const from = fromRef.current;
    if (!step.drip || to <= from || still) {
      setDrip(false);
      setVolume(to);
      setPlaying(false);
      return;
    }
    setDrip(true);
    setPlaying(true);
    const duration = Math.max(1, ((to - from) / ML_PER_PARTICLE) * SECONDS_PER_DROP) * 1000;
    const begin = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const k = Math.min(1, (now - begin) / duration);
      setVolume(from + (to - from) * k);
      if (k < 1) raf = requestAnimationFrame(tick);
      else setPlaying(false);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stepIndex, replay, step, still, setDrip, setVolume]);

  /** Straight to another place in the titration, with the flask drawn anew. */
  const jumpTo = (v: number) => {
    if (v === volumeRef.current) return;
    setVolume(v);
    setJumps((n) => n + 1);
  };

  const goTo = (index: number) => {
    const next = Math.max(0, Math.min(TOTAL - 1, index));
    // A scene plays from the one before it only when stepped to in order;
    // a jump, or a step back, shows the scene as it ends.
    if (next < EXPLORE) {
      const target = STEPS[next];
      fromRef.current = next === stepIndex + 1 ? volumeRef.current : target.volume;
      if (next === stepIndex + 1 && target.drip && volumeRef.current > target.volume) {
        fromRef.current = target.volume;
      }
      jumpTo(fromRef.current);
    }
    setStepIndex(next);
  };

  const replayStep = () => {
    if (!step) return;
    const prev = stepIndex > 0 ? STEPS[stepIndex - 1].volume : 0;
    fromRef.current = prev;
    setDrip(false);
    jumpTo(prev);
    setReplay((r) => r + 1);
  };

  // Each new scene: its title takes focus, and on a phone its top comes on screen.
  useEffect(() => {
    if (firstStep.current) {
      firstStep.current = false;
      return;
    }
    // On a phone: a scene that adds a panel above (the NaOH dissolving) must not leave its
    // title above the screen. A title already on screen stays put. On a laptop the scene
    // goes back to the top of the screen, where it opened, so a page the student has not
    // scrolled does not move. Between the two, the scene from its title down to the step
    // buttons is brought on screen whole where it fits.
    if (isPhone()) revealTop(stepTopRef.current);
    else if (isWide()) revealTop(sceneRef.current, { anyWidth: true, always: true });
    else revealSpan(navRef.current, [stepTopRef.current], { anyWidth: true });
    focusTarget(stepTopRef.current?.querySelector('h3') ?? null);
    // `sceneRef` is the wrapper's one ref object, so naming it adds no run.
  }, [stepIndex, sceneRef]);

  const counts = particleCountsAt(volume);
  const drawn = drawnCounts(counts);
  const species = speciesAt(volume);
  const pH = pHAt(volume);
  const exaggerated = counts.flag !== null;
  const dimSpectator = stepIndex >= 1;

  const beakerLabel = beakerLabelAt(volume);

  const conc = (k: SpeciesKey) =>
    species.conc[k] === 0 ? '0' : formatScientific(species.conc[k], 2);
  const scaleNote = (
    <>
      Hver eind táknar {formatDecimal(1 / PARTICLES_PER_MMOL, 3)} mmól. Vatnssameindir eru ekki
      sýndar.
    </>
  );
  const countsNote = (
    <>
      Fjöldi einda er námundaður og ýktur þar sem strikahringur er. Styrkurinn er nákvæmur,
      reiknaður út frá K<sub>a</sub> og pH-gildinu.
    </>
  );

  // The scene's title and its equations.
  const heading = (
    <div ref={stepTopRef} className="scroll-mt-4">
      <h3 tabIndex={-1} className="text-xl font-bold text-warm-800 mb-2 phone:text-lg">
        {stepIndex + 1}. {step ? step.title : 'Kannaðu sjálf/ur'}
      </h3>
      {step && (
        <div className="bg-warm-50 border border-warm-200 rounded-xl p-3 space-y-1.5 mb-3 text-center">
          {step.equations.map((e, i) => (
            <p
              key={i}
              className={`font-mono text-warm-900 ${wide ? 'text-base' : 'text-sm sm:text-base lg:text-lg'}`}
            >
              {e}
            </p>
          ))}
        </div>
      )}
    </div>
  );

  // The flask and the curve, side by side from a tablet up. The NaOH dissolving sits above
  // the curve there, beside the flask its drops fall into; on a phone it stays above the
  // flask. The flask is held to the screen's height: on a laptop less the particle table
  // and the notes under it, narrower less the title, the equations, the key and the step
  // buttons.
  const drawings = (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {step?.dissolve && (
        <div className="rounded-xl border border-warm-200 p-2 sm:col-start-2 sm:row-start-1 sm:[&>svg]:max-w-xs">
          <div className="text-sm font-semibold text-warm-700 mb-1">Þegar NaOH leysist í vatni</div>
          <NaOHDissolve still={still} />
        </div>
      )}
      <div
        className={`rounded-xl border border-warm-200 p-2 ${
          wide
            ? '[&>svg]:max-h-[max(11rem,calc(100dvh-21rem))]'
            : 'lg:[&>svg]:max-h-[max(15rem,calc(100dvh-23rem))]'
        } ${step?.dissolve ? 'sm:col-start-1 sm:row-start-1 sm:row-span-2' : ''}`}
      >
        <div className="text-sm font-semibold text-warm-700 mb-1">
          Lausnin í keiluflöskunni, stækkuð
        </div>
        <ParticleBeaker
          key={jumps}
          counts={counts}
          fill={(V_ACID + volume) / (V_ACID + V_MAX)}
          drip={drip}
          still={still}
          dimSpectator={dimSpectator}
          label={beakerLabel}
        />
      </div>
      <div
        className={`rounded-xl border border-warm-200 p-2 flex flex-col ${
          step?.dissolve ? 'sm:col-start-2' : ''
        }`}
      >
        <div
          className={`flex items-baseline justify-between gap-x-2 mb-1 ${wide ? 'flex-wrap' : ''}`}
        >
          <span className="text-sm font-semibold text-warm-700">Títrunarferill</span>
          <span className="text-sm text-warm-600 whitespace-nowrap">
            {formatDecimal(volume, 2)} mL NaOH
          </span>
        </div>
        {step?.dissolve ? (
          // Nothing has left the burette, so the curve is the one point it was in the scene
          // before. Drawn in what the dissolving leaves of the row, no number on it could be read.
          <p className="text-sm text-warm-700">
            Ekkert NaOH er komið í flöskuna, svo ferillinn er enn á byrjunarstað.
          </p>
        ) : (
          // From a tablet up the curve takes the height the flask gives the row: drawn out of
          // the flow, it adds none.
          <div className="sm:relative sm:flex-1 sm:min-h-28">
            <ProgressCurve
              volume={volume}
              className="w-full h-auto sm:absolute sm:inset-0 sm:h-full"
            />
          </div>
        )}
        <div
          className="mt-auto pt-1 text-center text-3xl font-bold text-warm-800 phone:text-2xl"
          aria-live="polite"
          aria-atomic="true"
        >
          {playing ? (
            <span aria-hidden="true">pH = {formatDecimal(pH, 2)}</span>
          ) : (
            <>pH = {formatDecimal(pH, 2)}</>
          )}
        </div>
      </div>
    </div>
  );

  const flaggedKey = (
    <>
      <ParticleGlyph kind="H3O" flag />
      strikahringur: ýkt, svo hún sjáist
    </>
  );

  // One orange way on, as on every teaching page (docs/game-ux-standard.md): `Áfram` to the
  // next scene, and from the last one back to the menu. The replay is the game's own
  // control, in grey.
  const stepRow = (
    <div ref={navRef} className={`flex gap-3 phone:gap-2 ${wide ? '' : 'mb-4'}`}>
      <button
        type="button"
        onClick={() => goTo(stepIndex - 1)}
        disabled={stepIndex === 0}
        className={GREY_BUTTON}
      >
        Fyrra skref
      </button>
      {step?.drip && (
        <button type="button" onClick={replayStep} className={GREY_BUTTON}>
          Spila
        </button>
      )}
      {stepIndex < TOTAL - 1 ? (
        <ActionButton key="on" onClick={() => goTo(stepIndex + 1)}>
          Áfram
        </ActionButton>
      ) : (
        <ActionButton key="menu" onClick={onBack}>
          Til baka í valmynd
        </ActionButton>
      )}
    </div>
  );

  // What the scene means.
  const text = step ? step.body : <ExploreText volume={volume} />;
  const note = (step?.note || (!step && exaggerated)) && (
    <p className="text-sm bg-amber-50 border border-amber-200 rounded-lg p-3 text-amber-900">
      <strong>Ýkt:</strong>{' '}
      {step?.note ??
        'Jón í strikahring er langt innan við eina eind á þessum kvarða. Hún er samt teiknuð, svo hún sjáist.'}
    </p>
  );

  // A laptop gets a wider card: the text column then holds the longest scene's text above
  // the step buttons on a 1280 px screen.
  const cardWidth = wide ? 'max-w-7xl' : 'max-w-6xl';

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100 p-4 md:p-8 phone:px-3 phone:py-3 [overflow-anchor:none]">
      <div className={`${cardWidth} mx-auto`}>
        <SectionBar
          title={NAERMYND_TITLE}
          onBack={onBack}
          position={{ current: stepIndex + 1, total: TOTAL }}
        />
      </div>
      <div
        className={`${cardWidth} mx-auto bg-white rounded-2xl shadow-2xl p-4 sm:p-6 md:p-8 phone:p-3`}
      >
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-bold text-warm-800 outline-none phone:text-xl"
        >
          Ediksýra títruð með NaOH
        </h2>
        <p className="text-sm text-warm-600 mb-3">
          Sjáðu eindirnar í lausninni, jöfnurnar og títrunarferilinn breytast saman.
        </p>

        {/* Every scene, for a teacher who wants to go straight to one. */}
        <nav aria-label="Skref" className="mb-4 phone:mb-3">
          <ol className="flex flex-wrap gap-1.5">
            {[...STEPS.map((s) => s.title), 'Kannaðu sjálf/ur'].map((title, i) => (
              <li key={title}>
                <button
                  type="button"
                  onClick={() => goTo(i)}
                  aria-current={i === stepIndex ? 'step' : undefined}
                  title={title}
                  className={`min-w-9 h-9 px-2 rounded-lg text-sm font-semibold border-2 transition-colors pointer-coarse:min-h-11 ${
                    i === stepIndex
                      ? 'border-warm-700 bg-warm-700 text-white'
                      : 'border-warm-300 bg-white text-warm-700 hover:bg-warm-100'
                  }`}
                >
                  <span aria-hidden="true">{i + 1}</span>
                  <span className="sr-only">
                    {i + 1}. {title}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        {wide ? (
          // A laptop: the whole scene on one screen. The drawings stand on the left with the
          // particles' key and numbers under them; the title, the equations, the text and
          // the way on stand on the right. The scene is as tall as the screen (to a limit),
          // so the step buttons keep their place from scene to scene, and the screen opens
          // with the scene at its top (`Naermynd` above), where each step leaves it. Under
          // 1340 px the two columns are even, so the text column keeps its width.
          <div
            ref={sceneRef}
            data-scene
            className="grid min-h-[min(calc(100dvh-1.5rem),40rem)] scroll-mt-3 grid-cols-2 gap-6 min-[1340px]:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]"
          >
            <div className="space-y-3">
              {drawings}
              <div>
                {/* A size smaller under 1340 px, where the column is half the card: the five
                    numbers then stand on one line inside it in a wide font too. */}
                <table className="w-full text-[13px] min-[1340px]:text-sm">
                  <caption className="sr-only">Eindir og styrkur hvers efnis</caption>
                  <thead>
                    <tr className="text-warm-700">
                      <td />
                      {ROWS.map((k) => (
                        <th key={k} scope="col" className="pb-1 pl-2 text-right font-normal">
                          {/* Under 1280 px the mark stands over its name, so five columns fit
                              half the card. */}
                          <span className="inline-flex flex-col items-end gap-0.5 xl:flex-row xl:items-center xl:gap-1">
                            <ParticleGlyph kind={k} />
                            {PARTICLE_LABEL[k]}
                            {k === 'Na' && ' (meðjón)'}
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-t border-warm-100">
                      <th scope="row" className="py-1 text-left font-semibold text-warm-600">
                        Eindir
                      </th>
                      {ROWS.map((k) => (
                        <td key={k} className="py-1 pl-2 text-right tabular-nums">
                          {drawn[k]}
                        </td>
                      ))}
                    </tr>
                    <tr className="border-t border-warm-100">
                      <th
                        scope="row"
                        className="py-1 text-left font-semibold text-warm-600 xl:whitespace-nowrap"
                      >
                        Styrkur (M)
                      </th>
                      {/* One line each from 1280 px: a wrapped number costs the scene a line of height. */}
                      {ROWS.map((k) => (
                        <td
                          key={k}
                          className="py-1 pl-2 text-right tabular-nums xl:whitespace-nowrap"
                        >
                          {conc(k)}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
                <p className="mt-2 flex items-center gap-1 text-sm text-warm-700">{flaggedKey}</p>
                <p className="mt-1 text-xs text-warm-500">
                  {scaleNote} {countsNote}
                </p>
              </div>
              {note}
            </div>
            <div className="flex flex-col">
              {heading}
              {stepIndex === EXPLORE && (
                <div className="mb-3">
                  <ExploreControls volume={volume} onSlide={setVolume} onJump={jumpTo} />
                </div>
              )}
              <div className="space-y-3 text-warm-800 leading-relaxed mb-4">{text}</div>
              <div className="mt-auto">{stepRow}</div>
            </div>
          </div>
        ) : (
          <>
            {heading}

            <div className="space-y-3 mb-3">
              {drawings}

              {/* What each kind of particle is. */}
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-warm-700">
                {ROWS.map((k) => (
                  <li key={k} className="flex items-center gap-1">
                    <ParticleGlyph kind={k} />
                    {PARTICLE_LABEL[k]}
                    {k === 'Na' && ' (meðjón)'}
                  </li>
                ))}
                <li className="flex items-center gap-1">{flaggedKey}</li>
              </ul>
              <p className="text-xs text-warm-500">{scaleNote}</p>

              {stepIndex === EXPLORE && (
                <ExploreControls volume={volume} onSlide={setVolume} onJump={jumpTo} />
              )}
            </div>

            {stepRow}

            {/* What the scene means, and the numbers behind the picture. */}
            <div className="lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-6">
              <div className="space-y-3 text-warm-800 leading-relaxed mb-4">
                {text}
                {note}
              </div>
              <PhoneDisclosure summary="Eindir og styrkur">
                <table className="w-full text-sm">
                  <caption className="sr-only">Eindir og styrkur hvers efnis</caption>
                  <thead>
                    <tr className="text-left text-warm-600">
                      <th className="font-semibold py-1">Efni</th>
                      <th className="font-semibold py-1 text-right">Eindir</th>
                      <th className="font-semibold py-1 text-right">Styrkur (M)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ROWS.map((k) => (
                      <tr key={k} className="border-t border-warm-100">
                        <td className="py-1">{PARTICLE_LABEL[k]}</td>
                        <td className="py-1 text-right tabular-nums">{drawn[k]}</td>
                        <td className="py-1 text-right tabular-nums">{conc(k)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="text-xs text-warm-500 mt-2">{countsNote}</p>
              </PhoneDisclosure>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ExploreControls({
  volume,
  onSlide,
  onJump,
}: {
  volume: number;
  onSlide: (v: number) => void;
  onJump: (v: number) => void;
}) {
  return (
    <div className="rounded-xl border-2 border-warm-200 bg-warm-50 p-3">
      <label htmlFor="naermynd-volume" className="block text-sm font-semibold text-warm-900 mb-2">
        Rúmmál NaOH: {formatDecimal(volume, 2)} mL
      </label>
      <input
        id="naermynd-volume"
        type="range"
        min={0}
        max={V_MAX}
        step={0.25}
        value={volume}
        onChange={(e) => onSlide(Number(e.target.value))}
        aria-valuetext={`${formatDecimal(volume, 2)} mL, pH ${formatDecimal(pHAt(volume), 2)}`}
        className="w-full accent-warm-700 pointer-coarse:h-11"
      />
      <div className="flex flex-wrap gap-2 mt-2">
        {[
          { v: 0, label: 'Upphaf' },
          { v: V_HALF, label: 'Hálfjafngildispunktur' },
          { v: V_EQ, label: 'Jafngildispunktur' },
        ].map(({ v, label }) => (
          <button
            key={label}
            type="button"
            aria-pressed={volume === v}
            onClick={() => onJump(v)}
            className={`text-sm px-3 py-1.5 rounded-lg border pointer-coarse:min-h-11 ${
              volume === v
                ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                : 'border-warm-300 bg-white text-warm-800 hover:bg-warm-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** What the explore scene says, by where the slider is. */
function ExploreText({ volume }: { volume: number }) {
  const c = particleCountsAt(volume);
  if (isStart(volume)) {
    return (
      <p>
        Engu NaOH hefur verið bætt við. Ediksýran er nær öll óklofin og pH ræðst af því litla sem
        klofnar: pH = {formatDecimal(pHAt(0), 2)}.
      </p>
    );
  }
  if (volume < V_EQ && !isEquivalence(volume)) {
    return (
      <>
        <p>
          Stuðpúðasvæði: hver OH⁻ sem bætt er við hefur breytt einni CH₃COOH í CH₃COO⁻. Bæði eru í
          lausninni og pH fylgir hlutfalli þeirra.
        </p>
        {c.HA > 0 && c.A > 0 && (
          <p>
            pH ≈ pK<sub>a</sub> + log({c.A} ÷ {c.HA}) = {formatDecimal(PKA, 2)} + log({c.A} ÷ {c.HA}
            ) = {formatDecimal(hhPH(volume), 2)}
          </p>
        )}
        <p className="text-sm text-warm-600">
          Hér er Henderson-Hasselbalch-jafnan reiknuð með fjölda einda, sem er námundaður. Undir
          ferlinum stendur pH reiknað með nákvæmum mólfjölda.
        </p>
      </>
    );
  }
  if (isEquivalence(volume)) {
    return (
      <p>
        Jafngildispunktur: öll CH₃COOH hefur hvarfast. Asetatjónirnar eru veikur basi og taka
        róteind frá vatni, svo pH = {formatDecimal(pHAt(V_EQ), 2)}, yfir 7.
      </p>
    );
  }
  return (
    <p>
      Eftir jafngildispunkt: OH⁻-jónir hafa safnast upp ({c.OH} á myndinni), því engin CH₃COOH er
      eftir til að taka við þeim. pH ræðst af umfram OH⁻.
    </p>
  );
}
