/**
 * Boiling point against the period of the central atom, for the hydrides of one or two groups:
 * Kanna's graph. The points are the book's (`data/hydrides.ts`). A group's lightest hydride can
 * be left out, with the group's trend carried on by a dashed line to a question mark, and then
 * put in beside it, which is the whole argument for hydrogen bonds.
 */

import { type Group, type Period, TREND, boils, celsius, group } from '../data/hydrides';

interface Props {
  groups: readonly Group[];
  /**
   * The lightest hydride of each group shown: `point` draws it, `trend` leaves it out and draws
   * where the trend puts it, `both` draws the two. Group 14 has no trend to break and is always
   * drawn whole.
   */
  lightest: 'point' | 'trend' | 'both';
  /** What the graph shows, read by a screen reader in place of the drawing. */
  said: string;
}

const INK = '#44403c';
const AXIS = '#d6d3d1';
const MUTED = '#78716c';
const COLOUR: Record<Group, string> = { 14: INK, 15: '#0f766e', 16: '#1d4ed8', 17: '#7e22ce' };

const W = 320;
const H = 168;
const LEFT = 42;
const RIGHT = 308;
const TOP = 14;
const BOTTOM = 130;
const PERIODS: Period[] = [2, 3, 4, 5];

const x = (period: Period) => LEFT + 24 + (period - 2) * ((RIGHT - LEFT - 48) / 3);

function Marker({ g, cx, cy, hollow }: { g: Group; cx: number; cy: number; hollow?: boolean }) {
  const paint = hollow
    ? { fill: '#ffffff', stroke: COLOUR[g], strokeWidth: 2, strokeDasharray: '3 2' }
    : { fill: COLOUR[g], stroke: '#ffffff', strokeWidth: 1 };
  const r = hollow ? 7 : 5;
  if (g === 15) return <rect x={cx - r} y={cy - r} width={2 * r} height={2 * r} {...paint} />;
  if (g === 16)
    return (
      <polygon
        points={`${cx},${cy - r - 1} ${cx + r + 1},${cy} ${cx},${cy + r + 1} ${cx - r - 1},${cy}`}
        {...paint}
      />
    );
  if (g === 17)
    return (
      <polygon
        points={`${cx},${cy - r - 1} ${cx + r + 1},${cy + r} ${cx - r - 1},${cy + r}`}
        {...paint}
      />
    );
  return <circle cx={cx} cy={cy} r={r} {...paint} />;
}

