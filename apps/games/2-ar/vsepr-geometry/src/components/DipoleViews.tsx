import { drawingLabel, sumLabel, type SkautunItem } from '../data/skautun';
import {
  bondDepth,
  bondMoments,
  magnitude,
  netMoment,
  project,
  sitesOf,
  type Point,
  type PolarMolecule,
  type Vec3,
  polarity,
} from '../utils/dipoles';

/** The drawings' pens: the theme's warm ink, its orange for a tengisvægi and teal for a sum. */
const INK = '#2e2823';
const BOND = '#5c534a';
const MOMENT = '#d35a15';
const SUM = '#0f766e';

/** One bond length on screen, centre to centre. */
const BOND_LENGTH = 66;
/**
 * The same in a shape with one bond toward the reader and one away. Those two are drawn
 * foreshortened, so the whole drawing is a little larger and they keep room for an arrow.
 */
const BOND_LENGTH_SLANTED = 78;
/** The white disc an atom's symbol stands on. */
const ATOM = 12;
/** The longest arrow of a drawing: most of the visible part of a bond drawn in the page. */
const LONGEST = BOND_LENGTH - 2 * ATOM - 4;
/** Half the gap between the two lines of a double bond. */
const DOUBLE = 3;

const bondLength = (shape: PolarMolecule['shape']) =>
  shape === 'tetrahedral' || shape === 'trigonal-pyramidal' ? BOND_LENGTH_SLANTED : BOND_LENGTH;

/**
 * Arrow length for one unit of electronegativity difference. A molecule's own scale sets its
 * largest tengisvægi to the longest arrow that fits a bond, so the arrows of methane (0,4 each)
 * are as easy to read as those of SF₆ (1,5 each). Lengths compare within a drawing, which is
 * all a sum needs; two drawings meant to be compared are given one scale (`scaleOf` of both).
 */
export function scaleOf(...molecules: PolarMolecule[]): number {
  const largest = Math.max(...molecules.flatMap((m) => bondMoments(m).map((b) => b.size)));
  return largest === 0 ? 0 : LONGEST / largest;
}

const add = (a: Point, b: Point): Point => ({ x: a.x + b.x, y: a.y + b.y });
const times = (a: Point, k: number): Point => ({ x: a.x * k, y: a.y * k });
const length = (a: Point) => Math.hypot(a.x, a.y);
const unit = (a: Point): Point => (length(a) === 0 ? { x: 0, y: -1 } : times(a, 1 / length(a)));
const turn = (a: Point, degrees: number): Point => {
  const t = (degrees * Math.PI) / 180;
  return {
    x: a.x * Math.cos(t) - a.y * Math.sin(t),
    y: a.x * Math.sin(t) + a.y * Math.cos(t),
  };
};
const perpendicular = (a: Point): Point => ({ x: -a.y, y: a.x });
const n = (value: number) => Math.round(value * 100) / 100;

/** The smallest box around a set of points, with a margin. */
function boxOf(points: Point[], margin: number) {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const minX = Math.min(...xs) - margin;
  const minY = Math.min(...ys) - margin;
  const width = Math.max(...xs) + margin - minX;
  const height = Math.max(...ys) + margin - minY;
  return { minX: n(minX), minY: n(minY), width: n(width), height: n(height) };
}

/** A straight arrow. A short one keeps its head and loses its shaft. */
function Arrow({
  from,
  to,
  color,
  weight,
}: {
  from: Point;
  to: Point;
  color: string;
  weight: number;
}) {
  const along = { x: to.x - from.x, y: to.y - from.y };
  const size = length(along);
  if (size < 0.5) return null;
  const dir = unit(along);
  const head = Math.min(weight * 2.6, size * 0.6);
  const half = Math.min(weight * 1.5, head * 0.7);
  const neck = add(to, times(dir, -head));
  const side = times(perpendicular(dir), half);
  const corners = [to, add(neck, side), add(neck, times(side, -1))];
  return (
    <g>
      <line
        x1={n(from.x)}
        y1={n(from.y)}
        x2={n(neck.x)}
        y2={n(neck.y)}
        stroke={color}
        strokeWidth={weight}
        strokeLinecap="round"
      />
      <polygon points={corners.map((c) => `${n(c.x)},${n(c.y)}`).join(' ')} fill={color} />
    </g>
  );
}

