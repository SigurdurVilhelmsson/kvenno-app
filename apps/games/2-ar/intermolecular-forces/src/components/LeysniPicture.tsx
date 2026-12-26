/**
 * The picture on each of Leysni's cards: the substance, the solvent, and the two stirred
 * together. The last glass is the question, so it holds a question mark until the prediction is
 * in, and then one even liquid, a layer on top or a solid on the bottom.
 */

import type { ReactNode } from 'react';

import {
  Beaker,
  Becomes,
  CardPicture,
  Crystal,
  GasBox,
  Scattered,
  SmallMolecule,
  Tube,
  Unknown,
  WATER,
  liquid,
  scatter,
  surface,
  type MoleculeName,
} from '@shared/components';

import type { Prediction } from './LeysniScreen';

const WIDTH = 480;
const HEIGHT = 130;
const FOOT = 122;
const SOLVENT = { x: 146, y: 34, width: 96, height: FOOT - 34, level: 62 };
const BOTH = { x: 344, y: 18, width: 116, height: FOOT - 18, level: 54 };
const MIDDLE = BOTH.x + BOTH.width / 2;
const SAMPLE = 56;
/** Hexane has no colour either; it is drawn pale yellow so it is told from water. */
const HEXANE = '#f0e4b6';

const HEAP = [
  [-24, 0],
  [-8, 0],
  [8, 0],
  [24, 0],
  [-16, -13],
  [0, -13],
  [16, -13],
  [-8, -26],
  [8, -26],
];
const grains = (color: string, x: number, foot: number, count = HEAP.length) =>
  HEAP.slice(0, count).map(([dx, dy]) => (
    <Crystal key={`${dx}-${dy}`} x={x + dx} y={foot - 7 + dy} size={13} color={color} />
  ));

const inBoth = (r: number, top = BOTH.level) => ({
  left: BOTH.x + r + 4,
  right: BOTH.x + BOTH.width - r - 4,
  top: top + r + 5,
  bottom: FOOT - r - 3,
});
const spread = (name: MoleculeName, count: number, scale: number, r: number) =>
  scatter(count, inBoth(r), 5).map((p) => (
    <g key={`${p.x}-${p.y}`} data-particle={name}>
      <SmallMolecule name={name} {...p} scale={scale} />
    </g>
  ));

interface Look {
  /** The substance by itself. */
  sample: ReactNode;
  /** What is in the glass once the two are together. */
  together: ReactNode;
  /** The colour of the liquid then, where the substance gives it one. */
  color?: string;
}

const tube = (color: string) => (
  <Tube x={SAMPLE - 15} y={26} width={30} height={FOOT - 26} level={56} color={color} />
);

const OIL = '#e0a526';
const LOOKS: Record<string, Look> = {
  'nacl-vatn': {
    sample: grains('#eef1f4', SAMPLE, FOOT),
    together: (
      <Scattered
        groups={[
          { kind: 'Na⁺', count: 9, color: '#8b5cf6', r: 4 },
          { kind: 'Cl⁻', count: 9, color: '#22c55e', r: 4.8 },
        ]}
        room={inBoth}
      />
    ),
  },
  'olia-vatn': {
    sample: tube(OIL),
    together: (
      <g data-layer>
        <path
          d={`M${BOTH.x + 1} ${BOTH.level} V${BOTH.level + 22} Q${MIDDLE} ${BOTH.level + 32} ${BOTH.x + BOTH.width - 1} ${BOTH.level + 22} V${BOTH.level} Z`}
          fill={liquid(OIL)}
        />
        <ellipse
          cx={MIDDLE}
          cy={BOTH.level}
          rx={BOTH.width / 2 - 1.5}
          ry={6}
          fill={surface(OIL)}
          stroke={OIL}
          strokeWidth={1}
        />
      </g>
    ),
  },
  'jod-hexan': {
    sample: grains('#4b3a63', SAMPLE, FOOT),
    together: spread('I2', 7, 0.8, 13),
    color: '#b79be8',
  },
  'sykur-hexan': {
    sample: grains('#f4f1ea', SAMPLE, FOOT),
    together: grains('#f4f1ea', MIDDLE, FOOT - 2),
  },
  'ammoniak-vatn': {
    sample: (
      <>
        <GasBox x={SAMPLE - 38} y={40} width={76} height={FOOT - 40} />
        {[
          [-20, 58, 20],
          [17, 66, 200],
          [-6, 84, 80],
          [22, 100, 300],
          [-22, 106, 140],
        ].map(([dx, y, turn]) => (
          <SmallMolecule key={y} name="NH3" x={SAMPLE + dx} y={y} turn={turn} scale={1.05} />
        ))}
      </>
    ),
    together: spread('NH3', 9, 0.95, 10),
  },
  'etanol-hexan': {
    sample: tube(WATER),
    together: spread('C2H5OH', 6, 0.85, 14),
  },
};

export function LeysniPicture({
  item,
  seen,
  revealed,
}: {
  item: Prediction;
  /** What is in the glass afterwards, in words. */
  seen: string;
  revealed: boolean;
}) {
  const { solute, solvent } = item;
  const look = LOOKS[item.id];
  const color = solvent.formula === 'H₂O' ? WATER : HEXANE;
  return (
    <CardPicture
      width={WIDTH}
      height={HEIGHT}
      label={`${solute.name}, ${solute.formula}, og bikarglas með ${solvent.formula}. Í þriðja glasinu er hrært í hvoru tveggja saman: ${revealed ? seen : 'það sem gerist þar er það sem spurt er um'}.`}
      columns={[
        { at: SAMPLE, name: solute.formula },
        { at: SOLVENT.x + SOLVENT.width / 2, name: solvent.formula },
        { at: MIDDLE, name: revealed ? (item.dissolves ? 'Leysist' : 'Leysist ekki') : 'Saman' },
      ]}
    >
      {look.sample}
      <path
        d="M118 84 V100 M110 92 H126"
        stroke="#7a7168"
        strokeWidth={2.5}
        strokeLinecap="round"
      />
      <Beaker {...SOLVENT} color={color} />
      <Becomes x={294} y={92} length={48} />
      <Beaker {...BOTH} color={revealed ? (look.color ?? color) : color}>
        {revealed ? (
          look.together
        ) : (
          <Unknown x={MIDDLE} y={(BOTH.level + FOOT) / 2 + 2} size={46} />
        )}
      </Beaker>
    </CardPicture>
  );
}
