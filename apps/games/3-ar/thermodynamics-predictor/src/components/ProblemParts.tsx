import { useMemo, type ReactNode } from 'react';

import { InfoBox, InteractiveGraph, PhoneDisclosure } from '@shared/components';
import type {
  DataPoint,
  DataSeries,
  MarkerConfig,
  RegionConfig,
  VerticalLineConfig,
} from '@shared/components';
import { printDecimal } from '@shared/utils';

import type { Problem, Spontaneity } from '../types';
import { formatRounded } from '../utils/format';
import { reasonText } from '../utils/reaction-entropy';
import {
  calculateDeltaG,
  crossoverTemperature,
  deltaGAxisHalfRange,
  getSpontaneity,
} from '../utils/thermo-calculations';
import { EntropyVisualization } from './EntropyVisualization';
import { FAVOUR, OPPOSE } from './TugOfWar';

/**
 * What a problem's screen is built from, for a level and for Keppnishamur alike.
 *
 * Nothing here is a verdict, so nothing here is green or red
 * (`docs/game-ux-standard.md`). Where a picture shows which way a term pushes it uses the
 * game's own pair: teal for what favours a spontaneous reaction, amber for what opposes it.
 */

/** The umbreytingarhitastig, on the graph and beside it. */
const CROSS = '#7c3aed';

/** The slider's range, which is also the graph's temperature axis. */
export const T_RANGE = { min: 200, max: 1200 } as const;

const SCENARIOS = [1, 2, 3, 4] as const;

const SCENARIO_SIGNS: Record<Problem['scenario'], string> = {
  1: 'ΔH° < 0, ΔS° > 0',
  2: 'ΔH° > 0, ΔS° < 0',
  3: 'ΔH° < 0, ΔS° < 0',
  4: 'ΔH° > 0, ΔS° > 0',
};

/** What each pattern of signs means, in the reference card and as the solution closes on it. */
const SCENARIO_TEXT: Record<Problem['scenario'], string> = {
  1: 'Sjálfgengt við öll hitastig',
  2: 'Ekki sjálfgengt við neitt hitastig',
  3: 'Sjálfgengt við lágt hitastig, ekki við hátt',
  4: 'Sjálfgengt við hátt hitastig, ekki við lágt',
};

/** The three verdicts as a sentence names them. */
export const VERDICT_WORD: Record<Spontaneity, string> = {
  spontaneous: 'sjálfgengt',
  equilibrium: 'jafnvægi',
  'non-spontaneous': 'ekki sjálfgengt',
};

/** A given as the cards print it: a plus on what is positive. */
export const signed = (value: number) => `${value > 0 ? '+' : ''}${printDecimal(value)}`;

/** The umbreytingarhitastig where the slider can reach it, else null. */
export function crossoverInRange(problem: Problem): number | null {
  const cross = crossoverTemperature(problem.deltaH, problem.deltaS);
  return cross !== null && cross >= T_RANGE.min && cross <= T_RANGE.max ? cross : null;
}

/**
 * Nothing here is graded, so it is offered as something to think about (mobile-pass
 * decision 111 (b)).
 */
export function ThinkAbout({ problem, className = '' }: { problem: Problem; className?: string }) {
  if (!problem.advancedTask) return null;
  return (
    <InfoBox heading="Til umhugsunar (ekki metið)" className={className}>
      <p>{problem.advancedTask}</p>
      {problem.inGibbsK && (
        <p className="mt-1">
          Þú getur reiknað þetta í hlutanum <strong>ΔG° og K</strong> í valmyndinni.
        </p>
      )}
    </InfoBox>
  );
}

/**
 * The reaction and its two numbers, and under a line whatever else the question is asked
 * with: the temperature. One card, so a phone shows the whole question and the answer under it.
 */
