import { useMemo, useRef } from 'react';

import {
  ParticleSimulation,
  PARTICLE_TYPES,
  PHYSICS_PRESETS,
  ball,
  metal,
} from '@shared/components';
import { useContainerWidth } from '@shared/components/ResponsiveContainer';
import { formatDecimal } from '@shared/utils';

import type { GasLawQuestion, Variable } from '../types';
import { R } from '../types';
import { answerText, unitFor } from '../utils/gas-calculations';
import { celsiusLabel, givenLabel } from '../utils/given';
import {
  GAUGE_CX,
  GAUGE_CY,
  GAUGE_HEIGHT,
  GAUGE_LABEL_RADIUS,
  GAUGE_RADIUS,
  GAUGE_WIDTH,
  gaugePoint,
  pressureToAngle,
  simulatorLayout,
} from '../utils/simulator-layout';

// ── Types ──────────────────────────────────────────────────────────────────

interface GasLawSimulatorProps {
  question: GasLawQuestion;
  isRunning: boolean;
  /** When true, animate the visualization to the correct answer state */
  showAnswer?: boolean;
  /** The correct answer value */
  correctAnswer?: number;
}

// ── Icelandic labels ───────────────────────────────────────────────────────

const LABELS: Record<Variable, string> = {
  P: 'Þrýstingur',
  V: 'Rúmmál',
  T: 'Hitastig',
  n: 'Mólfjöldi',
};

// ── Helpers ────────────────────────────────────────────────────────────────

/** Max ranges for scaling the visual elements */
const V_MAX = 100; // L — clamped for visual scaling

/** Map volume to container width (200..400 px) */
function volumeToWidth(v: number): number {
  const clamped = Math.min(Math.max(v, 0.1), V_MAX);
  return 200 + (clamped / V_MAX) * 200;
}

/** Map moles to particle count (10..80) */
function molesToParticles(n: number): number {
  return Math.min(Math.max(Math.floor(n * 30), 10), 80);
}

/**
 * What the simulator may say about one variable.
 *
 * - `known`: the question gives it (or, once answered, it is the answer): drawn and printed.
 * - `sought`: the question asks for it: printed `?`, drawn at a neutral value.
 * - `unstated`: the question never gives it (a quantity held constant in the two-state
 *   laws): printed `—`, drawn at a neutral value.
 *
 * The unknown used to be drawn and printed from the answer key before the student had
 * answered, and unstated variables were invented as P = 0, n = 0 and T = 300 K.
 *
 * A known value carries its `text`: the given as the question states it, or the answer as
 * the worked solution prints it. Every number here used to be printed to a fixed count of
 * decimals (`T = 310,00 K`, and `P = 3,70 atm` for an answer of 3,7), which claimed
 * figures the data does not have (Siggi, 2026-12-24).
 */
type Readout =
  { kind: 'known'; value: number; text: string } | { kind: 'sought' } | { kind: 'unstated' };

const VARIABLES: Variable[] = ['P', 'V', 'T', 'n'];

/** Drawn for a variable with no value to show: mid-scale, so the picture suggests nothing. */
const NEUTRAL: Record<Variable, number> = { P: 0, V: 50, T: 300, n: 1 };

function getReadouts(
  question: GasLawQuestion,
  showAnswer: boolean,
  correctAnswer: number
): Record<Variable, Readout> {
  const readouts = {} as Record<Variable, Readout>;
  for (const variable of VARIABLES) {
    const given = question.given[variable];
    if (variable === question.find) {
      // Only an ideal-gas question describes a single state. In the two-state laws the
      // answer belongs to the second state while the givens describe the first, so the
      // picture never mixes them.
      readouts[variable] =
        showAnswer && question.gasLaw === 'ideal'
          ? {
              kind: 'known',
              value: correctAnswer,
              text:
                correctAnswer === question.answer
                  ? answerText(question)
                  : formatDecimal(correctAnswer),
            }
          : { kind: 'sought' };
    } else {
      readouts[variable] = given
        ? { kind: 'known', value: given.value, text: givenLabel(given) }
        : { kind: 'unstated' };
    }
  }
  return readouts;
}

/** The value to draw a variable at. */
function drawn(readouts: Record<Variable, Readout>, variable: Variable): number {
  const readout = readouts[variable];
  return readout.kind === 'known' ? readout.value : NEUTRAL[variable];
}

/** The text to print for a variable: its value, `?` if sought, `—` if unstated. */
function shown(readout: Readout): string {
  if (readout.kind === 'known') return readout.text;
  return readout.kind === 'sought' ? '?' : '—';
}

// ── Pressure Gauge (SVG) ───────────────────────────────────────────────────

