import { CARBONYL, type Crossing, type Fischer } from '@shared/engine/fischer';

import type { Sugar } from '../engine/sugar';

const SIDES: Record<string, Crossing> = {
  R: { left: 'H', right: 'OH' },
  L: { left: 'OH', right: 'H' },
};
const rows = (sides: string) => [...sides].map((side) => SIDES[side]);

/** An aldose from the side each OH stands on, from the top down. */
const aldose = (sides: string): Fischer => ({
  top: 'CHO',
  bottom: 'CH₂OH',
  crossings: rows(sides),
});
/** A ketose with its C=O at carbon 2. */
const ketose = (sides: string): Fischer => ({
  top: 'CH₂OH',
  bottom: 'CH₂OH',
  crossings: [CARBONYL, ...rows(sides)],
});
/** The last OH on a crossing is the one that closes the ring, in every sugar the game closes. */
const sugar = (name: string, chain: Fischer): Sugar => ({
  name,
  chain,
  closes: chain.crossings.length + 1,
});

export const GLUCOSE = sugar('glúkósi', aldose('RLRR'));
export const GALACTOSE = sugar('galaktósi', aldose('RLLR'));
export const MANNOSE = sugar('mannósi', aldose('LLRR'));
export const GULOSE = sugar('gúlósi', aldose('RRLR'));
export const ALLOSE = sugar('allósi', aldose('RRRR'));
export const ALTROSE = sugar('altrósi', aldose('LRRR'));
export const TALOSE = sugar('talósi', aldose('LLLR'));
export const IDOSE = sugar('ídósi', aldose('LRLR'));
export const RIBOSE = sugar('ríbósi', aldose('RRR'));
export const FRUCTOSE = sugar('frúktósi', ketose('LRR'));

export const GLYCERALDEHYDE = aldose('R');
export const ERYTHROSE = aldose('RR');
export const ARABINOSE_L = aldose('RLL');
export const RIBULOSE = ketose('RR');
export const SORBOSE_L = ketose('LRL');
export const XYLULOSE = ketose('LR');
