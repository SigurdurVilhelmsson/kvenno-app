import type { ReactNode } from 'react';

import { all, bentChain, flatChain, sizeOf, type Point } from '../engine/chain';
import { omegaOf, type Fat, type FattyAcid } from '../engine/fat';

/**
 * Line drawings of fatty acids and of what they build: every corner and every end is a carbon, as
 * in the other organic games. They are notation, so they are flat lines on the page's own ground.
 */

const LINE = 'stroke-warm-600';
const LETTER = 14;

export interface Line {
  from: Point;
  to: Point;
  double?: boolean;
}

/** The two lines of a double bond, or the one of a single bond. `cut` is left free at a letter. */
export function BondLine({
  from,
  to,
  double = false,
  cutFrom = 0,
  cutTo = 0,
}: Line & { cutFrom?: number; cutTo?: number }) {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const unit = { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
  const a = { x: from.x + unit.x * cutFrom, y: from.y + unit.y * cutFrom };
  const b = { x: to.x - unit.x * cutTo, y: to.y - unit.y * cutTo };
  return (double ? [-2.6, 2.6] : [0]).map((by) => (
    <line
      key={by}
      x1={a.x - unit.y * by}
      y1={a.y + unit.x * by}
      x2={b.x - unit.y * by}
      y2={b.y + unit.x * by}
      strokeWidth={2.2}
      strokeLinecap="round"
      className={LINE}
    />
  ));
}

export function Letters({
  at,
  children,
  anchor = 'middle',
  size = LETTER,
}: {
  at: Point;
  children: ReactNode;
  anchor?: 'start' | 'middle' | 'end';
  size?: number;
}) {
  // An end letter keeps its first (or last) letter on the atom's place.
  const nudge = anchor === 'middle' ? 0 : size * 0.39 * (anchor === 'start' ? -1 : 1);
  return (
    <text
      x={at.x + nudge}
      y={at.y + size * 0.36}
      textAnchor={anchor}
      fontSize={size}
      fontWeight={700}
      className="fill-warm-900"
    >
      {children}
    </text>
  );
}

/** A drawing at its own size, which shrinks only where the page is narrower. */
export function Frame({
  points,
  pad,
  label,
  children,
}: {
  points: readonly Point[];
  pad: number | { x: number; y: number };
  label: string;
  children: ReactNode;
}) {
  const { left, top, width, height } = sizeOf(points);
  const { x, y } = typeof pad === 'number' ? { x: pad, y: pad } : pad;
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`${left - x} ${top - y} ${width + 2 * x} ${height + 2 * y}`}
      style={{ width: '100%', maxWidth: width + 2 * x }}
      className="mx-auto block"
    >
      {children}
    </svg>
  );
}

const scaled =
  (by: number, flip = false) =>
  (point: Point): Point => ({
    x: point.x * by * (flip ? -1 : 1),
    y: point.y * by,
  });

/** The bonds between the carbons of a chain, each double one with two lines. */
function ChainLines({ points, acid }: { points: readonly Point[]; acid: FattyAcid }) {
  return points
    .slice(1)
    .map((to, index) => (
      <BondLine key={index} from={points[index]} to={to} double={acid.double.includes(index + 1)} />
    ));
}

/** The numbers from the CH₃ end to the first double bond. */
function OmegaNumbers({ points, upTo }: { points: readonly Point[]; upTo: number }) {
  return Array.from({ length: upTo }, (_, step) => {
    const at = points.length - 1 - step;
    const near = [points[at - 1], points[at + 1]].filter(Boolean);
    const mean = {
      x: near.reduce((sum, { x }) => sum + x, 0) / near.length,
      y: near.reduce((sum, { y }) => sum + y, 0) / near.length,
    };
    const off = Math.hypot(points[at].x - mean.x, points[at].y - mean.y);
    const by = 11 / off;
    return (
      <text
        key={step}
        x={points[at].x + (points[at].x - mean.x) * by}
        y={points[at].y + (points[at].y - mean.y) * by + 4}
        textAnchor="middle"
        fontSize={12}
        fontWeight={700}
        className="fill-teal-800"
        data-omega={step + 1}
      >
        {step + 1}
      </text>
    );
  });
}

