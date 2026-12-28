import type { ReactNode } from 'react';

import { CLEAR_SOLUTION, GalvanicCell, type GalvanicCellProps } from '@shared/components';

import { HALF, ionsOf, side, type HalfId } from '../engine/ker';

interface TwoCells extends Pick<
  GalvanicCellProps,
  'reading' | 'bridge' | 'loose' | 'electrons' | 'label'
> {
  left: HalfId;
  right: HalfId;
  /** Names the electrodes. Left out where the student is asked which is which. */
  anode?: 'left' | 'right';
  /** Under each beaker. Without them the ions stand there. */
  notes?: readonly [string, string];
  /** How wide the electrodes are, in a cell that has run. */
  strips?: readonly [number, number];
  /** The side whose solution has lost its colour, since the ion that gave it is gone. */
  clear?: 'right';
  /** Each electrode stands in the other one's solution. */
  swapped?: boolean;
}

/** A cell of two of the game's half-cells, on paper no wider than it is drawn. */
export function TwoHalfCells({
  left,
  right,
  anode,
  notes,
  strips,
  clear,
  swapped = false,
  ...cell
}: TwoCells): ReactNode {
  const part = (here: 'left' | 'right') =>
    anode === undefined ? undefined : anode === here ? 'anóða' : 'katóða';
  const [a, b] = notes ?? (swapped ? [ionsOf(right), ionsOf(left)] : [ionsOf(left), ionsOf(right)]);
  const one = { ...side(left, part('left'), a), strip: strips?.[0] };
  const other = { ...side(right, part('right'), b), strip: strips?.[1] };
  return (
    <div className="mx-auto max-w-sm phone:max-w-[14rem]">
      <GalvanicCell
        left={swapped ? { ...one, solution: other.solution } : one}
        right={{
          ...other,
          ...(swapped && { solution: one.solution }),
          ...(clear && { solution: CLEAR_SOLUTION }),
        }}
        {...cell}
      />
    </div>
  );
}

/** `Raftroð úr sinki í lausn með Zn²⁺ vinstra megin og úr kopar í lausn með Cu²⁺ hægra megin.` */
export function cellWords(left: HalfId, right: HalfId): string {
  const one = (id: HalfId) =>
    `${DATIVE[id]} í lausn með ${ionsOf(id).replace(', ', ' og ')}${HALF[id].phases.length > 2 ? ' og vetnisgasi' : ''}`;
  return `Raftroð úr ${one(left)} vinstra megin og úr ${one(right)} hægra megin.`;
}

const DATIVE: Record<HalfId, string> = {
  Mg: 'magnesíum',
  Al: 'áli',
  Zn: 'sinki',
  Fe: 'járni',
  Ni: 'nikkeli',
  Sn: 'tini',
  Pb: 'blýi',
  Cu: 'kopar',
  Ag: 'silfri',
  H2: 'platínu',
  Fe3: 'platínu',
};