export interface AngleMark {
  /** The two bonds the angle is between, as places in the molecule's list of atoms. */
  between: [number, number];
  /** What is written at the arc: `109,5°`. */
  label: string;
}

interface MoleculeDrawingProps {
  molecule: PolarMolecule;
  /** What a screen reader is told in place of the drawing. */
  label: string;
  /**
   * Draw each bond's tengisvægi on it. In a question the arrows are the answer, so they come
   * with the last verdict and not before.
   */
  arrows?: boolean;
  /** Other corners than the shape's own: a formula laid flat on paper, or a measured angle. */
  sites?: readonly Vec3[];
  angle?: AngleMark;
  /** Arrow length per unit of difference, where two drawings share a scale. */
  scale?: number;
  className?: string;
}

/**
 * A molecule as a textbook draws it: symbols joined by lines (two for a double bond), a wedge
 * for a bond toward the reader and dashes for one away, and the central atom's lone pairs as
 * dots. A bond in the page is the same length in every drawing of a shape.
 */
export function MoleculeDrawing({
  molecule,
  label,
  arrows = false,
  sites,
  angle,
  scale,
  className = '',
}: MoleculeDrawingProps) {
  const perUnit = scale ?? scaleOf(molecule);
  const corners = sites ?? sitesOf(molecule);
  if (corners.length !== molecule.outer.length) {
    throw new Error(`${molecule.formula}: ${corners.length} corners for its atoms`);
  }
  const centre: Point = { x: 0, y: 0 };
  // A formula laid flat on paper has no bond out of the page, whatever the molecule's shape.
  const bond = corners.every((site) => bondDepth(site) === 'plane')
    ? BOND_LENGTH
    : bondLength(molecule.shape);
  const atoms = corners.map((site, i) => ({
    symbol: molecule.outer[i],
    at: times(project(molecule.shape, site), bond),
    depth: bondDepth(site),
    order: molecule.bonds?.[i] ?? 1,
  }));

  // Lone pairs stand on the side the bonds leave free.
  const away = unit(
    times(
      atoms.reduce((sum, a) => add(sum, unit(a.at)), centre),
      -1
    )
  );
  const pairDirections =
    molecule.lonePairs === 0
      ? []
      : molecule.lonePairs === 1
        ? [away]
        : [turn(away, -42), turn(away, 42)];
  const pairs = pairDirections.map((dir) => {
    const middle = times(dir, ATOM + 5);
    const side = times(perpendicular(dir), 4.5);
    return [add(middle, side), add(middle, times(side, -1))];
  });

  // The arc of a marked angle, and where its size is written.
  const arc = (() => {
    if (!angle) return null;
    const [a, b] = angle.between.map((i) => unit(atoms[i].at));
    const cross = a.x * b.y - a.y * b.x;
    const radius = 25;
    const start = times(a, radius);
    const end = times(b, radius);
    const bisector = unit(add(a, b));
    return {
      path: `M ${n(start.x)} ${n(start.y)} A ${radius} ${radius} 0 0 ${cross > 0 ? 1 : 0} ${n(end.x)} ${n(end.y)}`,
      text: times(bisector, radius + 17),
    };
  })();

  // Arrows lie on the bonds, between the atoms, so they add nothing to the picture's size.
  const moments = arrows
    ? bondMoments(molecule).flatMap((moment, i) => {
        if (moment.toward === null) return [];
        const middle = times(atoms[i].at, 0.5);
        // The arrow runs along the drawn bond, so a bond given other corners keeps its arrow.
        const outward = moment.toward === molecule.central ? -1 : 1;
        const along = times(
          unit(atoms[i].at),
          (outward * moment.size * perUnit * length(atoms[i].at)) / BOND_LENGTH
        );
        // (Divided by the plain bond length on purpose: a larger drawing has longer arrows.)
        return [{ from: add(middle, times(along, -0.5)), to: add(middle, times(along, 0.5)) }];
      })
    : [];

  const extent = [
    ...[centre, ...atoms.map((a) => a.at)].flatMap((p) => [
      { x: p.x - ATOM, y: p.y - ATOM },
      { x: p.x + ATOM, y: p.y + ATOM },
    ]),
    ...pairs.flat().map((p) => ({ x: p.x, y: p.y - 3 })),
    ...pairs.flat().map((p) => ({ x: p.x, y: p.y + 3 })),
    ...(arc
      ? [
          { x: arc.text.x - 24, y: arc.text.y - 9 },
          { x: arc.text.x + 24, y: arc.text.y + 9 },
        ]
      : []),
  ];
  const box = boxOf(extent, 3);

  return (
    <svg
      viewBox={`${box.minX} ${box.minY} ${box.width} ${box.height}`}
      width={box.width}
      height={box.height}
      role="img"
      aria-label={label}
      className={`block h-auto max-w-full ${className}`}
    >
      {atoms.map((atom, i) => {
        if (atom.depth === 'front') {
          const side = times(perpendicular(unit(atom.at)), 4.5);
          const wedge = [centre, add(atom.at, side), add(atom.at, times(side, -1))];
          return (
            <polygon
              key={i}
              points={wedge.map((c) => `${n(c.x)},${n(c.y)}`).join(' ')}
              fill={BOND}
              data-bond="front"
            />
          );
        }
        if (atom.order === 2) {
          const side = times(perpendicular(unit(atom.at)), DOUBLE);
          return (
            <g key={i} data-bond="double">
              {[side, times(side, -1)].map((off, j) => (
                <line
                  key={j}
                  x1={n(off.x)}
                  y1={n(off.y)}
                  x2={n(atom.at.x + off.x)}
                  y2={n(atom.at.y + off.y)}
                  stroke={BOND}
                  strokeWidth={2}
                />
              ))}
            </g>
          );
        }
        return (
          <line
            key={i}
            x1={0}
            y1={0}
            x2={n(atom.at.x)}
            y2={n(atom.at.y)}
            stroke={BOND}
            strokeWidth={atom.depth === 'back' ? 4 : 2.5}
            strokeDasharray={atom.depth === 'back' ? '2 3' : undefined}
            data-bond={atom.depth}
          />
        );
      })}

      {arc && (
        <>
          <path d={arc.path} fill="none" stroke={SUM} strokeWidth={1.75} />
          <text
            x={n(arc.text.x)}
            y={n(arc.text.y)}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={13}
            fontWeight={700}
            fill={SUM}
          >
            {angle?.label}
          </text>
        </>
      )}

      {[{ symbol: molecule.central, at: centre }, ...atoms].map((atom, i) => (
        <g key={i}>
          <circle cx={n(atom.at.x)} cy={n(atom.at.y)} r={ATOM} fill="#ffffff" />
          <text
            x={n(atom.at.x)}
            y={n(atom.at.y)}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={15}
            fontWeight={700}
            fill={INK}
          >
            {atom.symbol}
          </text>
        </g>
      ))}

      {pairs.flat().map((dot, i) => (
        <circle key={i} cx={n(dot.x)} cy={n(dot.y)} r={2.2} fill={INK} data-lone-pair />
      ))}

      {moments.map((arrow, i) => (
        <g key={i} data-moment>
          <Arrow from={arrow.from} to={arrow.to} color={MOMENT} weight={3} />
        </g>
      ))}
    </svg>
  );
}

