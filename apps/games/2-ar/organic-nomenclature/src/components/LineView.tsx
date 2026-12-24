import { useMemo, type Ref } from 'react';

import { BOND, layoutMolecule, MARGIN, type Point } from '../utils/layout';
import { neighbours, type Bond, type Molecule } from '../utils/molecule';
import { describeCarbon } from '../utils/nameSlots';

/**
 * A molecule as a line drawing, the way the class's naming booklet draws them: every end
 * and every corner of a line is a carbon, and no hydrogen is drawn. A small dot stands on
 * each carbon, since the carbons are what the student presses. An oxygen is written as its
 * letter, with its hydrogen where it has one (`OH`), and is never pressed: a name is built
 * on carbons. Three uses, one drawing:
 *
 *  - `onTap` with no `choose`: every carbon is a button that marks or unmarks it;
 *  - `onTap` with `choose`: only those carbons are buttons (where the numbering starts);
 *  - no `onTap`: a picture, with its `label` saying what it shows.
 *
 * Orange is the student's own mark, as on every chip. Teal is the chain or ring the name
 * is built on, once it is right.
 */

interface Props {
  mol: Molecule;
  /** What the drawing shows, for a screen reader. */
  label: string;
  /** Carbons the student has marked. */
  marked?: ReadonlySet<number>;
  /** The chain or ring the name is built on, once it has been found. */
  parent?: readonly number[];
  /** The numbers along the chain or round the ring. */
  numbers?: ReadonlyMap<number, number>;
  /** The carbons that can be pressed, where not all can. */
  choose?: readonly number[];
  /** Those of `choose` that are picked. */
  chosen?: readonly number[];
  onTap?: (id: number) => void;
  /** A smaller drawing, for a picture nobody presses. */
  compact?: boolean;
  /** The drawing's own element, where focus goes when the student tries again. */
  rootRef?: Ref<HTMLDivElement>;
}

/** The lines of one bond: one, two or three, side by side. */
function strokes(bond: Bond, from: Point, to: Point, gap: number): [Point, Point][] {
  if (bond.order === 1 || bond.aromatic) return [[from, to]];
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const across = { x: (-(to.y - from.y) / length) * gap, y: ((to.x - from.x) / length) * gap };
  const moved = (by: number): [Point, Point] => [
    { x: from.x + across.x * by, y: from.y + across.y * by },
    { x: to.x + across.x * by, y: to.y + across.y * by },
  ];
  return bond.order === 2 ? [moved(-0.5), moved(0.5)] : [moved(-1), moved(0), moved(1)];
}

