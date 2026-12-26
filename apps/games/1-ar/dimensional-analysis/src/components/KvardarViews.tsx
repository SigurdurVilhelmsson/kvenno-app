import { Thermometer, Vessel, darker, paper } from '@shared/components';

import {
  CM_PER_TOMMA,
  CM_PER_TOMMA_TEXT,
  GLASS_ML,
  ML_PER_DL,
  STRIP_ASKED,
  WARM,
  WARM_ROWS,
  cmOf,
  cmText,
  glassDl,
  kelvinText,
  tommurText,
  type Strip,
} from '../data/kvardar';
import { RULER_WOOD } from './MaelibekkurApparatus';

/** The drawings of Tveir kvarðar: one amount, and the two scales it is read on. */

/** `from`, `from + step` and so on, up to and with `to`. */
const marks = (from: number, to: number, step: number) =>
  Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);

// --- The measuring glass ----------------------------------------------------------------------

const GLASS = { left: 78, right: 142, top: 8, bottom: 128, full: 320 };
const glassY = (ml: number) => GLASS.bottom - (ml / GLASS.full) * (GLASS.bottom - GLASS.top);

/** One amount of water. The dL scale is drawn only once the student has said how it will read. */
export function TwoScaleGlass({ both }: { both: boolean }) {
  const level = glassY(GLASS_ML);
  return (
    <svg
      viewBox="0 0 220 136"
      className="mx-auto block h-auto w-full max-w-[15rem] phone:max-w-[12.5rem] phone-land:max-w-[11rem]"
      role="img"
      aria-label={
        both
          ? `Mæliglas með tvo kvarða. Vatnið nær upp að ${GLASS_ML} mL og ${glassDl()} dL.`
          : `Mæliglas með mL-kvarða. Vatnið nær upp að ${GLASS_ML} mL.`
      }
    >
      <Vessel
        outline={`M${GLASS.left} ${GLASS.top}V${GLASS.bottom}H${GLASS.right}V${GLASS.top}`}
        body={{ x: GLASS.left, width: GLASS.right - GLASS.left }}
        mouth={{ x: (GLASS.left + GLASS.right) / 2, y: GLASS.top, rx: 32, ry: 3 }}
        level={{ y: level, x: (GLASS.left + GLASS.right) / 2, rx: 31.4, ry: 2.6 }}
        bottom={GLASS.bottom}
        glareAt={{ x: 102, y: GLASS.top + 10, height: 100, width: 4 }}
      />
      <g className="fill-warm-700 text-[10px]">
        {marks(100, 300, 100).map((ml) => (
          <g key={ml}>
            <line
              x1={GLASS.left}
              x2={GLASS.left + 8}
              y1={glassY(ml)}
              y2={glassY(ml)}
              className="stroke-warm-500"
            />
            <text x={GLASS.left - 5} y={glassY(ml) + 3.5} textAnchor="end">
              {ml}
            </text>
            {both && (
              <>
                <line
                  x1={GLASS.right - 8}
                  x2={GLASS.right}
                  y1={glassY(ml)}
                  y2={glassY(ml)}
                  className="stroke-warm-500"
                />
                <text x={GLASS.right + 5} y={glassY(ml) + 3.5}>
                  {ml / ML_PER_DL}
                </text>
              </>
            )}
          </g>
        ))}
      </g>
      <line
        x1={GLASS.left - 10}
        x2={GLASS.right + 10}
        y1={level}
        y2={level}
        className="stroke-kvenno-orange"
        strokeWidth={2}
      />
      <g className="fill-warm-900 text-[13px] font-bold">
        <text x={GLASS.left - 14} y={level + 4.5} textAnchor="end">
          {GLASS_ML} mL
        </text>
        <text x={GLASS.right + 14} y={level + 4.5}>
          {both ? glassDl() : '?'} dL
        </text>
      </g>
    </svg>
  );
}

// --- The ruler --------------------------------------------------------------------------------

const RULER = { left: 14, perCm: 12, top: 30, bottom: 84 };
/** The coloured paper the strips are cut from. */
const PAPER = '#8fd0ef';
const CM_SHOWN = 26;
const TOMMUR_SHOWN = 10;
const alongCm = (cm: number) => RULER.left + cm * RULER.perCm;
const alongTommur = (tommur: number) => alongCm(tommur * CM_PER_TOMMA);

