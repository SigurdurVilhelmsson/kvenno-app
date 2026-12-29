import {
  Becomes,
  CardPicture,
  ConicalFlask,
  Unknown,
  flaskHalf,
  type FlaskShape,
} from '@shared/components';
import {
  PARTICLE_COLOR,
  PARTICLE_LABEL,
  StillParticles,
  type Species,
  type StillGroup,
} from '@shared/components/ParticleBeaker';
import { formatDecimal } from '@shared/utils';

import { PREDICTION } from '../data/naermynd-steps';
import { C_BASE, V_ACID, drawnCounts, pHAt, particleCountsAt } from '../utils/naermynd';

/**
 * The picture on Nærmynd's opening card: the flask with ediksýra in it, and the same flask at
 * the equivalence point. What the second holds is the question, so it stays closed until the
 * prediction is in and then opens on the particles and the pH the scenes also give.
 */

const WIDTH = 480;
const HEIGHT = 178;
const START: FlaskShape = { cx: 100, y: 10, width: 156, height: 160 };
const END: FlaskShape = { ...START, cx: 380 };
const FOOT = START.y + START.height;

/** Where the surface stands: the two liquids are drawn in the ratio of their volumes. */
const { startLevel, endLevel } = (() => {
  const area = (level: number) => {
    let sum = 0;
    for (let y = level; y < FOOT; y += 0.5) sum += flaskHalf(START, y) ** 2 * 0.5;
    return sum;
  };
  const end = 62;
  const share = V_ACID / (V_ACID + PREDICTION.volume);
  let start = end;
  while (area(start) > area(end) * share) start += 0.5;
  return { startLevel: start, endLevel: end };
})();

const room = (shape: FlaskShape, level: number) => (r: number) => ({
  left: shape.cx - shape.width / 2 + r,
  right: shape.cx + shape.width / 2 - r,
  top: level + r + 5,
  bottom: FOOT - r - 3,
  inside: (x: number, y: number) => Math.abs(x - shape.cx) < flaskHalf(shape, y) - r - 3,
});

const start = particleCountsAt(0);
const end = drawnCounts(particleCountsAt(PREDICTION.volume));
const AT_START: StillGroup[] = [{ kind: 'HA', count: start.HA }];
const AT_END: StillGroup[] = [
  { kind: 'A', count: end.A },
  { kind: 'HA', count: end.HA, flagged: true },
  { kind: 'OH', count: end.OH, flagged: true },
  { kind: 'Na', count: end.Na },
];

const pH = (volume: number) => `pH ${formatDecimal(pHAt(volume), 2)}`;
const mL = (volume: number) => `${formatDecimal(volume, 2)} mL`;
const key = (kind: Species) => ({ ...PARTICLE_COLOR[kind], name: PARTICLE_LABEL[kind] });

export function OpeningPicture({ revealed }: { revealed: boolean }) {
  const v = PREDICTION.volume;
  const label =
    `Tvær keiluflöskur. Í byrjun: ${start.HA} CH₃COOH, ${pH(0)}. ` +
    `Í jafngildispunktinum, eftir ${mL(v)} af ${formatDecimal(C_BASE, 3)} M NaOH: ` +
    (revealed
      ? `${end.A} CH₃COO⁻, ${end.HA} CH₃COOH, ${end.OH} OH⁻ og ${end.Na} Na⁺, ${pH(v)}. Ein jón er ýkt, svo hún sjáist.`
      : 'pH er það sem spurt er um.');
  return (
    <CardPicture
      width={WIDTH}
      height={HEIGHT}
      label={label}
      columns={[
        { at: START.cx, name: 'Í byrjun', value: pH(0) },
        {
          at: END.cx,
          name: 'Í jafngildispunktinum',
          value: revealed ? pH(v) : 'pH ?',
          asked: !revealed,
        },
      ]}
      notes={[
        { x: 240, y: 62, text: `+ ${mL(v)}` },
        { x: 240, y: 112, text: `${formatDecimal(C_BASE, 3)} M NaOH` },
      ]}
      keys={revealed ? [key('HA'), key('A'), key('OH'), key('Na')] : [key('HA')]}
    >
      <ConicalFlask {...START} level={startLevel}>
        <StillParticles groups={AT_START} room={room(START, startLevel)} />
      </ConicalFlask>
      <Becomes x={240} y={87} length={56} />
      <ConicalFlask {...END} level={endLevel}>
        {revealed ? (
          <StillParticles groups={AT_END} room={room(END, endLevel)} />
        ) : (
          <Unknown x={END.cx} y={(endLevel + FOOT) / 2 + 6} size={62} />
        )}
      </ConicalFlask>
    </CardPicture>
  );
}