/** What a drawn acid shows, for a screen reader: where its double bonds are, not what it is. */
export function acidInWords({ carbons, double, trans }: FattyAcid): string {
  if (double.length === 0) return `Keðja með ${carbons} kolefnum og engu tvítengi.`;
  const kind = trans ? 'trans' : 'cis';
  const places = double.join(', ').replace(/, (\d+)$/, ' og $1');
  const carbon = double.length === 1 ? 'kolefni' : 'kolefnum';
  return `Keðja með ${carbons} kolefnum, ${kind}-tvítengi á ${carbon} ${places}, talið frá COOH-endanum.`;
}

export function AcidView({
  acid,
  flip = false,
  step = 18,
  numbered = false,
  salt = false,
  label = acidInWords(acid),
}: {
  acid: FattyAcid;
  /** The COOH end stands on the right. */
  flip?: boolean;
  /** The length of a bond on the page. */
  step?: number;
  /** Count from the CH₃ end to the first double bond. */
  numbered?: boolean;
  /** Its sodium salt, a soap: O⁻ in place of the OH, and Na⁺ beside it. */
  salt?: boolean;
  label?: string;
}) {
  const place = scaled(step, flip);
  const drawn = bentChain(acid);
  const carbons = drawn.carbons.map(place);
  const oxo = place(drawn.oxo);
  const hydroxyl = place(drawn.hydroxyl);
  const outwards = hydroxyl.x < carbons[0].x ? 'end' : 'start';
  const omega = omegaOf(acid);
  return (
    <Frame
      points={all(drawn).map(place)}
      pad={{ x: salt ? 38 : 20, y: numbered ? 19 : 10 }}
      label={label}
    >
      <ChainLines points={carbons} acid={acid} />
      <BondLine from={carbons[0]} to={oxo} double cutTo={8} />
      <BondLine from={carbons[0]} to={hydroxyl} cutTo={8} />
      <Letters at={oxo}>O</Letters>
      <Letters at={hydroxyl} anchor={outwards}>
        {salt ? 'Na⁺ ⁻O' : outwards === 'end' ? 'HO' : 'OH'}
      </Letters>
      {numbered && omega !== null && <OmegaNumbers points={carbons} upTo={omega} />}
    </Frame>
  );
}

const ROW = 42;
const STEM = 12;

interface Row {
  oxygen: Point;
  carbons: Point[];
  oxo: Point;
}

/** One arm of a glycerol: its oxygen, and the acid's chain laid out to the right of it. */
function arm(acid: FattyAcid, y: number, step: number, gap = 0): Row {
  const oxygen = { x: STEM + step * 0.87, y: y - step * 0.5 };
  const first = { x: oxygen.x + gap + step * 0.87, y };
  const carbons = flatChain(acid).map((point) => ({
    x: first.x + point.x * step,
    y: first.y + point.y * step,
  }));
  return { oxygen, carbons, oxo: { x: first.x, y: y + step } };
}

function Arm({
  row: { oxygen, carbons, oxo },
  y,
  acid,
  gap = 0,
}: {
  row: Row;
  y: number;
  acid: FattyAcid;
  gap?: number;
}) {
  const own = { x: oxygen.x + gap, y: oxygen.y };
  return (
    <g data-arm={acid.id}>
      <BondLine from={{ x: STEM, y }} to={oxygen} cutTo={8} />
      <BondLine from={own} to={carbons[0]} cutFrom={8} />
      <BondLine from={carbons[0]} to={oxo} double cutTo={7} />
      <Letters at={oxygen} size={13} anchor={gap ? 'start' : 'middle'}>
        {gap ? 'OH' : 'O'}
      </Letters>
      {gap > 0 && (
        <Letters at={own} size={13} anchor="end">
          HO
        </Letters>
      )}
      <Letters at={oxo} size={13}>
        O
      </Letters>
      <ChainLines points={carbons} acid={acid} />
    </g>
  );
}

