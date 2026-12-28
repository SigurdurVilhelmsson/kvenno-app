import type { ReactNode } from 'react';

import { Ball } from '@shared/components';

import { DECAYED, WHOLE } from './colors';

const SPACE = 10;

/** Where the nucleus with this number stands in a grid of nuclei. */
export const placeOf = (i: number, columns: number) => ({
  x: SPACE * ((i % columns) + 0.5),
  y: SPACE * (Math.floor(i / columns) + 0.5),
});

/** Nuclei in rows: whole ones amber, and those that have decayed small and grey. */
export function Kjarnar({
  whole,
  columns,
  children,
}: {
  /** One entry for each nucleus: is it still whole? */
  whole: readonly boolean[];
  columns: number;
  children?: ReactNode;
}) {
  return (
    <g>
      {whole.map((is, i) => (
        <Ball
          key={i}
          {...placeOf(i, columns)}
          r={is ? SPACE * 0.44 : SPACE * 0.24}
          color={is ? WHOLE : DECAYED}
        />
      ))}
      {children}
    </g>
  );
}

export const gridSize = (count: number, columns: number) => ({
  width: SPACE * columns,
  height: SPACE * Math.ceil(count / columns),
});
