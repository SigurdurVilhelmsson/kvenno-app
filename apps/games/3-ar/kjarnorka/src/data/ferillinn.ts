import type { PredictionCard } from '@shared/components';
import { longName, nuclide } from '@shared/engine/nuclei';

import { perNucleon } from '../engine/orka';
import type { NuclideId } from './masses';

/**
 * Bindiorkuferillinn: the student measures one nucleus after another and sees the curve grow until
 * its top is found, and then says from which ends of it energy can be had.
 */
export const FERILLINN_TITLE = 'Bindiorkuferillinn';

/** The nuclei on the slider, by mass number. */
export const MEASURED = [
  'H-2',
  'He-4',
  'Li-7',
  'C-12',
  'O-16',
  'Ne-20',
  'Si-28',
  'Ca-40',
  'Cr-52',
  'Ni-62',
  'Ge-74',
  'Kr-84',
  'Mo-98',
  'Sn-120',
  'Ba-138',
  'Gd-158',
  'W-184',
  'Pb-208',
  'U-238',
] as const satisfies readonly NuclideId[];

/** Every nucleus the drawn curve goes through. */
export const CURVE: readonly NuclideId[] = [
  'H-2',
  'H-3',
  'He-4',
  'Li-6',
  'Li-7',
  'Be-9',
  'B-11',
  'C-12',
  'C-13',
  'N-14',
  'O-16',
  'F-19',
  'Ne-20',
  'Na-23',
  'Mg-24',
  'Si-28',
  'P-31',
  'S-32',
  'Ca-40',
  'Ti-48',
  'Cr-52',
  'Fe-56',
  'Ni-62',
  'Zn-64',
  'Ge-74',
  'Kr-84',
  'Zr-90',
  'Mo-98',
  'Ag-107',
  'Sn-120',
  'I-127',
  'Ba-138',
  'Nd-142',
  'Gd-158',
  'Yb-174',
  'W-184',
  'Au-197',
  'Pb-208',
  'Th-232',
  'U-235',
  'U-238',
];

/** A point of the curve: mass number, and energy in 10⁻¹² J. */
export const pointOf = (id: NuclideId) => ({ a: nuclide(id).a, energy: perNucleon(id) * 1e12 });
export const nameOf = (id: NuclideId): string =>
  longName(id)[0].toLocaleUpperCase('is') + longName(id).slice(1);

/** The highest of those on the slider. */
export const TOP = [...MEASURED].sort((a, b) => perNucleon(b) - perNucleon(a))[0];
/** Nuclei to measure on each side of the top before it can be called one. */
export const ON_EACH_SIDE = 2;
/** Where the slider starts: carbon, low on the steep part. */
export const START_AT = MEASURED.indexOf('C-12');
/** The top and its nearest on both sides are measured, so the student has seen that it is one. */
export const isTopFound = (measured: readonly NuclideId[]): boolean => {
  const top = MEASURED.indexOf(TOP);
  return MEASURED.slice(top - ON_EACH_SIDE, top + ON_EACH_SIDE + 1).every((id) =>
    measured.includes(id)
  );
};

export const LEITIN = {
  heading: 'Í hvaða kjarna eru eindirnar fastast bundnar?',
  body: 'Bindiorkunni er deilt með fjölda kjarnaeinda. Veldu kjarna með sleðanum og mældu hann. Haltu áfram þar til þú veist hvar talan er hæst.',
  found:
    'Ferillinn rís bratt og er hæstur í kringum járn og nikkel. Svo lækkar hann hægt til þyngstu kjarnanna. Þeir hafa mikla bindiorku samanlagt, en minni á hverja kjarnaeind.',
};

export const ENDARNIR: PredictionCard = {
  setup:
    'Orka losnar þegar kjarnaeindir færast í kjarna þar sem þær eru fastar bundnar, eins og við toppinn.',
  question: 'Hvernig má þá fá orku úr kjörnum?',
  options: [
    { id: 'klofnun', label: 'Aðeins með því að kljúfa þunga kjarna' },
    { id: 'samruni', label: 'Aðeins með því að sameina létta kjarna' },
    { id: 'baedi', label: 'Með hvoru tveggja' },
  ],
  outcome: 'baedi',
  explanation:
    'Leiðin upp ferilinn liggur frá báðum endum. Þungir kjarnar klofna í meðalstóra, og það heitir kjarnaklofnun. Léttir kjarnar renna saman í þyngri, og það heitir kjarnasamruni.',
};

export const FERILLINN_SUMMARY =
  'Járn og nikkel eru stöðugustu kjarnarnir. Orka losnar þegar léttir kjarnar renna saman og þegar þungir klofna, því í báðum tilvikum liggur leiðin upp ferilinn.';