/** The head of a lecithin, in the place of the third acid: phosphate and choline. */
function Head({ y, step }: { y: number; step: number }) {
  const at = (bonds: number) => ({
    x: STEM + bonds * step * 0.87,
    y: bonds % 2 === 1 ? y - step * 0.5 : y,
  });
  const [stem, oxygen, phosphorus, second, c1, c2, nitrogen] = [0, 1, 2.1, 3.2, 4.2, 5.2, 6.2].map(
    (bonds, index) => ({ ...at(bonds), y: index % 2 === 1 ? y - step * 0.5 : y })
  );
  const down = (x: number) => ({ x: phosphorus.x + x, y: y + step * 1.05 });
  return (
    <g data-head>
      <BondLine from={stem} to={oxygen} cutTo={8} />
      <BondLine from={oxygen} to={phosphorus} cutFrom={7} cutTo={7} />
      <BondLine from={phosphorus} to={second} cutFrom={7} cutTo={7} />
      <BondLine from={second} to={c1} cutFrom={8} />
      <BondLine from={c1} to={c2} />
      <BondLine from={c2} to={nitrogen} cutTo={8} />
      <BondLine from={phosphorus} to={down(-11)} double cutFrom={7} cutTo={7} />
      <BondLine from={phosphorus} to={down(11)} cutFrom={7} cutTo={7} />
      <Letters at={oxygen} size={13}>
        O
      </Letters>
      <Letters at={phosphorus} size={13}>
        P
      </Letters>
      <Letters at={second} size={13}>
        O
      </Letters>
      <Letters at={down(-11)} size={13}>
        O
      </Letters>
      <Letters at={down(11)} size={13} anchor="start">
        O⁻
      </Letters>
      <Letters at={nitrogen} size={13} anchor="start">
        N⁺(CH₃)₃
      </Letters>
    </g>
  );
}

const fatInWords = (acids: readonly FattyAcid[]) =>
  acids
    .map(
      ({ carbons, double, trans }, index) =>
        `Keðja ${index + 1}: ${carbons} kolefni með C=O, ${
          double.length === 0 ? 'ekkert C=C' : `${double.length} C=C${trans ? ' (trans)' : ''}`
        }.`
    )
    .join(' ');

/** Glycerol down the left, and an acid (or a head) on each of its carbons. */
export function FatView({
  acids,
  head = false,
  apart = false,
  label,
  step = 15,
}: {
  /** Three acids, or two with a head below them. */
  acids: Fat | readonly [FattyAcid, FattyAcid];
  head?: boolean;
  /** The three acids beside the glycerol, not yet joined to it. */
  apart?: boolean;
  label?: string;
  step?: number;
}) {
  const gap = apart ? 46 : 0;
  const rows = acids.map((acid, index) => arm(acid, index * ROW, step, gap));
  const last = 2 * ROW;
  const words = `Glýseról með ${head ? 'tveimur fitusýrum og fosfathópi' : 'þremur fitusýrum'}. ${fatInWords(acids)}`;
  return (
    <Frame
      points={[
        { x: STEM, y: -step * 0.5 },
        { x: STEM, y: last + step * 1.05 },
        ...rows.flatMap(({ carbons }) => carbons),
      ]}
      pad={{ x: 6, y: 8 }}
      label={label ?? words}
    >
      <BondLine from={{ x: STEM, y: 0 }} to={{ x: STEM, y: ROW }} />
      <BondLine from={{ x: STEM, y: ROW }} to={{ x: STEM, y: last }} />
      {acids.map((acid, index) => (
        <Arm key={index} row={rows[index]} y={index * ROW} acid={acid} gap={gap} />
      ))}
      {head && <Head y={last} step={step} />}
    </Frame>
  );
}

/** A wax: one acid and one long alcohol, joined by one ester bond. */
export function WaxView({ step = 10.5 }: { step?: number }) {
  // Hvalvax: palmitínsýra on the left of the oxygen and an alcohol of 16 carbons on the right.
  const side = 16;
  const at = (index: number): Point => ({
    x: index * step * 0.87,
    y: index % 2 === 0 ? 0 : -step * 0.5,
  });
  const points = Array.from({ length: 2 * side + 1 }, (_, index) => at(index));
  const carbonyl = side - 1;
  const oxo = { x: points[carbonyl].x, y: points[carbonyl].y - step * 1.35 };
  return (
    <Frame
      points={[...points, oxo]}
      pad={{ x: 4, y: 9 }}
      label="Tvær langar mettaðar keðjur með einu estertengi á milli sín."
    >
      {points.slice(1).map((to, index) => (
        <BondLine
          key={index}
          from={points[index]}
          to={to}
          cutTo={index + 1 === side ? 6 : 0}
          cutFrom={index === side ? 6 : 0}
        />
      ))}
      <BondLine from={points[carbonyl]} to={oxo} double cutTo={6} />
      <Letters at={oxo} size={12}>
        O
      </Letters>
      <Letters at={points[side]} size={12}>
        O
      </Letters>
    </Frame>
  );
}