/** Whether every arrow lies along one line, as the two of a linear molecule do. */
function onOneLine(arrows: Point[]): boolean {
  const [first] = arrows;
  return arrows.every((a) => Math.abs(first.x * a.y - first.y * a.x) < 1e-6);
}

/**
 * The molecule's tengisvægi laid head to tail, as vectors are added. Where they end is the sum:
 * back at the start when the molecule is óskautuð, and otherwise the teal arrow from the start
 * to the end. A molecule of one bond has nothing to add and draws nothing.
 */
export function MomentSum({ molecule, label }: { molecule: PolarMolecule; label: string }) {
  const perUnit = scaleOf(molecule);
  const arrows = bondMoments(molecule)
    .filter((m) => m.toward !== null)
    .map((m) => times(project(molecule.shape, m.vector), perUnit))
    // In order of direction, so the chain goes once round and never crosses itself.
    .sort((a, b) => Math.atan2(a.y, a.x) - Math.atan2(b.y, b.x));
  if (arrows.length < 2) return null;

  const closed = magnitude(netMoment(molecule)) < 1e-9;
  // Arrows on one line would lie on top of each other: each steps a little aside.
  const aside = onOneLine(arrows) ? times(perpendicular(unit(arrows[0])), 7) : { x: 0, y: 0 };
  let at: Point = { x: 0, y: 0 };
  const chain = arrows.map((arrow, i) => {
    const from = add(at, times(aside, i));
    at = add(at, arrow);
    return { from, to: add(at, times(aside, i)) };
  });
  const end = at;
  const box = boxOf(
    chain.flatMap((c) => [c.from, c.to]),
    7
  );

  return (
    <svg
      viewBox={`${box.minX} ${box.minY} ${box.width} ${box.height}`}
      width={box.width}
      height={box.height}
      role="img"
      aria-label={label}
      className="block h-auto max-w-full"
      data-sum={closed ? 'zero' : 'arrow'}
    >
      {chain.map((c, i) => (
        <Arrow key={i} from={c.from} to={c.to} color={MOMENT} weight={3} />
      ))}
      {!closed && <Arrow from={{ x: 0, y: 0 }} to={end} color={SUM} weight={4.5} />}
    </svg>
  );
}

