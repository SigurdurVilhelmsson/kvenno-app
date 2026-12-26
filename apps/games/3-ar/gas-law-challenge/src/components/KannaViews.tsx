import { Flame, GLASS_LINE, ball, glass, liquid, metal } from '@shared/components';
import { formatDecimal } from '@shared/utils';

import {
  COMBINE_WORDS,
  LOG_WORDS,
  OPENING_WORDS,
  atm,
  amount,
  celsius,
  twoFigures,
} from '../data/kanna';
import {
  COMBINE_READINGS,
  EXPRESSIONS,
  GAUGE_MAX,
  KELVIN_OFFSET,
  VOLUMES,
  celsiusOf,
  constantOf,
  heated,
  pressureOf,
  syringe,
  type FreeSetting,
  type Setting,
} from '../engine/kanna';

/** What Kanna draws: the chamber with its gauge, the logs, and the line of the readings. */

// --- the chamber ------------------------------------------------------------------------------

const CYLINDER = { x: 74, y: 22, width: 208, height: 48 };
const MOVE = { transition: 'transform 300ms ease-out' };

/** The needle's angle: 0 atm down to the left, the top of the scale down to the right. */
const needle = (p: number, max: number): number => -135 + 270 * Math.min(1, p / max);

interface ChamberProps {
  /** How much of the cylinder the gas fills, 0 to 1. */
  share: number;
  /** The gas, from thin to dense, 0 to 1. Drawn as a tint; the molecules wait for Nærmynd. */
  density: number;
  /** What the gauge measures, atm. Left out, the gauge has no needle: nobody has read it yet. */
  P?: number;
  gaugeMax?: number;
  /** The heater is on under the cylinder. */
  flame?: boolean;
}

/** A cylinder with a piston, and a pressure gauge on a tube at its closed end. */
function Chamber({ share, density, P, gaugeMax = GAUGE_MAX, flame = false }: ChamberProps) {
  const { x, y, width, height } = CYLINDER;
  const middle = y + height / 2;
  return (
    <svg viewBox="0 0 330 92" className="mx-auto w-full max-w-md" aria-hidden="true">
      {/* The tube to the gauge, the glass, and the gas in it */}
      <rect x="52" y={middle - 3} width={x - 50} height="6" fill={metal('#a3b1ba', 'across')} />
      <rect x={x} y={y} width={width} height={height} fill={glass('across')} />
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill={liquid('#38a5dd', 'across')}
        fillOpacity={0.16 + 0.6 * density}
        style={{ ...MOVE, transformOrigin: `${x}px 0`, transform: `scaleX(${share})` }}
        data-gas
      />
      <g style={{ ...MOVE, transform: `translateX(${x + width * share}px)` }} data-piston>
        <rect x="8" y={middle - 3} width="28" height="6" fill={metal('#a3b1ba', 'across')} />
        <rect
          x="-1"
          y={y + 1.5}
          width="9"
          height={height - 3}
          rx="1.5"
          fill={metal('#7d8d98', 'across')}
        />
        <rect
          x="34"
          y={middle - 13}
          width="6"
          height="26"
          rx="2.5"
          fill={metal('#7d8d98', 'across')}
        />
      </g>
      <rect
        x={x + 6}
        y={y + 5}
        width={width - 14}
        height="4"
        rx="2"
        fill="#ffffff"
        opacity="0.55"
      />
      <path
        d={`M${x + width} ${y} H${x} V${y + height} H${x + width}`}
        fill="none"
        stroke={GLASS_LINE}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {flame && (
        <>
          <Flame x={x + 18} y={91} height={19} />
          <Flame x={x + 40} y={91} height={19} />
        </>
      )}
      <circle cx="30" cy={middle} r="27.5" fill={metal('#8c9ca7')} />
      <circle cx="30" cy={middle} r="23.5" fill="#fcfdfd" />
      {[0, 0.25, 0.5, 0.75, 1].map((part) => (
        <line
          key={part}
          x1="30"
          y1={middle - 22}
          x2="30"
          y2={middle - 17}
          transform={`rotate(${needle(part, 1)} 30 ${middle})`}
          className="stroke-warm-500"
          strokeWidth="1.5"
        />
      ))}
      {P !== undefined && (
        <g
          style={{
            ...MOVE,
            transformOrigin: `30px ${middle}px`,
            transform: `rotate(${needle(P, gaugeMax)}deg)`,
          }}
          data-needle
        >
          <line
            x1="30"
            y1={middle + 5}
            x2="30"
            y2={middle - 18}
            className="stroke-red-600"
            strokeWidth="2"
          />
        </g>
      )}
      <circle cx="30" cy={middle} r="3.5" fill={ball('#334155')} />
    </svg>
  );
}

const MOST_V = Math.max(...VOLUMES);
/** The densest gas any page can make: 2 mol in 10 L. */
const DENSEST = 2 / Math.min(...VOLUMES);

