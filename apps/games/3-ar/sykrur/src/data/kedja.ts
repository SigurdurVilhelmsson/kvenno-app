import type { Fischer } from '@shared/engine/fischer';

import { carbonCount, kindOf, seriesOf, type Kind, type Series } from '../engine/sugar';
import * as sugars from './sugars';

export const KEDJA_TITLE = '1. Sykrur í keðju';

export const SIZE_NAMES = { 3: 'þríósi', 4: 'tetrósi', 5: 'pentósi', 6: 'hexósi' } as const;
export type Size = (typeof SIZE_NAMES)[keyof typeof SIZE_NAMES];

/** What the student says of a chain. */
export interface Class {
  kind: Kind | null;
  size: Size | null;
  series: Series | null;
}
export const NO_CLASS: Class = { kind: null, size: null, series: null };

export const ROWS = [
  { key: 'kind', name: 'Gerð', options: ['aldósi', 'ketósi'] },
  { key: 'size', name: 'Kolefni', options: Object.values(SIZE_NAMES) },
  { key: 'series', name: 'D eða L', options: ['D', 'L'] },
] as const;

export const classOf = (chain: Fischer): Class => ({
  kind: kindOf(chain),
  size: SIZE_NAMES[carbonCount(chain) as keyof typeof SIZE_NAMES],
  series: seriesOf(chain),
});

export interface ChainItem {
  id: string;
  name: string;
  chain: Fischer;
  why: string;
}

export const CLASS_QUESTION = 'Flokkaðu sykruna.';
export const CLASS_HINT =
  'Finndu fyrst C=O. Teldu svo öll kolefnin, líka þau í CHO og CH₂OH. Skoðaðu að lokum OH-hópinn á neðsta krossinum.';

export const wrongRows = (item: ChainItem, entry: Class): number => {
  const right = classOf(item.chain);
  return ROWS.filter(({ key }) => entry[key] !== right[key]).length;
};
/** How much is wrong, and not which: two of the three rows have only one other answer. */
export const classSlip = (item: ChainItem, entry: Class): string =>
  `${wrongRows(item, entry) === 1 ? 'Eitt af þessu þrennu er rangt.' : 'Fleira en eitt af þessu þrennu er rangt.'} Lestu keðjuna aftur, eitt atriði í einu.`;

export const classInWords = (chain: Fischer): string => {
  const { kind, size, series } = classOf(chain);
  return `${series}-sykra, ${kind} og ${size}.`;
};

export const CHAIN_ITEMS: readonly ChainItem[] = [
  {
    id: 'glyseraldehyd',
    name: 'glýseraldehýð',
    chain: sugars.GLYCERALDEHYDE,
    why: 'Þetta er minnsta sykran með hendnimiðju. D og L eru miðuð við hana.',
  },
  {
    id: 'ribosi',
    name: 'ríbósi',
    chain: sugars.RIBOSE.chain,
    why: 'Kolefnin eru fimm og það efsta er í aldehýði. Ríbósi er í RNA.',
  },
  {
    id: 'fruktosi',
    name: 'frúktósi',
    chain: sugars.FRUCTOSE.chain,
    why: 'C=O er inni í keðjunni, á kolefni 2, svo að þetta er ketón. Frúktósi er í ávöxtum og hunangi.',
  },
  {
    id: 'arabinosi',
    name: 'arabínósi',
    chain: sugars.ARABINOSE_L,
    why: 'Neðsti krossinn ræður og þar er OH til vinstri. Þetta er ein af fáum L-sykrum í náttúrunni.',
  },
  {
    id: 'erytrosi',
    name: 'erýtrósi',
    chain: sugars.ERYTHROSE,
    why: 'Kolefnin í CHO og CH₂OH eru talin með krossunum tveimur.',
  },
  {
    id: 'ribulosi',
    name: 'ríbúlósi',
    chain: sugars.RIBULOSE,
    why: 'Í ljóstillífun binst koldíoxíð við ríbúlósa sem ber tvo fosfathópa.',
  },
  {
    id: 'mannosi',
    name: 'mannósi',
    chain: sugars.MANNOSE.chain,
    why: 'Tveir efstu OH-hóparnir eru til vinstri, en sá neðsti ræður og hann er til hægri.',
  },
  {
    id: 'sorbosi',
    name: 'sorbósi',
    chain: sugars.SORBOSE_L,
    why: 'Á neðsta krossinum er OH til vinstri. Sorbósi er notaður við framleiðslu á C-vítamíni.',
  },
];
