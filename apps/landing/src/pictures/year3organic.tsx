import { paper } from '@kvenno/shared/components';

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