export function ProblemCard({ problem, children }: { problem: Problem; children?: ReactNode }) {
  return (
    <div
      className="rounded-xl border-2 border-warm-200 bg-white p-4 phone:p-3"
      id="problem-display"
    >
      <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 phone:mb-1.5">
        <span
          className={`inline-block rounded-full px-3 py-0.5 text-sm text-white scenario-${problem.scenario}`}
        >
          Tilvik {problem.scenario}: {SCENARIO_SIGNS[problem.scenario]}
        </span>
      </div>

      <h2 className="mb-1 text-xl font-bold text-warm-900 phone:text-base">{problem.name}</h2>
      <div className="mb-3 rounded bg-warm-50 p-2 font-mono text-lg phone:mb-2 phone:text-base">
        {problem.reaction}
      </div>

      {/* Two-up at every width: each value wraps at the space before its unit. */}
      <div data-thermo-given className="grid grid-cols-2 gap-3 phone:gap-2">
        <div className="min-w-0 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 phone:px-2.5 phone:py-1.5">
          <div className="text-sm text-warm-600 phone:text-xs">Vermibreyting (ΔH°)</div>
          <div className="text-xl font-bold text-warm-900 phone:text-base">
            {signed(problem.deltaH)} kJ/mól
          </div>
          <div className="mt-0.5 text-xs text-warm-700">
            {problem.deltaH < 0 ? (
              <>
                <span className="text-red-700">▼</span> Útvermið
              </>
            ) : (
              <>
                <span className="text-blue-700">▲</span> Innvermið
              </>
            )}
          </div>
        </div>
        <div className="min-w-0 rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 phone:px-2.5 phone:py-1.5">
          <div className="text-sm text-warm-600 phone:text-xs">Óreiðubreyting (ΔS°)</div>
          <div className="text-xl font-bold text-warm-900 phone:text-base">
            {signed(problem.deltaS)} J/(mól·K)
          </div>
          <div className="mt-0.5 text-xs text-warm-700">
            {problem.deltaS > 0 ? '↑ Óreiða eykst' : '↓ Óreiða minnkar'}
          </div>
        </div>
      </div>

      {children && (
        <div className="mt-3 border-t border-warm-200 pt-3 phone:mt-2 phone:pt-2">{children}</div>
      )}
    </div>
  );
}

/**
 * The temperature the question is asked at, inside the problem's card. `note` says why the
 * slider does not move, in words that stand from the start of a problem: a line that came and
 * went with a try would change the problem's own text under the student.
 */
export function TemperatureControl({
  temperature,
  onChange,
  disabled,
  note,
}: {
  temperature: number;
  /** Absent where the temperature is given and never the student's to set: no slider. */
  onChange?: (kelvin: number) => void;
  disabled?: boolean;
  note?: string;
}) {
  const heading = (
    <div className="flex items-baseline justify-between gap-3">
      <h3 className="font-bold text-warm-900">🌡️ Hitastig</h3>
      <span className="whitespace-nowrap text-xl font-bold text-kvenno-orange-700 phone:text-lg">
        {temperature} K ({printDecimal(temperature - 273)} °C)
      </span>
    </div>
  );
  if (!onChange) return heading;
  return (
    <div>
      {heading}
      {/* The ends of the range stand beside the slider, not under it: a row less on a phone. */}
      <div className="flex items-center gap-2 text-sm text-warm-600 phone:text-xs">
        <span className="whitespace-nowrap">{T_RANGE.min} K</span>
        <input
          type="range"
          min={T_RANGE.min}
          max={T_RANGE.max}
          value={temperature}
          onChange={(e) => onChange(parseInt(e.target.value, 10))}
          disabled={disabled}
          aria-describedby="thermo-temp-note"
          className="min-w-0 flex-1 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Hitastig í kelvinum"
          aria-valuetext={`${temperature} kelvin (${printDecimal(temperature - 273)} gráður á Celsíus)`}
        />
        <span className="whitespace-nowrap">{T_RANGE.max} K</span>
      </div>
      <p id="thermo-temp-note" className="text-xs text-warm-600">
        {note}
      </p>
    </div>
  );
}

/**
 * The umbreytingarhitastig and which side of it the reaction is spontaneous on. It stands
 * before the answer: comparing it with the temperature is the reasoning asked for (mobile-pass
 * decision 109 (c)).
 */
export function CrossoverNote({
  problem,
  compact = false,
  className = '',
}: {
  problem: Problem;
  /** Beside the answer on a laptop: one tight block, so graph, answer and button share a screen. */
  compact?: boolean;
  className?: string;
}) {
  const cross = crossoverInRange(problem);
  if (cross === null) return null;
  const turns = problem.scenario === 3 || problem.scenario === 4;
  return (
    <div
      className={`rounded border-l-4 text-sm ${compact ? 'px-2 py-1' : 'p-3 phone:p-2'} ${
        turns ? 'border-violet-500 bg-violet-50' : 'border-warm-300 bg-warm-50'
      } ${className}`}
    >
      <strong className="text-violet-800">🎯 Umbreytingarhitastig:</strong>{' '}
      <span className="whitespace-nowrap font-mono font-bold">{formatRounded(cross, 0)} K</span>{' '}
      <span className="whitespace-nowrap text-warm-600">({formatRounded(cross - 273, 0)} °C)</span>
      {turns && (
        <span className={`text-xs text-violet-800 ${compact ? 'ml-2' : 'mt-1 block'}`}>
          Hvarfið er sjálfgengt <strong>{problem.scenario === 3 ? 'undir' : 'yfir'}</strong> þessu
          hitastigi
        </span>
      )}
    </div>
  );
}

