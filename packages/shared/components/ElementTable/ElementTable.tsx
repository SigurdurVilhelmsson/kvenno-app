import { useRef, type KeyboardEvent, type ReactNode } from 'react';

import { capitalName, PERIODIC_TABLE, type Block } from '../../data/periodic-table';
import { cellOf, stepFrom, type Direction } from './tableMoves';

/**
 * The colour of each block, for a cell and for the subshell it fills where a configuration is
 * written beside the table. None is green, red, orange or blue: those are the verdict's, the
 * pick's and the answer's (`docs/game-ux-standard.md`). Darker text keeps each at 7:1 or more.
 */
export const BLOCK_PAINT: Record<Block, string> = {
  s: 'bg-violet-200 text-violet-950 border-violet-400',
  p: 'bg-teal-200 text-teal-950 border-teal-500',
  d: 'bg-yellow-200 text-yellow-950 border-yellow-500',
  f: 'bg-pink-200 text-pink-950 border-pink-400',
};
const PLAIN = 'bg-white text-warm-800 border-warm-300';

export interface ElementTableProps {
  /** What the table is for. For a table with nothing to pick, all that it shows, in words. */
  label: string;
  /** Which cells carry the colour of their block. None when left out. */
  painted?: (z: number) => boolean;
  /** The cell picked, ringed in orange. */
  picked?: number | null;
  /** Makes the cells a choice of one. A pick commits nothing: `Athuga` does. */
  onPick?: (z: number) => void;
  /** The element the question is about, ringed in a dark neutral. */
  asked?: number | null;
  /** Cells that are the answer, ringed in blue once it is out. */
  answers?: readonly number[];
  className?: string;
}

const KEYS: Record<string, Direction | undefined> = {
  ArrowLeft: 'before',
  ArrowRight: 'after',
  ArrowUp: 'up',
  ArrowDown: 'down',
};

const PERIODS = [1, 2, 3, 4, 5, 6, 7];
const GROUPS = Array.from({ length: 18 }, (_, i) => i + 1);

/**
 * All 118 elements on one screen, a phone's included: symbols alone, 18 columns that share the
 * width they are given. Lotukerfið's own table has 42 elements with numbers and masses in cells a
 * finger can hit, and scrolls sideways on a phone; here a student must see the whole shape at
 * once, since the shape is the subject. A cell on a phone is therefore about 18 by 24 px, and the
 * four 44 px arrows of `TableSteps` stand under the table to move the pick from where a finger
 * put it.
 *
 * With `onPick` the cells are one group of radio buttons: one tab stop, and the arrow keys move
 * the pick. Without it the table is a picture with `label` as its text.
 */
export function ElementTable({
  label,
  painted,
  picked = null,
  onPick,
  asked = null,
  answers = [],
  className = '',
}: ElementTableProps) {
  const cells = useRef(new Map<number, HTMLButtonElement>());

  const onKeyDown = (event: KeyboardEvent, z: number) => {
    const direction = KEYS[event.key];
    if (!direction || !onPick) return;
    event.preventDefault();
    const to = stepFrom(z, direction);
    if (to === null) return;
    onPick(to);
    cells.current.get(to)?.focus();
  };

  const looks = (z: number, block: Block) => {
    const ring =
      picked === z
        ? 'z-10 ring-3 ring-kvenno-orange'
        : answers.includes(z)
          ? 'z-10 ring-3 ring-sky-600'
          : asked === z
            ? 'z-10 ring-3 ring-warm-800'
            : '';
    return `relative flex min-w-0 items-center justify-center rounded-[3px] border text-[10px] font-semibold leading-none sm:rounded sm:text-xs lg:text-sm phone-land:text-[10px] ${
      painted?.(z) ? BLOCK_PAINT[block] : PLAIN
    } ${ring}`;
  };

  return (
    <div
      role={onPick ? 'radiogroup' : 'img'}
      aria-label={label}
      data-element-table
      className={`grid grid-cols-[0.7fr_repeat(18,minmax(0,1fr))] grid-rows-[12px_repeat(7,var(--cell))_6px_repeat(2,var(--cell))] gap-px [--cell:24px] sm:gap-0.5 sm:[--cell:32px] lg:[--cell:36px] phone-land:gap-px phone-land:[--cell:21px] ${className}`}
    >
      {/* Group numbers over the columns and period numbers beside the rows, the f rows' too. */}
      {GROUPS.map((group) => (
        <Edge key={`g${group}`} row={1} column={group + 1}>
          {group}
        </Edge>
      ))}
      {PERIODS.map((period) => (
        <Edge key={`p${period}`} row={period + 1} column={1}>
          {period}
        </Edge>
      ))}
      {[6, 7].map((period) => (
        <Edge key={`f${period}`} row={period + 4} column={3}>
          {period}
        </Edge>
      ))}
      {PERIODIC_TABLE.map((element) => {
        const { z, symbol, block, group } = element;
        const at = cellOf(element);
        // The grid has the group numbers over the periods, and a gap over the two f rows.
        const style = {
          gridRow: at.row + (group === null ? 2 : 1),
          gridColumn: at.column + 1,
        };
        if (!onPick) {
          return (
            <span key={z} data-z={z} aria-hidden="true" style={style} className={looks(z, block)}>
              {symbol}
            </span>
          );
        }
        return (
          <button
            key={z}
            ref={(cell) => {
              if (cell) cells.current.set(z, cell);
              else cells.current.delete(z);
            }}
            type="button"
            role="radio"
            aria-checked={picked === z}
            aria-label={`${capitalName(element)} (${symbol}), sætistala ${z}`}
            data-z={z}
            tabIndex={z === (picked ?? 1) ? 0 : -1}
            onClick={() => onPick(z)}
            onKeyDown={(event) => onKeyDown(event, z)}
            style={style}
            className={`${looks(z, block)} outline-none hover:border-warm-700 focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-warm-900`}
          >
            {symbol}
          </button>
        );
      })}
    </div>
  );
}

