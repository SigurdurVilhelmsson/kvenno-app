import { Beaker, Becomes, CardPicture, Unknown } from '@shared/components';
import { PARTICLE_COLOR, StillParticles } from '@shared/components/ParticleBeaker';
import { formatDecimal } from '@shared/utils';

import { PREDICTION } from '../data/naermynd-steps';
import { SCENE_ACID, UNITS, fraction, weakCounts } from '../engine/naermynd';

/**
 * The picture on Nærmynd's opening card: the acid's solution, and the same molecules after a
 * tenfold dilution. How many of them have come apart then is the question, so the second glass
 * stays closed until the prediction is in. The water is not drawn to scale, which the caption
 * under the outcome says.
 */

const WIDTH = 480;
const HEIGHT = 150;
const GLASS = { y: 10, width: 164, height: 132 };
const FOOT = GLASS.y + GLASS.height;
const GLASSES = [
  { x: 12, level: 58, c: PREDICTION.glasses[0] },
  { x: WIDTH - 10 - GLASS.width, level: 26, c: PREDICTION.glasses[1] },
];

const M = (c: number) => `${formatDecimal(c, c < 1 ? 2 : 1)} M ${SCENE_ACID.formula}`;
const share = (c: number) => `${formatDecimal(fraction(SCENE_ACID, c) * 100, 1)} % klofnað`;

function Molecules({ x, level, c }: (typeof GLASSES)[number]) {
  const counts = weakCounts(SCENE_ACID, c);
  return (
    <StillParticles
      size={0.86}
      groups={[
        { kind: 'A', count: counts.A },
        { kind: 'H3O', count: counts.H3O },
        { kind: 'HA', count: counts.HA },
      ]}
      room={(r) => ({
        left: x + r + 4,
        right: x + GLASS.width - r - 4,
        top: level + r + 6,
        bottom: FOOT - r - 3,
      })}
    />
  );
}

const inWords = (c: number) => {
  const split = weakCounts(SCENE_ACID, c).A;
  const verb = split === 1 ? 'hefur' : 'hafa';
  return `${M(c)}: ${split} af ${UNITS} sameindum ${verb} klofnað, ${share(c).replace(' klofnað', '')}`;
};

export function OpeningPicture({ revealed }: { revealed: boolean }) {
  const [before, after] = GLASSES;
  return (
    <CardPicture
      width={WIDTH}
      height={HEIGHT}
      label={`Tvö glös. ${inWords(before.c)}. Þynnt tífalt með vatni. ${
        revealed
          ? inWords(after.c)
          : `${M(after.c)}: hlutinn sem hefur klofnað er það sem spurt er um`
      }.`}
      columns={GLASSES.map((glass, i) => {
        const asked = i === 1 && !revealed;
        return {
          at: glass.x + GLASS.width / 2,
          name: M(glass.c),
          value: asked ? '? % klofnað' : share(glass.c),
          asked,
        };
      })}
      notes={[
        { x: 241, y: 62, text: '+ vatn' },
        { x: 241, y: 106, text: 'þynnt tífalt' },
      ]}
      keys={[
        { ...PARTICLE_COLOR.HA, name: SCENE_ACID.formula },
        { ...PARTICLE_COLOR.H3O, name: 'H⁺' },
        { ...PARTICLE_COLOR.A, name: SCENE_ACID.conjugateBase },
      ]}
    >
      <Beaker {...GLASS} x={before.x} level={before.level}>
        <Molecules {...before} />
      </Beaker>
      <Becomes x={241} y={84} length={56} />
      <Beaker {...GLASS} x={after.x} level={after.level}>
        {revealed ? (
          <Molecules {...after} />
        ) : (
          <Unknown x={after.x + GLASS.width / 2} y={(after.level + FOOT) / 2 + 4} size={64} />
        )}
      </Beaker>
    </CardPicture>
  );
}
