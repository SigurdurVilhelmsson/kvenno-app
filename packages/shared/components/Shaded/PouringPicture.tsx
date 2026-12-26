import type { ReactNode } from 'react';

import { Becomes, CardPicture, type PictureKey } from './CardPicture';
import { Beaker, Unknown } from './Glassware';
import { Scattered, type ScatteredGroup } from './Scattered';
import { Crystal } from './Tools';

/** What one glass holds, and what is written under it. */
export interface PouringGlass {
  name: ReactNode;
  value?: ReactNode;
  particles: ScatteredGroup[];
}

interface PouringPictureProps {
  /** What it shows, for a screen reader, the open part included (`það sem spurt er um`). */
  label: string;
  /** The two solutions, as much of each. */
  from: [PouringGlass, PouringGlass];
  /** The beaker both are poured into. Its particles are drawn once the prediction is in. */
  into: PouringGlass & { solid?: { count: number; color: string } };
  /** The solid is part of the question, so it is not drawn before the outcome either. */
  solidAsked?: boolean;
  revealed: boolean;
  keys: PictureKey[];
  keyLines?: number;
}

const WIDTH = 480;
const HEIGHT = 132;
const FOOT = 124;
const SMALL = { y: 34, width: 96, height: FOOT - 34, level: 62 };
const LARGE = { x: 304, y: 10, width: 164, height: FOOT - 10 };
const LEFT = [12, 142];
/** Both volumes together, on the same scale as each alone. */
const LEVEL = FOOT - (2 * SMALL.width * (FOOT - SMALL.level)) / LARGE.width;
/** The solid's crystals: their size, and the room the row of them takes from the liquid. */
const CRYSTAL = { size: 15, height: 9, step: 21 };

const room = (x: number, width: number, level: number, foot: number) => (r: number) => ({
  left: x + r + 4,
  right: x + width - r - 4,
  top: level + r + 5,
  bottom: foot - r - 3,
});

/**
 * Two solutions poured into one beaker, for an introduction card that asks what is in it then:
 * the particles of the two are shown, and the beaker holds a question mark until the prediction
 * is in. The liquid of the third glass is the two volumes together.
 */
export function PouringPicture({
  label,
  from,
  into,
  solidAsked = false,
  revealed,
  keys,
  keyLines,
}: PouringPictureProps) {
  const solid = into.solid && (revealed || !solidAsked) ? into.solid : null;
  const foot = solid ? FOOT - CRYSTAL.height - 5 : FOOT;
  const middle = LARGE.x + LARGE.width / 2;
  return (
    <CardPicture
      width={WIDTH}
      height={HEIGHT}
      label={label}
      columns={[
        ...from.map((glass, i) => ({
          at: LEFT[i] + SMALL.width / 2,
          name: glass.name,
          value: glass.value,
        })),
        { at: middle, name: into.name, value: into.value, asked: !revealed },
      ]}
      keys={keys}
      keyLines={keyLines}
    >
      {from.map((glass, i) => (
        <Beaker key={i} x={LEFT[i]} {...SMALL}>
          <Scattered
            groups={glass.particles}
            room={room(LEFT[i], SMALL.width, SMALL.level, FOOT)}
          />
        </Beaker>
      ))}
      <Becomes x={270} y={88} length={38} />
      <Beaker {...LARGE} level={LEVEL}>
        {solid &&
          Array.from({ length: solid.count }, (_, i) => (
            <Crystal
              key={i}
              x={middle - 2 + (i - (solid.count - 1) / 2) * CRYSTAL.step}
              y={FOOT - 2 - CRYSTAL.height / 2}
              size={CRYSTAL.size}
              height={CRYSTAL.height}
              color={solid.color}
            />
          ))}
        {revealed ? (
          <Scattered groups={into.particles} room={room(LARGE.x, LARGE.width, LEVEL, foot)} />
        ) : (
          <Unknown x={middle} y={(LEVEL + foot) / 2 + 3} size={solid ? 46 : 54} />
        )}
      </Beaker>
    </CardPicture>
  );
}