export function HydrideGraph({ groups, lightest, said }: Props) {
  const series = groups.map((g) => {
    const all = group(g);
    const breaks = g !== 14;
    const showPoint = !breaks || lightest !== 'trend';
    const showTrend = breaks && lightest !== 'point';
    return {
      g,
      // The heavier three always; the lightest joins their line only where it follows it.
      line: breaks ? all.slice(1) : all,
      real: breaks && showPoint ? all[0] : null,
      trend: showTrend ? TREND[g as Exclude<Group, 14>] : null,
      next: all[1],
      lightest: all[0].formula,
    };
  });

  const values = series.flatMap((s) => [
    ...s.line.map(boils),
    ...(s.real ? [boils(s.real)] : []),
    ...(s.trend !== null ? [s.trend] : []),
  ]);
  const lo = Math.floor((Math.min(...values) - 15) / 50) * 50;
  const hi = Math.ceil((Math.max(...values) + 15) / 50) * 50;
  const y = (value: number) => BOTTOM - ((value - lo) / (hi - lo)) * (BOTTOM - TOP);
  const ticks: number[] = [];
  for (let value = lo; value <= hi; value += 50) ticks.push(value);

  // Two groups on one graph: the first is labelled above its points, the second below, and a
  // key names them in the lower right corner, which both lines leave free. The lightest of the
  // first group is labelled below, clear of the other line. Where both lines are carried on they
  // end close together, so each open mark moves a little aside and says what it stands for.
  const two = series.length > 1;
  const labelDy = (at: number) => (at === 0 ? -10 : 17);
  const aside = (at: number) => (two ? (at === 0 ? -9 : 9) : 0);

  return (
    <figure className="mx-auto w-full max-w-sm phone-land:max-w-xs" data-hydride-graph>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={said}>
        {ticks.map((value) => (
          <g key={value}>
            <line x1={LEFT} y1={y(value)} x2={RIGHT} y2={y(value)} stroke={AXIS} strokeWidth={1} />
            <text x={LEFT - 6} y={y(value) + 4} textAnchor="end" fontSize={11} fill={MUTED}>
              {celsius(value)}
            </text>
          </g>
        ))}
        {PERIODS.map((period) => (
          <text
            key={period}
            x={x(period)}
            y={BOTTOM + 16}
            textAnchor="middle"
            fontSize={11}
            fill={MUTED}
          >
            {period}
          </text>
        ))}
        <text x={(LEFT + RIGHT) / 2} y={H - 4} textAnchor="middle" fontSize={11} fill={MUTED}>
          Lota
        </text>
        {two &&
          series.map((s, at) => (
            <g key={s.g} data-key={s.g}>
              <Marker g={s.g} cx={RIGHT - 62} cy={BOTTOM - 26 + at * 16} />
              <text x={RIGHT - 52} y={BOTTOM - 22 + at * 16} fontSize={11} fill={INK}>
                Flokkur {s.g}
              </text>
            </g>
          ))}

        {series.map((s, at) => (
          <g key={s.g} data-group={s.g}>
            <polyline
              points={s.line.map((h) => `${x(h.period)},${y(boils(h))}`).join(' ')}
              fill="none"
              stroke={COLOUR[s.g]}
              strokeWidth={2}
            />
            {s.trend !== null && (
              <line
                data-trend
                x1={x(s.next.period)}
                y1={y(boils(s.next))}
                x2={x(2) + aside(at)}
                y2={y(s.trend)}
                stroke={COLOUR[s.g]}
                strokeWidth={2}
                strokeDasharray="4 4"
              />
            )}
            {s.real && (
              <line
                x1={x(s.next.period)}
                y1={y(boils(s.next))}
                x2={x(2)}
                y2={y(boils(s.real))}
                stroke={COLOUR[s.g]}
                strokeWidth={2}
              />
            )}
            {s.trend !== null && (
              <>
                <Marker g={s.g} cx={x(2) + aside(at)} cy={y(s.trend)} hollow />
                {two ? (
                  <text
                    x={x(2) + aside(at) + (at === 0 ? -11 : 4)}
                    y={y(s.trend) + (at === 0 ? 4 : 19)}
                    textAnchor={at === 0 ? 'end' : 'start'}
                    fontSize={11}
                    fontWeight={700}
                    fill={COLOUR[s.g]}
                  >
                    {s.lightest}?
                  </text>
                ) : (
                  <text
                    x={x(2) - 13}
                    y={y(s.trend) + 4}
                    textAnchor="end"
                    fontSize={13}
                    fontWeight={700}
                    fill={COLOUR[s.g]}
                  >
                    ?
                  </text>
                )}
              </>
            )}
            {s.line.map((h) => (
              <g key={h.formula}>
                <Marker g={s.g} cx={x(h.period)} cy={y(boils(h))} />
                <text
                  x={x(h.period)}
                  y={y(boils(h)) + labelDy(at)}
                  textAnchor="middle"
                  fontSize={11}
                  fill={INK}
                >
                  {h.formula}
                </text>
              </g>
            ))}
            {s.real && (
              <g data-lightest={s.real.formula}>
                <Marker g={s.g} cx={x(2)} cy={y(boils(s.real))} />
                <text
                  x={x(2) + (two && at === 0 ? 0 : 10)}
                  y={y(boils(s.real)) + (two && at === 0 ? 17 : 4)}
                  textAnchor={two && at === 0 ? 'middle' : 'start'}
                  fontSize={11}
                  fontWeight={700}
                  fill={INK}
                >
                  {s.real.formula}
                </text>
              </g>
            )}
          </g>
        ))}
      </svg>
      <figcaption className="mt-1 text-center text-xs text-warm-600">
        Suðumark (°C), lesið af grafi bókarinnar.
      </figcaption>
    </figure>
  );
}
