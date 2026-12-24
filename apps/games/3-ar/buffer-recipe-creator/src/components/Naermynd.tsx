import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { ActionButton, PhoneDisclosure, PredictionStep, SectionBar } from '@shared/components';
import {
  PARTICLE_LABEL,
  ParticleBeaker,
  ParticleGlyph,
  type Species,
} from '@shared/components/ParticleBeaker';
import {
  focusTarget,
  formatDecimal,
  isWide,
  prefersReducedMotion,
  revealTop,
  useIsWide,
  useScreenTop,
} from '@shared/utils';

import { PREDICTION, STEPS } from '../data/naermynd-steps';
import {
  ML_PER_PARTICLE,
  PARTICLES_PER_MMOL,
  PKA,
  V_CAPACITY_ACID,
  V_CAPACITY_BASE,
  V_MAX,
  V_SAMPLE,
  countsAfter,
  fillAt,
  pHAfter,
  type Glass,
  type Reagent,
} from '../engine/naermynd';
import { BufferCurve, CURVE_COLOR } from './BufferCurve';

/**
 * Nærmynd: a buffer beside pure water, with the same acid or base dripped into
 * both. The game's Explore phase: nothing is graded and nothing is stored. It
 * opens on one prediction, where the H⁺ went when the buffer's pH hardly moved.
 * Built on the shared particle view (docs/particle-view-template.md), with
 * every number from `engine/naermynd.ts`.
 */

/** Seconds per particle's worth of reagent while a scene plays. */
const SECONDS_PER_DROP = 0.7;

/** A second way that is not help: the step back and the game's own replay. */
const GREY_BUTTON =
  'min-w-0 flex-1 rounded-xl bg-warm-200 px-3 py-3 font-bold text-warm-800 transition-colors hover:bg-warm-300 disabled:cursor-not-allowed disabled:opacity-40';
const EXPLORE = STEPS.length;
const TOTAL = STEPS.length + 1;

const ROWS: Species[] = ['HA', 'A', 'H3O', 'OH', 'Na', 'Cl'];
const GLASS_NAME: Record<Glass, string> = { buffer: 'Stuðpúði', water: 'Hreint vatn' };
const REAGENT_NAME: Record<Reagent, string> = { HCl: 'saltsýru', NaOH: 'natríumhýdroxíði' };

const NAERMYND_TITLE = 'Nærmynd';

/** What a glass holds, in words: its particles by count, then its pH. */
function glassLabel(glass: Glass, reagent: Reagent, volume: number): string {
  const counts = countsAfter(glass, reagent, volume);
  const parts = ROWS.filter((k) => (counts[k] ?? 0) > 0).map(
    (k) => `${counts[k]} ${PARTICLE_LABEL[k]}`
  );
  return (
    `${GLASS_NAME[glass]} eftir ${formatDecimal(volume, 2)} mL af ${REAGENT_NAME[reagent]}: ` +
    (parts.length > 0 ? `${parts.join(', ')}.` : 'engar agnir sýndar.') +
    ` pH ${formatDecimal(pHAfter(glass, reagent, volume), 2)}.`
  );
}

interface NaermyndProps {
  onBack: () => void;
}

/**
 * The section opens on one prediction and shows its scenes after it. Nothing of the prediction
 * is kept: it is asked again each time the section opens.
 */
export function Naermynd({ onBack }: NaermyndProps) {
  const [predicted, setPredicted] = useState(false);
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
          setup={<p className="text-sm text-warm-700">{PREDICTION.setup}</p>}
          question={PREDICTION.question}
          options={PREDICTION.options}
          outcome={PREDICTION.outcome}
          explanation={PREDICTION.explanation}
          onDone={() => setPredicted(true)}
        >
          <figure>
            <div className="mx-auto grid max-w-xs grid-cols-2 gap-2">
              {PREDICTION.volumes.map((v) => (
                <div key={v}>
                  <div className="text-center text-sm font-semibold text-warm-700">
                    {v === 0 ? 'Fyrir' : `Eftir ${formatDecimal(v, 1)} mL`}
                  </div>
                  <ParticleBeaker
                    counts={countsAfter('buffer', 'HCl', v)}
                    fill={fillAt(v)}
                    drip={false}
                    still
                    dimSpectator
                    label={glassLabel('buffer', 'HCl', v)}
                    reagent={null}
                    height={220}
                  />
                  <div className="text-center text-sm text-warm-700">
                    pH = {formatDecimal(pHAfter('buffer', 'HCl', v), 2)}
                  </div>
                </div>
              ))}
            </div>
            <figcaption className="mt-1 text-center text-xs text-warm-600">
              {PREDICTION.caption}
            </figcaption>
          </figure>
        </PredictionStep>
      </div>
    </div>
  );
}

