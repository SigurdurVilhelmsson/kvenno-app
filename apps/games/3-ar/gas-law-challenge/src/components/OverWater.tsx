import { Ball, GLASS_LINE, WATER, glare, glass, liquid, surface } from '@shared/components';

/**
 * Gas collected over water: a bottle upside down in a bath, held so that the water stands as
 * high inside it as outside. The gas and the water vapour that comes with it are drawn as
 * circles in two colours, few and unscaled: the picture says what is in the bottle, not how much.
 */

const WATER_TOP = 104;
const BATH = { left: 30, right: 270, top: 84, foot: 164 };
const GAS_COLOR = '#7c3aed';
const VAPOUR_COLOR = '#0284c7';

const GAS_AT = [
  [122, 30],
  [146, 24],
  [170, 34],
  [133, 48],
  [159, 52],
  [181, 58],
  [120, 70],
  [147, 74],
  [172, 80],
  [128, 92],
  [156, 94],
];
const VAPOUR_AT = [
  [183, 26],
  [119, 52],
  [184, 93],
];

/** The bottle, neck down: its mouth is under the water. */
const BOTTLE =
  'M134 146 V126 Q134 116 122 112 Q108 108 108 98 V26 Q108 12 122 12 H178 Q192 12 192 26 V98 Q192 108 178 112 Q166 116 166 126 V146';

export function OverWater() {
  return (
    <svg
      viewBox="0 0 300 172"
      className="mx-auto block h-auto w-full max-w-xs"
      role="img"
      aria-label="Flaska á hvolfi í vatnsbaði. Efst í henni er gasið og innan um það vatnsgufa. Vatnið stendur jafnhátt inni í flöskunni og utan hennar."
      data-over-water
    >
      <rect
        x={BATH.left}
        y={BATH.top}
        width={BATH.right - BATH.left}
        height={BATH.foot - BATH.top}
        fill={glass()}
      />
      <rect
        x={BATH.left}
        y={WATER_TOP}
        width={BATH.right - BATH.left}
        height={BATH.foot - WATER_TOP}
        fill={liquid(WATER)}
      />
      <path d={`${BOTTLE} Z`} fill={glass()} />
      <path
        d={`M${BATH.left} ${WATER_TOP} H${BATH.right}`}
        stroke={surface(WATER)}
        strokeWidth={2}
      />
      {GAS_AT.map(([x, y]) => (
        <Ball key={`${x}-${y}`} x={x} y={y} r={4.5} color={GAS_COLOR} />
      ))}
      {VAPOUR_AT.map(([x, y]) => (
        <Ball key={`${x}-${y}`} x={x} y={y} r={4.5} color={VAPOUR_COLOR} />
      ))}
      <rect x={113} y={26} width={5} height={66} rx={2.5} fill={glare()} opacity={0.75} />
      <path d={BOTTLE} fill="none" stroke={GLASS_LINE} strokeWidth={3} strokeLinecap="round" />
      <path
        d={`M${BATH.left} ${BATH.top} V${BATH.foot} H${BATH.right} V${BATH.top}`}
        fill="none"
        stroke={GLASS_LINE}
        strokeWidth={3.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* What is what, beside the picture */}
      <g fontSize="11" fill="#44403c">
        <Ball x={206} y={24} r={4.5} color={GAS_COLOR} />
        <text x={216} y={28}>
          gasið
        </text>
        <Ball x={206} y={42} r={4.5} color={VAPOUR_COLOR} />
        <text x={216} y={46}>
          vatnsgufa
        </text>
        <text x={64} y={48} textAnchor="middle">
          loftþrýstingur
        </text>
      </g>
      <path
        d="M64 56 V94 M59 87 L64 95 L69 87"
        fill="none"
        stroke="#44403c"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
