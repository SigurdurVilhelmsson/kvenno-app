import { ball, Unknown } from '@shared/components/Shaded';

import { chain, placeAt, tree } from '../engine/polymer';
import type { Anomer } from '../engine/sugar';

const GLUCOSE = '#e8a94c';
const FAR = '#d9b98a';
/** The bond that makes a branch, in the colour the bond between two rings has everywhere here. */
const BOND = '#f36b22';

const hexagon = (x: number, y: number, r: number) =>
  Array.from({ length: 6 }, (_, corner) => {
    const angle = (corner * Math.PI) / 3;
    return `${(x + r * Math.cos(angle)).toFixed(1)},${(y + r * Math.sin(angle)).toFixed(1)}`;
  }).join(' ');

interface FrameProps {
  points: readonly { x: number; y: number }[];
  pad: number;
  label: string;
  children: React.ReactNode;
  size?: { left: number; top: number; width: number; height: number };
}

const boundsOf = (points: readonly { x: number; y: number }[], pad: number) => {
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  const left = Math.min(...xs) - pad;
  const top = Math.min(...ys) - pad;
  return { left, top, width: Math.max(...xs) + pad - left, height: Math.max(...ys) + pad - top };
};

function Frame({ points, pad, label, children, size = boundsOf(points, pad) }: FrameProps) {
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`${size.left} ${size.top} ${size.width} ${size.height}`}
      style={{ width: '100%', maxWidth: size.width * 1.35 }}
      className="mx-auto block"
    >
      {children}
    </svg>
  );
}

const R = 11;
const dark = (near: number) => (near < -0.2 ? '#a89f91' : '#57534e');

/** The bond from one ring to the next, along the bend the chain makes there. */
function bondPath(bond: Anomer, index: number): string {
  const steps = bond === 'α' ? 6 : 1;
  return Array.from({ length: steps + 1 }, (_, step) => placeAt(bond, index + step / steps))
    .map(({ x, y }, step) => `${step === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(' ');
}

/** One chain, its rings as tiles and a stroke on each for its CH₂OH. */
function Tiles({ bond, length, dy = 0 }: { bond: Anomer; length: number; dy?: number }) {
  const tiles = chain(bond, length);
  const behind = tiles.map((tile, index) => ({ ...tile, index })).sort((a, b) => a.near - b.near);
  return (
    <g transform={`translate(0 ${dy})`}>
      {behind.map(({ x, y, near, end, index }) => {
        const r = R * (1 + near * 0.14);
        return (
          <g key={index}>
            {index < length - 1 && (
              <path d={bondPath(bond, index)} fill="none" stroke={dark(near)} strokeWidth={3.5} />
            )}
            <line
              x1={x}
              y1={y}
              x2={x + end.x * (r + 8)}
              y2={y + end.y * (r + 8)}
              stroke={dark(near)}
              strokeWidth={2.5}
              strokeLinecap="round"
            />
            <polygon
              points={hexagon(x, y, r)}
              fill={ball(near < -0.2 ? FAR : GLUCOSE)}
              stroke="#8a6a35"
              strokeWidth={0.8}
            />
          </g>
        );
      })}
    </g>
  );
}

const LONGEST = 12;
/** Room for the longest chain of either kind, so that the picture keeps its size as one grows. */
const FULL = (bond: Anomer) => {
  const own = boundsOf(chain(bond, LONGEST), 20);
  const [width, height] = [
    boundsOf(chain('β', LONGEST), 20).width,
    boundsOf(chain('α', LONGEST), 20).height,
  ];
  return {
    left: own.left - (width - own.width) / 2,
    top: own.top - (height - own.height) / 2,
    width,
    height,
  };
};

export function OneChain({
  bond,
  length,
  label,
  asked = false,
}: {
  bond: Anomer;
  length: number;
  label: string;
  /** The rest of the chain is what the student is asked about: a question mark stands there. */
  asked?: boolean;
}) {
  const size = FULL(bond);
  return (
    <Frame points={[]} pad={0} size={size} label={label}>
      <Tiles bond={bond} length={length} />
      {asked && (
        <Unknown x={size.left + size.width * 0.62} y={size.top + size.height / 2} size={44} />
      )}
    </Frame>
  );
}

const ROWS = [0, 44, 88];
/** Straight chains side by side, with the hydrogen bonds between them dashed. */
export function Sheet({ label, length = 10 }: { label: string; length?: number }) {
  const tiles = chain('β', length);
  const points = ROWS.flatMap((dy) => tiles.map(({ x, y }) => ({ x, y: y + dy })));
  return (
    <Frame points={points} pad={20} label={label}>
      {ROWS.slice(1).map((dy) =>
        tiles
          .slice(0, -1)
          .map(({ x }, index) => (
            <line
              key={`${dy}${index}`}
              x1={x + 12}
              y1={dy - 34}
              x2={x + 12}
              y2={dy - 10}
              stroke="#0e7490"
              strokeWidth={2.2}
              strokeDasharray="3 3"
            />
          ))
      )}
      {ROWS.map((dy) => (
        <Tiles key={dy} bond="β" length={length} dy={dy} />
      ))}
    </Frame>
  );
}

/** A chain with branches, seen from further away. The bonds the branches start at are orange. */
export function Branched({ every, label }: { every: number; label: string }) {
  const { tiles, joints } = tree(every);
  return (
    <Frame points={tiles} pad={9} label={label}>
      {joints.map(({ from, to, branch }) => (
        <line
          key={`${from}-${to}`}
          x1={tiles[from].x}
          y1={tiles[from].y}
          x2={tiles[to].x}
          y2={tiles[to].y}
          stroke={branch ? BOND : '#57534e'}
          strokeWidth={branch ? 3.4 : 2}
        />
      ))}
      {tiles.map(({ x, y }, index) => (
        <polygon
          key={index}
          points={hexagon(x, y, 5.2)}
          fill={ball(GLUCOSE)}
          stroke="#8a6a35"
          strokeWidth={0.5}
        />
      ))}
    </Frame>
  );
}
