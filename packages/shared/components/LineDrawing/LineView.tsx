import { Fragment, useMemo, type Ref } from 'react';

import { hydrogensOn, neighbours, type Bond, type Molecule } from '../../engine/molecule';
import {
  BOND,
  HYDROGEN_MARGIN,
  hydrogenPoints,
  layoutMolecule,
  MARGIN,
  SMALL_BOND,
  SMALL_MARGIN,
  type Point,
} from '../../engine/moleculeLayout';
import { describeCarbon } from '../../engine/moleculeWords';

/**
 * A molecule as a line drawing, the way the class's naming booklet draws them: every end
 * and every corner of a line is a carbon, and no hydrogen is drawn. A small dot stands on
 * each carbon, since the carbons are what the student presses. Any other atom is written as
 * its letters, with its hydrogens where it has some (`OH`, `NH₂`), and is never pressed.
 * Three uses, one drawing:
 *
 *  - `onTap` with no `choose`: every carbon is a button that marks or unmarks it;
 *  - `onTap` with `choose`: only those carbons are buttons (where the numbering starts);
 *    with `carbonLabel` as well, a press does something there and marks nothing;
 *  - no `onTap`: a picture, with its `label` saying what it shows.
 *
 * Orange is the student's own mark, as on every chip. Teal is what has been settled: the chain
 * or ring a name is built on, or the word on a carbon (`tags`) once it is right.
 *
 * Written for Lífræn nafnagift, and moved here when VSEPR-rúmfræði needed the same drawings.
 */

