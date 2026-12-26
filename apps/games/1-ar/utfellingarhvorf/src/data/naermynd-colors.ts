import { solidColor } from './litir';

/** The ions of Nærmynd, on the opening card and in the beaker after it. */
export const ION = {
  Pb2: { label: 'Pb²⁺', color: '#475569', text: '#fff', r: 10 },
  I: { label: 'I⁻', color: '#a855f7', text: '#fff', r: 9 },
  K: { label: 'K⁺', color: '#d9cbb2', text: '#57493a', r: 9 },
  NO3: { label: 'NO₃⁻', color: '#c9cfe6', text: '#3f4663', r: 11 },
} as const;
export type Kind = keyof typeof ION;

export const PBI2_COLOR = solidColor('PbI₂');
