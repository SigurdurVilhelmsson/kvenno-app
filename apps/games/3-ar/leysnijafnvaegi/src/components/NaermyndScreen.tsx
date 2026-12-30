/**
 * Nærmynd — the particles behind Ksp. Nothing is graded or stored.
 *
 * The section opens on one prediction: whether a salt the solubility rules call
 * insoluble comes down from two very dilute solutions. Then four scenes: a
 * saturated solution, a common ion, two solutions mixed with Q against Ksp, and
 * the Mohr titration, which is Ítarefni and marked so. Built on the particle-view template
 * (docs/particle-view-template.md); every number from `engine/naermynd.ts`. The
 * ions are exaggerated in every scene, since the real ones are far too few to
 * draw, and each scene says so.
 */

import { type RefObject, useEffect, useLayoutEffect, useMemo, useRef } from 'react';

import {
  ActionButton,
  Beaker,
  Crystal,
  EXTRA_LABEL,
  ExtraMark,
  PredictionStep,
  SectionBar,
  ball,
  scatter,
  token,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  focusTarget,
  formatDecimal,
  formatScientific,
  isWide,
  prefersReducedMotion,
  revealTop,
  useIsWide,
  useScreenTop,
} from '@shared/utils';

import { AG2CRO4_COLOR, AGCL_COLOR, ION } from '../data/naermynd-colors';
import {
  PREDICTION,
  STEPS,
  type IonKind,
  type Picture,
  type SceneKind,
} from '../data/naermynd-steps';
import {
  AGCL,
  AG_FOR_AG2CRO4,
  AG_FOR_AGCL,
  MIX_CONCENTRATIONS,
  MIX_VOLUME_ML,
  MOHR_CL,
  MOHR_CRO4,
  MOHR_LOG_MAX,
  MOHR_LOG_MIN,
  mixAt,
  mohrAt,
} from '../engine/naermynd';
import { mixPicture } from './mix-picture';
import { OpeningPicture } from './OpeningPicture';

const sci = (v: number) => formatScientific(v, 2);
const M = (c: number) => `${sci(c)} M`;

const W = 300;
const H = 220;
/** The glass: its rim, the liquid's surface and its bottom. */
const GLASS = { x: 18, y: 8, width: W - 36, height: H - 18 };
const LEVEL = 22;
const FLOOR = GLASS.y + GLASS.height;

/** The ions drawn in the Mohr flask before any silver is added: 0,010 M of each. */
const MOHR_DRAWN = { cl: 10, cro4: 10 };

/** What each kind of scene has to say about how many ions it draws. */
const SCALE_NOTE: Record<SceneKind, string> = {
  still:
    'Jónir með strikuðum hring eru teiknaðar miklu fleiri en þær eru í raun. Tölurnar eru réttar.',
  mix: 'Alltaf eru 7 af hverri jón í glasinu, hver sem styrkurinn er og hver teningur er ein Ag⁺ og ein Cl⁻. Myndin sýnir hve stór hluti fellur út.',
  mohr: 'Hver kúla er 0,001 M af Cl⁻ eða CrO₄²⁻. Ag⁺ í lausninni er í mesta lagi 0,0001 M og er því ekki teiknuð.',
};

/** The Mohr flask: chloride falling as AgCl comes down, then chromate as Ag₂CrO₄ does. */
function mohrPicture(logAg: number): Picture {
  const s = mohrAt(10 ** logAg);
  // Rounded down, so the first crystal of each salt is there as soon as it starts to form.
  const cl = Math.floor((MOHR_DRAWN.cl * s.cl) / MOHR_CL);
  const cro4 = Math.floor((MOHR_DRAWN.cro4 * s.cro4) / MOHR_CRO4);
  return {
    solid: { white: MOHR_DRAWN.cl - cl, red: MOHR_DRAWN.cro4 - cro4 },
    ions: [
      { kind: 'Cl', count: cl },
      { kind: 'CrO4', count: cro4 },
    ],
    exchange: false,
  };
}

