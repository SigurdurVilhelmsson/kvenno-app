import { degrees } from '../data/acids';
import { ROOM, SEARCHED } from '../data/kanna';
import type { FattyAcid } from '../engine/fat';

const WIDE = 300;
const HIGH = 158;
const LEFT = 34;
const FOOT = 20;
const x = (carbons: number) => LEFT + 22 + ((carbons - 12) / 8) * (WIDE - LEFT - 40);
const TOP = 90;
const LOW = -60;
const y = (celsius: number) => 6 + ((TOP - celsius) / (TOP - LOW)) * (HIGH - FOOT - 6);

/** Melting point against carbons, a point for each acid tried, with its double bonds in it. */
export function MeltChart({
  seen,
  current,
}: {
  seen: readonly FattyAcid[];
  current: FattyAcid | null;
}) {
  const said = seen
    .map(
      ({ carbons, double, melts }) =>
        `${carbons} kolefni og ${double.length} tvítengi: ${degrees(melts!)}`
    )
    .join('. ');
  return (
    <svg
      role="img"
      aria-label={`Graf af bræðslumarki eftir fjölda kolefna. ${said ? `${said}.` : 'Enginn punktur er kominn á það.'}`}
      viewBox={`0 0 ${WIDE} ${HIGH}`}
      className="mx-auto block w-full max-w-sm"
    >
      {[-50, 0, 50].map((tick) => (
        <g key={tick}>
          <line x1={LEFT} x2={WIDE - 4} y1={y(tick)} y2={y(tick)} className="stroke-warm-200" />
          <text
            x={LEFT - 4}
            y={y(tick) + 4}
            textAnchor="end"
            fontSize={11}
            className="fill-warm-600"
          >
            {degrees(tick).replace(' °C', '°')}
          </text>
        </g>
      ))}
      <line
        x1={LEFT}
        x2={WIDE - 4}
        y1={y(ROOM)}
        y2={y(ROOM)}
        strokeDasharray="5 4"
        className="stroke-warm-500"
      />
      <text x={WIDE - 4} y={y(ROOM) - 4} textAnchor="end" fontSize={11} className="fill-warm-700">
        stofuhiti
      </text>
      <line x1={LEFT} x2={LEFT} y1={4} y2={HIGH - FOOT} className="stroke-warm-400" />
      <line x1={LEFT} x2={WIDE - 4} y1={HIGH - FOOT} y2={HIGH - FOOT} className="stroke-warm-400" />
      {[12, 14, 16, 18, 20].map((carbons) => (
        <text
          key={carbons}
          x={x(carbons)}
          y={HIGH - 6}
          textAnchor="middle"
          fontSize={11}
          className="fill-warm-600"
        >
          {carbons === 20 ? '20 C' : carbons}
        </text>
      ))}
      {SEARCHED.filter(({ id }) => seen.some((acid) => acid.id === id)).map((acid) => {
        // Two acids of 18 carbons melt a degree apart: their points stand side by side.
        const aside = acid.id === 'linol' ? -9 : acid.id === 'alfa' ? 9 : 0;
        return (
          <g key={acid.id} data-point={acid.id}>
            <circle
              cx={x(acid.carbons) + aside}
              cy={y(acid.melts!)}
              r={8.5}
              strokeWidth={2}
              className={
                acid.id === current?.id
                  ? 'fill-orange-50 stroke-kvenno-orange'
                  : 'fill-white stroke-warm-500'
              }
            />
            <text
              x={x(acid.carbons) + aside}
              y={y(acid.melts!) + 4}
              textAnchor="middle"
              fontSize={11}
              fontWeight={700}
              className="fill-warm-900"
            >
              {acid.double.length}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
