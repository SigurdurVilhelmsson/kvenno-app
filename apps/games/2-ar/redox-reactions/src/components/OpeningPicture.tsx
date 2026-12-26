/**
 * The picture on Nærmynd's opening card: the zinc strip as it goes into the blue solution, and
 * the same glass when the reaction is over. The colour of the second is the question, so its
 * liquid is grey under a question mark until the prediction is in.
 */

import {
  Beaker,
  Becomes,
  CardPicture,
  Scattered,
  Unknown,
  metal,
  type PictureKey,
} from '@shared/components';

import { ION_COLOR, METAL_COLOR, copperSolution } from '../data/colors';
import { PREDICTION } from '../data/naermynd-steps';
import { blueness, countsAt } from '../engine/naermynd';

const WIDTH = 480;
const HEIGHT = 150;
const GLASS = { y: 24, width: 150, height: 116, level: 50 };
const FOOT = GLASS.y + GLASS.height;
const STRIP = { width: 20, top: 4, foot: FOOT - 8 };
const GLASSES = { start: 38, end: 292 };
/** The solution whose colour is asked for. */
const NOT_SAID = '#dcd8d3';
const EDGE = '#94a3b8';

const KEYS: Record<'Cu²⁺' | 'Zn²⁺' | 'SO₄²⁻', PictureKey> = {
  'Cu²⁺': { color: ION_COLOR['Cu²⁺'], name: 'Cu²⁺' },
  'Zn²⁺': { color: ION_COLOR['Zn²⁺'], edge: EDGE, name: 'Zn²⁺' },
  'SO₄²⁻': { color: ION_COLOR['SO₄²⁻'], edge: EDGE, name: 'SO₄²⁻' },
};

/** The strip, bright where it stands out of the liquid, and coated below it once copper has come. */
function Strip({ x, coated }: { x: number; coated: boolean }) {
  return (
    <g>
      <rect
        x={x}
        y={STRIP.top}
        width={STRIP.width}
        height={STRIP.foot - STRIP.top}
        rx={2}
        fill={metal(METAL_COLOR.Zn)}
      />
      {coated && (
        <path
          data-coat
          d={`M${x - 3} ${GLASS.level + 4} q3 4 1 9 q-3 5 0 10 q3 6 0 12 q-3 6 0 12 q3 6 0 12 V${STRIP.foot + 2} H${x + STRIP.width + 3} v-9 q-3 -6 0 -12 q3 -6 0 -12 q-3 -6 0 -12 q3 -6 0 -11 q-2 -5 0 -10 Z`}
          fill={metal(METAL_COLOR.Cu)}
        />
      )}
    </g>
  );
}

/** The room beside the strip, clear of the walls and the surface. */
const room = (x: number) => (r: number) => ({
  left: x + 48 + r,
  right: x + GLASS.width - r - 6,
  top: GLASS.level + r + 8,
  bottom: FOOT - r - 5,
});

const ions = (xi: number) => {
  const c = countsAt(xi);
  return [
    { kind: 'SO₄²⁻', count: c.SO4, color: ION_COLOR['SO₄²⁻'], edge: EDGE, r: 5 },
    { kind: 'Cu²⁺', count: c.Cu2, color: ION_COLOR['Cu²⁺'], r: 4.6 },
    { kind: 'Zn²⁺', count: c.Zn2, color: ION_COLOR['Zn²⁺'], edge: EDGE, r: 4.6 },
  ].filter((group) => group.count > 0);
};

export function OpeningPicture({ revealed }: { revealed: boolean }) {
  const { start, end } = GLASSES;
  const middle = GLASS.width / 2;
  return (
    <CardPicture
      width={WIDTH}
      height={HEIGHT}
      label={
        'Sinkplata stendur í blárri koparsúlfatlausn með Cu²⁺- og SO₄²⁻-jónum. Í hinu glasinu er hvarfinu lokið: ' +
        (revealed
          ? 'lausnin er litlaus, í henni eru Zn²⁺- og SO₄²⁻-jónir, og kopar hefur sest á plötuna.'
          : 'liturinn á lausninni þar er það sem spurt er um.')
      }
      columns={[
        { at: start + middle, name: 'Í byrjun', value: 'blá' },
        {
          at: end + middle,
          name: 'Hvarfinu lokið',
          value: revealed ? 'litlaus' : '?',
          asked: !revealed,
        },
      ]}
      keys={revealed ? [KEYS['Cu²⁺'], KEYS['Zn²⁺'], KEYS['SO₄²⁻']] : [KEYS['Cu²⁺'], KEYS['SO₄²⁻']]}
    >
      <Beaker
        x={start}
        y={GLASS.y}
        width={GLASS.width}
        height={GLASS.height}
        level={GLASS.level}
        color={copperSolution(blueness(0))}
      >
        <Strip x={start + 22} coated={false} />
        <Scattered groups={ions(0)} room={room(start)} />
      </Beaker>
      <Becomes x={WIDTH / 2} y={96} length={56} />
      <Beaker
        x={end}
        y={GLASS.y}
        width={GLASS.width}
        height={GLASS.height}
        level={GLASS.level}
        color={revealed ? copperSolution(blueness(PREDICTION.xi)) : NOT_SAID}
      >
        <Strip x={end + 22} coated={revealed} />
        {revealed ? (
          <Scattered groups={ions(PREDICTION.xi)} room={room(end)} />
        ) : (
          <Unknown x={end + 97} y={(GLASS.level + FOOT) / 2 + 2} size={58} />
        )}
      </Beaker>
    </CardPicture>
  );
}
