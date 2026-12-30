/**
 * Nærmynd — liquids in closed flasks: the vapour above each, molecule by molecule. Nothing is
 * graded or stored.
 *
 * Built on the particle-view template (docs/particle-view-template.md): the vapour counts come
 * from `engine/naermynd.ts`, one whole molecule per kPa of the book's vapour pressure. The
 * molecules are drawn whole in the liquid, in the vapour and in the bubbles of boiling water,
 * which is the point: evaporating and boiling separate molecules, they do not break them.
 */

import { useEffect, useLayoutEffect, useRef } from 'react';

import {
  ActionButton,
  PredictionStep,
  SectionBar,
  Segments,
  Shadow,
  Vessel,
  matte,
} from '@shared/components';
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
import { LIQUIDS, type Liquid } from '../data/vapour-pressure';
import {
  LIQUID_MOLECULES,
  PER_KPA,
  liquid,
  sameindir,
  teiknadar,
  vapourCount,
} from '../engine/naermynd';
import { LiquidMolecule } from './Alcohol';
import { Bubble, OpeningPicture } from './OpeningPicture';

const W = 160;
const H = 200;
const SURFACE = 128;

/** Places in the vapour, 36 of them on a staggered grid, filled in a scattered order. */
const VAPOUR_SLOTS = (() => {
  const out: { x: number; y: number }[] = [];
  for (let r = 0; r < 6; r++)
    for (let c = 0; c < 6; c++)
      out.push({
        x: 28 + c * 20 + (r % 2 ? 7 : 0) + (((r * 5 + c * 3) % 7) - 3),
        y: 28 + r * 16 + (((r * 3 + c * 5) % 5) - 2) * 2,
      });
  // 37 is prime, so (i + 1) · 11 mod 37 runs through 1 … 36 once each, well scattered.
  return Array.from({ length: out.length }, (_, i) => out[(((i + 1) * 11) % 37) - 1]);
})();

const LIQUID_SLOTS = Array.from({ length: LIQUID_MOLECULES }, (_, i) => {
  const r = Math.floor(i / 5);
  const c = i % 5;
  return { x: 28 + c * 25 + (r % 2 ? 5 : 0), y: SURFACE + 15 + r * 18 };
});

/** The bubbles of boiling water, and where their molecules lie. Not to scale. */
const BUBBLES = [
  { x: 50, y: 164, r: 15 },
  { x: 108, y: 150, r: 13 },
  { x: 84, y: 180, r: 10.5 },
];
const inBubble = ({ x, y }: { x: number; y: number }) =>
  BUBBLES.some((b) => Math.hypot(b.x - x, b.y - y) < b.r + 7);

const LEFT = 12;
const RIGHT = W - 12;
const FOOT = H - 6;
const JAR = `M${LEFT} 12 V${FOOT - 12} Q${LEFT} ${FOOT} ${LEFT + 12} ${FOOT} H${RIGHT - 12} Q${RIGHT} ${FOOT} ${RIGHT} ${FOOT - 12} V12`;

/** Vapour drawn over the boiling water: enough to be seen, and not a count. */
const STEAM = 16;

/**
 * A jar with the liquid and, over it, the vapour that has left it. It is closed at 20 °C and
 * open where the water boils, since there it is the air's pressure the vapour has to match.
 */
function Flask({ id, boil }: { id: Liquid['id']; boil: boolean }) {
  const l = liquid(id);
  const count = vapourCount(id);
  const label = boil
    ? `${l.name} við 100 °C í opinni flösku: gufubólur með heilum H₂O-sameindum inni í vökvanum og gufa yfir honum.`
    : `${l.name} við 20 °C: ${sameindir(count)} í gufunni, ${formatDecimal(l.kPa, l.decimals)} kPa.`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={label}>
      <Shadow x={W / 2 + 3} y={FOOT + 1} width={W * 0.98} />
      <Vessel
        outline={JAR}
        body={{ x: LEFT, width: RIGHT - LEFT }}
        level={{ y: SURFACE, x: W / 2, rx: (RIGHT - LEFT) / 2 - 1.5, ry: 4.5 }}
        bottom={FOOT}
        glareAt={{ x: LEFT + 5, y: 26, height: H * 0.62, width: 4 }}
        line={2}
      >
        {LIQUID_SLOTS.filter((p) => !boil || !inBubble(p)).map((p) => (
          <LiquidMolecule key={`${p.x}-${p.y}`} id={id} x={p.x} y={p.y} />
        ))}
        {boil &&
          BUBBLES.map((b) => (
            <Bubble key={b.x} {...b}>
              <LiquidMolecule id="vatn" x={b.x - b.r * 0.36} y={b.y - b.r * 0.3} />
              <LiquidMolecule id="vatn" x={b.x + b.r * 0.36} y={b.y + b.r * 0.34} />
            </Bubble>
          ))}
        {VAPOUR_SLOTS.slice(0, boil ? STEAM : count).map((p, i) => (
          <LiquidMolecule key={`v${i}`} id={id} x={p.x} y={p.y} />
        ))}
      </Vessel>
      {/* The lid: nothing leaves the jar. Boiling water stands open. */}
      {!boil && (
        <rect
          data-lid
          x={LEFT - 4}
          y={3}
          width={RIGHT - LEFT + 8}
          height={11}
          rx={3}
          fill={matte('#9a7b56')}
        />
      )}
    </svg>
  );
}

