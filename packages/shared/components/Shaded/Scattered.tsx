import { useMemo } from 'react';

import { Ball } from './Glassware';
import { scatter, type Place, type Region } from './scatter';

/** The particles of one kind in a picture that stands still. */
export interface ScatteredGroup {
  /** What they are; written as `data-particle`, for tests. */
  kind: string;
  count: number;
  color: string;
  /** The ball's outline, for a pale one. */
  edge?: string;
  r: number;
}

interface ScatteredProps {
  /** Laid out in this order, so name the largest first. */
  groups: ScatteredGroup[];
  /** Where a particle's middle may lie, for a particle of this radius. */
  room: (r: number) => Region;
  seed?: number;
}

/**
 * Balls spread through a glass, without symbols, for a picture on an introduction card: a phone
 * would shrink a symbol past reading, so the key beside the picture names the colours. A given
 * set always lies the same way.
 */
export function Scattered({ groups, room, seed = 7 }: ScatteredProps) {
  const key = groups.map((g) => `${g.kind}${g.count}`).join(' ');
  const placed = useMemo(() => {
    const taken: Place[] = [];
    return groups.flatMap((group) => {
      const places = scatter(group.count, room(group.r), seed, taken);
      taken.push(...places);
      return places.map((place) => ({ group, ...place }));
    });
    // The groups are named by `key`; the room is the drawing's own and does not change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, seed]);
  return (
    <>
      {placed.map(({ group, x, y }, i) => (
        <g key={i} data-particle={group.kind}>
          <Ball x={x} y={y} r={group.r} color={group.color} stroke={group.edge} strokeWidth={0.7} />
        </g>
      ))}
    </>
  );
}
