import { Ball, GLASS_LINE, Shadow, darker, lighter, matte, paper, token } from '@shared/components';

import { ionLabel, type Ion } from '../data/ions';
import { ROOM, chargeLeft, statusLine, type Counts } from '../data/jonapusl';

/** One charge is one row; a piece is as many rows tall as the ion has charges. */
const ROW = 20;
const WIDTH = 60;
const PEG = 8;
/** Between the two columns while a peg or a hole is still free. */
const APART = 12;
const EDGE = 1;
const PLUS = '#fcc48c';
const MINUS = '#a5d8f3';

const rows = (ion: Ion) => Math.abs(ion.charge);

/** A cation's outline: straight on the left, one peg on the right for each charge. */
function pegged(x: number, y: number, count: number): string {
  const pegs = Array.from(
    { length: count },
    (_, n) => `V${y + n * ROW + 5}h${PEG}v${ROW - 10}h${-PEG}`
  ).join('');
  return `M${x} ${y + EDGE}H${x + WIDTH}${pegs}V${y + count * ROW - EDGE}H${x}Z`;
}

/** An anion's outline: one hole on the left for each charge, straight on the right. */
function holed(x: number, y: number, count: number): string {
  const holes = Array.from(
    { length: count },
    (_, n) => `V${y + (count - n) * ROW - 5}h${PEG}v${10 - ROW}h${-PEG}`
  ).join('');
  return `M${x} ${y + EDGE}H${x + WIDTH}V${y + count * ROW - EDGE}H${x}${holes}Z`;
}

interface PuzzleProps {
  plus: Ion;
  minus: Ion;
  counts: Counts;
  /** Rows the picture keeps free, so that it is as tall whatever is laid down. */
  room?: number;
  className?: string;
}

/**
 * The ions as pieces. They stand apart until every peg has a hole and every hole a peg. The label
 * says which pieces lie there and whether they close, never the formula: a page may be asking for it.
 */
export function IonPuzzle({ plus, minus, counts, room = ROOM, className = '' }: PuzzleProps) {
  const gap = chargeLeft(plus, minus, counts) === 0 ? 0 : APART;
  const left = (APART - gap) / 2;
  const right = left + WIDTH + gap;
  const pieces = [
    { ion: plus, count: counts.cation, x: left, outline: pegged, color: PLUS },
    { ion: minus, count: counts.anion, x: right, outline: holed, color: MINUS },
  ];
  return (
    <svg
      viewBox={`-1 0 ${2 * WIDTH + APART + 2} ${room * ROW}`}
      role="img"
      aria-label={`${counts.cation} ${ionLabel(plus)} og ${counts.anion} ${ionLabel(minus)}. ${
        gap === 0 ? 'Allt passar.' : statusLine(plus, minus, counts)
      }`}
      className={`mx-auto block max-w-full ${className}`}
      style={{ height: room * ROW }}
      data-ion-puzzle
    >
      {pieces.map(({ ion, count, x, outline, color }) =>
        Array.from({ length: count }, (_, n) => {
          const y = n * rows(ion) * ROW;
          return (
            <g key={`${ion.id}-${n}`}>
              <path
                d={outline(x, y, rows(ion))}
                fill={paper(color)}
                stroke={darker(color, 0.5)}
                strokeWidth={1}
                strokeLinejoin="round"
              />
              <text
                x={x + WIDTH / 2 + (ion.charge < 0 ? PEG / 2 : 0)}
                y={y + (rows(ion) * ROW) / 2}
                textAnchor="middle"
                dominantBaseline="central"
                className="fill-warm-900 text-[13px] font-semibold"
              >
                {ionLabel(ion)}
              </text>
            </g>
          );
        })
      )}
    </svg>
  );
}

/** Grains on the heap's face, for a powder that is not one smooth lump. */
const GRAINS = [
  [44, 28],
  [52, 22],
  [57, 29],
  [63, 16],
  [66, 24],
  [73, 20],
  [77, 28],
  [85, 25],
  [90, 29],
];

/** An oxide as it looks in the lab, a powder on a watch glass. It is as tall as two rows of pieces. */
export function OxideHeap({ color, label }: { color: string; label: string }) {
  return (
    <svg
      viewBox={`-1 0 ${2 * WIDTH + APART + 2} ${2 * ROW}`}
      role="img"
      aria-label={label}
      className="mx-auto block max-w-full"
      style={{ height: 2 * ROW }}
      data-oxide-heap
    >
      <Shadow x={66} y={37} width={76} />
      <path d="M16 23 Q66 46 116 23 Q66 31 16 23 Z" fill="#e9f1f5" />
      <path
        d="M35 30 Q50 11 66 9 Q82 11 97 30 Q66 37 35 30 Z"
        fill={matte(color)}
        stroke={darker(color, 0.35)}
        strokeWidth={0.8}
      />
      {GRAINS.map(([x, y], i) => (
        <Ball key={x} x={x} y={y} r={1.1} color={(i % 2 ? darker : lighter)(color, 0.08)} />
      ))}
      <path d="M16 23 Q66 46 116 23" fill="none" stroke={GLASS_LINE} strokeWidth={1.8} />
    </svg>
  );
}

const ATOM = { C: { r: 15, color: '#57534e' }, O: { r: 13, color: '#dc2626' } } as const;

/** A molecule of one carbon atom and one or two oxygen atoms: atoms that share, and no charges. */
export function CarbonOxide({ oxygens }: { oxygens: 1 | 2 }) {
  const atoms =
    oxygens === 1
      ? ([
          ['C', 39],
          ['O', 62],
        ] as const)
      : ([
          ['O', 27],
          ['C', 50],
          ['O', 73],
        ] as const);
  return (
    <svg viewBox="0 0 100 34" aria-hidden="true" className="mx-auto block h-9">
      {atoms.map(([symbol, x]) => (
        <circle key={x} cx={x} cy={17} r={ATOM[symbol].r} fill={token(ATOM[symbol].color)} />
      ))}
      {atoms.map(([symbol, x]) => (
        <text
          key={x}
          x={x}
          y={17}
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-white text-[12px] font-bold"
        >
          {symbol}
        </text>
      ))}
    </svg>
  );
}