/** The chamber as it is set, with the number on the gauge once it has been read. */
export function SetChamber({
  setting,
  read,
  flame,
}: {
  setting: Setting;
  read: boolean;
  flame?: boolean;
}) {
  const P = pressureOf(setting);
  return (
    <div className="rounded-xl bg-warm-50 px-2 py-1.5">
      <Chamber
        share={setting.V / MOST_V}
        density={setting.n / setting.V / DENSEST}
        P={P}
        flame={flame}
      />
      <p className="text-sm font-semibold text-warm-800" data-gauge>
        P = {read ? `${atm(P)} atm` : '?'}
      </p>
    </div>
  );
}

/** The syringe before the push and, once predicted, after it. */
export function SyringeViews({ revealed }: { revealed: boolean }) {
  const start = syringe('from');
  const end = syringe('to');
  const views = [
    { label: OPENING_WORDS.before, state: start, known: true },
    { label: OPENING_WORDS.after, state: end, known: revealed },
  ];
  return (
    <div className="grid grid-cols-2 gap-2" data-syringes={revealed ? 'read' : 'start'}>
      {views.map(({ label, state, known }) => (
        <div
          key={label}
          className="rounded-lg border-2 border-warm-200 bg-warm-50 px-2 py-1.5 text-center text-sm text-warm-800"
        >
          <p className="font-semibold">{label}</p>
          <Chamber
            share={state.millilitres / start.millilitres}
            density={start.millilitres / state.millilitres / 2}
            P={known ? state.P : undefined}
            gaugeMax={end.P * 2}
          />
          <p className="whitespace-nowrap">V = {state.millilitres} mL</p>
          <p className="whitespace-nowrap">P = {known ? `${atm(state.P)} atm` : '?'}</p>
        </div>
      ))}
    </div>
  );
}

// --- the logs ---------------------------------------------------------------------------------

const CELL = 'whitespace-nowrap px-1 py-1 sm:px-2 phone:py-0.5';
const TABLE = 'w-full border-collapse text-center font-mono text-xs text-warm-800 sm:text-sm';
const HEAD = 'font-sans text-warm-600';

