import {
  Ball,
  Beaker,
  Becomes,
  CardPicture,
  GLASS_LINE,
  GasBox,
  Scattered,
  Unknown,
} from '@shared/components';

import { CROWD_SIZE, CROWD_WORDS, PACK_WORDS } from '../data/sjalfgengi';

/**
 * The pictures on the two prediction cards of "Gerist það af sjálfu sér?"
 * (docs/drawing-style.md): the start, with what is asked about left open, and the outcome in the
 * same drawing once the prediction is in.
 */

const PARTICLE = '#0284c7';

// --- a hundred particles ------------------------------------------------------------------------

const BOXES = { width: 300, height: 74, wall: 150, edge: 5 };

/** Places over both boxes from a fixed rule, so a particle never jumps between drawings. */
const CROWD = Array.from({ length: CROWD_SIZE }, (_, i) => ({
  x: 8 + ((i * 61.8034) % 100) * 2.84,
  y: 8 + ((i * 38.1966 + i * i * 0.7) % 100) * 0.58,
}));
/** The same place squeezed into the left box alone. */
const onLeft = (x: number) =>
  8 + ((x - 8) * (BOXES.wall - 2 * BOXES.edge - 6)) / (BOXES.width - 16);

/** All hundred on the left, which is what is asked about, and then where they are. */
export function CrowdPicture({ revealed }: { revealed: boolean }) {
  const words = revealed ? CROWD_WORDS.spread : CROWD_WORDS.gathered;
  return (
    <CardPicture
      width={BOXES.width}
      height={BOXES.height}
      label={words.picture}
      columns={[{ at: BOXES.wall, name: words.caption }]}
    >
      <GasBox x={1.5} y={1.5} width={BOXES.width - 3} height={BOXES.height - 3} />
      <path
        d={`M${BOXES.wall} 3 V${BOXES.height - 3}`}
        stroke={GLASS_LINE}
        strokeWidth={1.6}
        strokeDasharray="5 4"
      />
      {CROWD.map(({ x, y }, place) => (
        <g
          key={place}
          className="transition-transform duration-1000 ease-out motion-reduce:transition-none"
          style={{ transform: `translateX(${revealed ? 0 : onLeft(x) - x}px)` }}
        >
          <Ball x={x} y={y} r={2.7} color={PARTICLE} />
        </g>
      ))}
    </CardPicture>
  );
}

// --- the cold pack ------------------------------------------------------------------------------

const AMMONIUM = '#4f6fd6';
const NITRATE = '#c9cfe6';
const NITRATE_EDGE = '#8f97b8';
const ION_R = 5.4;
/** Six of each ion, in the crystal and in the solution alike. */
const EACH = 6;

const GLASS = { width: 96, height: 74, top: 10, level: 26 };
const BEFORE_X = 22;
const AFTER_X = 182;
const middle = (x: number) => x + GLASS.width / 2;
const foot = GLASS.top + GLASS.height;

/** The salt's crystal: three layers of four, each ion beside the other kind. */
function SaltCrystal({ x }: { x: number }) {
  const step = ION_R * 1.86;
  return (
    <g data-crystal>
      {Array.from({ length: 2 * EACH }, (_, i) => {
        const row = Math.floor(i / 4);
        const column = i % 4;
        const ammonium = (row + column) % 2 === 0;
        return (
          <Ball
            key={i}
            x={x + (column - 1.5) * step}
            y={foot - 2 - ION_R - (2 - row) * step}
            r={ION_R}
            color={ammonium ? AMMONIUM : NITRATE}
            stroke={ammonium ? undefined : NITRATE_EDGE}
            strokeWidth={0.7}
          />
        );
      })}
    </g>
  );
}

/** The salt's crystal in water, and what has become of it once it has dissolved. */
export function PackPicture({ revealed }: { revealed: boolean }) {
  const words = PACK_WORDS.picture;
  return (
    <CardPicture
      width={300}
      height={92}
      label={`${words.crystal} ${revealed ? words.dissolved : words.open}`}
      columns={[
        { at: middle(BEFORE_X), name: words.before },
        { at: middle(AFTER_X), name: words.after, asked: !revealed },
      ]}
      keys={[
        { color: AMMONIUM, name: 'NH₄⁺' },
        { color: NITRATE, edge: NITRATE_EDGE, name: 'NO₃⁻' },
      ]}
    >
      <Beaker
        x={BEFORE_X}
        y={GLASS.top}
        width={GLASS.width}
        height={GLASS.height}
        level={GLASS.level}
      >
        <SaltCrystal x={middle(BEFORE_X)} />
      </Beaker>
      <Becomes x={150} y={48} length={36} />
      <Beaker
        x={AFTER_X}
        y={GLASS.top}
        width={GLASS.width}
        height={GLASS.height}
        level={GLASS.level}
      >
        {revealed ? (
          <Scattered
            groups={[
              { kind: 'NH4', count: EACH, color: AMMONIUM, r: ION_R },
              { kind: 'NO3', count: EACH, color: NITRATE, edge: NITRATE_EDGE, r: ION_R },
            ]}
            room={(r) => ({
              left: AFTER_X + r + 3,
              right: AFTER_X + GLASS.width - r - 3,
              top: GLASS.level + r + 5,
              bottom: foot - r - 2,
            })}
          />
        ) : (
          <Unknown x={middle(AFTER_X)} y={56} size={30} />
        )}
      </Beaker>
    </CardPicture>
  );
}