export function LineView({
  mol,
  label,
  marked,
  parent,
  numbers,
  choose,
  chosen,
  onTap,
  compact = false,
  rootRef,
}: Props) {
  const bond = compact ? 33 : BOND;
  const layout = useMemo(
    () => layoutMolecule(mol, bond, compact ? 20 : MARGIN),
    [mol, bond, compact]
  );
  // A carbon's dot, and the round area that takes the press: as wide as a bond is long,
  // so two neighbours' areas meet and never overlap.
  const dot = compact ? 20 : 24;
  const reach = bond;

  const onParent = new Set(parent ?? []);
  const picture = onTap === undefined;

  // A line stops short of an oxygen's letter, so the letter stays readable.
  const lineEnd = (id: number, other: number): Point => {
    const to = layout.points[id];
    if (mol.atoms[id].element !== 'O') return to;
    const from = layout.points[other];
    const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    const cut = (compact ? 9 : 11) / length;
    return { x: to.x - (to.x - from.x) * cut, y: to.y - (to.y - from.y) * cut };
  };
  const letter = compact ? 12 : 14;

  return (
    <div
      ref={rootRef}
      {...(picture ? { role: 'img' } : { role: 'group' })}
      aria-label={label}
      data-line-drawing
      className="relative mx-auto outline-none"
      style={{ width: layout.width, height: layout.height }}
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        width={layout.width}
        height={layout.height}
        viewBox={`0 0 ${layout.width} ${layout.height}`}
      >
        {mol.bonds.map((each) => {
          const inParent = onParent.has(each.a) && onParent.has(each.b);
          const bothMarked = !parent && (marked?.has(each.a) ?? false) && marked!.has(each.b);
          const plain = each.order === 1 || each.aromatic;
          const width = inParent ? 5 : bothMarked ? 4 : 3;
          return strokes(each, lineEnd(each.a, each.b), lineEnd(each.b, each.a), plain ? 0 : 6).map(
            ([from, to], index) => (
              <line
                key={`${each.a}|${each.b}|${index}`}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                strokeLinecap="round"
                className={
                  inParent
                    ? 'stroke-teal-700'
                    : bothMarked
                      ? 'stroke-kvenno-orange'
                      : 'stroke-warm-400'
                }
                strokeWidth={plain ? width : Math.min(width, 3)}
              />
            )
          );
        })}
        {mol.rings.map((ring, index) =>
          mol.atoms[ring[0]].aromatic ? (
            <circle
              key={`ring-${index}`}
              cx={layout.centres[index].x}
              cy={layout.centres[index].y}
              r={bond * 0.55}
              fill="none"
              className="stroke-warm-400"
              strokeWidth={2}
            />
          ) : null
        )}
      </svg>
      {mol.atoms.map(({ id, element }) => {
        if (element === 'O') {
          // The letter O stands on the oxygen's own place. An OH group's H stands on the
          // far side of it from the carbon, as it is written by hand: `OH`, or `HO` where
          // the carbon is to the right.
          const next = neighbours(mol, id);
          const hydroxyl = next.length === 1 && next[0].bond.order === 1;
          const at = layout.points[id];
          const carbonToTheRight = hydroxyl && layout.points[next[0].atom].x > at.x + 1;
          return (
            <span
              key={id}
              aria-hidden="true"
              data-oxygen={hydroxyl ? 'OH' : 'O'}
              className="pointer-events-none absolute font-bold leading-none text-warm-900"
              style={{
                fontSize: letter,
                top: at.y - letter / 2,
                ...(carbonToTheRight
                  ? { left: at.x + letter * 0.39, transform: 'translateX(-100%)' }
                  : { left: at.x - letter * 0.39 }),
              }}
            >
              {hydroxyl ? (carbonToTheRight ? 'HO' : 'OH') : 'O'}
            </span>
          );
        }
        const isMarked = !parent && (marked?.has(id) ?? false);
        const inParent = onParent.has(id);
        const number = numbers?.get(id);
        const pressable = !picture && (choose ? choose.includes(id) : true);
        const isChosen = chosen?.includes(id) ?? false;
        // A carbon that can be picked is drawn hollow and dashed, to say "press me".
        const look =
          isChosen || isMarked
            ? 'border-kvenno-orange bg-orange-50 text-warm-900'
            : pressable && choose
              ? 'border-dashed border-teal-700 bg-white text-teal-800'
              : inParent
                ? 'border-teal-700 bg-teal-700 text-white'
                : 'border-warm-400 bg-white text-warm-700';
        const point = layout.points[id];
        const face = (
          <span
            aria-hidden="true"
            className={`flex items-center justify-center rounded-full border-2 font-bold leading-none ${
              compact ? 'text-[11px]' : 'text-xs'
            } ${look}`}
            style={{ width: dot, height: dot }}
          >
            {number ?? ''}
          </span>
        );

        if (!pressable) {
          return (
            <span
              key={id}
              data-atom={id}
              className="absolute"
              style={{ left: point.x - dot / 2, top: point.y - dot / 2 }}
            >
              {face}
            </span>
          );
        }
        return (
          <button
            key={id}
            type="button"
            data-atom={id}
            aria-pressed={choose ? isChosen : isMarked}
            aria-label={describeCarbon(mol, id, number)}
            onClick={() => onTap?.(id)}
            className="absolute flex items-center justify-center rounded-full"
            style={{
              left: point.x - reach / 2,
              top: point.y - reach / 2,
              width: reach,
              height: reach,
            }}
          >
            {face}
          </button>
        );
      })}
    </div>
  );
}
