import type { ReactNode } from 'react';

import { Ball } from '../Shaded';

/**
 * Nuclei as heaps of balls: red protons and grey neutrons. A large nucleus is drawn with fewer
 * balls than it has, and the number of protons is written on it, so no picture is for counting.
 */
export const PROTON_COLOR = '#dc2626';
export const NEUTRON_COLOR = '#a8a29e';

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Places in a heap, the middle ones last so that they lie on top. */
function heap(count: number, r: number): { x: number; y: number }[] {
  // Even spacing on a disc: the golden angle, each ball as much area as the next.
  const spread = r * 1.18;
  return Array.from({ length: count }, (_, i) => {
    const far = spread * Math.sqrt(i + 0.35);
    const turn = i * 2.399963;
    return { x: r1(far * Math.cos(turn)), y: r1(far * Math.sin(turn)) };
  }).reverse();
}

/** A number between 0 and 1 that looks like chance and is the same every time. */
const deal = (i: number) => Math.abs(Math.sin((i + 1) * 12.9898) * 43758.5453) % 1;

export function Nucleus({
  x,
  y,
  protons,
  neutrons,
  r = 6,
  children,
}: {
  x: number;
  y: number;
  /** Balls drawn of each. */
  protons: number;
  neutrons: number;
  r?: number;
  children?: ReactNode;
}) {
  const count = protons + neutrons;
  // The places are dealt out in a mixed order that is always the same, so neither kind lies in
  // a lump.
  const mixed = Array.from({ length: count }, (_, i) => i).sort((a, b) => deal(a) - deal(b));
  const isProton = new Set(mixed.slice(0, protons));
  return (
    <g transform={`translate(${x} ${y})`}>
      {heap(count, r).map((place, i) => (
        <Ball key={i} {...place} r={r} color={isProton.has(i) ? PROTON_COLOR : NEUTRON_COLOR} />
      ))}
      {children}
    </g>
  );
}

/** What each colour stands for, under a picture of nuclei. */
export function NucleusKey() {
  return (
    <p className="mt-1 flex justify-center gap-4 text-xs text-warm-700">
      {[
        ['Róteind', PROTON_COLOR],
        ['Nifteind', NEUTRON_COLOR],
      ].map(([name, color]) => (
        <span key={name} className="inline-flex items-center gap-1.5">
          <svg viewBox="0 0 12 12" className="h-3 w-3" aria-hidden="true">
            <Ball x={6} y={6} r={5.5} color={color} />
          </svg>
          {name}
        </span>
      ))}
    </p>
  );
}