function NaermyndScenes({
  onBack,
  sceneRef,
}: NaermyndProps & { sceneRef: RefObject<HTMLDivElement | null> }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [reagent, setReagent] = useState<Reagent>('HCl');
  const [volume, setVolume] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [replay, setReplay] = useState(0);
  const [drip, setDrip] = useState(false);
  const [still] = useState(prefersReducedMotion);
  const wide = useIsWide();
  const fromRef = useRef(0);
  const volumeRef = useRef(0);
  volumeRef.current = volume;

  const headingRef = useRef<HTMLHeadingElement>(null);
  const stepTopRef = useRef<HTMLDivElement>(null);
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
  }, [stepIndex, replay, step, still]);

  const goTo = (index: number) => {
    const next = Math.max(0, Math.min(TOTAL - 1, index));
    if (next < EXPLORE) {
      const target = STEPS[next];
      // A scene plays from the one before it only when stepped to in order with the same
      // reagent; a jump, a step back or a change of reagent starts it from fresh glasses or
      // shows it as it ends.
      const inOrder = next === stepIndex + 1 && target.reagent === reagent;
      if (target.reagent !== reagent) {
        fromRef.current = 0;
        setVolume(0);
      } else if (!inOrder || volumeRef.current > target.volume) {
        fromRef.current = target.volume;
      } else {
        fromRef.current = volumeRef.current;
      }
      setReagent(target.reagent);
    }
    setStepIndex(next);
  };

  const replayStep = () => {
    if (!step) return;
    const prev =
      stepIndex > 0 && STEPS[stepIndex - 1].reagent === step.reagent
        ? STEPS[stepIndex - 1].volume
        : 0;
    fromRef.current = prev;
    setDrip(false);
    setVolume(prev);
    setReplay((r) => r + 1);
  };

  const chooseReagent = (r: Reagent) => {
    if (r === reagent) return;
    setReagent(r);
    setVolume(0);
  };

  // Each new scene: its title takes focus, and its top comes on screen.
  useEffect(() => {
    if (firstStep.current) {
      firstStep.current = false;
      return;
    }
    // On a laptop the scene goes back to the top of the screen, where it opened, so a page
    // the student has not scrolled does not move.
    if (isWide()) revealTop(sceneRef.current, { anyWidth: true, always: true });
    else revealTop(stepTopRef.current, { anyWidth: true });
    focusTarget(stepTopRef.current?.querySelector('h3') ?? null);
    // `sceneRef` is the wrapper's one ref object, so naming it adds no run.
  }, [stepIndex, sceneRef]);

  const glasses = (['buffer', 'water'] as const).map((glass) => {
    const counts = countsAfter(glass, reagent, volume);
    const pH = pHAfter(glass, reagent, volume);
    return { glass, counts, pH, label: glassLabel(glass, reagent, volume) };
  });

  const exploreControls = (
    <ExploreControls
      reagent={reagent}
      volume={volume}
      onReagent={chooseReagent}
      onVolume={setVolume}
    />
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
            <p key={i} className="font-mono text-sm sm:text-base text-warm-900">
              {e}
            </p>
          ))}
        </div>
      )}
    </div>
  );

  // The two glasses, side by side at every width: the comparison is the point. On a laptop
  // each is held to the screen's height, less the curve and the table under them.
  const glassCards = glasses.map(({ glass, counts, pH, label }) => (
    <div
      key={glass}
      className={`rounded-xl border border-warm-200 p-1.5 sm:p-2 ${
        wide ? '[&>svg]:max-h-[max(10rem,calc(100dvh-26rem))]' : ''
      }`}
    >
      <div className="flex items-baseline justify-between gap-1 mb-1">
        <span className="text-sm font-semibold" style={{ color: CURVE_COLOR[glass] }}>
          {GLASS_NAME[glass]}
        </span>
      </div>
      <ParticleBeaker
        counts={counts}
        fill={fillAt(volume)}
        drip={drip}
        still={still}
        dimSpectator
        label={label}
        reagent={reagent}
      />
      <div
        className="text-center text-2xl font-bold phone:text-xl"
        style={{ color: CURVE_COLOR[glass] }}
        aria-live="polite"
        aria-atomic="true"
      >
        {playing ? (
          <span aria-hidden="true">pH = {formatDecimal(pH, 2)}</span>
        ) : (
          <>
            <span className="sr-only">{GLASS_NAME[glass]}: </span>pH = {formatDecimal(pH, 2)}
          </>
        )}
      </div>
    </div>
  ));

  const curveTitle = (
    <div className="text-sm font-semibold text-warm-700 mb-1">
      pH á móti viðbættri {reagent === 'HCl' ? 'saltsýru' : 'natríumhýdroxíði'}
    </div>
  );
  const curveNote = (
    <p className="text-xs text-warm-500 mt-1">
      Strikalínan sýnir hvar stuðpúðinn þrýtur. pH er reiknað nákvæmlega, út frá K<sub>a</sub> og
      öllum jónum lausnarinnar.
    </p>
  );
  const scaleNote = (
    <>
      Hver ögn táknar {formatDecimal(1 / PARTICLES_PER_MMOL, 2)} mmól, og hvert glas geymir{' '}
      {V_SAMPLE} mL. Vatnssameindir eru ekki sýndar, og ekki heldur þær H⁺ og OH⁻ sem vatnið og
      stuðpúðinn eiga sjálf: þær eru langt undir einni ögn.
    </>
  );
  const countsNote = (
    <>
      Hver ögn er {formatDecimal(1 / PARTICLES_PER_MMOL, 2)} mmól. Agnirnar eru reiknaðar af
      hlutföllum efnahvarfsins og eru heilar tölur, svo ekkert er námundað.
    </>
  );

  /** The particles of each glass by count; on a laptop each row carries its particle's glyph. */
  const countsTable = (withGlyphs: boolean) => (
    <table className="w-full text-sm">
      <caption className="sr-only">Fjöldi agna af hverju efni í hvoru glasi</caption>
      <thead>
        <tr className="text-left text-warm-600">
          <th className="font-semibold py-1">Efni</th>
          <th className="font-semibold py-1 text-right">{GLASS_NAME.buffer}</th>
          <th className="font-semibold py-1 text-right">{GLASS_NAME.water}</th>
        </tr>
      </thead>
      <tbody>
        {ROWS.map((k) => (
          <tr key={k} className="border-t border-warm-100">
            <td className="py-1">
              {withGlyphs ? (
                <span className="flex items-center gap-1">
                  <ParticleGlyph kind={k} />
                  {PARTICLE_LABEL[k]}
                  {(k === 'Na' || k === 'Cl') && ' (meðjón)'}
                </span>
              ) : (
                PARTICLE_LABEL[k]
              )}
            </td>
            {glasses.map(({ glass, counts }) => (
              <td key={glass} className="py-1 text-right tabular-nums">
                {counts[k] ?? 0}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );

  // One orange way on, as on every teaching page (docs/game-ux-standard.md): `Áfram` to the
  // next scene, and from the last one back to the menu. The replay is the game's own
  // control, in grey.
  const stepRow = (
    <div className={`flex gap-3 phone:gap-2 ${wide ? '' : 'mb-4'}`}>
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
  const text = step ? step.body : <ExploreText reagent={reagent} volume={volume} />;

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100 p-4 md:p-8 phone:px-3 phone:py-3 [overflow-anchor:none]">
      <div className="max-w-6xl mx-auto">
        <SectionBar
          title={NAERMYND_TITLE}
          onBack={onBack}
          position={{ current: stepIndex + 1, total: TOTAL }}
        />
      </div>
      <div className="max-w-6xl mx-auto bg-white rounded-2xl shadow-2xl p-4 sm:p-6 md:p-8 phone:p-3">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-bold text-warm-800 outline-none phone:text-xl"
        >
          Stuðpúði og vatn
        </h2>
        <p className="text-sm text-warm-600 mb-3">
          Sama sýra eða basi fer í stuðpúða og í hreint vatn. Sjáðu hvað verður um agnirnar og
          pH-gildið.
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
          // A laptop: the whole scene on one screen. The glasses stand on the left, with the
          // curve and the particles' counts under them; the title, the equations, the text
          // and the way on stand on the right. The scene is as tall as the screen (to a
          // limit), so the step buttons keep their place from scene to scene, and the screen
          // opens with the scene at its top (`Naermynd` above), where each step leaves it.
          <div
            ref={sceneRef}
            data-scene
            className="grid min-h-[min(calc(100dvh-1.5rem),40rem)] scroll-mt-3 grid-cols-[minmax(0,7fr)_minmax(0,5fr)] gap-6"
          >
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">{glassCards}</div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-warm-200 p-2 [&>svg]:mx-auto [&>svg]:max-h-36">
                  {curveTitle}
                  <BufferCurve reagent={reagent} volume={volume} />
                  {curveNote}
                </div>
                <div>{countsTable(true)}</div>
              </div>
              <p className="text-xs text-warm-500">{scaleNote}</p>
            </div>
            <div className="flex flex-col">
              {heading}
              {stepIndex === EXPLORE && <div className="mb-3">{exploreControls}</div>}
              <div className="space-y-3 text-warm-800 leading-relaxed mb-4">{text}</div>
              <div className="mt-auto">{stepRow}</div>
            </div>
          </div>
        ) : (
          <>
            {heading}

            <div className="space-y-3 mb-3">
              {/* The curve sits below the glasses. */}
              <div ref={sceneRef} className="grid grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
                {glassCards}
                <div className="col-span-2 lg:col-span-1 rounded-xl border border-warm-200 p-2 flex flex-col">
                  {curveTitle}
                  <BufferCurve reagent={reagent} volume={volume} />
                  {curveNote}
                </div>
              </div>

              {/* What each kind of particle is. */}
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-warm-700">
                {ROWS.map((k) => (
                  <li key={k} className="flex items-center gap-1">
                    <ParticleGlyph kind={k} />
                    {PARTICLE_LABEL[k]}
                    {(k === 'Na' || k === 'Cl') && ' (meðjón)'}
                  </li>
                ))}
              </ul>
              <p className="text-xs text-warm-500">{scaleNote}</p>

              {stepIndex === EXPLORE && exploreControls}
            </div>

            {stepRow}

            {/* What the scene means, and the particles behind the picture. */}
            <div className="lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-6">
              <div className="space-y-3 text-warm-800 leading-relaxed mb-4">{text}</div>
              <div>
                <PhoneDisclosure summary="Agnir í hvoru glasi">
                  {countsTable(false)}
                  <p className="text-xs text-warm-500 mt-2">{countsNote}</p>
                </PhoneDisclosure>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

interface ExploreControlsProps {
  reagent: Reagent;
  volume: number;
  onReagent: (r: Reagent) => void;
  onVolume: (v: number) => void;
}

function ExploreControls({ reagent, volume, onReagent, onVolume }: ExploreControlsProps) {
  return (
    <div className="rounded-xl border-2 border-warm-200 bg-warm-50 p-3">
      <fieldset className="mb-2">
        <legend className="text-sm font-semibold text-warm-900 mb-1">Hvað fer í glösin?</legend>
        <div className="flex flex-wrap gap-2">
          {(['HCl', 'NaOH'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => onReagent(r)}
              aria-pressed={reagent === r}
              className={`text-sm px-3 py-1.5 rounded-lg border-2 pointer-coarse:min-h-11 ${
                reagent === r
                  ? 'border-warm-700 bg-warm-700 text-white'
                  : 'border-warm-300 bg-white text-warm-700 hover:bg-warm-100'
              }`}
            >
              {r === 'HCl' ? 'Saltsýra, HCl' : 'Natríumhýdroxíð, NaOH'}
            </button>
          ))}
        </div>
      </fieldset>
      <label htmlFor="naermynd-volume" className="block text-sm font-semibold text-warm-900 mb-2">
        Rúmmál {reagent}: {formatDecimal(volume, 2)} mL
      </label>
      <input
        id="naermynd-volume"
        type="range"
        min={0}
        max={V_MAX}
        step={ML_PER_PARTICLE}
        value={volume}
        onChange={(e) => onVolume(Number(e.target.value))}
        aria-valuetext={`${formatDecimal(volume, 2)} mL, pH stuðpúðans ${formatDecimal(
          pHAfter('buffer', reagent, volume),
          2
        )}, pH vatnsins ${formatDecimal(pHAfter('water', reagent, volume), 2)}`}
        className="w-full accent-warm-700 pointer-coarse:h-11"
      />
    </div>
  );
}

/** What the explore scene says, by where the slider is. */
function ExploreText({ reagent, volume }: { reagent: Reagent; volume: number }) {
  const capacity = reagent === 'HCl' ? V_CAPACITY_ACID : V_CAPACITY_BASE;
  const c = countsAfter('buffer', reagent, volume);
  const ion = reagent === 'HCl' ? 'H⁺' : 'OH⁻';
  if (volume === 0) {
    return (
      <p>
        Veldu saltsýru eða natríumhýdroxíð og dragðu sleðann. Stuðpúðinn byrjar í pH ={' '}
        {formatDecimal(PKA, 2)}, vatnið í pH {formatDecimal(pHAfter('water', reagent, 0), 2)}.
      </p>
    );
  }
  if (volume < capacity) {
    return (
      <>
        <p>
          Stuðpúðinn hefur tekið við hverri {ion} sem bætt var við. Nú eru {c.HA} CH₃COOH og {c.A}{' '}
          CH₃COO⁻:
        </p>
        <p>
          pH ≈ {formatDecimal(PKA, 2)} + log({c.A}/{c.HA}) ={' '}
          {formatDecimal(PKA + Math.log10(c.A / c.HA), 2)}
        </p>
        <p>
          Vatnið hefur ekkert til að taka við þeim og er komið í pH{' '}
          {formatDecimal(pHAfter('water', reagent, volume), 2)}.
        </p>
      </>
    );
  }
  return (
    <p>
      Stuðpúðinn er búinn: {reagent === 'HCl' ? 'engin CH₃COO⁻' : 'engin CH₃COOH'} er eftir til að
      taka við {ion}, svo hún verður eftir í lausninni eins og í vatninu. pH stuðpúðans er{' '}
      {formatDecimal(pHAfter('buffer', reagent, volume), 2)}.
    </p>
  );
}
