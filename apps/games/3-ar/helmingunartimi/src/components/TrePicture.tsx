import { Ball, CardPicture, matte, metal, Shadow, SmallMolecule } from '@shared/components';

import { WHOLE } from './colors';

const WOOD = '#9a6b43';
const LEAVES = '#5b9a4f';

/** Carbon-14 in the wood: as much as ever while the tree lives, half of it one half-life later. */
const ALIVE = [
  [92, 126],
  [101, 142],
  [90, 158],
  [100, 174],
  [66, 62],
  [96, 42],
  [124, 66],
  [94, 84],
] as const;
const DEAD = [
  [232, 170],
  [262, 176],
  [296, 168],
  [322, 177],
] as const;

export function TrePicture() {
  return (
    <CardPicture
      width={380}
      height={204}
      label="Lifandi tré tekur til sín koldíoxíð úr loftinu og í því eru átta atóm af kolefni-14. Í föllnum trjábol eru fjögur eftir 5730 árum síðar, og ekkert bætist við."
      columns={[
        { at: 95, name: 'Lifandi tré', value: 'Alltaf jafnmikið' },
        { at: 278, name: '5730 árum síðar', value: 'Helmingurinn eftir' },
      ]}
      keys={[{ color: WHOLE, name: 'Kolefni-14' }]}
    >
      <Shadow x={95} y={194} width={96} />
      <path d="M84 194 Q88 150 84 70 H107 Q103 150 107 194 Z" fill={metal(WOOD)} />
      <g fill={matte(LEAVES)}>
        <circle cx={66} cy={76} r={30} />
        <circle cx={124} cy={78} r={30} />
        <circle cx={95} cy={50} r={38} />
      </g>
      {ALIVE.map(([x, y]) => (
        <Ball key={`${x}-${y}`} x={x} y={y} r={5} color={WHOLE} stroke="#ffffff" />
      ))}
      <SmallMolecule name="CO2" x={188} y={40} scale={1.7} />
      <path
        d="M166 48 L146 56 M152 48.5 L145 56.5 L155 60"
        fill="none"
        stroke="#44403c"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Shadow x={278} y={194} width={150} />
      <rect x={208} y={154} width={140} height={38} rx={8} fill={metal(WOOD, 'across')} />
      <ellipse cx={346} cy={173} rx={9} ry={19} fill="#d6b48c" stroke="#7c5533" strokeWidth={2} />
      <ellipse cx={346} cy={173} rx={4} ry={9} fill="none" stroke="#7c5533" strokeWidth={1.5} />
      {DEAD.map(([x, y]) => (
        <Ball key={`${x}-${y}`} x={x} y={y} r={5} color={WHOLE} stroke="#ffffff" />
      ))}
    </CardPicture>
  );
}
