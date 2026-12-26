import { type ReactNode, useRef } from 'react';

import { useContainerWidth } from '@shared/components/ResponsiveContainer';
import { printDecimal } from '@shared/utils';

import { kjLabel } from '../utils/kj-label';

/** A step's direction has one colour in every game: útvermið red and down, innvermið blue and up. */
const DOWN = '#dc2626';
const UP = '#2563eb';
const LEVEL = '#57534e';
const RIGHT = '#15803d';

export interface PathwayStep {
  /** The equation as set on its card, for the drawing's text alternative. */
  label: string;
  deltaH: number;
  /** The number on the equation's card, which the drawing's point carries too. */
  number: number;
}

interface EnergyPathwayDiagramProps {
  /** The chosen equations with their ΔH as set, in the order of the cards. */
  steps: PathwayStep[];
  /**
   * Target ΔH to reach, drawn as the `Markmið` line, or null to leave it out. Stig 2 passes
   * null until the answer is checked: the card asks the student to find this value, and a
   * line on the drawing turned that into steering the staircase onto it (decisions item 76).
   * The scale leaves it out too, so the empty space on the drawing does not place it.
   */
  targetDeltaH: number | null;
  /** Whether the current sum matches the target */
  isCorrect: boolean;
  /** Height of the diagram in pixels */
  height?: number;
  /**
   * Beside the cards on a laptop: laid out at its box's own width and at `height`, so it is
   * as tall as asked for and its labels keep their size, with less padding and without the
   * closing reminder. The staircase then shares a screen with the target and the verdict.
   */
  dense?: boolean;
  /** Shown at the right of the title row: the running ΔH, where the layout has no box for it. */
  aside?: ReactNode;
}

/** Room for a step's ΔH beside its arrow, in the drawing's units. */
const LABEL_ROOM = 72;

/** Three to six round marks over the range: 0, −200, −400. */
export function axisTicks(min: number, max: number): number[] {
  const rough = (max - min) / 6;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((n) => n * power).find((n) => n >= rough) ?? 10 * power;
  const ticks: number[] = [];
  for (let t = Math.ceil(min / step) * step; t <= max; t += step) ticks.push(t === 0 ? 0 : t);
  return ticks;
}

/**
 * The chosen equations added one after another: each is an arrow from the running ΔH before it
 * to the running ΔH after it, so the last level is their sum whatever the order.
 *
 * Each point has its card's number, and the axis gives the running ΔH. Until 2026-12-26 the
 * whole staircase was one blue line, down steps too, beside a key that says blue is innvermið,
 * and each point had a `Σ = …` that nothing explained.
 */
