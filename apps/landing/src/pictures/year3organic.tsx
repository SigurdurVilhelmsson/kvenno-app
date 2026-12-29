import { Ball, Stick, paper } from '@kvenno/shared/components';

import { Model, type Atom } from './bench';

/** The pictures on the tiles of EFNA3LÍ05, the third year's elective in organic and biochemistry. */

const CARBON = '#4b5563';
const HYDROGEN = '#f3f4f6';
const OXYGEN = '#ef4444';
const BROMINE = '#a24b1c';
const PALE_EDGE = '#9ca3af';
const PAIR = '#d35a15';

/** A curved arrow for a pair of electrons, from where the pair is to where it goes. */
function PairArrow({
  from,
  by,
  to,
}: {
  from: [number, number];
  /** The point that bends it, which the head also points away from. */
  by: [number, number];
  to: [number, number];
}) {
  const length = Math.hypot(to[0] - by[0], to[1] - by[1]);
  const [ux, uy] = [(to[0] - by[0]) / length, (to[1] - by[1]) / length];
  const neck = [to[0] - ux * 10, to[1] - uy * 10];
  return (
    <g>
      <path
        d={`M${from.join(' ')} Q${by.join(' ')} ${neck.join(' ')}`}
        fill="none"
        stroke={PAIR}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <path
        d={`M${to.join(' ')} L${neck[0] - uy * 7} ${neck[1] + ux * 7} L${neck[0] + uy * 7} ${neck[1] - ux * 7} Z`}
        fill={PAIR}
      />
    </g>
  );
}

/** OH⁻ comes in on one side of the carbon as Br leaves on the other, with both pairs' arrows. */
export function Substitution() {
  const atoms: Atom[] = [
    { x: 132, y: 92, r: 18, color: CARBON },
    { x: 200, y: 92, r: 23, color: BROMINE },
    { x: 120, y: 52, r: 11, color: HYDROGEN },
    { x: 106, y: 122, r: 11, color: HYDROGEN },
    { x: 142, y: 134, r: 12, color: HYDROGEN },
    { x: 46, y: 92, r: 18, color: OXYGEN, text: '−', textColor: '#ffffff' },
    { x: 24, y: 114, r: 11, color: HYDROGEN },
  ].map((a) => (a.color === HYDROGEN ? { ...a, stroke: PALE_EDGE } : a));
  return (
    <g>
      <Model
        atoms={atoms}
        bonds={[
          [0, 1],
          [0, 2],
          [0, 3],
          [0, 4],
          [5, 6],
        ]}
        stick={7}
      />
      <PairArrow from={[52, 66]} by={[84, 26]} to={[112, 76]} />
      <PairArrow from={[166, 84]} by={[176, 34]} to={[202, 64]} />
    </g>
  );
}

/** A carbon with four different groups, and the same in a mirror. */
export function MirrorImages() {
  const side = (sign: 1 | -1) => {
    const at = (x: number, y: number) => ({ x: 120 + sign * x, y });
    const atoms: Atom[] = [
      { ...at(58, 86), r: 17, color: CARBON },
      { ...at(58, 34), r: 16, color: '#2563eb' },
      { ...at(100, 104), r: 15, color: '#f0883e' },
      { ...at(42, 132), r: 19, color: '#7c3aed' },
      { ...at(22, 78), r: 12, color: '#22a35a' },
    ];
    return (
      <Model
        atoms={[atoms[4], atoms[0], atoms[1], atoms[2], atoms[3]]}
        bonds={[
          [1, 0],
          [1, 2],
          [1, 3],
          [1, 4],
        ]}
        stick={8}
      />
    );
  };
  return (
    <g>
      {side(-1)}
      <path d="M116 14 L124 6 V146 L116 154 Z" fill={paper('#bfe3f0')} stroke="#5b8fa5" />
      {side(1)}
    </g>
  );
}

