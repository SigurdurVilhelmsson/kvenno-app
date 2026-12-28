import { Nucleus, NEUTRON_COLOR, PROTON_COLOR, Ball, matte, metal } from '@shared/components';

const W = 360;
const H = 176;
const PIVOT = { x: W / 2, y: 30 };
const ARM = 104;
const STRING = 88;
const R = 6.5;
const IN_ROW = 6;

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Loose particles heaped on a pan, six in a row, the protons first. */
function Pile({ protons, neutrons }: { protons: number; neutrons: number }) {
  const count = protons + neutrons;
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const row = Math.floor(i / IN_ROW);
        const inRow = Math.min(IN_ROW, count - row * IN_ROW);
        return (
          <Ball
            key={i}
            x={r1(((i % IN_ROW) - (inRow - 1) / 2) * 2.15 * R)}
            y={r1(-R - row * 2.02 * R)}
            r={R}
            color={i < protons ? PROTON_COLOR : NEUTRON_COLOR}
          />
        );
      })}
    </>
  );
}

function Pan({ x, y }: { x: number; y: number }) {
  return (
    <>
      <path
        d={`M${x - 50} ${y} L${x} ${y - STRING} L${x + 50} ${y}`}
        fill="none"
        stroke="#8a8f94"
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <path
        d={`M${x - 54} ${y} H${x + 54} Q${x + 44} ${y + 11} ${x} ${y + 11} Q${x - 44} ${y + 11} ${x - 54} ${y} Z`}
        fill={metal('#a8b0b6', 'across')}
      />
    </>
  );
}

/**
 * Loose particles on the left and a whole nucleus on the right. `tilt` is in degrees, above zero
 * when the left side is the heavier one.
 */
export function Balance({
  protons,
  neutrons,
  nucleus,
  tilt,
  label,
}: {
  protons: number;
  neutrons: number;
  nucleus: { protons: number; neutrons: number };
  tilt: number;
  label: string;
}) {
  const turn = (tilt * Math.PI) / 180;
  const dx = r1(ARM * Math.cos(turn));
  const dy = r1(ARM * Math.sin(turn));
  const left = { x: PIVOT.x - dx, y: PIVOT.y + dy };
  const right = { x: PIVOT.x + dx, y: PIVOT.y - dy };
  const size = nucleus.protons + nucleus.neutrons;
  const rests = r1(1.18 * R * Math.sqrt(size - 0.65) + R);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={label}>
      <g aria-hidden="true">
        <ellipse cx={PIVOT.x} cy={H - 5} rx={48} ry={4} fill="#000" opacity={0.12} />
        <path
          d={`M${PIVOT.x - 42} ${H - 6} Q${PIVOT.x - 40} ${H - 18} ${PIVOT.x - 6} ${H - 20} H${PIVOT.x + 6} Q${PIVOT.x + 40} ${H - 18} ${PIVOT.x + 42} ${H - 6} Z`}
          fill={matte('#6b7280')}
        />
        <rect
          x={PIVOT.x - 4.5}
          y={PIVOT.y}
          width={9}
          height={H - 20 - PIVOT.y}
          fill={metal('#94a3ad')}
        />
        <path
          d={`M${left.x} ${left.y} L${right.x} ${right.y}`}
          stroke="#5f6d75"
          strokeWidth={8}
          strokeLinecap="round"
        />
        <path
          d={`M${left.x} ${left.y - 1.5} L${right.x} ${right.y - 1.5}`}
          stroke="#c3cbd1"
          strokeWidth={2}
          strokeLinecap="round"
        />
        <Ball x={PIVOT.x} y={PIVOT.y} r={7} color="#c08a3e" />
        <Pan x={left.x} y={left.y + STRING} />
        <Pan x={right.x} y={right.y + STRING} />
        <g transform={`translate(${left.x} ${left.y + STRING})`}>
          <Pile protons={protons} neutrons={neutrons} />
        </g>
        <Nucleus
          x={right.x}
          y={r1(right.y + STRING - rests)}
          protons={nucleus.protons}
          neutrons={nucleus.neutrons}
          r={R}
        />
      </g>
    </svg>
  );
}