function Edge({ row, column, children }: { row: number; column: number; children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      style={{ gridRow: row, gridColumn: column }}
      className="flex min-w-0 items-center justify-center text-[9px] leading-none text-warm-600 sm:text-xs phone-land:text-[9px]"
    >
      {children}
    </span>
  );
}

export interface TableStepsProps {
  /** Where the pick stands; `null` before the first, and any arrow then goes to vetni. */
  z: number | null;
  onPick: (z: number) => void;
  className?: string;
}

const STEPS: { direction: Direction; sign: string; label: string }[] = [
  { direction: 'before', sign: '←', label: 'Frumefnið á undan' },
  { direction: 'after', sign: '→', label: 'Frumefnið á eftir' },
  { direction: 'up', sign: '↑', label: 'Upp í lotukerfinu' },
  { direction: 'down', sign: '↓', label: 'Niður í lotukerfinu' },
];

/** The four arrows that move a pick on the table: the way to a cell no finger can hit. */
export function TableSteps({ z, onPick, className = '' }: TableStepsProps) {
  return (
    <div role="group" aria-label="Færa um lotukerfið" className={`flex gap-1.5 ${className}`}>
      {STEPS.map(({ direction, sign, label }) => {
        const to = z === null ? 1 : stepFrom(z, direction);
        return (
          <button
            key={direction}
            type="button"
            aria-label={label}
            // Not `disabled`: the arrow that reaches the edge would lose the focus it holds.
            aria-disabled={to === null}
            onClick={() => {
              if (to !== null) onPick(to);
            }}
            className="flex h-11 min-w-11 flex-1 items-center justify-center rounded-lg border-2 border-warm-300 bg-white text-lg font-bold text-warm-700 transition-colors hover:border-warm-500 aria-disabled:cursor-not-allowed aria-disabled:opacity-40"
          >
            <span aria-hidden="true">{sign}</span>
          </button>
        );
      })}
    </div>
  );
}

export interface BlockKeyProps {
  /** Which blocks have their colour; the others stand grey, with `unshown` under the letter. */
  shown?: (block: Block) => boolean;
  /** What stands under each letter once it is shown. */
  text: (block: Block) => ReactNode;
  unshown?: ReactNode;
  className?: string;
}

/** The key to the four colours, in the order the subshells come: s, p, d, f. */
export function BlockKey({ shown = () => true, text, unshown, className = '' }: BlockKeyProps) {
  return (
    <ul className={`grid grid-cols-4 gap-1.5 text-center ${className}`}>
      {(['s', 'p', 'd', 'f'] as const).map((block) => (
        <li
          key={block}
          data-block-key={block}
          className={`rounded-lg border-2 px-1 py-1 text-xs leading-tight ${
            shown(block) ? BLOCK_PAINT[block] : 'border-dashed border-warm-300 text-warm-600'
          }`}
        >
          <span className="block text-base font-bold leading-tight">{block}</span>
          {shown(block) ? text(block) : unshown}
        </li>
      ))}
    </ul>
  );
}
