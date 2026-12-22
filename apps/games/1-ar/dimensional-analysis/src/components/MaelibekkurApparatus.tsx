import { apparentLevel, scaleLines, written, type Eye, type Tool } from '../data/maelibekkur';

/**
 * The tools of the measuring bench, drawn from their data: a scale's lines are
 * `scaleLines(tool)`, so the picture cannot disagree with the smallest division
 * the student is asked for.
 */

// The drawing is 120 wide. The glass leaves room for the scale's numbers on its
// left and for the unit on its right: at 46 to 106 "mL" was cut to "m".
const GLASS = { left: 34, right: 94, top: 8, bottom: 196 };

/** Part of a measuring cylinder's scale, with water in it. */
export function CylinderView({
  tool,
  level,
  eye = 'sama',
  sunk = false,
  caption,
  reading,
  size = 'w-36 phone:w-28',
  earlier,
}: {
  tool: Tool;
  /** Where the lowest part of the water surface is, or `null` for an empty cylinder. */
  level: number | null;
  eye?: Eye;
  /** A piece of metal lying under the water. */
  sunk?: boolean;
  caption?: string;
  /** The reading, written under the picture where the bench gives it. */
  reading?: string;
  /** Width classes, for where three stand side by side. */
  size?: string;
  /** An earlier reading, kept under the one shown now: "Fyrir: 50,0 mL". */
  earlier?: string;
}) {
  const { from, to } = tool.window;
  const y = (value: number) =>
    GLASS.bottom - ((value - from) / (to - from)) * (GLASS.bottom - GLASS.top - 8);
  const surface = level === null ? null : y(apparentLevel(level, eye, tool.division));
  const mid = (GLASS.left + GLASS.right) / 2;
  const label = [
    `${tool.name}, kvarði frá ${written(from, tool.division)} til ${written(to, tool.division)} ${tool.unit}.`,
    caption,
    level === null ? 'Tómt.' : null,
    reading ? `Aflestur ${reading} ${tool.unit}.` : null,
    eye === 'ofan' ? 'Séð ofan frá.' : eye === 'nedan' ? 'Séð neðan frá.' : null,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <figure className={`mx-auto ${size}`} data-cylinder={tool.id} data-eye={eye}>
      {caption && (
        <figcaption className="text-center text-xs font-semibold text-warm-600">
          {caption}
        </figcaption>
      )}
      <svg viewBox="0 0 120 204" className="w-full h-auto" role="img" aria-label={label}>
        {/* water */}
        {surface === null ? null : eye === 'sama' ? (
          // Level with the surface: it shows as one line, curved up at the
          // glass, and its lowest part sits against the scale.
          <path
            d={`M${GLASS.left} ${surface - 5} Q${mid} ${surface + 5} ${GLASS.right} ${surface - 5} V${GLASS.bottom} H${GLASS.left} Z`}
            fill="#bae6fd"
            stroke="#0284c7"
            strokeWidth="1.5"
          />
        ) : (
          // From above or below the surface shows as an oval, and its lowest
          // part no longer sits against the right line.
          <>
            <rect
              x={GLASS.left}
              y={surface}
              width={GLASS.right - GLASS.left}
              height={GLASS.bottom - surface}
              fill="#bae6fd"
            />
            <ellipse
              cx={mid}
              cy={surface}
              rx={(GLASS.right - GLASS.left) / 2}
              ry="7"
              fill="#e0f2fe"
              stroke="#0284c7"
              strokeWidth="1.5"
            />
          </>
        )}
        {sunk && (
          <rect x={mid - 12} y={GLASS.bottom - 22} width="24" height="20" rx="2" fill="#78716c" />
        )}
        {/* glass */}
        <path
          d={`M${GLASS.left} ${GLASS.top} V${GLASS.bottom} H${GLASS.right} V${GLASS.top}`}
          fill="none"
          stroke="#57534e"
          strokeWidth="2"
        />
        {/* scale */}
        {scaleLines(tool).map((line) => {
          const at = y(line.value);
          const length = line.numbered ? 22 : line.half ? 16 : 10;
          return (
            <g key={line.value}>
              <line
                x1={GLASS.left}
                x2={GLASS.left + length}
                y1={at}
                y2={at}
                stroke="#1c1917"
                strokeWidth={line.numbered ? 1.6 : 1}
              />
              {line.numbered && (
                <text
                  x={GLASS.left - 5}
                  y={at + 4}
                  textAnchor="end"
                  fontSize="12"
                  fontWeight="600"
                  fill="#1c1917"
                >
                  {written(line.value, 1)}
                </text>
              )}
            </g>
          );
        })}
        <text x={GLASS.right + 3} y={GLASS.top + 9} fontSize="12" fontWeight="600" fill="#57534e">
          {tool.unit}
        </text>
      </svg>
      {earlier && (
        <p className="text-center text-xs text-warm-600 whitespace-nowrap" data-earlier>
          {earlier}
        </p>
      )}
      {reading && (
        <p
          className="text-center text-sm font-semibold text-warm-800 whitespace-nowrap"
          data-reading
        >
          {reading} {tool.unit}
        </p>
      )}
    </figure>
  );
}

/** A ruler under a block, drawn to the ruler's own divisions. */
export function RulerView({ tool }: { tool: Tool }) {
  const { from, to } = tool.window;
  const x = (value: number) => 12 + ((value - from) / (to - from)) * 296;
  return (
    <figure className="mx-auto w-full max-w-sm" data-ruler>
      <svg
        viewBox="0 0 320 96"
        className="w-full h-auto"
        role="img"
        aria-label={`${tool.name}, kvarði frá ${written(from, 1)} til ${written(to, 1)} ${tool.unit}, undir kubbi.`}
      >
        <rect x={x(0)} y="8" width={x(tool.shown) - x(0)} height="26" rx="2" fill="#a8a29e" />
        <rect x="4" y="38" width="312" height="50" rx="4" fill="#fef3c7" stroke="#b45309" />
        {scaleLines(tool).map((line) => {
          const at = x(line.value);
          const length = line.numbered ? 20 : line.half ? 14 : 8;
          return (
            <g key={line.value}>
              <line
                x1={at}
                x2={at}
                y1="38"
                y2={38 + length}
                stroke="#1c1917"
                strokeWidth={line.numbered ? 1.4 : 0.8}
              />
              {line.numbered && (
                <text
                  x={at}
                  y="76"
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="600"
                  fill="#1c1917"
                >
                  {written(line.value, 1)}
                </text>
              )}
            </g>
          );
        })}
        <text x="306" y="84" textAnchor="end" fontSize="10" fill="#57534e">
          {tool.unit}
        </text>
      </svg>
    </figure>
  );
}
