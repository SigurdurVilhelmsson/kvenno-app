import { useMemo } from 'react';

import { Ball, scatter, type Place, type Region } from '../Shaded';
import { PARTICLE_COLOR } from './ParticleBeaker';
import type { Species } from './system';

/**
 * The particle beaker's particles standing still, for a picture on an introduction card: the
 * same kinds in the same colours, without their letters, which a phone would shrink past
 * reading. The key beside the picture names them. A given set always lies the same way.
 */

export interface StillGroup {
  kind: Species;
  count: number;
  /** In a dashed ring: drawn larger than its amount, which the caller says on screen. */
  flagged?: boolean;
}

const SIZE: Record<Species, number> = { HA: 7, A: 7, H3O: 5, OH: 5, Na: 4, Cl: 5 };

interface StillParticlesProps {
  /** Laid out in this order, so name the largest first. */
  groups: StillGroup[];
  /** Where a particle's middle may lie, for a particle of this radius. */
  room: (r: number) => Region;
  /** All of them this much larger. */
  size?: number;
  seed?: number;
}

export function StillParticles({ groups, room, size = 1, seed = 7 }: StillParticlesProps) {
  const key = groups.map((g) => `${g.kind}${g.count}`).join(' ');
  const placed = useMemo(() => {
    const taken: Place[] = [];
    return groups.flatMap(({ kind, count, flagged = false }) => {
      const places = scatter(count, room(SIZE[kind] * size), seed, taken);
      taken.push(...places);
      return places.map((place) => ({ kind, flagged, ...place }));
    });
    // The groups are named by `key`; the room is the drawing's own and does not change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, size, seed]);
  return (
    <>
      {placed.map(({ kind, flagged, x, y }, i) => {
        const r = SIZE[kind] * size;
        const { color, edge } = PARTICLE_COLOR[kind];
        return (
          <g key={i} data-particle={kind}>
            {flagged && (
              <circle
                cx={x}
                cy={y}
                r={r + 3.5}
                fill="none"
                stroke="#1c1917"
                strokeDasharray="3 2"
              />
            )}
            <Ball x={x} y={y} r={r} color={color} stroke={edge} strokeWidth={0.7} />
            {kind === 'HA' && (
              <Ball
                x={x + r * 0.75}
                y={y - r * 0.75}
                r={r * 0.38}
                color="#f3f4f6"
                stroke={edge}
                strokeWidth={0.6}
              />
            )}
          </g>
        );
      })}
    </>
  );
}