/** The readings at one temperature. The rows a rule is read from are marked. */
export function RuleLog({ log, marked }: { log: Setting[]; marked: ReadonlySet<number> }) {
  return (
    <table className={TABLE} aria-label={LOG_WORDS.caption} data-log>
      <thead className={HEAD}>
        <tr>
          {[LOG_WORDS.row, 'V (L)', 'n (mól)', 'P (atm)'].map((head) => (
            <th key={head} scope="col" className={`${CELL} font-semibold`}>
              {head}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {log.map((row, index) => (
          <tr
            key={index}
            className={`border-t border-warm-200 ${marked.has(index) ? 'bg-blue-100' : ''}`}
            data-marked={marked.has(index) || undefined}
          >
            <th scope="row" className={`${CELL} font-semibold`}>
              {index + 1}
            </th>
            <td className={CELL}>{row.V}</td>
            <td className={CELL}>{amount(row.n)}</td>
            <td className={`${CELL} font-semibold`}>{atm(pressureOf(row))}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The readings of the last page, with what they come to in the last column. */
export function FreeLog({ log }: { log: FreeSetting[] }) {
  return (
    <table className={TABLE} aria-label={LOG_WORDS.caption} data-log>
      <thead className={HEAD}>
        <tr>
          {['Gas', 'V (L)', 'n (mól)', 'T (K)', 'P (atm)', 'P·V / (n·T)'].map((head) => (
            <th key={head} scope="col" className={`${CELL} font-semibold`}>
              {head}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {log.map((row, index) => (
          <tr key={index} className="border-t border-warm-200">
            <th scope="row" className={`${CELL} font-semibold`}>
              {row.gas}
            </th>
            <td className={CELL}>{row.V}</td>
            <td className={CELL}>{amount(row.n)}</td>
            <td className={CELL}>{row.T}</td>
            <td className={CELL}>{atm(pressureOf(row))}</td>
            <td className={`${CELL} bg-blue-100 font-bold`} data-value>
              {twoFigures(constantOf(row))}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const READING_NAMES = ['A', 'B', 'C'];

/** The three readings the expression is chosen from, so the choice can be worked out. */
export function CombineReadings() {
  return (
    <table className={`mt-2 ${TABLE}`} aria-label={LOG_WORDS.caption}>
      <thead className={HEAD}>
        <tr>
          {[LOG_WORDS.row, 'V (L)', 'n (mól)', 'T (K)', 'P (atm)'].map((head) => (
            <th key={head} scope="col" className={`${CELL} font-semibold`}>
              {head}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {COMBINE_READINGS.map((row, index) => (
          <tr key={READING_NAMES[index]} className="border-t border-warm-200">
            <th scope="row" className={`${CELL} font-semibold`}>
              {READING_NAMES[index]}
            </th>
            <td className={CELL}>{row.V}</td>
            <td className={CELL}>{amount(row.n)}</td>
            <td className={CELL}>{row.T}</td>
            <td className={CELL}>{atm(pressureOf(row))}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** What each of the four expressions gives for the three readings. */
export function CombineValues() {
  return (
    <table className={TABLE} data-combine-values>
      <thead className={HEAD}>
        <tr>
          <th scope="col" className={`${CELL} text-left font-semibold`}>
            {COMBINE_WORDS.expression}
          </th>
          {READING_NAMES.map((name) => (
            <th key={name} scope="col" className={`${CELL} font-semibold`}>
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {EXPRESSIONS.map((expression) => (
          <tr
            key={expression.id}
            className={`border-t border-warm-200 ${
              expression.id === COMBINE_WORDS.outcome ? 'bg-blue-100 font-bold' : ''
            }`}
          >
            <th scope="row" className={`${CELL} text-left font-[inherit]`}>
              {expression.label}
            </th>
            {COMBINE_READINGS.map((row, index) => (
              <td key={READING_NAMES[index]} className={CELL}>
                {twoFigures(expression.of(row))}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// --- the line of the readings -------------------------------------------------------------------

const PLOT = { left: 34, right: 300, top: 10, bottom: 128 };
const X = { from: -300, to: 340 };
const Y_MAX = 2.6;
const px = (celsiusValue: number): number =>
  PLOT.left + ((celsiusValue - X.from) / (X.to - X.from)) * (PLOT.right - PLOT.left);
const py = (p: number): number => PLOT.bottom - (p / Y_MAX) * (PLOT.bottom - PLOT.top);
const TICKS = [-300, -200, -100, 0, 100, 200, 300];
/** Where kelvin is marked once it has a start: 0, 300 and 600 K. */
const KELVIN_TICKS = [0, 300, 600];

/**
 * Pressure against temperature in °C. The readings stand as points, `line` joins them, and
 * `extended` takes the line on to where it meets zero and names the temperature there.
 */
export function HeatGraph({
  read,
  line,
  extended = false,
  label,
}: {
  /** The temperatures that have been read, K. */
  read: number[];
  line: boolean;
  extended?: boolean;
  label: string;
}) {
  const coldest = Math.min(...read);
  const hottest = Math.max(...read);
  const at = (T: number) => ({ x: px(celsiusOf(T)), y: py(pressureOf(heated(T))) });
  const zero = px(-KELVIN_OFFSET);
  return (
    <svg
      viewBox={`0 0 320 ${extended ? 172 : 158}`}
      className="mx-auto w-full max-w-md text-warm-700"
      role="img"
      aria-label={label}
      data-heat-graph={extended ? 'extended' : line ? 'line' : 'points'}
    >
      <g className="stroke-warm-200" strokeWidth="1">
        {[1, 2].map((p) => (
          <line key={p} x1={PLOT.left} x2={PLOT.right} y1={py(p)} y2={py(p)} />
        ))}
        <line x1={px(0)} x2={px(0)} y1={PLOT.top} y2={PLOT.bottom} />
      </g>
      <path
        d={`M${PLOT.left} ${PLOT.top} V${PLOT.bottom} H${PLOT.right}`}
        className="fill-none stroke-warm-500"
        strokeWidth="1.5"
      />
      <g fontSize="10" fill="currentColor">
        {[0, 1, 2].map((p) => (
          <text key={p} x={PLOT.left - 5} y={py(p) + 3.5} textAnchor="end">
            {formatDecimal(p, 0)}
          </text>
        ))}
        {TICKS.map((t) => (
          <text key={t} x={px(t)} y={PLOT.bottom + 13} textAnchor="middle">
            {String(t).replace('-', '−')}
          </text>
        ))}
        <text x={PLOT.left + 5} y={PLOT.top + 7} fontWeight="600">
          P (atm)
        </text>
        <text x={PLOT.right} y={PLOT.bottom + 26} textAnchor="end" fontWeight="600">
          °C
        </text>
      </g>
      {line && (
        <line
          x1={at(coldest).x}
          y1={at(coldest).y}
          x2={at(hottest).x}
          y2={at(hottest).y}
          className="stroke-blue-600"
          strokeWidth="2"
        />
      )}
      {extended && (
        <>
          <line
            x1={zero}
            y1={py(0)}
            x2={at(coldest).x}
            y2={at(coldest).y}
            className="stroke-blue-600"
            strokeWidth="2"
            strokeDasharray="5 4"
          />
          <circle
            cx={zero}
            cy={py(0)}
            r="4.5"
            className="fill-white stroke-blue-700"
            strokeWidth="2"
          />
          <g fontSize="10" className="fill-blue-800" fontWeight="700">
            <text x={zero} y={PLOT.bottom + 25} textAnchor="middle">
              −{KELVIN_OFFSET} °C
            </text>
            {KELVIN_TICKS.map((T) => (
              <text key={T} x={px(celsiusOf(T))} y={PLOT.bottom + 38} textAnchor="middle">
                {T} K
              </text>
            ))}
          </g>
        </>
      )}
      {read.map((T) => (
        <circle
          key={T}
          cx={at(T).x}
          cy={at(T).y}
          r="4.5"
          className="fill-kvenno-orange stroke-white"
        />
      ))}
    </svg>
  );
}

/** What a page's graph shows, in words, for a student who cannot see it. */
export const readingsInWords = (read: number[]): string =>
  [...read]
    .sort((a, b) => a - b)
    .map((T) => `${celsius(T)} °C: ${atm(pressureOf(heated(T)))} atm`)
    .join('. ');