/** A strip of paper laid along a ruler with cm on its upper edge and tommur on its lower one. */
export function StripOnRuler({ strip }: { strip: Strip }) {
  const end = alongCm(cmOf(strip));
  return (
    <svg
      viewBox="0 0 340 92"
      className="block h-auto w-full"
      role="img"
      aria-label={`Borði ${strip.id} við reglustiku: ${cmText(strip)} cm og ${tommurText(strip)} tommur.`}
    >
      <rect
        x={RULER.left}
        y={8}
        width={end - RULER.left}
        height={16}
        rx={2}
        fill={paper(PAPER)}
        stroke={darker(PAPER, 0.5)}
      />
      <text
        x={(RULER.left + end) / 2}
        y={20}
        textAnchor="middle"
        className="fill-warm-900 text-[12px] font-bold"
      >
        {strip.id}
      </text>
      <rect
        x={2}
        y={RULER.top}
        width={336}
        height={RULER.bottom - RULER.top}
        rx={3}
        fill={paper(RULER_WOOD)}
        stroke={darker(RULER_WOOD, 0.5)}
      />
      <g className="fill-warm-700 stroke-warm-600 text-[10px]">
        {marks(0, CM_SHOWN, 1).map((cm) => (
          <line
            key={cm}
            x1={alongCm(cm)}
            x2={alongCm(cm)}
            y1={RULER.top}
            y2={RULER.top + (cm % 5 === 0 ? 9 : 5)}
          />
        ))}
        {marks(0, 25, 5).map((cm) => (
          <text key={cm} x={alongCm(cm)} y={RULER.top + 19} textAnchor="middle" stroke="none">
            {cm}
          </text>
        ))}
        {marks(0, TOMMUR_SHOWN, 0.5).map((tommur) => (
          <line
            key={tommur}
            x1={alongTommur(tommur)}
            x2={alongTommur(tommur)}
            y1={RULER.bottom}
            y2={RULER.bottom - (Number.isInteger(tommur) ? 9 : 5)}
          />
        ))}
        {/* The name of the lower scale stands where its 1 would: it does not fit between two numbers. */}
        {[0, ...marks(2, TOMMUR_SHOWN, 1)].map((tommur) => (
          <text
            key={tommur}
            x={alongTommur(tommur)}
            y={RULER.bottom - 12}
            textAnchor="middle"
            stroke="none"
          >
            {tommur}
          </text>
        ))}
      </g>
      <g className="fill-warm-800 text-[9px] font-bold">
        <text x={alongCm(2.5)} y={RULER.top + 18} textAnchor="middle">
          cm
        </text>
        <text x={alongTommur(1)} y={RULER.bottom - 12} textAnchor="middle">
          tommur
        </text>
      </g>
      <line
        x1={end}
        x2={end}
        y1={4}
        y2={RULER.bottom + 4}
        className="stroke-kvenno-orange"
        strokeWidth={1.5}
        strokeDasharray="4 3"
      />
    </svg>
  );
}

/** The strip with its length in cm over it. The other name of that length comes afterwards. */
export function StripTwoNames({ both }: { both: boolean }) {
  const length = 220;
  const span = (y: number) =>
    `M10 ${y - 4} v8 M10 ${y} H${10 + length} M${10 + length} ${y - 4} v8`;
  const cm = `${cmText(STRIP_ASKED)} cm`;
  const tommur = `${tommurText(STRIP_ASKED)} tommur`;
  return (
    <svg
      viewBox={`0 0 ${length + 20} 72`}
      className="mx-auto mb-1 block h-auto w-full max-w-72 phone:max-w-56"
      role="img"
      aria-label={
        both ? `Borði ${STRIP_ASKED.id}: ${cm} og ${tommur}.` : `Borði ${STRIP_ASKED.id}: ${cm}.`
      }
      data-strip-names={both ? 2 : 1}
    >
      <rect
        x={10}
        y={26}
        width={length}
        height={20}
        rx={2}
        fill={paper(PAPER)}
        stroke={darker(PAPER, 0.5)}
      />
      <g className="fill-warm-900 text-[12px] font-bold" textAnchor="middle">
        <text x={10 + length / 2} y={40.5}>
          {STRIP_ASKED.id}
        </text>
        <text x={10 + length / 2} y={11}>
          {cm}
        </text>
        {both && (
          <text x={10 + length / 2} y={69}>
            {tommur}
          </text>
        )}
      </g>
      <path d={span(19)} className="fill-none stroke-warm-700" />
      {both && <path d={span(53)} className="fill-none stroke-warm-700" />}
    </svg>
  );
}

