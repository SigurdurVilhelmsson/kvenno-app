import {
  Vessel,
  WATER,
  ball,
  darker,
  liquid,
  paper,
  metal,
  surface as waterSurface,
  Unknown,
} from '@shared/components';
import { formatDecimal } from '@shared/utils';

import {
  EYE_ORDER,
  apparentLevel,
  scaleLines,
  written,
  type Eye,
  type Tool,
} from '../data/maelibekkur';

/**
 * The tools of the measuring bench, drawn from their data: a scale's lines are
 * `scaleLines(tool)`, so the picture cannot disagree with the smallest division
 * the student is asked for.
 */

// The drawing is 120 wide. The glass leaves room for the scale's numbers on its
// left and for the unit on its right: at 46 to 106 "mL" was cut to "m".
const GLASS = { left: 34, right: 94, top: 8, bottom: 196 };
/** The line of the surface, dark enough to read a scale against. */
const WATER_EDGE = '#0b7fb0';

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
        <Vessel
          outline={`M${GLASS.left} ${GLASS.top} V${GLASS.bottom} H${GLASS.right} V${GLASS.top}`}
          body={{ x: GLASS.left, width: GLASS.right - GLASS.left }}
          bottom={GLASS.bottom}
          glareAt={{ x: GLASS.right - 9, y: GLASS.top + 8, height: 168, width: 4 }}
        >
          {surface === null ? null : eye === 'sama' ? (
            // Level with the surface: it shows as one line, curved up at the
            // glass, and its lowest part sits against the scale.
            <path
              d={`M${GLASS.left} ${surface - 5} Q${mid} ${surface + 5} ${GLASS.right} ${surface - 5} V${GLASS.bottom} H${GLASS.left} Z`}
              fill={liquid(WATER)}
              stroke={WATER_EDGE}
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
                fill={liquid(WATER)}
              />
              <ellipse
                cx={mid}
                cy={surface}
                rx={(GLASS.right - GLASS.left) / 2}
                ry="7"
                fill={waterSurface(WATER)}
                stroke={WATER_EDGE}
                strokeWidth="1.5"
              />
            </>
          )}
          {sunk && (
            <rect
              x={mid - 12}
              y={GLASS.bottom - 22}
              width="24"
              height="20"
              rx="2"
              fill={metal('#8a8f94')}
            />
          )}
        </Vessel>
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

/** The pale wood of a ruler, light enough to read its marks on. */
export const RULER_WOOD = '#fbe6b3';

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
        <rect
          x={x(0)}
          y="8"
          width={x(tool.shown) - x(0)}
          height="26"
          rx="2"
          fill={metal('#a8b0b6', 'across')}
        />
        <rect
          x="4"
          y="38"
          width="312"
          height="50"
          rx="4"
          fill={paper(RULER_WOOD)}
          stroke={darker(RULER_WOOD, 0.5)}
        />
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

// The picture beside the prediction: the glass from the side, its scale on the wall that faces the
// eye, and a few marks on each side of the surface, larger than in the glass that is read.
const SIDE = { eye: 46, wall: 114, right: 174, top: 4, level: 82, bottom: 162, mark: 11, marks: 6 };
const SIGHT = '#c2410c';

/**
 * Why the height of the eye matters: a line of sight to the lowest part of the surface, which is
 * in the middle of the glass, meets the scale on its front above the surface when it comes from
 * above. Where it meets it is open until the student has predicted; then all three heights of the
 * eye are drawn, each with its reading.
 */