export interface LineViewProps {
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
  /** What a carbon's button is called, where a press changes the molecule itself. */
  carbonLabel?: (id: number) => string;
  /** A short word on a carbon in place of its number: `sp²`. */
  tags?: ReadonlyMap<number, string>;
  /** The tags are the answer, not the student's own. */
  tagsSettled?: boolean;
  /**
   * The hydrogens a line drawing leaves out. `drawn` gives each one a line and a letter, those
   * of an OH group too. `room` leaves the space for them, so that the drawing stands still when
   * they come.
   */
  hydrogens?: 'room' | 'drawn';
  /** Carbons that are the answer: filled teal, with a star. */
  starred?: ReadonlySet<number>;
  /** Colour each line by its bond: σ dark, π blue. Two lines are one of each. */
  kinds?: boolean;
  /** A smaller drawing, for a picture nobody presses. */
  compact?: boolean;
  /**
   * The dot on each carbon. `false` where no carbon is pressed or numbered: the drawing is then
   * lines and letters alone, as in a book.
   */
  dots?: boolean;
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

/** Which of a bond's lines is the σ bond: the first of two, the middle one of three. */
const isSigma = (bond: Bond, line: number) => line === (bond.order === 3 ? 1 : 0);

const SIGMA = 'stroke-warm-600';
const PI = 'stroke-blue-500';

export function LineView({
  mol,
  label,
  marked,
  parent,
  numbers,
  choose,
  chosen,
  onTap,
  carbonLabel,
  tags,
  tagsSettled = false,
  hydrogens,
  starred,
  kinds = false,
  compact = false,
  dots = true,
  rootRef,
}: LineViewProps) {
  const bond = compact ? SMALL_BOND : BOND;
  const margin = hydrogens ? HYDROGEN_MARGIN : compact ? SMALL_MARGIN : MARGIN;
  const layout = useMemo(() => layoutMolecule(mol, bond, margin), [mol, bond, margin]);
  const drawnIn = useMemo(
    () => (hydrogens === 'drawn' ? hydrogenPoints(mol, layout) : []),
    [mol, layout, hydrogens]
  );
  // A carbon's dot, and the round area that takes the press: as wide as a bond is long,
  // so two neighbours' areas meet and never overlap.
  const dot = tags ? 28 : compact ? 20 : 24;
  const reach = bond;

  const onParent = new Set(parent ?? []);
  const picture = onTap === undefined;

  // A line stops short of a letter, so the letter stays readable.
  const lineEnd = (id: number, other: number): Point => {
    const to = layout.points[id];
    if (mol.atoms[id].element === 'C') return to;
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
          const bothMarked =
            !parent && !tags && (marked?.has(each.a) ?? false) && marked!.has(each.b);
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
                data-bond={kinds ? (isSigma(each, index) ? 'sigma' : 'pi') : undefined}
                className={
                  kinds
                    ? isSigma(each, index)
                      ? SIGMA
                      : PI
                    : inParent
                      ? 'stroke-teal-700'
                      : bothMarked
                        ? 'stroke-kvenno-orange'
                        : dots
                          ? 'stroke-warm-400'
                          : 'stroke-warm-600'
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
              className={dots ? 'stroke-warm-400' : 'stroke-warm-600'}
              strokeWidth={2}
            />
          ) : null
        )}
        {drawnIn.map(({ atom, point }, index) => {
          // From the edge of the atom's dot or letter to the edge of the H.
          const from = layout.points[atom];
          const length = Math.hypot(point.x - from.x, point.y - from.y);
          const along = (at: number): Point => ({
            x: from.x + ((point.x - from.x) * at) / length,
            y: from.y + ((point.y - from.y) * at) / length,
          });
          const start = along(mol.atoms[atom].element === 'C' ? (dots ? dot / 2 : 0) : 9);
          const end = along(length - 7);
          return (
            <line
              key={`h${index}`}
              data-hydrogen-bond={atom}
              data-bond={kinds ? 'sigma' : undefined}
              x1={start.x}
              y1={start.y}
              x2={end.x}
              y2={end.y}
              strokeLinecap="round"
              className={kinds ? SIGMA : 'stroke-warm-400'}
              strokeWidth={2.5}
            />
          );
        })}
      </svg>
      {drawnIn.map(({ point }, index) => (
        <span
          key={index}
          aria-hidden="true"
          data-hydrogen
          className="pointer-events-none absolute text-xs font-bold leading-none text-warm-900"
          style={{ left: point.x, top: point.y, transform: 'translate(-50%, -50%)' }}
        >
          H
        </span>
      ))}
      {mol.atoms.map(({ id, element }) => {
        if (element !== 'C') {
          // The element's own letters stand on the atom's place, and its hydrogens after
          // them: `OH`, `NH₂`. At the left end of a drawing they are written the other way
          // round, `HO` and `H₂N`, as by hand, so that the bond meets the atom and not its
          // hydrogens. On a nitrogen between two carbons the H stands on the side its bonds
          // leave free, which may be above or below it.
          const next = neighbours(mol, id);
          const at = layout.points[id];
          const count = hydrogensOn(mol, id);
          const carried = count === 0 || hydrogens === 'drawn' ? '' : count === 1 ? 'H' : 'H₂';
          // The way out from the bonds: away from the middle of the atom's neighbours.
          const mean = (axis: 'x' | 'y') =>
            next.reduce((sum, { atom }) => sum + layout.points[atom][axis], 0) / next.length;
          const out = { x: at.x - mean('x'), y: at.y - mean('y') };
          const stacked = carried !== '' && next.length > 1 && Math.abs(out.y) > Math.abs(out.x);
          const reversed = (carried !== '' || element === 'NO₂') && !stacked && out.x < -1;
          const written = stacked
            ? element
            : reversed
              ? element === 'NO₂'
                ? 'O₂N'
                : `${carried}${element}`
              : `${element}${carried}`;
          const half = letter * (element === 'I' ? 0.14 : element.length === 2 ? 0.55 : 0.39);
          const style = {
            fontSize: letter,
            top: at.y - letter / 2,
            ...(reversed
              ? { left: at.x + half, transform: 'translateX(-100%)' }
              : { left: at.x - half }),
          };
          const look =
            'pointer-events-none absolute whitespace-nowrap font-bold leading-none text-warm-900';
          return (
            <Fragment key={id}>
              <span
                aria-hidden="true"
                data-letter={`${element}${carried}`}
                className={look}
                style={style}
              >
                {written}
              </span>
              {stacked && (
                <span
                  aria-hidden="true"
                  className={look}
                  style={{ ...style, top: at.y - letter / 2 + (out.y > 0 ? letter : -letter) }}
                >
                  {carried}
                </span>
              )}
            </Fragment>
          );
        }
        if (!dots) return null;
        const isMarked = !parent && (marked?.has(id) ?? false);
        const inParent = onParent.has(id);
        const number = numbers?.get(id);
        const pressable = !picture && (choose ? choose.includes(id) : true);
        const isChosen = chosen?.includes(id) ?? false;
        const tag = tags?.get(id);
        // A carbon that can be picked is drawn hollow and dashed, to say "press me".
        const isStarred = starred?.has(id) ?? false;
        const look = isStarred
          ? 'border-teal-700 bg-teal-700 text-white'
          : tags
            ? tagsSettled
              ? 'border-teal-700 bg-white text-teal-800'
              : tag !== undefined
                ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                : 'border-dashed border-teal-700 bg-white text-teal-800'
            : isChosen || isMarked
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
              compact || tags ? 'text-[11px]' : 'text-xs'
            } ${look}`}
            style={{ width: dot, height: dot }}
          >
            {isStarred ? '*' : (tag ?? number ?? '')}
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
            aria-pressed={carbonLabel ? undefined : choose ? isChosen : isMarked}
            aria-label={carbonLabel ? carbonLabel(id) : describeCarbon(mol, id, number)}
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
