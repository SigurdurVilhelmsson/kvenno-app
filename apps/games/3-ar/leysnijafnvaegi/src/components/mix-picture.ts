import type { Picture } from '../data/naermynd-steps';
import { S_WATER, mixAt } from '../engine/naermynd';

/** Ions of each kind in the mixing scene, in the solid and out of it. */
const DRAWN = 7;

/**
 * What the mixing scene draws at one strength of both solutions: always seven Ag⁺ and seven Cl⁻
 * in all, so a stronger mixture is not drawn with fewer ions, and the share of them that has
 * come down. That share is rounded down, so some are left wherever a salt is in equilibrium.
 */
export function mixPicture(c: number): Picture {
  const r = mixAt(c);
  const gone = r.precipitates ? 1 - S_WATER / r.diluted.cation : 0;
  const solid = Math.floor(DRAWN * gone);
  return {
    solid: { white: solid, red: 0 },
    ions: [
      { kind: 'Ag', count: DRAWN - solid },
      { kind: 'Cl', count: DRAWN - solid },
      { kind: 'Na', count: DRAWN },
      { kind: 'NO3', count: DRAWN },
    ],
    exchange: r.precipitates,
  };
}