export function SightPicture({
  tool,
  level,
  revealed,
}: {
  tool: Tool;
  level: number;
  revealed: boolean;
}) {
  const mid = (SIDE.wall + SIDE.right) / 2;
  const y = (value: number) => SIDE.level - ((value - level) / tool.division) * SIDE.mark;
  const read = (eye: Eye) => `${formatDecimal(apparentLevel(level, eye, tool.division), 1)}`;
  const sights = (revealed ? EYE_ORDER : (['ofan'] as const)).map((eye) => {
    const meets = y(apparentLevel(level, eye, tool.division));
    // How far the line falls for each step to the right.
    const slope = (SIDE.level - meets) / (mid - SIDE.wall);
    return { eye, meets, slope, from: SIDE.level - slope * (mid - SIDE.eye) };
  });
  const label = revealed
    ? `Mæliglas séð frá hlið og lína frá auga að neðsta hluta vatnsborðsins. Ofan frá hittir hún kvarðann við ${read('ofan')} ${tool.unit}, úr sömu hæð við ${read('sama')} ${tool.unit} og neðan frá við ${read('nedan')} ${tool.unit}.`
    : 'Mæliglas séð frá hlið og auga fyrir ofan vatnsyfirborðið. Hvað lesið er af kvarðanum er það sem spurt er um.';
  return (
    <svg
      viewBox="20 -8 210 174"
      className="mx-auto block h-auto w-full max-w-64 phone:max-w-48 phone-land:max-w-40 [@media(max-width:639.98px)_and_(max-height:600px)]:max-w-[9.5rem]"
      role="img"
      aria-label={label}
      data-sight={revealed ? 'known' : 'open'}
    >
      <Vessel
        outline={`M${SIDE.wall} ${SIDE.top} V${SIDE.bottom} H${SIDE.right} V${SIDE.top}`}
        body={{ x: SIDE.wall, width: SIDE.right - SIDE.wall }}
        bottom={SIDE.bottom}
        glareAt={{ x: SIDE.right - 8, y: SIDE.top + 6, height: 140, width: 3.5 }}
      >
        <path
          d={`M${SIDE.wall} ${SIDE.level - 5} Q${mid} ${SIDE.level + 5} ${SIDE.right} ${SIDE.level - 5} V${SIDE.bottom} H${SIDE.wall} Z`}
          fill={liquid(WATER)}
          stroke={WATER_EDGE}
          strokeWidth="1.5"
        />
      </Vessel>
      {scaleLines(tool)
        .filter(({ value }) => Math.abs(value - level) <= SIDE.marks * tool.division)
        .map(({ value, numbered }) => (
          <line
            key={value}
            x1={SIDE.wall}
            x2={SIDE.wall + (numbered ? 15 : 9)}
            y1={y(value)}
            y2={y(value)}
            stroke="#1c1917"
            strokeWidth={numbered ? 1.6 : 1}
          />
        ))}
      {revealed &&
        sights.map(({ eye, meets, slope, from }) => (
          <g key={eye} data-sees={eye}>
            <path
              d={`M${SIDE.eye + 14} ${from + 14 * slope} L${mid} ${SIDE.level}`}
              fill="none"
              stroke={SIGHT}
              strokeWidth="1.8"
              strokeDasharray="5 3"
            />
            <circle cx={SIDE.wall} cy={meets} r="3.2" fill={SIGHT} />
            {eye !== 'sama' && (
              <path
                d={`M${SIDE.wall} ${meets} H${SIDE.right + 3}`}
                stroke={SIGHT}
                strokeWidth="0.9"
                strokeDasharray="2 2"
              />
            )}
            <text
              x={SIDE.right + 6}
              y={meets + 4}
              fontSize="12"
              fontWeight="700"
              fill={eye === 'sama' ? '#1c1917' : SIGHT}
            >
              {read(eye)} {tool.unit}
            </text>
          </g>
        ))}
      {sights.map(({ eye, from }) => (
        <SideEye key={eye} x={SIDE.eye} y={from} />
      ))}
      {!revealed && <Unknown x={SIDE.wall - 20} y={SIDE.level} size={26} />}
    </svg>
  );
}

/** An eye that looks to the right. */
function SideEye({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <path
        d={`M${x - 13} ${y} Q${x} ${y - 14} ${x + 13} ${y} Q${x} ${y + 12} ${x - 13} ${y} Z`}
        fill="#ffffff"
        stroke="#57534e"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx={x + 2.5} cy={y + 0.6} r="5.6" fill={ball('#3f7f9f')} />
      <circle cx={x + 3.4} cy={y + 1.4} r="2.6" fill="#1c1917" />
      <circle cx={x + 1.6} cy={y - 1.4} r="1.2" fill="#ffffff" />
    </g>
  );
}
