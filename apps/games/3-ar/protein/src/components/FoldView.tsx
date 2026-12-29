import { ball, SmallMolecule } from '@shared/components/Shaded';
import { counted } from '@shared/utils';

import { openSides, type Beads, type Chain, type Place } from '../engine/fold';
import { NONPOLAR, POLAR, Rod, WATER } from './pictures';

const CELL = 36;
/** The board in cells: the straight chain is as wide as it is, with room for water round it. */
const COLUMNS = 9;
const ROWS = 6;
const BEAD = 14;

interface FoldViewProps {
  chain: Chain;
  beads: Beads;
  /** How many sides of the yellow beads face water. */
  facing: number;
  onBend: (bead: number) => void;
}

/** A chain that stands taller than the board is drawn lying down. */
function laidOut(chain: Chain): (place: Place) => Place {
  const span = (values: number[]) => [Math.min(...values), Math.max(...values)] as const;
  const [left, right] = span(chain.map(({ x }) => x));
  const [top, bottom] = span(chain.map(({ y }) => y));
  const lying = bottom - top + 1 > ROWS - 1;
  const middle = { x: (left + right) / 2, y: (top + bottom) / 2 };
  return ({ x, y }) => {
    const from = { x: x - middle.x, y: y - middle.y };
    const at = lying ? { x: -from.y, y: from.x } : from;
    return { x: (COLUMNS / 2 + at.x) * CELL, y: (ROWS / 2 + at.y) * CELL };
  };
}

/**
 * The model chain in water. Every bead but the two at the ends bends the chain, and a water
 * molecule stands at each side of a yellow bead that faces water, so the number under the picture
 * can be counted on it.
 */
export function FoldView({ chain, beads, facing, onBend }: FoldViewProps) {
  const at = laidOut(chain);
  const places = chain.map(at);
  const water = chain.flatMap((_, bead) =>
    beads[bead]
      ? openSides(chain, bead).map((side) => {
          const [to, from] = [at(side), places[bead]];
          return {
            x: from.x + (to.x - from.x) * 0.74,
            y: from.y + (to.y - from.y) * 0.74,
          };
        })
      : []
  );
  const width = COLUMNS * CELL;
  const height = ROWS * CELL;
  const line = places.map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'}${x} ${y}`).join(' ');
  return (
    <div
      role="group"
      aria-label={`Keðja úr ${chain.length} kúlum í vatni. ${counted(facing, 'gul hlið snýr', 'gular hliðar snúa')} að vatni.`}
      className="relative mx-auto w-full"
      style={{ maxWidth: width, aspectRatio: `${width} / ${height}` }}
      data-fold={facing}
    >
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${width} ${height}`}
        className="absolute inset-0 h-full w-full"
      >
        <rect width={width} height={height} rx={10} fill={WATER} />
        {water.map(({ x, y }, index) => (
          <SmallMolecule key={index} name="H2O" x={x} y={y} scale={0.72} />
        ))}
        <Rod d={line} color="#a8a29e" width={7} />
        {places.map(({ x, y }, bead) => (
          <circle key={bead} cx={x} cy={y} r={BEAD} fill={ball(beads[bead] ? NONPOLAR : POLAR)} />
        ))}
      </svg>
      {places.map(({ x, y }, bead) => {
        const end = bead === 0 || bead === chain.length - 1;
        if (end) return null;
        return (
          <button
            key={bead}
            type="button"
            data-bead={bead}
            aria-label={`Beygja við kúlu ${bead + 1}, ${beads[bead] ? 'gula' : 'bláa'}`}
            onClick={() => onBend(bead)}
            className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-white/80 hover:border-warm-900"
            style={{
              left: `${(x / width) * 100}%`,
              top: `${(y / height) * 100}%`,
              width: `${(CELL / width) * 100}%`,
              height: `${(CELL / height) * 100}%`,
            }}
          />
        );
      })}
    </div>
  );
}