/** Where the temperature sits against the umbreytingarhitastig, once the answer is out. */
export function CrossoverPlace({
  problem,
  temperature,
}: {
  problem: Problem;
  temperature: number;
}) {
  const cross = crossoverInRange(problem);
  if (cross === null) return null;
  const side = temperature < cross ? 'undir' : temperature > cross ? 'yfir' : 'við';
  return (
    <p className="text-sm text-warm-800">
      {temperature} K er <strong>{side}</strong>{' '}
      {side === 'við' ? 'umbreytingarhitastigið (jafnvægi)' : 'umbreytingarhitastiginu'}
    </p>
  );
}

function Swatch({ color, round = false }: { color: string; round?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`mr-1.5 inline-block align-middle ${round ? 'h-3 w-3 rounded-full' : 'h-1.5 w-4 rounded'}`}
      style={{ background: color }}
    />
  );
}

/**
 * ΔG° against temperature. The line and the umbreytingarhitastig stand from the start:
 * reading the sign off the line is part of what is taught. The point at the temperature in
 * use carries the ΔG° asked for, so it waits for the answer (decision 109 (c)).
 */
export function GraphCard({
  problem,
  temperature,
  showPoint,
  compact,
  children,
}: {
  problem: Problem;
  temperature: number;
  showPoint: boolean;
  /**
   * Beside the answer on a laptop: a lower graph, its heading left to its label and the key
   * in two rows, each entry as wide as its words, so graph, answer and button share a 1366 by
   * 768 screen.
   */
  compact: boolean;
  children?: ReactNode;
}) {
  const graph = useMemo(() => {
    const slope = problem.deltaS / 1000;
    const yHalf = deltaGAxisHalfRange(problem.deltaH, problem.deltaS, T_RANGE.min, T_RANGE.max);

    const points: DataPoint[] = [];
    for (let t = T_RANGE.min; t <= T_RANGE.max; t += 10) {
      points.push({ x: t, y: problem.deltaH - t * slope });
    }
    const series: DataSeries[] = [
      { id: 'deltaG', data: points, color: '#f36b22', lineWidth: 3, label: 'ΔG°' },
    ];
    // A half's name stands at its middle, at the side where the line is furthest from it.
    const labelSide = (middle: number) => {
      const clear = (from: number, to: number) => {
        const [a, b] = [from, to].map((t) => problem.deltaH - t * slope - middle);
        return a * b < 0 ? 0 : Math.min(Math.abs(a), Math.abs(b));
      };
      return clear(T_RANGE.min, 450) >= clear(950, T_RANGE.max) ? 'left' : 'right';
    };
    const regions: RegionConfig[] = [
      {
        yMin: -yHalf,
        yMax: 0,
        color: 'rgba(15, 118, 110, 0.1)',
        label: 'Sjálfgengt',
        labelPosition: labelSide(-yHalf / 2),
      },
      {
        yMin: 0,
        yMax: yHalf,
        color: 'rgba(180, 83, 9, 0.1)',
        label: 'Ekki sjálfgengt',
        labelPosition: labelSide(yHalf / 2),
      },
    ];

    const here = calculateDeltaG(problem.deltaH, problem.deltaS, temperature);
    const markers: MarkerConfig[] = showPoint
      ? [
          {
            x: temperature,
            y: here,
            color: here < 0 ? FAVOUR : OPPOSE,
            radius: 6,
            label: `${formatRounded(here, 0)} kJ/mól`,
          },
        ]
      : [];

    const verticalLines: VerticalLineConfig[] = [];
    const cross = crossoverInRange(problem);
    if (cross !== null) {
      verticalLines.push({
        x: cross,
        color: CROSS,
        lineDash: [5, 5],
        label: `T = ${formatRounded(cross, 0)} K`,
        labelPosition: 'bottom',
      });
      // The line it stands on is labelled `ΔG° = 0`, and the key names the point.
      markers.push({ x: cross, y: 0, color: CROSS, radius: 8 });
    }
    return { series, regions, markers, verticalLines, yHalf, cross: cross !== null };
  }, [problem, temperature, showPoint]);

  return (
    <div className="rounded-xl border-2 border-warm-200 bg-white p-3">
      <h3 className={compact ? 'sr-only' : 'mb-2 font-bold text-warm-900 phone:mb-1'}>
        📊 ΔG° eftir hitastigi
      </h3>
      <InteractiveGraph
        width={500}
        height={compact ? 200 : 300}
        series={graph.series}
        xAxis={{ min: T_RANGE.min, max: T_RANGE.max, label: 'T (K)', tickInterval: 200 }}
        yAxis={{
          min: -graph.yHalf,
          max: graph.yHalf,
          label: 'ΔG° (kJ/mól)',
          // Zero is where the verdict turns, so it is always one of the five marks.
          tickInterval: graph.yHalf / 2,
          tickFormat: (value) => printDecimal(value),
        }}
        regions={graph.regions}
        markers={graph.markers}
        verticalLines={graph.verticalLines}
        horizontalLines={[{ y: 0, color: '#374151', lineWidth: 2, label: 'ΔG° = 0' }]}
        ariaLabel="Graf: ΔG° eftir hitastigi"
      />
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-warm-700">
        <div>
          <Swatch color="#f36b22" />
          ΔG° við hvert hitastig
        </div>
        <div>
          <Swatch color={FAVOUR} />
          Sjálfgengt: ΔG° &lt; 0
        </div>
        {graph.cross && (
          <div>
            <Swatch color={CROSS} round />
            Umbreytingarhitastig: ΔG° = 0
          </div>
        )}
        <div>
          <Swatch color={OPPOSE} />
          Ekki sjálfgengt: ΔG° &gt; 0
        </div>
        {/* The axis starts at 200 K, so the line does not meet it at ΔH°. */}
        <p>Halli línunnar er −ΔS°. Framlengd að 0 K sker hún y-ásinn í ΔH°.</p>
      </div>
      {children}
    </div>
  );
}

