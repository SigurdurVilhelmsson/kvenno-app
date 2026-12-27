import { Ball, GLASS_LINE, glare, glass, liquid, matte, metal } from '@shared/components';

import { V_DRAW_MAX, type SceneKind } from '../engine/naermynd';

/**
 * Nærmynd's cylinder: glass walls, a steel stimpill on its rod, and the gas under it. The scenes
 * and the opening card draw the same one, in the same units, so a litre is as tall in both.
 */

/** The drawing's own size, and where the cylinder stands in it. */
export const CYLINDER_VIEW = { width: 240, height: 280 };
export const WALL_L = 40;
export const WALL_R = 200;
export const FLOOR = 262;
/** Drawn height of the gas at V_DRAW_MAX: low enough that the weight always has room above it. */
const FULL = 224;
export const R_DOT = 5;
const PARTICLE = '#7c3aed';
const GAS = '#dfe3fb';
const MIDDLE = (WALL_L + WALL_R) / 2;

/** Where the stimpill's underside stands at a volume. */
export const pistonAt = (V: number) => FLOOR - (V / V_DRAW_MAX) * FULL;

interface GasCylinderProps {
  /** The volume of the gas; left out, there is no stimpill, for a volume that is asked about. */
  V?: number;
  /** The rim of the glass. */
  rim?: number;
  /** What holds the stimpill: a weight, or locks. */
  held?: 'weight' | 'locks';
  /** The molecules, as fractions of the gas's space. */
  dots?: readonly { x: number; y: number }[];
  /** The stimpill follows the volume smoothly. */
  moving?: boolean;
}

export const heldIn = (kind: SceneKind): GasCylinderProps['held'] =>
  kind === 'gayLussac' ? 'locks' : kind === 'boyle' ? undefined : 'weight';

/** The cylinder as a part of an SVG in the units of `CYLINDER_VIEW`. */
export function GasCylinder({ V, rim = 12, held, dots = [], moving = false }: GasCylinderProps) {
  const top = V === undefined ? FLOOR : pistonAt(V);
  const gasH = FLOOR - top;
  const pad = R_DOT + 2;
  const innerW = WALL_R - WALL_L - 2 * pad;
  const innerH = Math.max(gasH - 2 * pad, 1);
  const inside = { x: WALL_L + 2, width: WALL_R - WALL_L - 4 };
  return (
    <g>
      <rect {...inside} y={rim} height={FLOOR - rim} fill={glass()} />
      {V !== undefined && (
        <>
          <rect {...inside} y={top} height={gasH} fill={liquid(GAS)} data-gas />
          <rect
            x={MIDDLE - 4}
            y={Math.max(0, top - 60)}
            width={8}
            height={Math.min(60, top)}
            fill={metal('#a3b1ba')}
          />
          <rect
            data-piston
            {...inside}
            y={top - 10}
            height={10}
            rx={2}
            fill={metal('#7d8d98')}
            style={{ transition: moving ? 'y 150ms linear' : undefined }}
          />
        </>
      )}
      {V !== undefined && held === 'weight' && (
        <g>
          <rect
            x={MIDDLE - 26}
            y={top - 34}
            width={52}
            height={23}
            rx={3}
            fill={matte('#43525d')}
          />
          <text
            x={MIDDLE}
            y={top - 18.5}
            textAnchor="middle"
            fontSize={11}
            fill="#fff"
            fontWeight={700}
          >
            lóð
          </text>
        </g>
      )}
      {/* The molecules: the first of a fixed set, so adding gas adds circles */}
      {dots.map((d, i) => (
        <Ball
          key={i}
          x={WALL_L + pad + d.x * innerW}
          y={top + pad + d.y * innerH}
          r={R_DOT}
          color={PARTICLE}
        />
      ))}
      {/* The glass stands in front of what it holds */}
      <rect
        x={WALL_L + 9}
        y={rim + 14}
        width={6}
        height={FLOOR - rim - 34}
        rx={3}
        fill={glare()}
        opacity={0.75}
      />
      <path
        d={`M${WALL_L} ${rim} V${FLOOR} H${WALL_R} V${rim}`}
        fill="none"
        stroke={GLASS_LINE}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {held === 'locks' && (
        <g fill={metal('#c2553f', 'across')}>
          <rect x={WALL_L - 14} y={top - 8} width={17} height={6} rx={1} />
          <rect x={WALL_R - 3} y={top - 8} width={17} height={6} rx={1} />
        </g>
      )}
    </g>
  );
}
