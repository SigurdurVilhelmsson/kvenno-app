/**
 * Nærmynd — the molecules behind PV = nRT. Nothing is graded or stored.
 *
 * One cylinder with a stimpill, four scenes (Boyle, Charles with the line to
 * absolute zero, Gay-Lussac, Avogadro), each holding two quantities fixed while
 * the student moves a third. Built on the particle-view template
 * (docs/particle-view-template.md): every number from `engine/naermynd.ts`, the
 * molecules on a fixed scale that the screen states, scenes as data, and a
 * still picture for reduced motion. Decision 94, reopened 2026-11-15.
 *
 * It opens on one prediction, before any scene (docs/game-ux-standard.md, Predict, then
 * see): the gas is heated until its reading in °C has doubled, and the student says what the
 * volume does. Asked on every opening, never counted and stored nowhere.
 */

import { type RefObject, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { ActionButton, PredictionStep, SectionBar, ball, metal } from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  counted,
  focusTarget,
  formatDecimal,
  printDecimal,
  isWide,
  prefersReducedMotion,
  revealTop,
  useIsWide,
  useScreenTop,
} from '@shared/utils';

import { PREDICTION, STEPS } from '../data/naermynd-steps';
import {
  CONTROLS,
  FIXED,
  MOL_PER_PARTICLE,
  P_GAUGE_MAX,
  V_DRAW_MAX,
  celsius,
  kinetic,
  particleCount,
  stateAt,
  type GasState,
  type GasVariable,
  type SceneKind,
} from '../engine/naermynd';
import { CYLINDER_VIEW, FLOOR, GasCylinder, WALL_L, WALL_R, heldIn, pistonAt } from './GasCylinder';
import { OpeningPicture } from './OpeningPicture';

const NAERMYND_TITLE = 'Nærmynd';

const fmtP = (p: number) => formatDecimal(p, 2);
const fmtV = (v: number) => formatDecimal(v, 1);
const fmtN = (n: number) => formatDecimal(n, 2);

