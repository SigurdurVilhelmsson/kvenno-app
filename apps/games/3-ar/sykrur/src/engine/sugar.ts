/**
 * A sugar as the chain it is written as, and the ring it closes into. Everything the game asks
 * about a sugar is read from the chain: its class, its number of carbons, whether it is D or L,
 * and which way each group points in the ring.
 */

import {
  fischerMolecule,
  isCarbonyl,
  type Fischer,
  type FischerGroup,
} from '@shared/engine/fischer';

export type Anomer = 'α' | 'β';
export type Series = 'D' | 'L';
export type Kind = 'aldósi' | 'ketósi';

export interface Sugar {
  name: string;
  chain: Fischer;
  /** The carbon whose OH closes the ring. */
  closes: number;
}

/** Carbons in the chain, those at the ends with them. */
export const carbonCount = ({ crossings }: Fischer): number => crossings.length + 2;

/** The atom of each carbon of the chain, in the order they are numbered. */
export function chainAtoms(chain: Fischer): number[] {
  const { top, crossings, bottom } = fischerMolecule(chain);
  return [top!, ...crossings, bottom!];
}

/** The number of the carbon with the double bond to oxygen. */
export function carbonylCarbon({ top, crossings }: Fischer): number {
  if (top === 'CHO') return 1;
  const at = crossings.findIndex(isCarbonyl);
  if (at < 0) throw new Error('A sugar has a C=O');
  return at + 2;
}

export const kindOf = (chain: Fischer): Kind => (carbonylCarbon(chain) === 1 ? 'aldósi' : 'ketósi');

/** The side the OH of a carbon stands on, the carbons numbered from the top. */
function sideOf(chain: Fischer, carbon: number): 'left' | 'right' {
  const { left, right } = chain.crossings[carbon - 2];
  if (left !== 'OH' && right !== 'OH') throw new Error(`Carbon ${carbon} has no OH to the side`);
  return right === 'OH' ? 'right' : 'left';
}

/** D when the OH on the last crossing is to the right, L when it is to the left. */
export const seriesOf = (chain: Fischer): Series =>
  sideOf(chain, chain.crossings.length + 1) === 'right' ? 'D' : 'L';

/** Atoms in the ring when the OH on this carbon attacks the C=O: the carbons between, and the O. */
export const ringSize = (chain: Fischer, carbon: number): number =>
  carbon - carbonylCarbon(chain) + 2;

export interface RingCarbon {
  /** Its number in the chain. */
  number: number;
  up: FischerGroup;
  down: FischerGroup;
}

export interface Ring {
  name: string;
  anomer: Anomer;
  series: Series;
  /** From the carbon that was C=O, on round the ring to the one the ring's oxygen came from. */
  carbons: readonly RingCarbon[];
}

/**
 * The ring a sugar closes into, drawn flat with its oxygen at the back. What stood to the right
 * in the chain points down. On the carbon that closes the ring the rest of the chain points up in
 * a D sugar. The carbon that was C=O gets a new OH: opposite the end of the chain in the α form,
 * on the same side in the β form.
 */
export function closed({ name, chain, closes }: Sugar, anomer: Anomer): Ring {
  const first = carbonylCarbon(chain);
  if (closes !== carbonCount(chain) - 1)
    throw new Error(`${name}: only the last crossing closes a ring here`);
  const series = seriesOf(chain);
  const endUp = series === 'D';
  const newUp = (anomer === 'β') === endUp;
  const onUp = (up: boolean, one: FischerGroup, other: FischerGroup) =>
    up ? { up: one, down: other } : { up: other, down: one };
  const between = Array.from({ length: closes - first - 1 }, (_, index) => {
    const number = first + 1 + index;
    return { number, ...onUp(sideOf(chain, number) === 'left', 'OH', 'H') };
  });
  return {
    name,
    anomer,
    series,
    carbons: [
      { number: first, ...onUp(newUp, 'OH', first === 1 ? 'H' : chain.top) },
      ...between,
      { number: closes, ...onUp(endUp, chain.bottom, 'H') },
    ],
  };
}

/** Whether a group on a ring carbon points up. */
export const pointsUp = ({ up }: RingCarbon, group: FischerGroup): boolean => up === group;

/** α or β, read off the drawing: the new OH against the end of the chain. */
export function anomerOf({ carbons }: Ring): Anomer {
  const last = carbons[carbons.length - 1];
  return pointsUp(carbons[0], 'OH') === (last.up !== 'H') ? 'β' : 'α';
}

/** The other form of the same ring: the new OH on the other side. */
export const otherAnomer = (ring: Ring): Ring => ({
  ...ring,
  anomer: ring.anomer === 'α' ? 'β' : 'α',
  carbons: ring.carbons.map((carbon, index) =>
    index === 0 ? { ...carbon, up: carbon.down, down: carbon.up } : carbon
  ),
});

/**
 * The hendnimiðjur of a ring: the carbons with two different groups off the ring and a different
 * way round it on each side.
 */
export function ringCentres({ carbons }: Ring): number[] {
  const around = [...carbons.map(({ up, down }) => [up, down].sort().join()), 'O'];
  return carbons
    .filter(({ up, down }, at) => {
      const way = (step: 1 | -1) =>
        around
          .slice(1)
          .map((_, index) => around[(at + step * (index + 1) + around.length) % around.length])
          .join('|');
      return up !== down && way(1) !== way(-1);
    })
    .map(({ number }) => number);
}

/** Two rings joined at an oxygen, with a water gone. */
export interface Double {
  name: string;
  rings: readonly [Ring, Ring];
  /** The carbon of the second ring that the bond goes to. */
  to: number;
}

const firstCarbon = ({ carbons }: Ring) => carbons[0].number;

/** Whether the bond takes the carbon that was C=O from the second ring as well. */
export const takesBoth = ({ rings: [, second], to }: Double): boolean => to === firstCarbon(second);

/** The bond's name: `α-1,4`, or `α,β-1,2` where it stands between the first carbons of both. */
export function bondName(double: Double): string {
  const [first, second] = double.rings;
  const forms = takesBoth(double) ? `${first.anomer},${second.anomer}` : first.anomer;
  return `${forms}-${firstCarbon(first)},${double.to}`;
}

/** Whether the second ring can still open, so that its C=O comes back. The first never can. */
export const canOpen = (double: Double): boolean => !takesBoth(double);

/** Water that leaves when this many rings are joined to one molecule. */
export const waterLost = (rings: number): number => rings - 1;
