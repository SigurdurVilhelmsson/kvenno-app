import { Becomes, CardPicture, GasBox, Scattered, Unknown } from '@shared/components';

import { SPECIES_COLOR } from '../data/naermynd-colors';
import { PREDICTION } from '../data/naermynd-prediction';
import { SPECIES, countsAt } from '../engine/naermynd';

/**
 * The picture on Nærmynd's opening card: the flask as it is filled, with the products alone, and
 * the same flask at equilibrium. What it holds then is a question mark until the prediction is in.
 */

const WIDTH = 480;
const HEIGHT = 150;
const BOX = { y: 6, width: 196, height: 138 };
const LEFT = [10, WIDTH - 10 - BOX.width];

const room = (x: number) => (r: number) => ({
  left: x + r + 6,
  right: x + BOX.width - r - 6,
  top: BOX.y + r + 5,
  bottom: BOX.y + BOX.height - r - 5,
});

function Flask({ x, time }: { x: number; time: number }) {
  const counts = countsAt(PREDICTION.flask, time);
  return (
    <Scattered
      room={room(x)}
      groups={SPECIES.map((s) => ({ kind: s, count: counts[s], color: SPECIES_COLOR[s], r: 6 }))}
    />
  );
}

const inWords = (time: number) => {
  const counts = countsAt(PREDICTION.flask, time);
  return SPECIES.filter((s) => counts[s] > 0)
    .map((s) => `${counts[s]} ${s}`)
    .join(', ');
};

export function OpeningPicture({ revealed }: { revealed: boolean }) {
  const [x1, x2] = LEFT;
  const shown = countsAt(PREDICTION.flask, revealed ? PREDICTION.time : 0);
  return (
    <CardPicture
      width={WIDTH}
      height={HEIGHT}
      label={`Lokuð flaska. Í byrjun: ${inWords(0)}. Við jafnvægi: ${
        revealed ? inWords(PREDICTION.time) : 'innihaldið er það sem spurt er um'
      }.`}
      columns={[
        { at: x1 + BOX.width / 2, name: 'Í byrjun' },
        { at: x2 + BOX.width / 2, name: 'Við jafnvægi' },
      ]}
      keys={SPECIES.filter((s) => shown[s] > 0).map((s) => ({ color: SPECIES_COLOR[s], name: s }))}
    >
      <GasBox x={x1} {...BOX} />
      <Flask x={x1} time={0} />
      <Becomes x={WIDTH / 2} y={HEIGHT / 2} length={42} />
      <GasBox x={x2} {...BOX} />
      {revealed ? (
        <Flask x={x2} time={PREDICTION.time} />
      ) : (
        <Unknown x={x2 + BOX.width / 2} y={HEIGHT / 2} size={64} />
      )}
    </CardPicture>
  );
}
