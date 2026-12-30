/**
 * Svigrúmablöndun, as part 3 teaches it (Efnafræði 2e, kafli 8, m68745): the orbitals of one
 * atom blend into as many blendingssvigrúm, one for each region of electron density, and the
 * name says which ones were blended.
 */
import type { ShapeId } from '../utils/dipoles';
import { ELECTRON_GEOMETRY_NAME } from './molecules';

export interface Hybrid {
  /** The regions of electron density on the atom, and so the orbitals that are blended. */
  regions: 2 | 3 | 4 | 5 | 6;
  /** `sp²`. */
  name: string;
  /** How many of each kind of orbital are blended. */
  from: { s: number; p: number; d: number };
  /** The arrangement the blendingssvigrúm point in. */
  view: ShapeId;
  angle: string;
}

export const HYBRIDS: readonly Hybrid[] = [
  { regions: 2, name: 'sp', from: { s: 1, p: 1, d: 0 }, view: 'linear', angle: '180°' },
  { regions: 3, name: 'sp²', from: { s: 1, p: 2, d: 0 }, view: 'trigonal-planar', angle: '120°' },
  { regions: 4, name: 'sp³', from: { s: 1, p: 3, d: 0 }, view: 'tetrahedral', angle: '109,5°' },
  {
    regions: 5,
    name: 'sp³d',
    from: { s: 1, p: 3, d: 1 },
    view: 'trigonal-bipyramidal',
    angle: '90° og 120°',
  },
  { regions: 6, name: 'sp³d²', from: { s: 1, p: 3, d: 2 }, view: 'octahedral', angle: '90°' },
];

export function hybridOf(regions: number): Hybrid {
  const found = HYBRIDS.find((hybrid) => hybrid.regions === regions);
  if (!found) throw new Error(`No svigrúmablöndun for ${regions} regions`);
  return found;
}

/** The arrangement's name, the same word part 2 uses for rúmfræði rafeindapara. */
export const arrangementOf = (hybrid: Hybrid) => ELECTRON_GEOMETRY_NAME[hybrid.regions];

/** `1 s-svigrúm og 2 p-svigrúm`: what is blended, in words. */
export function blendedText({ from }: Hybrid): string {
  const parts = (['s', 'p', 'd'] as const)
    .filter((kind) => from[kind] > 0)
    .map((kind) => `${from[kind]} ${kind}-svigrúm`);
  return parts.length < 3 ? parts.join(' og ') : `${parts[0]}, ${parts[1]} og ${parts[2]}`;
}

const LEFT_OVER = { 1: 'Eitt p-svigrúm er óblandað.', 2: 'Tvö p-svigrúm eru óblönduð.' };

/** Why d orbitals come in, where they do. */
export function needsD({ from }: Hybrid): string | null {
  return from.d > 0
    ? 's- og p-svigrúmin eru aðeins fjögur, svo hér þarf líka d-svigrúm. Það á aðeins við um atóm í 3. lotu eða neðar.'
    : null;
}

/** The p orbitals that stay as they were. They are what a π bond is made of. */
export function leftOver({ from }: Hybrid): string | null {
  const left = 3 - from.p;
  return left === 1 || left === 2 ? LEFT_OVER[left] : null;
}
