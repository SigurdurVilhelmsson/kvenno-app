/**
 * Nærmynd — half-life at first order against zero order. Nothing is graded or stored.
 *
 * Built on the particle-view template (docs/particle-view-template.md): the counts come
 * from `engine/naermynd.ts`, which reads the same rate-law functions the concentration graph
 * draws. The glasses are in `HalvingViews.tsx`.
 */

import { type RefObject, useEffect, useLayoutEffect, useRef } from 'react';

import { ActionButton, PredictionStep, SectionBar, Unbroken } from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  focusTarget,
  formatDecimal,
  isWide,
  revealTop,
  useArmedAfter,
  useIsWide,
  useScreenTop,
} from '@shared/utils';

import { PREDICTION, STEPS } from '../data/naermynd-steps';
import { PARTICLES, T_HALF, T_MAX, firstOrderAt, zeroOrderAt } from '../engine/naermynd';
import { HalvingPicture, SceneGlass, type Substance } from './HalvingViews';

const M = (c: number) => `${formatDecimal(c, 3)} M`;
const h = (t: number) => `${formatDecimal(t, 1)} klst.`;

/** The section's name, on its menu card and its bar; the topic is the heading under the bar. */
export const NAERMYND_TITLE = 'Nærmynd';

interface NaermyndScreenProps {
  onBack: () => void;
}

/**
 * The section opens on one prediction and shows its scenes after it. Nothing of the prediction
 * is kept: it is asked again each time the section opens.
 */
export function NaermyndScreen({ onBack }: NaermyndScreenProps) {
  const [predicted, setPredicted] = useKept('NaermyndScreen.predicted', false);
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
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-3 sm:p-4 md:p-8 phone:p-3">
      <div className="mx-auto max-w-4xl">
        <SectionBar title={NAERMYND_TITLE} onBack={onBack} />
        <PredictionStep
          setup={(revealed) => (
            <>
              <p className="mb-3 text-sm text-warm-700 phone:mb-2">
                <Unbroken text={PREDICTION.setup} />{' '}
                {/* The picture says the same with its numbers, and a small phone needs the room. */}
                <span className="phone:sr-only">
                  <Unbroken text={PREDICTION.known} />
                </span>
              </p>
              <HalvingPicture revealed={revealed} />
            </>
          )}
          question={PREDICTION.question}
          options={PREDICTION.options}
          outcome={PREDICTION.outcome}
          explanation={PREDICTION.explanation}
          onDone={() => setPredicted(true)}
        >
          <p className="text-xs text-warm-600">{PREDICTION.caption}</p>
        </PredictionStep>
      </div>
    </div>
  );
}