function Solution({
  picture,
  label,
  still,
  ringed,
}: {
  picture: Picture;
  label: string;
  still: boolean;
  /** Whether the reacting ions carry the dashed ring that the note below the glass explains. */
  ringed: boolean;
}) {
  const [tick, setTick] = useKept('Solution.tick', 0);
  useEffect(() => {
    if (still || !picture.exchange) return;
    const id = setInterval(() => setTick((t) => t + 1), 2200);
    return () => clearInterval(id);
  }, [still, picture.exchange, setTick]);

  const ions = useMemo(() => {
    const list: { kind: IonKind; i: number }[] = [];
    for (const g of picture.ions) for (let i = 0; i < g.count; i++) list.push({ kind: g.kind, i });
    return list;
  }, [picture]);

  // Each ion has a place clear of the others; on every tick they drift to new ones, so the
  // solution is seen to move.
  const places = useMemo(
    () =>
      scatter(
        ions.length,
        { left: 36, right: W - 36, top: LEVEL + 20, bottom: FLOOR - 56 },
        tick * 7919 + 3
      ),
    [ions.length, tick]
  );

  const solid: { x: number; y: number; red: boolean }[] = [];
  const perRow = 10;
  const total = picture.solid.white + picture.solid.red;
  for (let k = 0; k < total; k++) {
    const row = Math.floor(k / perRow);
    const col = k % perRow;
    solid.push({
      x: W / 2 - (perRow * 16) / 2 + col * 16 + (row % 2 ? 8 : 0),
      y: FLOOR - 7 - row * 11.5,
      red: k >= picture.solid.white,
    });
  }

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="block h-auto w-full"
      role="img"
      aria-label={label}
      data-live
    >
      <Beaker {...GLASS} level={LEVEL} standing={false} line={2}>
        {solid.map((p, k) => (
          <Crystal
            key={k}
            x={p.x}
            y={p.y}
            size={12}
            height={10}
            color={p.red ? AG2CRO4_COLOR : AGCL_COLOR}
          />
        ))}
      </Beaker>
      {ions.map(({ kind, i }, n) => {
        const ion = ION[kind];
        const p = places[n];
        return (
          <g
            key={`${kind}-${i}`}
            style={{
              transform: `translate(${p.x}px, ${p.y}px)`,
              transition: still ? undefined : 'transform 1800ms ease-in-out',
            }}
          >
            <circle r={ion.r} fill={token(ion.color)} stroke="#1f2937" strokeOpacity="0.3" />
            {ringed && !ion.spectator && (
              <circle
                r={ion.r + 3}
                fill="none"
                stroke="#475569"
                strokeDasharray="3 2"
                strokeWidth="1"
              />
            )}
            <text
              textAnchor="middle"
              dy="0.35em"
              fontSize={kind === 'CrO4' ? 6 : 7}
              fontWeight={700}
              fill={ion.text}
            >
              {ion.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Q against Ksp on a log axis, from 10⁻¹⁴ to 10⁻⁴. */
function QMeter({ q, ksp }: { q: number; ksp: number }) {
  const min = -14;
  const max = -4;
  const pos = (v: number) => ((Math.log10(v) - min) / (max - min)) * 100;
  const over = q > ksp;
  return (
    <div className="rounded-xl border border-warm-200 p-3">
      <div className="mb-1 text-sm font-semibold text-warm-700">Q á móti Ksp</div>
      <div aria-hidden="true" className="relative h-12">
        <div className="absolute inset-x-0 top-7 h-2 rounded bg-gradient-to-r from-sky-100 via-warm-100 to-amber-200" />
        <div
          className="absolute top-0 -translate-x-1/2 text-xs font-bold text-warm-800"
          style={{ left: `${pos(ksp)}%` }}
        >
          Ksp
        </div>
        <div className="absolute top-4 h-8 w-0.5 bg-warm-800" style={{ left: `${pos(ksp)}%` }} />
        <div
          className={`absolute top-5 h-6 w-5 -translate-x-1/2 rounded text-center text-xs font-bold leading-6 text-white ${over ? 'bg-amber-700' : 'bg-sky-700'} transition-all duration-500 motion-reduce:transition-none`}
          style={{ left: `${Math.max(0, Math.min(100, pos(q)))}%` }}
        >
          Q
        </div>
      </div>
      <div className="flex justify-between gap-2 text-xs text-warm-600">
        <span>10⁻¹⁴</span>
        <span>[Ag⁺][Cl⁻], lograkvarði</span>
        <span>10⁻⁴</span>
      </div>
      <p className="mt-1 text-sm text-warm-800">
        Q = {sci(q)}, Ksp = {sci(ksp)}:{' '}
        <strong>{over ? 'Q > Ksp, silfurklóríð fellur út' : 'Q < Ksp, ekkert botnfall'}</strong>
      </p>
    </div>
  );
}

interface NaermyndScreenProps {
  onBack: () => void;
}

const NAERMYND_TITLE = 'Nærmynd';

/** What a beaker holds, in words: its ions by count, and the solid if there is any. */
function describePicture(title: string, picture: Picture): string {
  const ions = picture.ions
    .filter((g) => g.count > 0)
    .map((g) => `${g.count} ${ION[g.kind].label}`)
    .join(', ');
  const solid =
    picture.solid.white + picture.solid.red > 0
      ? `; botnfall${picture.solid.white ? `, hvítt silfurklóríð` : ''}${picture.solid.red ? ', rautt silfurkrómat' : ''}`
      : '; ekkert botnfall';
  return `${title}: ${ions}${solid}.`;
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
    <div className="mx-auto max-w-4xl">
      <SectionBar title={NAERMYND_TITLE} onBack={onBack} />
      <PredictionStep
        setup={(revealed) => (
          <>
            <p className="mb-2 text-sm text-warm-700 phone:mb-1 phone:text-xs">
              {PREDICTION.rule} <span className="phone:sr-only">{PREDICTION.setup}</span>
            </p>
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
  );
}

function NaermyndScenes({
  onBack,
  sceneRef,
}: NaermyndScreenProps & { sceneRef: RefObject<HTMLDivElement | null> }) {
  // From a laptop up the whole scene is on one screen: the beaker and what the student
  // changes on the left, the title, the text and the way on on the right.
  const wide = useIsWide();
  const [stepIndex, setStepIndex] = useKept('NaermyndScenes.stepIndex', 0);
  const [mixC, setMixC] = useKept<number>('NaermyndScenes.mixC', MIX_CONCENTRATIONS[1]);
  const [logAg, setLogAg] = useKept('NaermyndScenes.logAg', MOHR_LOG_MIN);
  const [still] = useKept('NaermyndScenes.still', prefersReducedMotion);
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

  const step = STEPS[stepIndex];
  const picture =
    step.kind === 'mix'
      ? mixPicture(mixC)
      : step.kind === 'mohr'
        ? mohrPicture(logAg)
        : step.picture!;
  const mix = mixAt(mixC);
  const mohr = mohrAt(10 ** logAg);

  const label = describePicture(step.title, picture);

  const legend = (['Ag', 'Cl', 'Na', 'NO3', 'CrO4'] as IonKind[]).filter((k) =>
    picture.ions.some((g) => g.kind === k && g.count > 0)
  );

  // The scene's title and its equations.
  const heading = (
    <div ref={stepTopRef} className="scroll-mt-4">
      <h3 tabIndex={-1} className="mb-2 text-xl font-bold text-warm-800 phone:text-lg">
        {stepIndex + 1}. {step.title}
        {step.extra && <ExtraMark afterWords className="ml-2 align-middle" />}
      </h3>
      <div className="mb-3 space-y-1 rounded-xl border border-warm-200 bg-warm-50 p-3 text-center">
        {step.equations.map((e) => (
          <p key={e} className="font-mono text-sm text-warm-900 sm:text-base">
            {e}
          </p>
        ))}
      </div>
    </div>
  );

  // The beaker, with what each mark in it is. On a laptop it is held to the screen's height.
  const beakerCard = (
    <div
      className={`mx-auto w-full rounded-xl border border-warm-200 p-2 ${
        wide ? 'max-w-md [&>svg]:mx-auto [&>svg]:max-h-[max(10rem,calc(100dvh-16rem))]' : 'max-w-sm'
      }`}
    >
      <Solution picture={picture} label={label} still={still} ringed={step.kind === 'still'} />
      <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-warm-700">
        {legend.map((k) => (
          <li key={k} className="flex items-center gap-1">
            <svg width="12" height="12" aria-hidden="true">
              <circle cx="6" cy="6" r="5" fill={ball(ION[k].color)} />
            </svg>
            {ION[k].label}
            {ION[k].spectator && ' (meðjón)'}
          </li>
        ))}
        {picture.solid.white > 0 && (
          <li className="flex items-center gap-1">
            <svg width="13" height="12" aria-hidden="true">
              <Crystal x={5.5} y={7} size={8} height={7} color={AGCL_COLOR} />
            </svg>
            AgCl(s)
          </li>
        )}
        {picture.solid.red > 0 && (
          <li className="flex items-center gap-1">
            <svg width="13" height="12" aria-hidden="true">
              <Crystal x={5.5} y={7} size={8} height={7} color={AG2CRO4_COLOR} />
            </svg>
            Ag₂CrO₄(s)
          </li>
        )}
      </ul>
      <p className="mt-1 text-xs text-warm-500">{SCALE_NOTE[step.kind]}</p>
    </div>
  );

  // What the student changes in the two scenes that have a control, and what it moves.
  const controls =
    step.kind === 'mix' ? (
      <>
        <fieldset className="rounded-xl border-2 border-warm-200 bg-warm-50 p-3">
          <legend className="px-1 text-sm font-semibold text-warm-800">
            Styrkur beggja lausna fyrir blöndun{' '}
            <span className="whitespace-nowrap">({MIX_VOLUME_ML} mL af hvorri)</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {MIX_CONCENTRATIONS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setMixC(c)}
                aria-pressed={c === mixC}
                className={`rounded-lg border-2 px-3 py-1.5 text-sm pointer-coarse:min-h-11 ${
                  c === mixC
                    ? 'border-warm-700 bg-warm-700 text-white'
                    : 'border-warm-300 bg-white text-warm-700 hover:bg-warm-100'
                }`}
              >
                {M(c)}
              </button>
            ))}
          </div>
        </fieldset>
        <p className="text-sm text-warm-800">
          Eftir blöndun: [Ag⁺] = [Cl⁻] = {M(mix.diluted.cation)}.
        </p>
        <div aria-live="polite">
          <QMeter q={mix.q} ksp={AGCL.ksp} />
        </div>
      </>
    ) : step.kind === 'mohr' ? (
      <>
        <div className="rounded-xl border-2 border-warm-200 bg-warm-50 p-3">
          <label htmlFor="mohr-ag" className="mb-1 block text-sm font-semibold text-warm-800">
            Ag⁺ bætt út í þar til í lausninni er{' '}
            <span className="whitespace-nowrap">[Ag⁺] = {M(mohr.ag)}</span>
          </label>
          <input
            id="mohr-ag"
            type="range"
            min={MOHR_LOG_MIN}
            max={MOHR_LOG_MAX}
            step="0.05"
            value={logAg}
            onChange={(e) => setLogAg(Number(e.target.value))}
            aria-valuetext={`[Ag⁺] ${M(mohr.ag)}`}
            className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-warm-200 accent-kvenno-orange-600 pointer-coarse:h-11 pointer-coarse:rounded-none pointer-coarse:bg-transparent pointer-coarse:bg-[linear-gradient(var(--color-warm-200),var(--color-warm-200))] pointer-coarse:bg-[length:100%_8px] pointer-coarse:bg-center pointer-coarse:bg-no-repeat"
          />
        </div>
        <div
          aria-live="polite"
          className="rounded-xl border border-warm-200 p-3 text-sm text-warm-800"
        >
          <p>
            [Cl⁻] í lausn: {M(mohr.cl)}{' '}
            <span className="whitespace-nowrap">
              ({formatDecimal((mohr.cl / MOHR_CL) * 100, 1)} % eftir)
            </span>
            <br />
            [CrO₄²⁻] í lausn: {M(mohr.cro4)}{' '}
            <span className="whitespace-nowrap">
              ({formatDecimal((mohr.cro4 / MOHR_CRO4) * 100, 1)} % eftir)
            </span>
          </p>
          <p className="mt-1 font-semibold">
            {mohr.ag2cro4
              ? 'Rautt Ag₂CrO₄ fellur út: Cl⁻ er næstum búið.'
              : mohr.agcl
                ? 'Hvítt AgCl fellur út. Ekkert rautt enn.'
                : 'Ekkert botnfall enn.'}
          </p>
          <p className="mt-1 text-xs text-warm-500">
            AgCl byrjar að falla út við [Ag⁺] = {M(AG_FOR_AGCL)} og Ag₂CrO₄ við {M(AG_FOR_AG2CRO4)}.
          </p>
        </div>
      </>
    ) : null;

  // One orange way on, as on every teaching page (docs/game-ux-standard.md): `Áfram` to the
  // next scene, and from the last one back to the menu.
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
    <div className={`mx-auto ${wide ? 'max-w-6xl' : 'max-w-4xl'}`}>
      <SectionBar
        title={NAERMYND_TITLE}
        onBack={onBack}
        position={{ current: stepIndex + 1, total: STEPS.length }}
      />
      <div className="rounded-lg bg-white p-4 shadow-md sm:p-6 md:p-8 phone:p-3">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="mb-2 text-xl font-bold text-warm-800 outline-none phone:text-base"
        >
          Jónirnar á bak við Ksp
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
                    {s.extra && `, ${EXTRA_LABEL}`}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        {wide ? (
          // A laptop: the whole scene on one screen. The beaker stands on the left, with what
          // the student changes beside it; the title, the equations, the text and the way on
          // stand on the right. The scene is as tall as the screen (to a limit), so the step
          // buttons keep their place, and the screen opens with the scene at its top
          // (`NaermyndScreen` above).
          <div
            ref={sceneRef}
            data-scene
            className="grid min-h-[min(calc(100dvh-1.5rem),40rem)] scroll-mt-3 grid-cols-[minmax(0,7fr)_minmax(0,5fr)] gap-6"
          >
            {controls ? (
              <div className="grid grid-cols-2 items-start gap-3">
                {beakerCard}
                <div className="space-y-3">{controls}</div>
              </div>
            ) : (
              <div>{beakerCard}</div>
            )}
            <div className="flex flex-col">
              {heading}
              <div className="mb-4 space-y-3 leading-relaxed text-warm-800">{step.body}</div>
              <div className="mt-auto">{stepRow}</div>
            </div>
          </div>
        ) : (
          <>
            {heading}

            <div className="mb-3 grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              {beakerCard}

              <div className="space-y-3">
                {controls}
                <div className="space-y-3 leading-relaxed text-warm-800">{step.body}</div>
              </div>
            </div>

            {stepRow}
          </>
        )}
      </div>
    </div>
  );
}
