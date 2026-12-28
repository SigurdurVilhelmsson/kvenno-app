import { Ball, lighter } from '@shared/components';

import { ATOMS } from '../data/klukkan';
import { LEAD, WHOLE } from './colors';

/** The order the atoms turn to lead in: mixed, and always the same. */
const ORDER = Array.from({ length: ATOMS }, (_, i) => i).sort((a, b) => deal(a) - deal(b));
function deal(i: number) {
  return Math.abs(Math.sin((i + 1) * 12.9898) * 43758.5453) % 1;
}
/** When each atom turns: the first in the order has rank 0. */
const RANK = ORDER.reduce<number[]>((ranks, atom, rank) => {
  ranks[atom] = rank;
  return ranks;
}, []);

const CELL = 22;
const SIDE = Math.sqrt(ATOMS);
const EDGE = 14;
/** The crystal's width and height in its own units. */
export const CRYSTAL_SIZE = SIDE * CELL + 2 * EDGE;

/** A crystal cut open: uranium atoms, and the lead atoms some of them have become. */
export function BergKristall({ lead, x = 0, y = 0 }: { lead: number; x?: number; y?: number }) {
  const s = CRYSTAL_SIZE;
  const cut = 26;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path
        d={`M${cut} 2 H${s - cut} L${s - 2} ${cut} V${s - cut} L${s - cut} ${s - 2} H${cut} L2 ${s - cut} V${cut} Z`}
        fill={lighter('#c9b8d8', 0.55)}
        stroke="#8d7aa3"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {RANK.map((rank, i) => {
        const isLead = rank < lead;
        return (
          <Ball
            key={i}
            x={EDGE + CELL * ((i % SIDE) + 0.5)}
            y={EDGE + CELL * (Math.floor(i / SIDE) + 0.5)}
            r={9}
            color={isLead ? LEAD : WHOLE}
          />
        );
      })}
    </g>
  );
}

/** What the two colours are. */
export const CRYSTAL_KEYS = [
  { color: WHOLE, name: 'Úran-235' },
  { color: LEAD, name: 'Blý-207' },
];