export function EnergyPathwayDiagram({
  steps,
  targetDeltaH,
  isCorrect,
  height: preferredHeight = 280,
  dense = false,
  aside,
}: EnergyPathwayDiagramProps) {
  // Laid out 400 units wide, or at the box's own width where that is narrower (a phone, about
  // 270 px) instead of scaled down, which would shrink its labels to 5 px.
  const svgWrapRef = useRef<HTMLDivElement>(null);
  const containerWidth = useContainerWidth(svgWrapRef);
  const narrow = containerWidth !== null && containerWidth < 400;
  const width = narrow
    ? Math.max(220, Math.floor(containerWidth))
    : dense && containerWidth !== null
      ? Math.floor(containerWidth)
      : 400;
  const height = narrow ? Math.min(preferredHeight, 240) : preferredHeight;
  const axisX = 56;
  const startX = axisX + 26;
  const stepWidth = (width - startX - 6) / (steps.length + 1);
  // Where an arrow has no room for its ΔH beside it, the values are listed underneath.
  const labelled = stepWidth >= LABEL_ROOM;

  let running = 0;
  const points = steps.map((step) => {
    const before = running;
    running += step.deltaH;
    return { ...step, before, after: running, colour: step.deltaH < 0 ? DOWN : UP };
  });
  const values = [
    0,
    ...points.map((p) => p.after),
    ...(targetDeltaH === null ? [] : [targetDeltaH]),
  ];
  const spread = Math.max(...values) - Math.min(...values);
  const min = Math.min(...values) - (spread * 0.12 || 1);
  const max = Math.max(...values) + (spread * 0.12 || 1);
  const top = 22;
  const bottom = height - 14;
  const y = (h: number) => top + ((max - h) / (max - min)) * (bottom - top);
  const levelX = (i: number) => startX + i * stepWidth;

  const summary = [
    'Heildar-ΔH eftir hverja jöfnu.',
    ...points.map(
      (p) => `Jafna ${p.number}: ${kjLabel(p.deltaH)} kJ, samtals ${kjLabel(p.after)} kJ.`
    ),
  ].join(' ');

  return (
    <div className={`rounded-xl border border-warm-200 bg-white ${dense ? 'p-3' : 'p-3 sm:p-4'}`}>
      <div className={`flex items-center justify-between gap-3 ${dense ? 'mb-1' : 'mb-3'}`}>
        <h3 className="text-warm-800 font-bold text-sm">ΔH skref fyrir skref</h3>
        {aside}
      </div>

      <div ref={svgWrapRef}>
        <svg
          width="100%"
          viewBox={`0 0 ${width} ${height}`}
          className="overflow-visible"
          role="img"
          aria-label={summary}
        >
          {/* The axis: up is more vermi, and the marks are the running ΔH. */}
          <g stroke="#8a8178" fill="#8a8178">
            <line x1={axisX} x2={axisX} y1={bottom + 8} y2={top - 8} strokeWidth="1.5" />
            <path d={`M${axisX - 4} ${top - 8} h8 l-4 -7 z`} stroke="none" />
          </g>
          {axisTicks(min, max).map((tick) => (
            <g key={tick} data-tick>
              <line
                x1={axisX - 4}
                x2={width - 4}
                y1={y(tick)}
                y2={y(tick)}
                stroke={tick === 0 ? '#8a8178' : '#e7e2db'}
                strokeWidth="1"
                strokeDasharray={tick === 0 ? '4,4' : undefined}
              />
              <text x={axisX - 7} y={y(tick) + 4} fill="#5c534a" fontSize="11" textAnchor="end">
                {printDecimal(tick)}
              </text>
            </g>
          ))}
          <text
            x="11"
            y={(top + bottom) / 2}
            fill="#5c534a"
            fontSize="12"
            textAnchor="middle"
            transform={`rotate(-90, 11, ${(top + bottom) / 2})`}
          >
            Heildar-ΔH (kJ)
          </text>

          {/* The target's own level, once the puzzle is solved */}
          {targetDeltaH !== null && (
            <g data-target-line>
              <line
                x1={axisX}
                y1={y(targetDeltaH)}
                x2={width - 4}
                y2={y(targetDeltaH)}
                stroke="#b45309"
                strokeWidth="2"
                strokeDasharray="6,4"
              />
              <text
                x={width - 4}
                y={y(targetDeltaH) + (points.at(-1)?.colour === DOWN ? 17 : -8)}
                fill="#b45309"
                fontSize="12"
                fontWeight="bold"
                textAnchor="end"
              >
                Markmið
              </text>
            </g>
          )}

          {/* The levels, from arrow to arrow */}
          <g stroke={LEVEL} strokeWidth="2.5" strokeLinecap="round">
            <line x1={startX} x2={levelX(0) + stepWidth / 2} y1={y(0)} y2={y(0)} />
            {points.map((p, i) => (
              <line
                key={p.number}
                x1={levelX(i) + stepWidth / 2}
                x2={levelX(i + 1) + (i < points.length - 1 ? stepWidth / 2 : 0)}
                y1={y(p.after)}
                y2={y(p.after)}
              />
            ))}
          </g>

          {/* One arrow for each equation, down in red or up in blue */}
          {points.map((p, i) => {
            const x = levelX(i) + stepWidth / 2;
            const from = y(p.before);
            const to = y(p.after);
            const way = to > from ? 1 : -1;
            const length = Math.abs(to - from);
            const head = Math.min(9, length);
            // Beside a tall arrow the value stands at its middle; beside a short one it clears
            // the level the arrow ends on.
            const labelY = length >= 46 ? (from + to) / 2 + 4 : way > 0 ? to - 14 : to + 24;
            return (
              <g key={p.number} data-step={p.number} data-direction={way > 0 ? 'down' : 'up'}>
                <line
                  x1={x}
                  x2={x}
                  y1={from}
                  y2={to - way * head}
                  stroke={p.colour}
                  strokeWidth="3"
                />
                <path d={`M${x - 6} ${to - way * head} h12 l-6 ${way * head} z`} fill={p.colour} />
                {labelled && (
                  <text x={x + 9} y={labelY} fill={p.colour} fontSize="12" fontWeight="bold">
                    {kjLabel(p.deltaH)} kJ
                  </text>
                )}
              </g>
            );
          })}

          {/* Where it starts, and where each equation leaves it, numbered as its card */}
          <circle cx={startX} cy={y(0)} r="5" fill={LEVEL} />
          <text
            x={startX}
            y={y(0) + (points[0]?.colour === UP ? 20 : -11)}
            fill="#5c534a"
            fontSize="12"
            textAnchor="middle"
          >
            Byrjun
          </text>
          {points.map((p, i) => {
            const last = i === points.length - 1;
            const solved = last && isCorrect;
            return (
              <g key={p.number}>
                <circle
                  cx={levelX(i + 1)}
                  cy={y(p.after)}
                  r="10"
                  fill={solved ? RIGHT : p.colour}
                  stroke="#fff"
                  strokeWidth="2"
                />
                <text
                  x={levelX(i + 1)}
                  y={y(p.after) + 4}
                  fill="#fff"
                  fontSize="12"
                  textAnchor="middle"
                  fontWeight="bold"
                >
                  {solved ? '✓' : p.number}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* No room beside the arrows: each equation's ΔH, by its number */}
      {!labelled && (
        <ol className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {points.map((p) => (
            <li key={p.number} className="flex items-center gap-1.5 whitespace-nowrap">
              <span
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                style={{ backgroundColor: p.colour }}
              >
                {p.number}
              </span>
              <span className="font-bold" style={{ color: p.colour }}>
                {kjLabel(p.deltaH)} kJ
              </span>
            </li>
          ))}
        </ol>
      )}

      {/* Key */}
      <div
        className={`flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-warm-700 ${dense ? 'mt-1' : 'mt-3'}`}
      >
        <span className="whitespace-nowrap">
          <span style={{ color: DOWN }}>▼</span> Útvermið: ΔH er neikvætt
        </span>
        <span className="whitespace-nowrap">
          <span style={{ color: UP }}>▲</span> Innvermið: ΔH er jákvætt
        </span>
      </div>

      {steps.length > 0 && !dense && (
        <p className="mt-3 text-center text-xs text-warm-600">
          Lögmál Hess: heildar-ΔH er það sama, hver sem leiðin er.
        </p>
      )}
    </div>
  );
}

export default EnergyPathwayDiagram;