function PressureGauge({
  readout,
  animateTransition,
  scale,
}: {
  readout: Readout;
  animateTransition: boolean;
  /** Drawing scale; above 1 the scale labels are also set larger so they stay readable. */
  scale: number;
}) {
  // No needle unless the pressure is known: a needle parked anywhere reads as a value.
  const pressure = readout.kind === 'known' ? readout.value : null;
  const angle = pressure === null ? 0 : pressureToAngle(pressure);
  const transitionStyle = animateTransition
    ? 'transform 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)'
    : 'none';
  const labelFontSize = scale > 1 ? 8.5 : 6;

  // Tick marks at 0, 2, 4, 6, 8, 10 atm
  const ticks = [0, 2, 4, 6, 8, 10];

  return (
    <div className="flex flex-col items-center shrink-0">
      <span className="text-xs text-warm-700 font-semibold mb-1">{LABELS.P}</span>
      <svg
        width={GAUGE_WIDTH * scale}
        height={GAUGE_HEIGHT * scale}
        viewBox={`0 0 ${GAUGE_WIDTH} ${GAUGE_HEIGHT}`}
        aria-label="Þrýstingsmælir"
      >
        {/* The casing, the face it holds, and the coloured band: green, yellow, red */}
        <path d="M 2 65 V 55 A 48 48 0 0 1 98 55 V 65 Z" fill={metal('#8c9ca7', 'across')} />
        <path d="M 6 61 V 55 A 44 44 0 0 1 94 55 V 61 Z" fill="#fcfdfd" />
        <defs>
          <linearGradient id="gaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#22c55e" />
            <stop offset="50%" stopColor="#eab308" />
            <stop offset="100%" stopColor="#ef4444" />
          </linearGradient>
        </defs>
        <path
          d="M 10 55 A 40 40 0 0 1 90 55"
          fill="none"
          stroke="url(#gaugeGrad)"
          strokeWidth="4"
        />

        {/* Tick marks and labels, on the needle's own sweep (0 atm left, P_MAX right) */}
        {ticks.map((val) => {
          const inner = gaugePoint(val, GAUGE_RADIUS - 6);
          const outer = gaugePoint(val, GAUGE_RADIUS);
          const label = gaugePoint(val, GAUGE_LABEL_RADIUS);
          return (
            <g key={val}>
              <line
                x1={inner.x}
                y1={inner.y}
                x2={outer.x}
                y2={outer.y}
                stroke="#5b6b76"
                strokeWidth="1"
              />
              <text
                x={label.x}
                y={label.y}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="#475569"
                fontSize={labelFontSize}
              >
                {val}
              </text>
            </g>
          );
        })}

        {/* Needle */}
        {pressure !== null && (
          <g
            data-needle
            style={{
              transform: `rotate(${angle}deg)`,
              transformOrigin: `${GAUGE_CX}px ${GAUGE_CY}px`,
              transition: transitionStyle,
            }}
          >
            <line
              x1={GAUGE_CX}
              y1={GAUGE_CY}
              x2={GAUGE_CX}
              y2={20}
              stroke="#f36b22"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Center dot */}
        <circle cx={GAUGE_CX} cy={GAUGE_CY} r={4} fill={ball('#334155')} />
      </svg>
      <span className="text-xs text-warm-700 font-mono mt-0.5">
        {readout.kind === 'unstated' ? '—' : `${shown(readout)} atm`}
      </span>
    </div>
  );
}

// ── Equation Display ───────────────────────────────────────────────────────

function EquationDisplay({
  readouts,
  findVar,
  showAnswer,
  units,
  celsius,
}: {
  readouts: Record<Variable, Readout>;
  findVar: Variable;
  showAnswer: boolean;
  units: Record<Variable, string>;
  /** The temperature as the question states it, when that is in °C and not yet converted. */
  celsius?: number;
}) {
  const highlightClass = 'text-orange-700 font-bold';
  const normalClass = 'text-warm-700';
  const answerClass = showAnswer ? 'text-green-700 font-bold' : 'text-warm-600 font-bold';

  function varSpan(label: string, unit: string, variable: Variable) {
    const isTarget = variable === findVar;
    return (
      <span className={isTarget ? answerClass : normalClass}>
        <span className={isTarget ? highlightClass : 'font-semibold'}>{label}</span>
        {' = '}
        {shown(readouts[variable])}{' '}
        <span className="text-[10px] pointer-coarse:text-xs">{unit}</span>
      </span>
    );
  }

  return (
    <div className="bg-warm-100 rounded-lg px-3 py-2 text-xs font-mono">
      <div className="text-warm-700 font-bold text-center mb-1">PV = nRT</div>
      <div className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
        {varSpan('P', units.P, 'P')}
        {varSpan('V', units.V, 'V')}
        {varSpan('n', units.n, 'n')}
        {celsius === undefined ? (
          varSpan('T', units.T, 'T')
        ) : (
          <span className={normalClass}>
            <span className="font-semibold">t</span>
            {' = '}
            {celsiusLabel(celsius)} <span className="text-[10px] pointer-coarse:text-xs">°C</span>
          </span>
        )}
      </div>
      <div className="text-center text-warm-600 mt-1 text-[10px] pointer-coarse:text-xs">
        R = {formatDecimal(R)} L·atm/(mól·K)
      </div>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────

export function GasLawSimulator({
  question,
  isRunning,
  showAnswer = false,
  correctAnswer,
}: GasLawSimulatorProps) {
  // Only what the question gives is drawn and printed; the unknown stays unknown until it
  // has been answered correctly.
  const readouts = useMemo(
    () => getReadouts(question, showAnswer, correctAnswer ?? question.answer),
    [question, showAnswer, correctAnswer]
  );

  // Container dimensions keyed to volume
  const units = useMemo(
    () => ({
      P: unitFor(question, 'P'),
      V: unitFor(question, 'V'),
      T: unitFor(question, 'T'),
      n: unitFor(question, 'n'),
    }),
    [question]
  );
  const volume = drawn(readouts, 'V');
  const containerWidth = useMemo(() => volumeToWidth(volume), [volume]);

  // The row is measured so the container never grows past the space it has: on a phone it
  // is capped to the row and the gauge moves underneath; on desktop nothing changes until
  // the volume asks for more width than the column holds (it used to overflow there).
  const rowRef = useRef<HTMLDivElement>(null);
  const rowWidth = useContainerWidth(rowRef);
  const layout = simulatorLayout(rowWidth, containerWidth);
  // The physics runs in the box's content area (inside its 2px border), 1:1 with the canvas.
  const worldWidth = Math.max(layout.width - 4, 1);
  const worldHeight = layout.height - 4;

  // Particle count keyed to moles
  const moles = drawn(readouts, 'n');
  const numParticles = useMemo(() => molesToParticles(moles), [moles]);

  // Temperature for particle speed
  const temperature = drawn(readouts, 'T');
  // A temperature the question states in °C is printed as stated until the question is
  // answered: converting it to kelvin is part of the student's work (Siggi, 2026-12-24).
  const statedCelsius =
    !showAnswer && readouts.T.kind === 'known' ? question.given.T?.celsius : undefined;

  // Transition duration for animated changes
  const animateTransition = showAnswer;

  return (
    <div className="rounded-lg border border-warm-200 bg-white p-3 sm:p-4">
      {/* Simulator layout: container + gauge side by side, gauge underneath on a narrow row */}
      <div
        ref={rowRef}
        className={`flex items-center gap-3 justify-center ${layout.stacked ? 'flex-col' : ''}`}
      >
        {/* Gas container with resizable width */}
        <div
          className="relative rounded border-2 border-[#7d95a3] overflow-hidden shrink-0"
          style={{
            width: layout.width,
            height: layout.height,
            transition: animateTransition ? 'width 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)' : 'none',
          }}
        >
          <ParticleSimulation
            container={{
              width: worldWidth,
              height: worldHeight,
              backgroundColor: '#f4f8fa',
            }}
            particleTypes={[PARTICLE_TYPES.reactantA]}
            particles={[{ typeId: 'A', count: numParticles }]}
            physics={PHYSICS_PRESETS.idealGas}
            temperature={temperature}
            running={isRunning}
            ariaLabel="Hermun á gasögnum sem sýnir hegðun lofttegunda"
          />

          {/* Volume label overlay */}
          {readouts.V.kind !== 'unstated' && (
            <div className="absolute bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap bg-white/85 px-2 py-0.5 rounded text-[10px] pointer-coarse:text-xs text-warm-700 font-mono pointer-events-none">
              V = {shown(readouts.V)} {units.V}
            </div>
          )}

          {/* Temperature label overlay */}
          {readouts.T.kind !== 'unstated' && (
            <div className="absolute top-1 right-1 bg-white/85 px-1.5 py-0.5 rounded text-[10px] pointer-coarse:text-xs text-warm-700 font-mono pointer-events-none">
              {statedCelsius === undefined
                ? `T = ${shown(readouts.T)} K`
                : `t = ${celsiusLabel(statedCelsius)} °C`}
            </div>
          )}

          {/* Particle count overlay */}
          {readouts.n.kind !== 'unstated' && (
            <div className="absolute top-1 left-1 bg-white/85 px-1.5 py-0.5 rounded text-[10px] pointer-coarse:text-xs text-warm-700 font-mono pointer-events-none">
              {readouts.n.kind === 'known' ? numParticles : '?'} agnir
            </div>
          )}
        </div>

        {/* Pressure gauge */}
        <PressureGauge
          readout={readouts.P}
          animateTransition={animateTransition}
          scale={layout.gaugeScale}
        />
      </div>

      {/* Equation display */}
      <div className="mt-3">
        <EquationDisplay
          readouts={readouts}
          findVar={question.find}
          showAnswer={showAnswer}
          units={units}
          celsius={statedCelsius}
        />
      </div>

      {/* Legend */}
      <p className="text-xs text-warm-600 mt-2 text-center">
        Breidd íláts = rúmmál (V) · Hraði agna = hitastig (T) · Fjöldi agna = mólfjöldi (n) · Mælir
        = þrýstingur (P)
      </p>
    </div>
  );
}
