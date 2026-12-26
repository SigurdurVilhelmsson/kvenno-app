import type { Picture } from '../data/naermynd-steps';
import { mixAt } from '../engine/naermynd';

/** What the mixing scene draws at one strength of both solutions. */
export function mixPicture(c: number): Picture {
  const r = mixAt(c);
  return {
    solid: { white: r.precipitates ? 8 : 0, red: 0 },
    ions: [
      { kind: 'Ag', count: r.precipitates ? 2 : 5 },
      { kind: 'Cl', count: r.precipitates ? 2 : 5 },
      { kind: 'Na', count: 5 },
      { kind: 'NO3', count: 5 },
    ],
    exchange: r.precipitates,
  };
}
