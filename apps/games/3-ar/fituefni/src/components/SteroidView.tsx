import type { Point } from '../engine/chain';
import { BondLine, Frame, Letters } from './ChainView';

/**
 * The four rings every steroid has, with what each one carries. The rings are placed by their
 * shared edges: three sixes and a five, numbered as chemists number them.
 */

const HALF = Math.sqrt(3) / 2;
const FIVE = Array.from({ length: 5 }, (_, index) => {
  // C13, C17, C16, C15, C14 round a regular pentagon that shares the edge C13–C14.
  const angle = ((144 - 72 * index) * Math.PI) / 180;
  const radius = 0.8507;
  return { x: Math.cos(angle) * radius + 0.688, y: Math.sin(angle) * radius };
});
const at = (x: number, y: number): Point => ({ x, y });
const E = 4 * HALF;
/** Each ring carbon, and the two methyls, in bonds with y up. */
const PLACES: Record<number, Point> = {
  1: at(0, 1),
  2: at(-HALF, 0.5),
  3: at(-HALF, -0.5),
  4: at(0, -1),
  5: at(HALF, -0.5),
  10: at(HALF, 0.5),
  6: at(2 * HALF, -1),
  7: at(3 * HALF, -0.5),
  8: at(3 * HALF, 0.5),
  9: at(2 * HALF, 1),
  11: at(2 * HALF, 2),
  12: at(3 * HALF, 2.5),
  13: at(E, 2),
  14: at(E, 1),
  17: at(E + FIVE[1].x, 1.5 + FIVE[1].y),
  16: at(E + FIVE[2].x, 1.5 + FIVE[2].y),
  15: at(E + FIVE[3].x, 1.5 + FIVE[3].y),
  18: at(E, 3),
  19: at(HALF, 1.5),
};
const BONDS: [number, number][] = [
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [5, 10],
  [10, 1],
  [5, 6],
  [6, 7],
  [7, 8],
  [8, 9],
  [9, 10],
  [9, 11],
  [11, 12],
  [12, 13],
  [13, 14],
  [14, 8],
  [13, 17],
  [17, 16],
  [16, 15],
  [15, 14],
  [13, 18],
  [10, 19],
];

export interface Steroid {
  name: string;
  on17: 'OH' | 'COCH₃';
}

/** Both have C=O on carbon 3 and a double bond from carbon 4. */
export function SteroidView({ steroid, step = 24 }: { steroid: Steroid; step?: number }) {
  const place = ({ x, y }: Point): Point => ({ x: x * step, y: -y * step });
  const carbon = (number: number) => place(PLACES[number]);
  const oxo3 = place(at(-2 * HALF, -1));
  const p17 = PLACES[17];
  const on17 = place(at(p17.x + 0.31, p17.y + 0.95));
  const chain = steroid.on17 !== 'OH';
  const oxo20 = place(at(p17.x - 0.45, p17.y + 1.6));
  const c21 = place(at(p17.x + 1.26, p17.y + 1.26));
  return (
    <Frame
      points={[...Object.values(PLACES).map(place), oxo3, on17, ...(chain ? [oxo20, c21] : [])]}
      pad={{ x: 16, y: 9 }}
      label={`Fjórir hringir sem liggja saman, þrír með sex kolefnum og einn með fimm. C=O á þeim fyrsta og ${steroid.on17} á þeim síðasta.`}
    >
      {BONDS.map(([from, to]) => (
        <BondLine key={`${from}-${to}`} from={carbon(from)} to={carbon(to)} double={from === 4} />
      ))}
      <BondLine from={carbon(3)} to={oxo3} double cutTo={8} />
      <Letters at={oxo3}>O</Letters>
      <BondLine from={carbon(17)} to={on17} cutTo={chain ? 0 : 8} />
      {chain ? (
        <>
          <BondLine from={on17} to={oxo20} double cutTo={8} />
          <Letters at={oxo20}>O</Letters>
          <BondLine from={on17} to={c21} />
        </>
      ) : (
        <Letters at={on17} anchor="start">
          OH
        </Letters>
      )}
    </Frame>
  );
}