/**
 * The worked solution, at the temperature the answer was given for. It stays at that
 * temperature when the slider moves afterwards: it explains the answer that was asked for.
 */
export function Solution({ problem, temperature }: { problem: Problem; temperature: number }) {
  const deltaG = calculateDeltaG(problem.deltaH, problem.deltaS, temperature);
  const verdict = getSpontaneity(deltaG, problem.deltaH);
  const cross = crossoverInRange(problem);
  const turns = problem.scenario === 3 || problem.scenario === 4;
  const sKJ = printDecimal(problem.deltaS / 1000);
  return (
    <div className="rounded-xl border-2 border-warm-200 bg-white p-4 sm:p-6 phone:p-3">
      <h3 className="mb-3 text-lg font-bold text-warm-900 phone:mb-2">
        📝 Útreikningur við {temperature} K
      </h3>
      <div className="space-y-3 text-sm">
        <div>
          <strong>Skref 1:</strong> Breyta ΔS° í kJ/(mól·K)
          <br />
          ΔS° = {printDecimal(problem.deltaS)} J/(mól·K) × (1 kJ / 1000 J) = {sKJ} kJ/(mól·K)
        </div>
        <div>
          <strong>Skref 2:</strong> Setja inn í jöfnuna
          <br />
          ΔG° = ΔH° − TΔS°
          <br />
          ΔG° = ({printDecimal(problem.deltaH)}) − ({temperature})({sKJ})
          <br />
          {/* TΔS in brackets, as on the line above: bare, a negative TΔS printed two
              minus signs in a row. */}
          ΔG° = ({printDecimal(problem.deltaH)}) − (
          {formatRounded((temperature * problem.deltaS) / 1000, 1)})
          <br />
          <strong>ΔG° = {formatRounded(deltaG, 1)} kJ/mól</strong>
        </div>
        <div>
          <strong>Skref 3:</strong> Lesa úr formerkinu
          <br />
          {/* The grader's own verdict, so the two cannot disagree at the edge of the band. */}
          {verdict === 'spontaneous' && 'ΔG° < 0: hvarfið er sjálfgengt'}
          {verdict === 'equilibrium' && 'ΔG° ≈ 0: jafnvægi'}
          {verdict === 'non-spontaneous' && 'ΔG° > 0: hvarfið er ekki sjálfgengt'}
        </div>
        {turns && cross !== null && (
          <div className="rounded border-l-4 border-violet-500 bg-violet-50 p-3">
            <strong>Skref 4:</strong> Reikna umbreytingarhitastig
            <br />
            <div className="mt-1 font-mono">
              Þegar ΔG° = 0 er ΔH° = TΔS°
              <br />
              T = ΔH° / ΔS°
              <br />T = ({printDecimal(problem.deltaH)}) ÷ ({sKJ})
              <br />
              <strong>
                T = {formatRounded(cross, 0)} K ({formatRounded(cross - 273, 0)} °C)
              </strong>
            </div>
            <div className="mt-2 text-sm">
              Undir {formatRounded(cross, 0)} K er hvarfið{' '}
              {problem.scenario === 3 ? 'sjálfgengt' : 'ekki sjálfgengt'}, en yfir því er það{' '}
              {problem.scenario === 3 ? 'ekki sjálfgengt' : 'sjálfgengt'}.
            </div>
          </div>
        )}
        <InfoBox heading={`Tilvik ${problem.scenario}: ${SCENARIO_SIGNS[problem.scenario]}`}>
          {SCENARIO_TEXT[problem.scenario]}.
          {turns && cross === null && (
            <>
              {' '}
              Hér er umbreytingarhitastigið utan við {T_RANGE.min} til {T_RANGE.max} K.
            </>
          )}
        </InfoBox>
      </div>
    </div>
  );
}