/** Two six-membered rings joined through an O, seen from the side as the book draws a sugar. */
export function SugarRings() {
  const ring = (x: number, y: number): Atom[] => [
    { x: x + 35, y, r: 10, color: CARBON },
    { x: x + 20, y: y - 26, r: 11, color: OXYGEN },
    { x: x - 20, y: y - 26, r: 9, color: CARBON },
    { x: x - 35, y, r: 10, color: CARBON },
    { x: x - 14, y: y + 25, r: 11, color: CARBON },
    { x: x + 14, y: y + 25, r: 11, color: CARBON },
  ];
  const left = ring(62, 88);
  const right = ring(178, 88);
  const outer: Atom[] = [
    { x: 120, y: 112, r: 12, color: OXYGEN },
    ...[62, 178].flatMap((x) => [
      { x: x - 14, y: 84, r: 9, color: OXYGEN },
      { x: x + 14, y: 143, r: 9, color: OXYGEN },
      { x: x - 20, y: 32, r: 9, color: CARBON },
      { x: x + 7, y: 19, r: 9, color: OXYGEN },
    ]),
    { x: 27, y: 118, r: 9, color: OXYGEN },
    { x: 213, y: 118, r: 9, color: OXYGEN },
  ];
  const atoms = [...left, ...right, ...outer];
  const cycle = (from: number): [number, number][] =>
    Array.from({ length: 6 }, (_, i) => [from + i, from + ((i + 1) % 6)]);
  return (
    <Model
      atoms={atoms}
      bonds={[
        ...cycle(0),
        ...cycle(6),
        [0, 12],
        [12, 9],
        ...[0, 6].flatMap((ring): [number, number][] => {
          const its = ring === 0 ? 13 : 17;
          return [
            [ring + 4, its],
            [ring + 5, its + 1],
            [ring + 2, its + 2],
            [its + 2, its + 3],
          ];
        }),
        [3, 21],
        [6, 22],
      ]}
      stick={6}
    />
  );
}

/** A membrane: heads out to the water on both sides, tails together in the middle. */
export function Membrane() {
  const across = Array.from({ length: 9 }, (_, i) => 8 + i * 28);
  const tail = (x: number, from: number, way: 1 | -1) =>
    `M${x} ${from} q-4 ${way * 9} 0 ${way * 18} q4 ${way * 9} 0 ${way * 18}`;
  return (
    <g>
      {([1, -1] as const).flatMap((way) =>
        across.map((x) => {
          const y = 80 - way * 50;
          return (
            <g key={`${way}-${x}`}>
              {[-5.5, 5.5].map((side) => (
                <g key={side} fill="none" strokeLinecap="round">
                  <path d={tail(x + side, y + way * 9, way)} stroke="#c78a06" strokeWidth={5.6} />
                  <path d={tail(x + side, y + way * 9, way)} stroke="#fbbf24" strokeWidth={3.6} />
                </g>
              ))}
              <Ball x={x} y={y} r={12} color="#0369a1" />
            </g>
          );
        })
      )}
    </g>
  );
}

/** A chain folded so that the yellow beads are inside and the blue ones face the water. */
const FOLD: readonly [x: number, y: number, inside: boolean][] = [
  [28, 128, false],
  [54, 134, false],
  [78, 120, false],
  [70, 94, false],
  [96, 82, true],
  [82, 58, false],
  [94, 32, false],
  [120, 22, false],
  [122, 50, true],
  [148, 38, false],
  [170, 54, false],
  [148, 70, true],
  [122, 78, true],
  [104, 108, true],
  [118, 134, false],
  [144, 130, false],
  [136, 104, true],
  [162, 98, true],
  [180, 80, false],
  [188, 106, false],
  [172, 128, false],
  [196, 136, false],
  [216, 120, false],
];

export function FoldedChain() {
  return (
    <g>
      {FOLD.slice(1).map(([x, y], i) => (
        <Stick
          key={`${x}-${y}`}
          x1={FOLD[i][0]}
          y1={FOLD[i][1]}
          x2={x}
          y2={y}
          color="#a8a29e"
          width={7}
        />
      ))}
      {FOLD.map(([x, y, inside]) => (
        <Ball key={`${x}-${y}`} x={x} y={y} r={12} color={inside ? '#eab308' : '#0369a1'} />
      ))}
    </g>
  );
}