function seeded(seed: number) {
  let s = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
  s = Math.imul(s ^ (s >>> 16), 0x45d9f3b) ^ (s >>> 16);
  s = s >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

interface Dot {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/** Positions are fractions of the gas space, so a moving stimpill carries them along. */
function makeDots(count: number): Dot[] {
  const rand = seeded(9173);
  return Array.from({ length: count }, () => {
    const a = rand() * Math.PI * 2;
    return { x: rand(), y: rand(), vx: Math.cos(a), vy: Math.sin(a) };
  });
}

function Cylinder({
  kind,
  state,
  still,
  label,
  fit = 'lg:max-h-[max(15rem,calc(100dvh-22rem))]',
}: {
  kind: SceneKind;
  state: GasState;
  still: boolean;
  label: string;
  /** The class that holds the drawing to the screen's height. */
  fit?: string;
}) {
  const count = particleCount(state.n);
  const dots = useRef<Dot[]>(makeDots(40));
  const [, setFrame] = useState(0);
  const { speed } = kinetic(state);
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const gasH = FLOOR - pistonAt(state.V);
  const gasHRef = useRef(gasH);
  gasHRef.current = gasH;

  useEffect(() => {
    if (still) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const width = WALL_R - WALL_L;
      // Pixels per second at 300 K, as fractions of each side of the gas space.
      const fx = (70 * speedRef.current * dt) / width;
      const fy = (70 * speedRef.current * dt) / Math.max(gasHRef.current, 1);
      for (const d of dots.current) {
        d.x += d.vx * fx;
        d.y += d.vy * fy;
        if (d.x < 0 || d.x > 1) {
          d.x = d.x < 0 ? -d.x : 2 - d.x;
          d.vx = -d.vx;
        }
        if (d.y < 0 || d.y > 1) {
          d.y = d.y < 0 ? -d.y : 2 - d.y;
          d.vy = -d.vy;
        }
      }
      setFrame((f) => f + 1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [still]);

  return (
    <svg
      viewBox={`0 0 ${CYLINDER_VIEW.width} ${CYLINDER_VIEW.height}`}
      className={`mx-auto block h-auto w-full max-w-xs ${fit} phone:max-w-[11rem]`}
      role="img"
      aria-label={label}
      data-live
    >
      <GasCylinder
        V={state.V}
        held={heldIn(kind)}
        dots={dots.current.slice(0, count)}
        moving={!still}
      />
    </svg>
  );
}

/** Pressure gauge, 0 to P_GAUGE_MAX, which every scene stays under. */
function Gauge({ p }: { p: number }) {
  const frac = Math.min(p / P_GAUGE_MAX, 1);
  const angle = Math.PI * (1 - frac);
  const cx = 60;
  const cy = 58;
  const r = 44;
  const ticks = [0, 0.5, 1, 1.5, 2, 2.5];
  return (
    <svg viewBox="0 0 120 70" className="block w-full max-w-[9rem]" aria-hidden="true">
      {/* The casing and the face it holds */}
      <path
        d={`M${cx - r - 8} ${cy + 8} V${cy} A${r + 8} ${r + 8} 0 0 1 ${cx + r + 8} ${cy} V${cy + 8} Z`}
        fill={metal('#8c9ca7', 'across')}
      />
      <path
        d={`M${cx - r - 3} ${cy + 4} V${cy} A${r + 3} ${r + 3} 0 0 1 ${cx + r + 3} ${cy} V${cy + 4} Z`}
        fill="#fcfdfd"
      />
      {ticks.map((t) => {
        const a = Math.PI * (1 - t / P_GAUGE_MAX);
        const at = (d: number) => `${cx + d * Math.cos(a)} ${cy - d * Math.sin(a)}`;
        return (
          <g key={t}>
            <path d={`M${at(r + 1)} L${at(r - 5)}`} stroke="#5b6b76" strokeWidth="1.5" />
            <text
              x={cx + (r - 13) * Math.cos(a)}
              y={cy - (r - 13) * Math.sin(a) + 3}
              textAnchor="middle"
              fontSize="7"
              fill="#475569"
            >
              {formatDecimal(t, t % 1 ? 1 : 0)}
            </text>
          </g>
        );
      })}
      <text x={cx} y={cy - 15} textAnchor="middle" fontSize="7" fill="#475569">
        atm
      </text>
      <line
        x1={cx}
        y1={cy}
        x2={cx + (r - 4) * Math.cos(angle)}
        y2={cy - (r - 4) * Math.sin(angle)}
        stroke="#dc2626"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx={cx} cy={cy} r="4" fill={ball('#334155')} />
    </svg>
  );
}

/** Two factors of the kinetic model that multiply to P/P₀. */
function KineticBars({ state }: { state: GasState }) {
  const k = kinetic(state);
  const rows = [
    { key: 'hits', label: 'Árekstrar á stimpilinn á sekúndu', value: k.hits },
    { key: 'push', label: 'Hve fastur hver árekstur er', value: k.push },
    { key: 'p', label: 'Þrýstingur, margfeldi hinna tveggja', value: k.pressureRatio },
  ];
  const max = 2.5;
  return (
    <div className="rounded-xl border border-warm-200 p-3">
      <div className="mb-2 text-sm font-semibold text-warm-700">Breyting frá upphafsstöðunni</div>
      <div className="space-y-2">
        {rows.map((r) => (
          <div key={r.key} className={r.key === 'p' ? 'border-t border-warm-200 pt-2' : ''}>
            <div className="flex justify-between text-xs text-warm-700">
              <span>{r.label}</span>
              <span className="font-semibold tabular-nums" data-kinetic={r.key}>
                × {formatDecimal(r.value, 2)}
              </span>
            </div>
            <div className="relative mt-0.5 h-2.5 rounded bg-warm-100">
              <div
                className="absolute -inset-y-0.5 z-10 w-0.5 bg-warm-700"
                style={{ left: `${100 / max}%` }}
              />
              <div
                className={`h-full rounded ${r.key === 'p' ? 'bg-red-600' : 'bg-purple-500'} transition-all duration-150 motion-reduce:transition-none`}
                style={{ width: `${(Math.min(r.value, max) / max) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-warm-500">
        Strikið á hverri súlu er upphafsstaðan, × 1,00: 1,00 mól í 24,6 L við 300 K. Árekstrum
        fjölgar þegar eindirnar eru fleiri, hraðari eða í minna rúmmáli. Hver árekstur er fastari
        þegar eindirnar eru hraðari.
      </p>
    </div>
  );
}

/** V against t in °C, with the line carried down to absolute zero. */
function AbsoluteZero({ state, compact = false }: { state: GasState; compact?: boolean }) {
  const { min, max } = CONTROLS.charles;
  const tMin = -300;
  const tMax = 350;
  const gx = (t: number) => 28 + ((t - tMin) / (tMax - tMin)) * 200;
  const gy = (v: number) => 104 - (v / V_DRAW_MAX) * 90;
  const at = (k: number) => stateAt('charles', k).V;
  const zero = celsius(0);
  return (
    <figure className="rounded-xl border border-warm-200 p-3">
      <figcaption className="mb-1 text-sm font-semibold text-warm-700">
        Rúmmál á móti hitastigi í °C
      </figcaption>
      <svg
        viewBox="0 0 240 124"
        className={`block w-full ${compact ? 'mx-auto max-h-36' : ''}`}
        role="img"
        aria-label={`Bein lína frá alkuli, −273,15 °C og 0 L, upp í ${fmtV(at(max))} L við ${printDecimal(celsius(max), 0)} °C. Gasið er nú við ${printDecimal(celsius(state.T), 0)} °C og ${fmtV(state.V)} L.`}
      >
        <line x1={gx(tMin)} y1={gy(0)} x2={gx(tMax)} y2={gy(0)} stroke="#94a3b8" />
        <line x1={gx(0)} y1={gy(0)} x2={gx(0)} y2={gy(V_DRAW_MAX)} stroke="#94a3b8" />
        <text x={gx(0) - 5} y={gy(V_DRAW_MAX) + 4} textAnchor="end" fontSize="9" fill="#475569">
          V (L)
        </text>
        <text x={gx(tMax) + 2} y={gy(0) + 13} textAnchor="end" fontSize="9" fill="#475569">
          t (°C)
        </text>
        {[20, 40].map((v) => (
          <g key={v}>
            <line x1={gx(0) - 3} y1={gy(v)} x2={gx(0) + 3} y2={gy(v)} stroke="#94a3b8" />
            <text x={gx(0) + 6} y={gy(v) + 3} fontSize="8" fill="#475569">
              {v}
            </text>
          </g>
        ))}
        <line
          x1={gx(zero)}
          y1={gy(0)}
          x2={gx(celsius(min))}
          y2={gy(at(min))}
          stroke="#7c3aed"
          strokeWidth="2"
          strokeDasharray="4 3"
        />
        <line
          x1={gx(celsius(min))}
          y1={gy(at(min))}
          x2={gx(celsius(max))}
          y2={gy(at(max))}
          stroke="#7c3aed"
          strokeWidth="2.5"
        />
        <circle cx={gx(zero)} cy={gy(0)} r="3.5" fill="#1f2937" />
        <text x={gx(zero)} y={gy(0) + 13} textAnchor="middle" fontSize="8" fill="#1f2937">
          −273,15 °C
        </text>
        <text x={gx(0)} y={gy(0) + 13} textAnchor="middle" fontSize="8" fill="#475569">
          0 °C
        </text>
        <circle cx={gx(celsius(state.T))} cy={gy(state.V)} r="5" fill="#dc2626" />
      </svg>
      <p className="text-xs text-warm-500">
        Rauði punkturinn er gasið núna. Heila línan nær yfir hitastigin á sleðanum og brotna línan
        framlengir hana niður í alkul.
      </p>
    </figure>
  );
}

const NAMES: Record<GasVariable, string> = {
  P: 'Þrýstingur',
  V: 'Rúmmál',
  T: 'Hitastig',
  n: 'Mólfjöldi',
};

function readout(v: GasVariable, s: GasState): string {
  switch (v) {
    case 'P':
      return `${fmtP(s.P)} atm`;
    case 'V':
      return `${fmtV(s.V)} L`;
    case 'T':
      return `${formatDecimal(s.T, 0)} K (${printDecimal(celsius(s.T), 0)} °C)`;
    case 'n':
      return `${fmtN(s.n)} mól`;
  }
}

/** What a cylinder's drawing says to a screen reader: the count and the three readings. */
const cylinderLabel = (title: string, s: GasState) =>
  `${title}: ${counted(particleCount(s.n), 'eind', 'eindir')} í strokknum, ${readout('V', s)}, ${readout('T', s)}, ${readout('P', s)}.`;

interface NaermyndScreenProps {
  onBack: () => void;
}

/** Nærmynd: the opening prediction, then the four scenes. */
export function NaermyndScreen({ onBack }: NaermyndScreenProps) {
  const [predicted, setPredicted] = useKept('NaermyndScreen.predicted', false);
  const topRef = useRef<HTMLElement>(null);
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
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100">
      <main ref={topRef} className="mx-auto max-w-4xl px-3 py-4 sm:px-4 sm:py-6 phone:py-2">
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
      </main>
    </div>
  );
}

function NaermyndScenes({
  onBack,
  sceneRef,
}: NaermyndScreenProps & { sceneRef: RefObject<HTMLDivElement | null> }) {
  const wide = useIsWide();
  const [stepIndex, setStepIndex] = useKept('NaermyndScenes.stepIndex', 0);
  const [values, setValues] = useKept<Record<SceneKind, number>>('NaermyndScenes.values', () => ({
    boyle: CONTROLS.boyle.start,
    charles: CONTROLS.charles.start,
    gayLussac: CONTROLS.gayLussac.start,
    avogadro: CONTROLS.avogadro.start,
  }));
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
  const control = CONTROLS[step.kind];
  const x = values[step.kind];
  const state = useMemo(() => stateAt(step.kind, x), [step.kind, x]);
  const fixed = FIXED[step.kind];
  const count = particleCount(state.n);

  const label = cylinderLabel(step.title, state);

  const controlText =
    control.variable === 'V'
      ? `V = ${readout('V', state)}`
      : control.variable === 'T'
        ? `T = ${readout('T', state)}`
        : `n = ${readout('n', state)} (${counted(count, 'eind', 'eindir')})`;

  // The scene's title and its law.
  const heading = (
    <div ref={stepTopRef} className="scroll-mt-4">
      <h3 tabIndex={-1} className="mb-2 text-xl font-bold text-warm-800 phone:text-lg">
        {stepIndex + 1}. {step.title}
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

  // On a laptop the cylinder is one size in all four scenes, small enough that Charles's
  // line fits under it: a scene taller than the others would move the page on `Áfram`.
  const cylinderCard = (place: string) => (
    <div className={`rounded-xl border border-warm-200 p-2 ${place}`}>
      <Cylinder
        kind={step.kind}
        state={state}
        still={still}
        label={label}
        fit={wide ? 'max-h-[min(20rem,max(15rem,calc(100dvh-22rem)))]' : undefined}
      />
      <p className="mt-1 text-xs text-warm-500">
        Hver hringur stendur fyrir {formatDecimal(MOL_PER_PARTICLE, 3)} mól, um 3,0 × 10²²
        sameindir. Tölurnar á skjánum eru reiknaðar með PV = nRT, ekki taldar af myndinni.
      </p>
    </div>
  );

  const controlCard = (
    <div className="rounded-xl border-2 border-warm-300 bg-warm-50 p-3">
      <label
        htmlFor="gas-naermynd-control"
        className="mb-1 block text-sm font-semibold text-warm-900"
      >
        {step.action}: <span className="whitespace-nowrap">{controlText}</span>
      </label>
      <input
        id="gas-naermynd-control"
        type="range"
        min={control.min}
        max={control.max}
        step={control.step}
        value={x}
        onChange={(e) => setValues((v) => ({ ...v, [step.kind]: Number(e.target.value) }))}
        aria-valuetext={controlText}
        className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-warm-200 accent-kvenno-orange-600 pointer-coarse:h-11 pointer-coarse:rounded-none pointer-coarse:bg-transparent pointer-coarse:bg-[linear-gradient(var(--color-warm-200),var(--color-warm-200))] pointer-coarse:bg-[length:100%_8px] pointer-coarse:bg-center pointer-coarse:bg-no-repeat"
      />
    </div>
  );

  const gaugeCard = (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-warm-200 p-3">
      <Gauge p={state.P} />
      <dl className="grid min-w-[13rem] flex-1 grid-cols-[auto_1fr] gap-x-2 gap-y-0.5 text-sm">
        {(['P', 'V', 'T', 'n'] as GasVariable[]).map((v) => (
          <div key={v} className="contents">
            <dt className="text-warm-600">{NAMES[v]}</dt>
            <dd
              className="whitespace-nowrap font-semibold tabular-nums text-warm-900"
              data-readout={v}
            >
              {readout(v, state)}
              {fixed.includes(v) && (
                <span className="ml-1.5 text-xs font-normal text-warm-500">breytist ekki</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );

  const liveReadings = (
    <div aria-live="polite" className="sr-only">
      {readout('P', state)}, {readout('V', state)}
    </div>
  );

  // One orange way on, as on every teaching page (docs/game-ux-standard.md): `Áfram` to the
  // next scene, and from the last one back to the menu.
  const stepRow = (
    <div className="flex gap-3 phone:gap-2">
      <button
        type="button"
        onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
        disabled={stepIndex === 0}
        className="flex-1 min-w-0 rounded-xl bg-warm-200 px-3 py-3 font-bold text-warm-800 transition-colors hover:bg-warm-300 disabled:cursor-not-allowed disabled:opacity-40"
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
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100">
      <main className="mx-auto max-w-5xl px-3 py-4 sm:px-4 sm:py-6 lg:max-w-6xl phone:py-2">
        <SectionBar
          title={NAERMYND_TITLE}
          onBack={onBack}
          position={{ current: stepIndex + 1, total: STEPS.length }}
        />
        <div className="rounded-xl bg-white p-4 shadow-lg sm:p-6 md:p-8 phone:p-3">
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="mb-2 text-2xl font-bold text-warm-800 phone:text-base"
          >
            Sameindirnar á bak við PV = nRT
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

          {wide ? (
            // A laptop: the whole scene on one screen. The cylinder stands on the left (with
            // Charles's line under it), the slider and the readings it moves in the middle,
            // and the title, the law, the text and the way on on the right. The scene is as
            // tall as the screen (to a limit), so the step buttons keep their place, and the
            // screen opens with the scene at its top (`NaermyndScreen` above).
            <div
              ref={sceneRef}
              data-scene
              className="grid min-h-[min(calc(100dvh-1.5rem),40rem)] scroll-mt-3 grid-cols-3 gap-4"
            >
              <div className="space-y-3">
                {cylinderCard('')}
                {step.kind === 'charles' && <AbsoluteZero state={state} compact />}
              </div>
              <div className="space-y-3">
                {controlCard}
                {gaugeCard}
                {liveReadings}
                <KineticBars state={state} />
              </div>
              <div className="flex flex-col">
                {heading}
                <div className="mb-4 space-y-3 leading-relaxed text-warm-800">{step.body}</div>
                <div className="mt-auto">{stepRow}</div>
              </div>
            </div>
          ) : (
            <>
              {heading}

              {/* The cylinder, then the control with the readings it moves, then the graph
                  and the text. From a tablet up the cylinder stays beside the rest. */}
              <div className="mb-3 grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-cols-3">
                {cylinderCard('md:sticky md:top-4 md:self-start')}

                <div className="space-y-3 lg:col-span-2 lg:grid lg:grid-cols-2 lg:items-start lg:gap-3 lg:space-y-0">
                  <div className="space-y-3">
                    {controlCard}
                    {gaugeCard}
                    {liveReadings}
                    <KineticBars state={state} />
                  </div>
                  <div className="space-y-3">
                    {step.kind === 'charles' && <AbsoluteZero state={state} />}
                    <div className="space-y-3 leading-relaxed text-warm-800">{step.body}</div>
                  </div>
                </div>
              </div>

              {stepRow}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
