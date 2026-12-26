import { Becomes, CardPicture, Crystal, Scattered, Unknown } from '@shared/components';
import { formatDecimal } from '@shared/utils';

import { GLYPH } from '../data/naermynd-colors';
import { PREDICTION } from '../data/naermynd-steps';
import { AMOUNT_MMOL, CONCENTRATION_M, beakerState } from '../utils/naermynd';
import { BULB_LABEL, ConductivityCell } from './ElectrolyteViews';

/**
 * The picture on Nærmynd's opening card: table salt in grains, and its solution between two
 * electrodes. What the solution holds is the question, and the bulb is part of the answer, so
 * both are question marks until the prediction is in.
 */

const WIDTH = 480;
const HEIGHT = 158;
const FOOT = 150;
const CELL = { x: 250, y: 62, width: 190, height: FOOT - 62, level: 76 };
const MIDDLE = CELL.x + CELL.width / 2;
/** The grains of the heap: their middles and size. */
const GRAINS = [
  [60, 142, 15],
  [81, 143, 13],
  [101, 142, 15],
  [122, 143, 13],
  [70, 128, 14],
  [91, 129, 13],
  [111, 128, 14],
  [82, 115, 13],
  [101, 115, 12],
  [91, 103, 12],
];
const SALT = '#eef1f4';
/** Between the electrodes. */
const room = (r: number) => ({
  left: CELL.x + 28 + r,
  right: CELL.x + CELL.width - 28 - r,
  top: CELL.level + r + 5,
  bottom: FOOT - r - 3,
});

export function OpeningPicture({ revealed }: { revealed: boolean }) {
  const s = beakerState(PREDICTION.beaker);
  const ions = [
    { kind: 'Na⁺', count: s.ionPairs, color: GLYPH['Na⁺'].color, r: 5.4 },
    { kind: 'Cl⁻', count: s.ionPairs, color: GLYPH['Cl⁻'].color, r: 5.4 },
  ];
  const solution = revealed
    ? `${s.ionPairs} Na⁺ og ${s.ionPairs} Cl⁻, engin heil eining; ${BULB_LABEL[s.bulb].toLowerCase()}`
    : 'það sem er í lausninni er það sem spurt er um';
  return (
    <CardPicture
      width={WIDTH}
      height={HEIGHT}
      label={`Matarsalt, NaCl, í kornum. Sama salt uppleyst í vatni, með tveimur rafskautum og peru: ${solution}.`}
      columns={[
        { at: 92, name: 'Matarsalt, NaCl', value: `${formatDecimal(AMOUNT_MMOL, 2)} mmól` },
        {
          at: MIDDLE,
          name: `Uppleyst í vatni, ${formatDecimal(CONCENTRATION_M, 3)} M`,
          value: revealed ? 'Na⁺ og Cl⁻' : '?',
          asked: !revealed,
        },
      ]}
      keys={revealed ? ions.map(({ color, kind }) => ({ color, name: kind })) : []}
      keyLines={1}
    >
      {GRAINS.map(([x, y, size]) => (
        <Crystal key={`${x}-${y}`} x={x} y={y} size={size} color={SALT} />
      ))}
      <Becomes x={190} y={112} length={56} />
      <ConductivityCell {...CELL} bulbY={22} bulbR={14} light={revealed ? s.bulb : 'unknown'}>
        {revealed ? (
          <Scattered groups={ions} room={room} />
        ) : (
          <Unknown x={MIDDLE} y={(CELL.level + FOOT) / 2 + 2} size={50} />
        )}
      </ConductivityCell>
    </CardPicture>
  );
}
