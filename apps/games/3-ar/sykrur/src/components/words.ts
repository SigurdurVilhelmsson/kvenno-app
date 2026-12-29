import type { Double, Ring } from '../engine/sugar';

const direction = (up: string, down: string): string =>
  [up !== 'H' && `${up} upp`, down !== 'H' && `${down} niður`].filter(Boolean).join(' og ');

/** A ring in words, for a screen reader: what stands on each carbon, and which way. */
export const ringInWords = ({ carbons }: Ring): string =>
  `${carbons.length === 5 ? 'Sex' : 'Fimm'} atóma hringur. ${carbons
    .map(({ number, up, down }) => `Kolefni ${number}: ${direction(up, down) || 'óráðið'}`)
    .join('. ')}.`;

/** Two rings and the bond, which is told by where it goes and not by its name. */
export function doubleInWords({ rings: [first, second], to }: Double): string {
  const way = first.carbons[0].up === 'OH' ? 'upp' : 'niður';
  return `Tveir hringir tengdir um súrefni. Tengið fer ${way} frá kolefni ${first.carbons[0].number} í vinstri hringnum að kolefni ${to} í þeim hægri. Vinstri: ${ringInWords(first)} Hægri: ${ringInWords(second)}`;
}