/** Why ΔS° has its sign in this reaction, the four patterns of signs, and the two formulas. */
export function Reference({ problem }: { problem: Problem }) {
  const rising = problem.deltaS > 0;
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 phone:gap-3">
      <div className="rounded-xl border-2 border-warm-200 bg-white p-4 phone:p-3">
        <h3 className="mb-3 font-bold text-warm-900 phone:mb-2">
          🎲 Óreiða {rising ? 'eykst (ΔS° > 0)' : 'minnkar (ΔS° < 0)'}
        </h3>
        <EntropyVisualization reaction={problem.reaction} />
        <p className="mt-3 text-sm text-warm-800">{reasonText(problem)}</p>
      </div>

      <div className="rounded-xl border-2 border-warm-200 bg-white p-4 phone:p-3">
        <h3 className="mb-3 font-bold text-warm-900 phone:mb-2">🎯 Tilvikin fjögur</h3>
        <dl className="space-y-2 text-xs">
          {SCENARIOS.map((n) => (
            <div key={n} className={`scenario-${n} rounded p-2 text-white`}>
              <dt className="font-bold">
                Tilvik {n}: {SCENARIO_SIGNS[n]}
              </dt>
              <dd>{SCENARIO_TEXT[n]}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Reference, so closed on a phone until opened (design P9). It is the last block both
          in the page and among the controls. */}
      <PhoneDisclosure
        summary="📐 Formúlur"
        className="rounded-xl border-2 border-warm-200 bg-warm-50 p-4 phone:p-2"
        buttonClassName="border-transparent"
      >
        <h3 className="mb-3 font-bold text-warm-900 phone:sr-only">📐 Formúlur</h3>
        <div className="space-y-2 font-mono text-sm">
          <div className="rounded bg-white p-2">ΔG° = ΔH° − TΔS°</div>
          <div className="rounded bg-white p-2">
            <span className="font-sans">Umbreytingarhitastig:</span>{' '}
            <span className="whitespace-nowrap">T = ΔH° / ΔS°</span>
          </div>
        </div>
        <div className="mt-3 space-y-1 text-xs text-warm-700">
          <p>T er í kelvinum (K = °C + 273) og ΔS° í kJ/(mól·K).</p>
          <p>
            ΔG° &lt; 0: sjálfgengt
            <br />
            ΔG° ≈ 0: jafnvægi
            <br />
            ΔG° &gt; 0: ekki sjálfgengt
          </p>
          <p>
            Veldu jafnvægi ef ΔG° er innan við 1 kJ/mól frá núlli og um leið innan við 0,5 % af ΔH°.
          </p>
          <p>Tölurnar í kJ/mól eiga við jöfnuna eins og hún er skrifuð.</p>
        </div>
      </PhoneDisclosure>
    </div>
  );
}
