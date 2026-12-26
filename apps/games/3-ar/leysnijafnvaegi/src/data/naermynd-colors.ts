import type { IonKind } from './naermynd-steps';

/** The ions of Nærmynd, on the opening card and in the beaker after it. */
export const ION: Record<
  IonKind,
  { label: string; color: string; text: string; r: number; spectator?: boolean }
> = {
  Ag: { label: 'Ag⁺', color: '#64748b', text: '#fff', r: 9 },
  Cl: { label: 'Cl⁻', color: '#16a34a', text: '#fff', r: 10 },
  Na: { label: 'Na⁺', color: '#d9cbb2', text: '#57493a', r: 8, spectator: true },
  NO3: { label: 'NO₃⁻', color: '#c9cfe6', text: '#3f4663', r: 10, spectator: true },
  CrO4: { label: 'CrO₄²⁻', color: '#eab308', text: '#422006', r: 11 },
};

/** The two solids: white AgCl and red Ag₂CrO₄. */
export const AGCL_COLOR = '#dfe5ea';
export const AG2CRO4_COLOR = '#b4481e';
