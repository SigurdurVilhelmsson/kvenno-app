/**
 * Nærmynd — the particles behind percent dissociation.
 *
 * Nothing is graded or stored. The section opens on one prediction, what a
 * tenfold dilution does to the share dissociated. Then three scenes show the
 * same weak acid at three concentrations and a weak acid beside a strong one;
 * the fourth lets the student pick any acid and concentration. Built on the
 * shared particle view (docs/particle-view-template.md), every number from
 * `engine/naermynd.ts`.
 */

import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { ActionButton, PredictionStep, SectionBar } from '@shared/components';
import {
  ParticleBeaker,
  ParticleGlyph,
  type GlyphText,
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

import { CONCENTRATIONS, isAnswerable } from '../data/acids';
import type { WeakAcid } from '../data/acids';
import { PREDICTION, STEPS, type GlassSpec } from '../data/naermynd-steps';
import { EXPLORABLE_ACIDS } from '../data/problems';
import {
  UNITS,
  fraction,
  glyphText,
  strongCounts,
  strongPH,
  trueIons,
  weakCounts,
  weakPH,
  SCENE_ACID,
} from '../engine/naermynd';

const EXPLORE = STEPS.length;
const TOTAL = STEPS.length + 1;

const M = (c: number) => `${formatDecimal(c, c < 0.1 ? 3 : c < 1 ? 2 : 1)} M`;

interface NaermyndScreenProps {
  onBack: () => void;
}

const NAERMYND_TITLE = 'Nærmynd';

/**
 * The section opens on one prediction and shows its scenes after it. Nothing of the prediction
 * is kept: it is asked again each time the section opens.
 */
export function NaermyndScreen({ onBack }: NaermyndScreenProps) {
  const [predicted, setPredicted] = useState(false);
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
  const text = glyphText(SCENE_ACID);
  return (
    <div className="mx-auto max-w-5xl">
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
            {PREDICTION.glasses.map((c) => {
              const counts = weakCounts(SCENE_ACID, c);
              return (
                <div key={c}>
                  <div className="text-center text-sm font-semibold text-warm-700">
                    {M(c)} {SCENE_ACID.formula}
                  </div>
                  <ParticleBeaker
                    counts={counts}
                    fill={1}
                    drip={false}
                    still
                    dimSpectator
                    label={`${M(c)} ${SCENE_ACID.formula}: ${counts.A} af ${UNITS} sameindum hafa klofnað, ${formatDecimal(fraction(SCENE_ACID, c) * 100, 1)} %.`}
                    reagent={null}
                    height={220}
                    text={text}
                  />
                  <div className="text-center text-sm text-warm-700">
                    {formatDecimal(fraction(SCENE_ACID, c) * 100, 1)} % klofnað
                  </div>
                </div>
              );
            })}
          </div>
          <figcaption className="mt-1 text-center text-xs text-warm-600">
            {PREDICTION.caption}
          </figcaption>
        </figure>
      </PredictionStep>
    </div>
  );
}

function NaermyndScenes({
  onBack,
  sceneRef,
}: NaermyndScreenProps & { sceneRef: RefObject<HTMLDivElement | null> }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [acid, setAcid] = useState<WeakAcid>(SCENE_ACID);
  const [c, setC] = useState(0.1);
  const [still] = useState(prefersReducedMotion);
  // From a laptop up the whole scene is on one screen: the glasses on the left, the title,
  // the text (or the explore controls and what they show) and the way on on the right.
  // Narrower the text and the controls stay below the glasses.
  const wide = useIsWide();

  const headingRef = useRef<HTMLHeadingElement>(null);
  const stepTopRef = useRef<HTMLDivElement>(null);
  const firstStep = useRef(true);

  useLayoutEffect(() => {
    focusTarget(headingRef.current);
  }, []);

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

  const step = stepIndex < EXPLORE ? STEPS[stepIndex] : null;
  const shownAcid = step ? SCENE_ACID : acid;
  const glasses: GlassSpec[] = step
    ? step.glasses
    : [
        { strong: true, c },
        { strong: false, c },
      ];

  const chooseAcid = (id: string) => {
    const next = EXPLORABLE_ACIDS.find((a) => a.id === id);
    if (!next) return;
    setAcid(next);
    if (!isAnswerable(next, c)) setC(CONCENTRATIONS.find((x) => isAnswerable(next, x)) ?? 1);
  };

  const text = glyphText(shownAcid);
  const legend: { kind: Species; label: string; text?: GlyphText }[] = [
    { kind: 'HA', label: `${shownAcid.formula}, óklofin sýra`, text },
    { kind: 'A', label: shownAcid.conjugateBase, text },
    { kind: 'H3O', label: 'H⁺' },
    ...(glasses.some((g) => g.strong) ? [{ kind: 'Cl' as const, label: 'Cl⁻' }] : []),
  ];

  // The set of glasses changes between the dilution scenes and the other two; a new set
  // starts its flasks fresh rather than morphing one picture into another.
  const setKey = glasses.map((g) => (g.strong ? 's' : 'w')).join('');

  // The scene's title and its equations.
  const heading = (
    <div ref={stepTopRef} className="scroll-mt-4">
      <h3 tabIndex={-1} className="mb-2 text-xl font-bold text-warm-800 phone:text-lg">
        {stepIndex + 1}. {step ? step.title : 'Kannaðu sjálf/ur'}
      </h3>
      {step && (
        <div className="mb-3 space-y-1 rounded-xl border border-warm-200 bg-warm-50 p-3 text-center">
          {step.equations.map((e) => (
            <p key={e} className="font-mono text-sm text-warm-900 sm:text-base">
              {e}
            </p>
          ))}
        </div>
      )}
    </div>
  );

  // On a laptop the glasses stand in a column narrower than the page, so they are drawn
  // taller: the particles keep their size and get the room.
  const glassHeight = glasses.length === 3 ? (wide ? 400 : 220) : wide ? 300 : 260;
  const glassCards = glasses.map((g, i) => {
    const counts = g.strong ? strongCounts() : weakCounts(shownAcid, g.c);
    const pH = g.strong ? strongPH(g.c) : weakPH(shownAcid, g.c);
    const pct = g.strong ? 100 : fraction(shownAcid, g.c) * 100;
    const name = g.strong ? 'HCl' : shownAcid.formula;
    const label = g.strong
      ? `${M(g.c)} HCl: ${UNITS} H⁺ og ${UNITS} Cl⁻, engin óklofin sameind. pH ${formatDecimal(pH, 2)}.`
      : `${M(g.c)} ${name}: ${counts.HA} óklofnar sameindir, ${counts.A} ${shownAcid.conjugateBase} og ${counts.H3O} H⁺. pH ${formatDecimal(pH, 2)}.`;
    return (
      <div
        key={`${setKey}-${i}`}
        className={`rounded-xl border border-warm-200 p-1.5 sm:p-2 ${
          wide ? '[&>svg]:max-h-[max(10rem,calc(100dvh-17rem))]' : ''
        }`}
      >
        <div className="mb-1 text-sm font-semibold text-warm-700">
          {M(g.c)} {name}
        </div>
        <ParticleBeaker
          counts={counts}
          fill={1}
          drip={false}
          still={still}
          dimSpectator
          label={label}
          reagent={null}
          height={glassHeight}
          exchange={!g.strong}
          text={text}
        />
        <div className="mt-1 text-center" aria-live="polite" aria-atomic="true">
          <div className="text-xl font-bold text-warm-800 phone:text-lg">
            pH = {formatDecimal(pH, 2)}
          </div>
          <div className="text-sm text-warm-600">
            {g.strong ? 'Klofnar öll' : `${formatDecimal(pct, 1)} % klofnað`}
          </div>
        </div>
      </div>
    );
  });

  // What each kind of particle is, and the scale of the picture.
  const keyList = (
    <ul className="mb-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-warm-700">
      {legend.map((l) => (
        <li key={l.kind} className="flex items-center gap-1">
          <ParticleGlyph kind={l.kind} text={l.text} />
          {l.label}
          {l.kind === 'Cl' && ' (meðjón)'}
        </li>
      ))}
    </ul>
  );
  const scaleNote = (
    <>
      Hvert glas geymir {UNITS} sýrusameindir; vatnssameindir eru ekki sýndar. Fjöldi jóna er
      námundaður að heilli ögn; prósentan er nákvæm.
    </>
  );

  // One orange way on, as on every teaching page (docs/game-ux-standard.md): `Áfram` to the
  // next scene, and from the last one back to the menu.
  const stepRow = (
    <div className={`flex gap-3 phone:gap-2 ${wide ? '' : 'mb-4'}`}>
      <button
        type="button"
        onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
        disabled={stepIndex === 0}
        className="min-w-0 flex-1 rounded-xl bg-warm-200 px-3 py-3 font-bold text-warm-800 transition-colors hover:bg-warm-300 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Fyrra skref
      </button>
      {stepIndex < TOTAL - 1 ? (
        <ActionButton key="on" onClick={() => setStepIndex((i) => i + 1)}>
          Áfram
        </ActionButton>
      ) : (
        <ActionButton key="menu" onClick={onBack}>
          Til baka í valmynd
        </ActionButton>
      )}
    </div>
  );

  return (
    <div className={`mx-auto ${wide ? 'max-w-7xl' : 'max-w-5xl'}`}>
      <SectionBar
        title={NAERMYND_TITLE}
        onBack={onBack}
        position={{ current: stepIndex + 1, total: TOTAL }}
      />

      <div className="rounded-lg bg-white p-4 shadow-md sm:p-6 md:p-8 phone:p-3">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="mb-2 text-xl font-bold text-warm-800 outline-none phone:text-base"
        >
          Hversu mikið klofnar?
        </h2>

        <nav aria-label="Skref" className="mb-4 phone:mb-3">
          <ol className="flex flex-wrap gap-1.5">
            {[...STEPS.map((s) => s.title), 'Kannaðu sjálf/ur'].map((title, i) => (
              <li key={title}>
                <button
                  type="button"
                  onClick={() => setStepIndex(i)}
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
          // A laptop: the whole scene on one screen. The scene is as tall as the screen (to
          // a limit), so the step buttons keep their place from scene to scene, and the
          // screen opens with the scene at its top (`NaermyndScreen` above).
          <div
            ref={sceneRef}
            data-scene
            className="grid min-h-[min(calc(100dvh-1.5rem),40rem)] scroll-mt-3 grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-6"
          >
            <div className="space-y-3">
              <div className={`grid gap-3 ${glasses.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
                {glassCards}
              </div>
              {keyList}
              <p className="text-xs text-warm-500">{scaleNote}</p>
            </div>
            <div className="flex flex-col">
              {heading}
              {!step && (
                <ExploreControls acid={acid} c={c} onAcid={chooseAcid} onConcentration={setC} />
              )}
              <div className="mb-4 space-y-3 leading-relaxed text-warm-800">
                {step ? step.body : <ExploreText acid={acid} c={c} />}
              </div>
              <div className="mt-auto">{stepRow}</div>
            </div>
          </div>
        ) : (
          <>
            {heading}

            <div
              ref={sceneRef}
              className={`mb-3 grid gap-2 sm:gap-3 ${glasses.length === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2'}`}
            >
              {glassCards}
            </div>

            {keyList}
            <p className="mb-4 text-xs text-warm-500">{scaleNote}</p>

            {!step && (
              <ExploreControls acid={acid} c={c} onAcid={chooseAcid} onConcentration={setC} />
            )}

            {stepRow}

            <div className="space-y-3 leading-relaxed text-warm-800">
              {step ? step.body : <ExploreText acid={acid} c={c} />}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

interface ExploreControlsProps {
  acid: WeakAcid;
  c: number;
  onAcid: (id: string) => void;
  onConcentration: (c: number) => void;
}

function ExploreControls({ acid, c, onAcid, onConcentration }: ExploreControlsProps) {
  return (
    <div className="mb-4 space-y-3 rounded-xl border-2 border-warm-200 bg-warm-50 p-3">
      <div>
        <label htmlFor="naermynd-acid" className="mb-1 block text-sm font-semibold text-warm-900">
          Veik sýra
        </label>
        <select
          id="naermynd-acid"
          value={acid.id}
          onChange={(e) => onAcid(e.target.value)}
          className="w-full rounded-lg border border-warm-300 bg-white p-2 pointer-coarse:min-h-11"
        >
          {EXPLORABLE_ACIDS.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}, {a.formula}
            </option>
          ))}
        </select>
      </div>
      <fieldset>
        <legend className="mb-1 text-sm font-semibold text-warm-900">Styrkur beggja sýra</legend>
        <div className="flex flex-wrap gap-2">
          {CONCENTRATIONS.filter((x) => isAnswerable(acid, x)).map((x) => (
            <button
              key={x}
              type="button"
              onClick={() => onConcentration(x)}
              aria-pressed={x === c}
              className={`rounded-lg border-2 px-3 py-1.5 text-sm pointer-coarse:min-h-11 ${
                x === c
                  ? 'border-warm-700 bg-warm-700 text-white'
                  : 'border-warm-300 bg-white text-warm-700 hover:bg-warm-100'
              }`}
            >
              {M(x)}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

function ExploreText({ acid, c }: { acid: WeakAcid; c: number }) {
  const ions = trueIons(acid, c);
  return (
    <>
      <p>
        Í {M(c)} lausn af {acid.nameDative} klofna {formatDecimal(fraction(acid, c) * 100, 1)} %
        sameindanna: {formatDecimal(ions, 1)} af {UNITS}
        {Math.round(ions) === 0 ? ', minna en ein ögn, svo engin jón er sýnd' : ''}. Í saltsýru af
        sama styrk klofna þær allar.
      </p>
      <p>
        Prófaðu aðra styrki: því þynnri sem lausnin er, því stærri hluti sýrunnar klofnar, en pH
        hækkar samt, því styrkur H⁺ lækkar.
      </p>
    </>
  );
}
