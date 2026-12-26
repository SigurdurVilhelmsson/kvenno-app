import { Beaker, Becomes, CardPicture, Unknown } from '@shared/components';
import {
  PARTICLE_COLOR,
  PARTICLE_LABEL,
  StillParticles,
  type Species,
  type StillGroup,
} from '@shared/components/ParticleBeaker';
import { formatDecimal } from '@shared/utils';

import { PREDICTION } from '../data/naermynd-steps';
import { C_REAGENT, countsAfter, fillAt, pHAfter } from '../engine/naermynd';

/**
 * The picture on Nærmynd's opening card: the buffer before the saltsýra and after it. The pH of
 * both is given, since the question is about the H⁺; what the second glass holds stays a question
 * mark until the prediction is in.
 */

const WIDTH = 480;
const HEIGHT = 166;
const GLASS = { y: 9, width: 150, height: 146 };
const LEFT = [28, 302];
const FOOT = GLASS.y + GLASS.height;
const middle = (x: number) => x + GLASS.width / 2;

const [BEFORE, AFTER] = PREDICTION.volumes;
const levelAt = (volume: number) => FOOT - (GLASS.height - 30) * fillAt(volume);

const room = (x: number, level: number) => (r: number) => ({
  left: x + r + 9,
  right: x + GLASS.width - r - 9,
  top: level + r + 7,
  bottom: FOOT - r - 4,
});

const inGlass = (volume: number): StillGroup[] => {
  const counts = countsAfter('buffer', 'HCl', volume);
  return (['HA', 'A', 'H3O', 'Cl', 'Na'] as const)
    .map((kind) => ({ kind, count: counts[kind] ?? 0 }))
    .filter((group) => group.count > 0);
};
const inWords = (volume: number) =>
  inGlass(volume)
    .map(({ kind, count }) => `${count} ${PARTICLE_LABEL[kind]}`)
    .join(', ');

const pH = (volume: number) => `pH ${formatDecimal(pHAfter('buffer', 'HCl', volume), 2)}`;
const added = `+ ${formatDecimal(AFTER, 1)} mL`;
const key = (kind: Species) => ({ ...PARTICLE_COLOR[kind], name: PARTICLE_LABEL[kind] });

export function OpeningPicture({ revealed }: { revealed: boolean }) {
  const label =
    `Tvö glös af stuðpúða. Fyrir: ${inWords(BEFORE)}, ${pH(BEFORE)}. ` +
    `Eftir ${formatDecimal(AFTER, 1)} mL af ${formatDecimal(C_REAGENT, 1)} M HCl: ` +
    `${revealed ? inWords(AFTER) : 'jónirnar eru það sem spurt er um'}, ${pH(AFTER)}.`;
  const [x1, x2] = LEFT;
  return (
    <CardPicture
      width={WIDTH}
      height={HEIGHT}
      label={label}
      columns={[
        { at: middle(x1), name: 'Fyrir', value: pH(BEFORE) },
        { at: middle(x2), name: 'Eftir', value: pH(AFTER) },
      ]}
      notes={[
        { x: WIDTH / 2, y: 62, text: added },
        { x: WIDTH / 2, y: 112, text: `${formatDecimal(C_REAGENT, 1)} M HCl` },
      ]}
      keys={inGlass(revealed ? AFTER : BEFORE).map(({ kind }) => key(kind))}
    >
      <Beaker x={x1} {...GLASS} level={levelAt(BEFORE)}>
        <StillParticles groups={inGlass(BEFORE)} room={room(x1, levelAt(BEFORE))} />
      </Beaker>
      <Becomes x={WIDTH / 2} y={87} length={56} />
      <Beaker x={x2} {...GLASS} level={levelAt(AFTER)}>
        {revealed ? (
          <StillParticles groups={inGlass(AFTER)} room={room(x2, levelAt(AFTER))} />
        ) : (
          <Unknown x={middle(x2)} y={(levelAt(AFTER) + FOOT) / 2 + 2} size={64} />
        )}
      </Beaker>
    </CardPicture>
  );
}