// --- The factor -------------------------------------------------------------------------------

/**
 * The strip's length times the factor. Afterwards `cm` is struck out above and below the line and
 * the answer stands at the end.
 */
export function FactorLine({ worked }: { worked: boolean }) {
  const cm = worked ? <s className="decoration-red-600 decoration-2">cm</s> : 'cm';
  const answer = worked ? `${tommurText(STRIP_ASKED)} tommur` : '?';
  return (
    <div
      role="img"
      aria-label={`${cmText(STRIP_ASKED)} cm sinnum 1 tomma á móti ${CM_PER_TOMMA_TEXT} cm er ${worked ? answer : 'hvað?'}`}
      className="flex items-center justify-center gap-2 whitespace-nowrap text-lg font-semibold text-warm-900 phone:gap-1 phone:text-sm"
      data-factor-line
    >
      <span>
        {cmText(STRIP_ASKED)} {cm}
      </span>
      <span>×</span>
      <span className="inline-block text-center leading-tight">
        <span className="block border-b-2 border-warm-700 px-1.5 pb-0.5">1 tomma</span>
        <span className="block px-1.5 pt-0.5">
          {CM_PER_TOMMA_TEXT} {cm}
        </span>
      </span>
      <span>=</span>
      <span>{answer}</span>
    </div>
  );
}

// --- The thermometer --------------------------------------------------------------------------

const TUBE = { x: 104, width: 12, top: 12, bottom: 118, low: -10, high: 50 };
const tubeY = (celsius: number) =>
  TUBE.bottom - ((celsius - TUBE.low) / (TUBE.high - TUBE.low)) * (TUBE.bottom - TUBE.top);

/** One thermometer with °C on its left and K on its right, and the two readings compared. */
export function TwoScaleThermometer({ read }: { read: boolean }) {
  const [cool, warm] = WARM;
  const top = read ? warm : cool;
  return (
    <svg
      viewBox="0 0 220 142"
      className="mx-auto block h-auto w-full max-w-[15rem] phone:max-w-[10.75rem]"
      role="img"
      aria-label={
        `Hitamælir með °C-kvarða og K-kvarða. Við 0 °C standa ${kelvinText(0)} K og við ${cool} °C standa ${kelvinText(cool)} K.` +
        (read ? ` Við ${warm} °C standa ${kelvinText(warm)} K.` : '')
      }
    >
      <Thermometer
        x={TUBE.x + TUBE.width / 2}
        y={TUBE.top - 6}
        foot={TUBE.bottom + 22}
        width={TUBE.width}
        columnTop={tubeY(top)}
      />
      {marks(TUBE.low, TUBE.high, 10).map((celsius) => (
        <g key={celsius} className="stroke-warm-500">
          <line x1={TUBE.x - 9} x2={TUBE.x - 2} y1={tubeY(celsius)} y2={tubeY(celsius)} />
          <line
            x1={TUBE.x + TUBE.width + 2}
            x2={TUBE.x + TUBE.width + 9}
            y1={tubeY(celsius)}
            y2={tubeY(celsius)}
          />
        </g>
      ))}
      {[0, cool, warm].map((celsius) => {
        const known = read || celsius !== warm;
        return (
          <g
            key={celsius}
            className={
              celsius === 0 ? 'fill-warm-700 text-[12px]' : 'fill-warm-900 text-[13px] font-bold'
            }
          >
            <text x={TUBE.x - 13} y={tubeY(celsius) + 4.5} textAnchor="end">
              {celsius} °C
            </text>
            <text x={TUBE.x + TUBE.width + 13} y={tubeY(celsius) + 4.5}>
              {known ? kelvinText(celsius) : '?'} K
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The two sums on the two readings: the difference holds and the ratio does not. */
export function ThermometerSums() {
  return (
    <table className="mx-auto mt-2 text-sm text-warm-800" data-warm-sums>
      <thead>
        <tr>
          <td />
          {WARM.map((celsius) => (
            <th key={celsius} scope="col" className="px-3 font-semibold">
              {celsius} °C
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {WARM_ROWS.map(({ label, values }) => (
          <tr key={label}>
            <th scope="row" className="pr-2 text-left font-semibold">
              {label}
            </th>
            {values.map((text, place) => (
              <td key={WARM[place]} className="px-3 text-center">
                {text}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
