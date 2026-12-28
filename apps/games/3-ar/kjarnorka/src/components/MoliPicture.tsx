import { Ball, NEUTRON_COLOR, ball } from '@shared/components';

import { NEUTRONS } from '../data/kedja';
import { CURVE, FUEL, POINT } from './colors';

const W = 400;
const H = 176;
const CENTER = { x: 88, y: 88 };
const BARS = { left: 196, right: 392, foot: 148, top: 34 };

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Which of the ten neutrons, going round, are the first to hit: far from each other. */
const HIT_ORDER = [0, 5, 2, 7, 4, 9, 1, 6, 3, 8] as const;

interface MoliPictureProps {
  /** 1 to 5: the size of the lump. */
  amount: number;
  /** How many of the ten neutrons split a nucleus. */
  hits: number;
  rounds: readonly number[];
  label: string;
}

/**
 * A lump of uranium with ten neutrons on their way from its middle, some to a new nucleus and
 * some out through the surface, and beside it how many nuclei split in each round.
 */
export function MoliPicture({ amount, hits, rounds, label }: MoliPictureProps) {
  const lump = 26 + 8 * amount;
  const hitting = new Set<number>(HIT_ORDER.slice(0, hits));
  const at = (turn: number, far: number) => ({
    x: r1(CENTER.x + far * Math.cos(turn)),
    y: r1(CENTER.y + far * Math.sin(turn)),
  });
  // The tallest bar of the largest lump just fits.
  const tallest = Math.max(...rounds, 506);
  const wide = (BARS.right - BARS.left) / rounds.length;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={label}>
      <g aria-hidden="true">
        <circle cx={CENTER.x} cy={CENTER.y} r={lump} fill={ball('#a3b18a')} opacity={0.55} />
        {Array.from({ length: NEUTRONS }, (_, i) => {
          const turn = (i * 2 * Math.PI) / NEUTRONS - Math.PI / 2;
          const hit = hitting.has(i);
          const from = at(turn, 13);
          const to = at(turn, hit ? lump * 0.62 - 6 : 80);
          return (
            <g key={i}>
              <path
                d={`M${from.x} ${from.y} L${to.x} ${to.y}`}
                stroke={hit ? POINT : '#78716c'}
                strokeWidth={2}
                strokeDasharray={hit ? undefined : '4 3'}
              />
              {hit ? (
                <Ball {...at(turn, lump * 0.62)} r={6.5} color={FUEL} />
              ) : (
                <Ball {...at(turn, 82)} r={4} color={NEUTRON_COLOR} />
              )}
            </g>
          );
        })}
        <Ball x={CENTER.x} y={CENTER.y} r={9} color={FUEL} />
      </g>
      <g aria-hidden="true" fontSize={13} fill="#44403c">
        <text x={(BARS.left + BARS.right) / 2} y={13} textAnchor="middle">
          Klofnanir í hverri umferð
        </text>
        {rounds.map((count, i) => {
          const height = r1(((BARS.foot - BARS.top) * count) / tallest);
          const x = BARS.left + wide * (i + 0.5);
          return (
            <g key={i} textAnchor="middle">
              <rect
                x={r1(x - wide * 0.34)}
                y={r1(BARS.foot - height)}
                width={r1(wide * 0.68)}
                height={height}
                rx={2}
                fill={CURVE}
              />
              <text x={r1(x)} y={r1(BARS.foot - height - 5)} fontWeight={700}>
                {count}
              </text>
              <text x={r1(x)} y={BARS.foot + 16}>
                {i + 1}.
              </text>
            </g>
          );
        })}
        <path d={`M${BARS.left} ${BARS.foot} H${BARS.right}`} stroke="#78716c" />
      </g>
    </svg>
  );
}
