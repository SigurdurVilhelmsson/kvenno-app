import { Becomes, CardPicture, Flame, Unknown, scatter } from '@shared/components';
import { formatDecimal, printDecimal } from '@shared/utils';

import { PREDICTION } from '../data/naermynd-steps';
import { celsius, particleCount, stateAt } from '../engine/naermynd';
import { FLOOR, GasCylinder, WALL_L, WALL_R, pistonAt } from './GasCylinder';

/**
 * The picture on Nærmynd's opening card: the cylinder before it is heated and after. Where the
 * stimpill stands in the second is a question mark until the prediction is in; the broken line
 * across both is where it stood, so the student sees how little it rose.
 */

const before = stateAt('charles', PREDICTION.from);
const after = stateAt('charles', PREDICTION.to);
const count = particleCount(before.n);

/** What of the cylinder's own drawing is shown: from above the weight to under the flame. */
const TOP = 84;
const FOOT = 34;
const SCALE = 0.88;
const WIDTH = 480;
const HEIGHT = Math.round((FLOOR + FOOT - TOP) * SCALE);
/** How far right each cylinder's own drawing starts. */
const LEFT = [12, WIDTH - 12 - 240 * SCALE];
const middle = (x: number) => x + ((WALL_L + WALL_R) / 2) * SCALE;
const RIM = TOP + 6;

/** The same places in both, as fractions of the gas's space: the gas is the same. */
const DOTS = scatter(count, { left: 0, right: 146, top: 0, bottom: 104 }, 11).map((p) => ({
  x: p.x / 146,
  y: p.y / 104,
}));

const degrees = (T: number) => `${printDecimal(celsius(T), 0)} °C`;
const litres = (V: number) => `${formatDecimal(V, 1)} L`;

export function OpeningPicture({ revealed }: { revealed: boolean }) {
  const label =
    `Strokkur með ${count} eindum undir stimpli með lóði. ` +
    `Fyrir hitun: ${degrees(before.T)}, ${litres(before.V)}. ` +
    `Eftir hitun: ${degrees(after.T)}, ${
      revealed ? litres(after.V) : 'rúmmálið er það sem spurt er um'
    }.`;
  const [x1, x2] = LEFT;
  const line = pistonAt(before.V);
  return (
    <CardPicture
      width={WIDTH}
      height={HEIGHT}
      label={label}
      columns={[
        {
          at: middle(x1),
          name: 'Fyrir hitun',
          value: `${degrees(before.T)} · ${litres(before.V)}`,
        },
        {
          at: middle(x2),
          name: 'Eftir hitun',
          value: `${degrees(after.T)} · ${revealed ? litres(after.V) : '? L'}`,
        },
      ]}
    >
      <g transform={`translate(${x1} ${-TOP * SCALE}) scale(${SCALE})`}>
        <GasCylinder V={before.V} rim={RIM} held="weight" dots={DOTS} />
      </g>
      <Becomes x={WIDTH / 2} y={HEIGHT / 2} length={48} />
      <g transform={`translate(${x2} ${-TOP * SCALE}) scale(${SCALE})`}>
        <Flame x={(WALL_L + WALL_R) / 2 - 24} y={FLOOR + FOOT - 2} height={29} />
        <Flame x={(WALL_L + WALL_R) / 2 + 24} y={FLOOR + FOOT - 2} height={29} />
        <GasCylinder
          V={revealed ? after.V : undefined}
          rim={RIM}
          held="weight"
          dots={revealed ? DOTS : []}
        />
        <path
          d={`M${WALL_L - 12} ${line} H${WALL_R + 12}`}
          stroke="#c2410c"
          strokeWidth={2}
          strokeDasharray="6 5"
          data-stood-at={revealed || undefined}
        />
        {/* What the broken line is */}
        <text x={WALL_R + 16} y={line - 2} fontSize={13} fill="#9a3412">
          fyrir
        </text>
        <text x={WALL_R + 16} y={line + 12} fontSize={13} fill="#9a3412">
          hitun
        </text>
        {!revealed && <Unknown x={(WALL_L + WALL_R) / 2} y={(line + FLOOR) / 2} size={70} />}
      </g>
    </CardPicture>
  );
}