function NaermyndScenes({
  onBack,
  sceneRef,
}: NaermyndScreenProps & { sceneRef: RefObject<HTMLDivElement | null> }) {
  const [stepIndex, setStepIndex] = useKept('NaermyndScenes.stepIndex', 0);
  const [freeT, setFreeT] = useKept('NaermyndScenes.freeT', 9);
  const stepTopRef = useRef<HTMLDivElement>(null);
  const firstStep = useRef(true);
  // The way on stays in one place from step to step, so the second tap of a double tap must
  // not take a second step, or leave the screen from the last one.
  const armed = useArmedAfter(400, stepIndex);
  const wide = useIsWide();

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
  }, [stepIndex, sceneRef]);

  const step = STEPS[stepIndex];
  const t = step.t ?? freeT;
  const first = firstOrderAt(t);
  const zero = zeroOrderAt(t);

  const flasks = [
    { key: 'first', name: 'Fyrsta stig: H₂O₂', species: 'H₂O₂', substance: 'h2o2', state: first },
    { key: 'zero', name: 'Núllta stig: efnið A', species: 'A', substance: 'hugsad', state: zero },
  ] satisfies { substance: Substance; [key: string]: unknown }[];

  const heading = (
    <div ref={stepTopRef} className="scroll-mt-4">
      <h3 tabIndex={-1} className="mb-2 text-xl font-bold text-warm-800 phone:text-base">
        {stepIndex + 1}. {step.title}
      </h3>
      <p className="mb-3 rounded-xl border border-teal-200 bg-teal-50 p-3 text-center font-semibold text-teal-900">
        t = {h(t)}
        <span className="font-normal text-teal-800">
          {' '}
          ({formatDecimal(t / T_HALF, 2)} × fyrsti helmingunartími)
        </span>
      </p>
    </div>
  );

  const slider = step.t === null && (
    <div className="mb-3 rounded-xl border-2 border-teal-200 bg-teal-50 p-3">
      <label htmlFor="naermynd-t" className="mb-1 block text-sm font-semibold text-teal-900">
        Tími: {h(t)}
      </label>
      <input
        id="naermynd-t"
        type="range"
        min={0}
        max={T_MAX}
        step={0.5}
        value={freeT}
        onChange={(e) => setFreeT(Number(e.target.value))}
        aria-valuetext={h(t)}
        className="w-full accent-kvenno-orange-600"
      />
    </div>
  );

  const flaskRow = (
    <div className="mx-auto mb-3 grid max-w-xl grid-cols-2 gap-3 phone:gap-2">
      {flasks.map((f) => (
        <figure key={f.key} className="rounded-xl border border-warm-200 p-2">
          <SceneGlass
            count={f.state.count}
            substance={f.substance}
            name={f.name}
            label={`${f.name}: ${f.state.count} af ${PARTICLES} eindum eftir.`}
          />
          <figcaption aria-live="polite" className="mt-1 text-sm text-warm-800">
            <div>
              [{f.species}] = <span className="font-mono">{M(f.state.concentration)}</span>
            </div>
            <div className="text-warm-600">
              {f.state.count > 0 ? `Helmingast næst á ${h(f.state.halfLifeNow)}` : 'Ekkert eftir'}
            </div>
          </figcaption>
        </figure>
      ))}
    </div>
  );

  const scaleNote = (
    <p className="mb-3 text-xs text-warm-500">
      Hver sameind á myndinni stendur fyrir 1/32 af upphafsstyrknum. Efnin sem myndast eru ekki
      teiknuð. Efnið A er ekki til: það er ímyndað, til samanburðar.
    </p>
  );

  const body = <div className="mb-4 space-y-3 leading-relaxed text-warm-800">{step.body}</div>;

  // The step row: grey goes back a step, orange goes on. The last step's way on is the menu.
  // No label carries an arrow (docs/game-ux-standard.md).
  const stepRow = (
    <div className="flex gap-3 phone:gap-2">
      <button
        type="button"
        onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
        disabled={stepIndex === 0}
        className="min-w-0 flex-1 rounded-xl bg-warm-200 px-3 py-3 font-bold text-warm-800 transition-colors hover:bg-warm-300 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Fyrra skref
      </button>
      {stepIndex < STEPS.length - 1 ? (
        <ActionButton onClick={armed(() => setStepIndex((i) => i + 1))}>Áfram</ActionButton>
      ) : (
        <ActionButton onClick={armed(onBack)}>Til baka í valmynd</ActionButton>
      )}
    </div>
  );

  // On a laptop the page is as wide as every game's Nærmynd is there, wider than the rest of
  // this game, so the flasks and the text each get the room of half a screen.
  const pageWidth = wide ? 'max-w-6xl' : 'max-w-4xl';
  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-3 sm:p-4 md:p-8 phone:p-3 [overflow-anchor:none]">
      <div className={`mx-auto ${pageWidth}`}>
        <SectionBar
          title={NAERMYND_TITLE}
          onBack={onBack}
          position={{ current: stepIndex + 1, total: STEPS.length }}
        />
      </div>
      <div
        className={`mx-auto ${pageWidth} rounded-2xl bg-white p-4 shadow-2xl sm:p-6 md:p-8 phone:p-3`}
      >
        <h2 className="mb-3 text-2xl font-bold text-warm-800 phone:mb-2 phone:text-lg">
          Helmingunartími
        </h2>
        <nav aria-label="Skref" className="mb-4 phone:mb-3">
          <ol className="flex flex-wrap gap-1.5">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <button
                  type="button"
                  onClick={() => setStepIndex(i)}
                  aria-current={i === stepIndex ? 'step' : undefined}
                  title={s.title}
                  className={`h-9 min-w-9 rounded-lg border-2 px-2 text-sm font-semibold transition-colors pointer-coarse:min-h-11 ${
                    i === stepIndex
                      ? 'border-warm-700 bg-warm-700 text-white'
                      : 'border-warm-300 bg-white text-warm-700 hover:bg-warm-100'
                  }`}
                >
                  <span aria-hidden="true">{i + 1}</span>
                  <span className="sr-only">
                    {i + 1}. {s.title}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        {/* A laptop: the whole scene on one screen, the flasks on the left and the step's
            title, text and way on on the right. The scene is as tall as the screen (to a
            limit), so the step buttons keep their place from scene to scene, and the screen
            opens with the scene at its top (`NaermyndScreen` above). A phone keeps the order
            it had: heading, slider, flasks, text, step row. */}
        {wide ? (
          <div
            ref={sceneRef}
            data-scene
            className="grid min-h-[min(calc(100dvh-1.5rem),40rem)] scroll-mt-3 grid-cols-2 gap-6"
          >
            <div>
              {flaskRow}
              {scaleNote}
            </div>
            <div className="flex flex-col">
              {heading}
              {slider}
              {body}
              <div className="mt-auto">{stepRow}</div>
            </div>
          </div>
        ) : (
          <>
            {heading}
            {slider}
            {flaskRow}
            {scaleNote}
            {body}
            {stepRow}
          </>
        )}
      </div>
    </div>
  );
}