interface NaermyndScreenProps {
  onBack: () => void;
}

export const NAERMYND_TITLE = 'Nærmynd';

export function NaermyndScreen({ onBack }: NaermyndScreenProps) {
  // The section opens on one prediction and shows its scenes after it. Nothing of it is kept:
  // it is asked again each time the section opens.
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
  const [stepIndex, setStepIndex] = useKept('NaermyndScreen.stepIndex', 0);
  const [chosen, setChosen] = useKept<Liquid['id']>('NaermyndScreen.chosen', 'etanol');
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
  }, [stepIndex]);

  const step = STEPS[stepIndex];
  const flasks: Liquid['id'][] = step.flasks ?? ['vatn', chosen];
  // On a laptop the page is wider than elsewhere in the game, so the four alcohols stand in
  // one row beside the text and the series reads from left to right. On a screen too narrow
  // for that they stand two by two.
  const cols =
    flasks.length === 1
      ? 'max-w-56 grid-cols-1'
      : flasks.length === 2
        ? 'max-w-md grid-cols-2'
        : wide
          ? 'grid-cols-2 xl:grid-cols-4'
          : 'max-w-3xl grid-cols-2 sm:grid-cols-4';
  // A laptop holds each flask to the height the screen leaves it, so the whole scene stays on
  // one screen on a short one: half of it each where four stand two by two.
  const held = !wide
    ? ''
    : flasks.length > 2
      ? '[&>svg]:max-h-[max(6rem,calc(50dvh-9rem))] xl:[&>svg]:max-h-[max(10rem,calc(100dvh-14rem))]'
      : '[&>svg]:max-h-[max(10rem,calc(100dvh-14rem))]';

  const heading = (
    <div ref={stepTopRef} className="scroll-mt-4">
      <h3 tabIndex={-1} className="mb-3 text-xl font-bold text-warm-800 phone:mb-2 phone:text-base">
        {stepIndex + 1}. {step.title}
      </h3>
    </div>
  );

  const picker = step.flasks === null && (
    <div className="mb-3">
      <Segments
        label="Vökvi við hlið vatns"
        options={LIQUIDS.filter((l) => l.id !== 'vatn').map((l) => ({ value: l.id, text: l.name }))}
        value={chosen}
        onChoose={setChosen}
        columns={4}
        stacked
      />
    </div>
  );

  const view = (
    <>
      <div className={`mx-auto mb-2 grid gap-3 phone:gap-2 ${cols}`}>
        {flasks.map((id) => {
          const l = liquid(id);
          return (
            <figure key={id} className={`rounded-xl border border-warm-200 p-2 ${held}`}>
              <Flask id={id} boil={!!step.boil} />
              <figcaption aria-live="polite" className="mt-1 text-center text-sm text-warm-800">
                <span className="font-semibold">{l.name}</span> {l.formula}
                <br />
                {step.boil
                  ? '100 °C, flaskan er opin'
                  : `${formatDecimal(l.kPa, l.decimals)} kPa, ${teiknadar(vapourCount(id))}`}
              </figcaption>
            </figure>
          );
        })}
      </div>
      <p className="mb-3 text-xs text-warm-500">
        {step.boil
          ? 'Bólurnar og gufan yfir vatninu eru ekki teiknaðar í réttum hlutföllum.'
          : `Hver sameind í gufunni stendur fyrir um ${PER_KPA} kPa, svo að fjöldinn er námundaður. Í raun er gufan miklu þynnri en vökvinn.`}{' '}
        Rautt er súrefni, grátt kolefni og hvítt vetni; vetnisatómin á kolefninu eru ekki teiknuð.
        Gufunarþrýstingurinn er úr bókinni (kafli 10 og viðauki).
      </p>
    </>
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
        className="min-w-0 flex-1 rounded-xl bg-warm-200 px-3 py-3 font-bold text-warm-800 transition-colors hover:bg-warm-300 disabled:cursor-not-allowed disabled:opacity-50"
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

  if (!predicted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-3 sm:p-4 md:p-8 phone:p-3">
        <div className="mx-auto max-w-4xl">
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

  // On a laptop the page is as wide as every game's Nærmynd is there, wider than the rest of
  // this game.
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
          Gufa yfir vökva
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
            opens with the scene at its top (the layout effect above). A phone keeps the
            order it had: heading, picker, flasks, text, step row. */}
        {wide ? (
          <div
            ref={sceneRef}
            data-scene
            className="grid min-h-[min(calc(100dvh-1.5rem),40rem)] scroll-mt-3 grid-cols-2 gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"
          >
            <div>{view}</div>
            <div className="flex flex-col">
              {heading}
              {picker}
              {body}
              <div className="mt-auto">{stepRow}</div>
            </div>
          </div>
        ) : (
          <>
            {heading}
            {picker}
            {view}
            {body}
            {stepRow}
          </>
        )}
      </div>
    </div>
  );
}
