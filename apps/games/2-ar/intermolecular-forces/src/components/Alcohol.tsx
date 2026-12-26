import { ELEMENT_VISUALS, SmallMolecule, ball } from '@shared/components';

import type { Liquid } from '../data/vapour-pressure';
import { liquid } from '../engine/naermynd';

const paint = (el: string) => ball(ELEMENT_VISUALS[el].color);
/** From one carbon to the next, in the drawing's units. */
const STEP = 4.6;

/**
 * A whole molecule of one of the liquids: water, or an alcohol as its carbon chain, then O and
 * its H. The hydrogens on the carbons are left out, as the note under the flasks says.
 */
export function LiquidMolecule({ id, x, y }: { id: Liquid['id']; x: number; y: number }) {
  if (id === 'vatn') return <SmallMolecule name="H2O" x={x} y={y} scale={0.74} />;
  const n = liquid(id).carbons;
  const start = -((n + 1) * STEP) / 2 + STEP / 2;
  const lift = (k: number) => (k % 2 ? 1.3 : -1.3);
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle
        cx={start + n * STEP + 3.4}
        cy={n % 2 ? 4 : -4}
        r={2.2}
        fill={paint('H')}
        stroke="#94a3b8"
        strokeWidth={0.4}
      />
      <circle cx={start + n * STEP} cy={lift(n)} r={3.2} fill={paint('O')} />
      {Array.from({ length: n }, (_, k) => (
        <circle key={k} cx={start + k * STEP} cy={lift(k)} r={3.3} fill={paint('C')} />
      ))}
    </g>
  );
}
