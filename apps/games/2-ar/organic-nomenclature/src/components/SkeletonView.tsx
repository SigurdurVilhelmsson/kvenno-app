import type { Ref } from 'react';

import { neighbours, type Skeleton } from '../utils/skeleton';
import { CARBON_BALL, MARKED_BALL, TEAL_BALL } from './balls';

/**
 * A carbon skeleton drawn on its grid: one shaded ball for each carbon and a line for each
 * bond. Three uses, one drawing:
 *
 *  - `onTap` with no `choose`: every carbon is a button that marks or unmarks it;
 *  - `onTap` with `choose`: only those carbons are buttons (the two ends of the chain);
 *  - no `onTap`: a picture, with its `label` saying what it shows.
 *
 * Only carbons are drawn, as in the textbook's skeleton drawings. A carbon's place on the
 * grid says nothing about its role, which is the point of the screen.
 */

interface Props {
  skeleton: Skeleton;
  /** What the drawing shows, for a screen reader. */
  label: string;
  /** Carbons the student has marked. */
  marked?: ReadonlySet<string>;
  /** The longest chain, once it has been found. */
  chain?: readonly string[];
  /** The numbers along the chain. */
  numbers?: ReadonlyMap<string, number>;
  /** The carbons that can be pressed, where not all can. */
  choose?: readonly string[];
  /** The one of `choose` that is picked. */
  chosen?: string | null;
  onTap?: (id: string) => void;
  /** A smaller drawing, for a picture nobody presses. */
  compact?: boolean;
  /** The drawing's own element, where focus goes when the student tries again. */
  rootRef?: Ref<HTMLDivElement>;
}

const DIRECTIONS: Array<{ dRow: number; dCol: number; word: string }> = [
  { dRow: 0, dCol: -1, word: 'til vinstri' },
  { dRow: 0, dCol: 1, word: 'til hægri' },
  { dRow: -1, dCol: 0, word: 'fyrir ofan' },
  { dRow: 1, dCol: 0, word: 'fyrir neðan' },
];

/** `til vinstri, til hægri og fyrir neðan`. */
const listed = (words: string[]): string =>
  words.length <= 1 ? words.join('') : `${words.slice(0, -1).join(', ')} og ${words.at(-1)}`;

export function SkeletonView({
  skeleton,
  label,
  marked,
  chain,
  numbers,
  choose,
  chosen,
  onTap,
  compact = false,
  rootRef,
}: Props) {
  // A cell is a touch target; the gap is the bond drawn between two carbons.
  const cell = compact ? 32 : 44;
  const gap = compact ? 10 : 14;
  const centre = (index: number) => index * (cell + gap) + cell / 2;
  const width = skeleton.cols * cell + (skeleton.cols - 1) * gap;
  const height = skeleton.rows * cell + (skeleton.rows - 1) * gap;

  const next = neighbours(skeleton);
  const at = new Map(skeleton.carbons.map((c) => [c.id, c]));
  const onChain = new Set(chain ?? []);
  const chainBond = (a: string, b: string) => {
    if (!chain) return false;
    const i = chain.indexOf(a);
    return i >= 0 && (chain[i + 1] === b || chain[i - 1] === b);
  };

  /** Where a carbon's bonds lead, in words: a grid has only four directions. */
  const bondsOf = (id: string): string => {
    const here = at.get(id)!;
    const words = DIRECTIONS.filter(({ dRow, dCol }) =>
      (next.get(id) ?? []).some((other) => {
        const there = at.get(other)!;
        return there.row === here.row + dRow && there.col === here.col + dCol;
      })
    ).map((d) => d.word);
    return `Tengist kolefni ${listed(words)}.`;
  };

  const picture = onTap === undefined;

  return (
    <div
      ref={rootRef}
      {...(picture ? { role: 'img' } : { role: 'group' })}
      aria-label={label}
      data-skeleton
      className="relative mx-auto outline-none"
      style={{ width, height }}
    >
      <svg
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
      >
        {skeleton.bonds.map(([a, b]) => {
          const from = at.get(a)!;
          const to = at.get(b)!;
          const inChain = chainBond(a, b);
          const bothMarked = !chain && marked?.has(a) && marked.has(b);
          return (
            <line
              key={`${a}|${b}`}
              x1={centre(from.col)}
              y1={centre(from.row)}
              x2={centre(to.col)}
              y2={centre(to.row)}
              strokeLinecap="round"
              className={
                inChain
                  ? 'stroke-teal-700'
                  : bothMarked
                    ? 'stroke-kvenno-orange'
                    : 'stroke-warm-500'
              }
              strokeWidth={inChain ? 6 : 5}
            />
          );
        })}
      </svg>
      {skeleton.carbons.map((carbon) => {
        const isMarked = !chain && (marked?.has(carbon.id) ?? false);
        const inChain = onChain.has(carbon.id);
        const number = numbers?.get(carbon.id);
        const pressable = !picture && (choose ? choose.includes(carbon.id) : true);
        const isChosen = chosen === carbon.id;
        // Orange is the student's own choice, as on every chip; teal is the chain once it
        // is right. An end that can be picked is drawn hollow and dashed, to say "press me".
        const [look, background] =
          isChosen || isMarked
            ? ['border-2 border-kvenno-orange text-warm-900', MARKED_BALL]
            : pressable && choose
              ? ['border-2 border-dashed border-teal-700 bg-white text-teal-800', undefined]
              : inChain
                ? ['border border-teal-900 text-white', TEAL_BALL]
                : ['border border-warm-800 text-white', CARBON_BALL];
        const style = {
          background,
          left: carbon.col * (cell + gap),
          top: carbon.row * (cell + gap),
          width: cell,
          height: cell,
        };
        const shape = `absolute flex items-center justify-center rounded-full font-bold ${
          compact ? 'text-sm' : 'text-base'
        } ${look}`;
        const badge =
          number !== undefined ? (
            <span
              aria-hidden="true"
              className={`absolute -top-2 -right-2 flex items-center justify-center rounded-full border border-teal-700 bg-white font-bold text-teal-800 ${
                compact ? 'h-4 min-w-4 text-[10px]' : 'h-5 min-w-5 text-[11px]'
              }`}
            >
              {number}
            </span>
          ) : null;
        const where = `röð ${carbon.row + 1}, dálkur ${carbon.col + 1}`;

        if (!pressable) {
          return (
            <span
              key={carbon.id}
              aria-hidden="true"
              data-cell={carbon.id}
              className={shape}
              style={style}
            >
              C{badge}
            </span>
          );
        }
        return (
          <button
            key={carbon.id}
            type="button"
            data-cell={carbon.id}
            aria-pressed={choose ? isChosen : isMarked}
            aria-label={
              choose ? `Endi keðjunnar, ${where}` : `Kolefni, ${where}. ${bondsOf(carbon.id)}`
            }
            onClick={() => onTap?.(carbon.id)}
            className={`${shape} transition-colors`}
            style={style}
          >
            C{badge}
          </button>
        );
      })}
    </div>
  );
}
