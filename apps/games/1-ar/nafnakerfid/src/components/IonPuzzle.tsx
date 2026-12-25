import { ionLabel, type Ion } from '../data/ions';
import { ROOM, chargeLeft, statusLine, type Counts } from '../data/jonapusl';

/** One charge is one row; a piece is as many rows tall as the ion has charges. */
const ROW = 20;
const WIDTH = 60;
const PEG = 8;
/** Between the two columns while a peg or a hole is still free. */
const APART = 12;
const EDGE = 1;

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
    { ion: plus, count: counts.cation, x: left, outline: pegged, look: 'fill-orange-200' },
    { ion: minus, count: counts.anion, x: right, outline: holed, look: 'fill-sky-200' },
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
      {pieces.map(({ ion, count, x, outline, look }) =>
        Array.from({ length: count }, (_, n) => {
          const y = n * rows(ion) * ROW;
          return (
            <g key={`${ion.id}-${n}`}>
              <path
                d={outline(x, y, rows(ion))}
                className={`${look} stroke-warm-600`}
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

const ATOM = { C: { r: 15, look: 'fill-warm-600' }, O: { r: 13, look: 'fill-red-400' } } as const;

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
        <circle
          key={x}
          cx={x}
          cy={17}
          r={ATOM[symbol].r}
          className={`${ATOM[symbol].look} stroke-warm-800`}
        />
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