/** The two arrows of the drawings, named: a legend that does not lean on colour alone. */
export function ArrowLegend({ sum }: { sum: boolean }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-warm-700">
      <li className="flex items-center gap-1.5">
        <svg viewBox="0 0 26 10" width={26} height={10} aria-hidden="true">
          <Arrow from={{ x: 2, y: 5 }} to={{ x: 24, y: 5 }} color={MOMENT} weight={3} />
        </svg>
        tengisvægi
      </li>
      {sum && (
        <li className="flex items-center gap-1.5">
          <svg viewBox="0 0 26 12" width={26} height={12} aria-hidden="true">
            <Arrow from={{ x: 2, y: 6 }} to={{ x: 24, y: 6 }} color={SUM} weight={4.5} />
          </svg>
          summa
        </li>
      )}
    </ul>
  );
}

/**
 * A molecule with its tengisvægi drawn, their sum beside it and what the sum says. Side by
 * side where there is room, so two of them fit under each other on a laptop screen.
 */
export function SummedMolecule({
  molecule,
  framed = false,
}: {
  molecule: SkautunItem;
  framed?: boolean;
}) {
  const verdict = polarity(molecule);
  return (
    <figure
      className={`flex flex-wrap items-center justify-center gap-x-5 gap-y-1 ${
        framed ? 'rounded-xl border-2 border-warm-200 p-3 phone:p-2' : ''
      }`}
      data-summed={molecule.id}
    >
      <MoleculeDrawing molecule={molecule} label={drawingLabel(molecule, true)} arrows />
      <MomentSum molecule={molecule} label={sumLabel(molecule)} />
      <figcaption className="max-w-[13rem] text-sm text-warm-700 phone:max-w-none phone:basis-full phone:text-center">
        <strong className="text-warm-800">
          {molecule.name}, {molecule.formula}.
        </strong>{' '}
        {verdict.polar ? (
          <>
            Summan vísar að {verdict.negativeEnd}: <strong>skautuð</strong>.
          </>
        ) : (
          <>
            Summan er núll: <strong>óskautuð</strong>.
          </>
        )}
      </figcaption>
    </figure>
  );
}
