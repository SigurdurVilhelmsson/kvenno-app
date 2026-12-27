import type { ReactNode } from 'react';

import { BULB_BASE, Beaker, LightBulb, matte, metal, type BulbLight } from '@shared/components';

/** The light of the bulb in words, which the drawings and the pages both use. */
export const BULB_LABEL: Record<BulbLight, string> = {
  bright: 'Björt pera',
  dim: 'Dauf pera',
  off: 'Slökkt pera',
  unknown: 'Ekki mælt enn',
};

interface ConductivityCellProps {
  /** The beaker: its left wall, rim and size. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Where the solution's surface stands. */
  level: number;
  /** The height the middle of the bulb hangs at, over the middle of the beaker, and its size. */
  bulbY: number;
  bulbR: number;
  light: BulbLight;
  /** Written on the bulb, for the tests. */
  bulbId?: string;
  /** The glass's line. */
  line?: number;
  /** What the solution holds. */
  children?: ReactNode;
}

/**
 * The conductivity apparatus: two metal electrodes in a beaker, wired to a battery and a bulb, so
 * nobody takes the ions for the source of the current. The electrodes
 * stand a fifteenth of the beaker in from its walls, so the solution between them is free.
 */
export function ConductivityCell({
  x,
  y,
  width,
  height,
  level,
  bulbY,
  bulbR,
  light,
  bulbId,
  line,
  children,
}: ConductivityCellProps) {
  const middle = x + width / 2;
  const rod = Math.max(3, width * 0.045);
  const rods = [x + width * 0.08, x + width * 0.92 - rod];
  const rodTop = Math.min(level, y + height * 0.2) - height * 0.14;
  const wire = bulbY + bulbR * BULB_BASE;
  const base = bulbR * 0.42;
  // The battery sits on the wire between the left electrode and the bulb.
  const cell = { width: width * 0.16, height: width * 0.075 };
  const cellX = (rods[0] + rod / 2 + middle - base - cell.width) / 2;
  const path = (from: number, to: number) => `M${from} ${rodTop + 2} V${wire} H${to}`;
  return (
    <g>
      <path
        d={`${path(rods[0] + rod / 2, middle - base)} ${path(rods[1] + rod / 2, middle + base)}`}
        fill="none"
        stroke="#57504a"
        strokeWidth={Math.max(1.2, width * 0.007)}
        strokeLinejoin="round"
      />
      <g data-battery>
        <rect
          x={cellX + cell.width}
          y={wire - cell.height * 0.2}
          width={cell.width * 0.09}
          height={cell.height * 0.4}
          fill={metal('#b4bcc2')}
        />
        <rect
          x={cellX}
          y={wire - cell.height / 2}
          width={cell.width}
          height={cell.height}
          rx={cell.height * 0.14}
          fill={matte('#4b5156')}
        />
        <rect
          x={cellX + cell.width * 0.7}
          y={wire - cell.height / 2}
          width={cell.width * 0.3}
          height={cell.height}
          rx={cell.height * 0.14}
          fill={matte('#c98a4b')}
        />
      </g>
      <g data-testid={bulbId} data-bulb={light}>
        <LightBulb x={middle} y={bulbY} r={bulbR} light={light} />
      </g>
      <Beaker x={x} y={y} width={width} height={height} level={level} line={line}>
        {rods.map((left) => (
          <rect
            key={left}
            x={left}
            y={rodTop}
            width={rod}
            height={y + height - height * 0.12 - rodTop}
            rx={rod * 0.15}
            fill={metal('#9a958f')}
          />
        ))}
        {children}
      </Beaker>
    </g>
  );
}
