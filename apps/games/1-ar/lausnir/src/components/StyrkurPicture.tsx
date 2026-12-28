import { Beaker as Glass, CardPicture, Scattered, Unknown } from '@shared/components';
import { formatDecimal } from '@shared/utils';

import { PARTICLE_COLOR, solutionColor } from './Beaker';

/** One beaker of the picture: how it differs from the first, what is in it and its molarity. */
export interface StyrkurBeaker {
  name: string;
  molecules: number;
  volumeML: number;
  molarity: number;
}

interface StyrkurPictureProps {
  /** The beaker at the start, then one for each change the question names. */
  beakers: StyrkurBeaker[];
  revealed: boolean;
}

const WIDTH = 480;
const HEIGHT = 130;
const FOOT = 124;
const TOP = 16;
const GLASS_WIDTH = 116;
/** How tall a millilitre stands: twice the volume, twice the height. */
const PER_ML = 0.47;
const PARTICLE = 4.2;

/**
 * The picture on each prediction in part 1: the challenge's beaker as it starts, with its
 * particles, and an open one for each change the question names. The particles and the volumes are
 * the challenge's own, so what the student sees is what the molarity is worked out from. The
 * teaching page in front of them shows one beaker, to say what a drawn particle stands for.
 */
export function StyrkurPicture({ beakers, revealed }: StyrkurPictureProps) {
  const middle = (i: number) => (WIDTH / beakers.length) * (i + 0.5);
  const known = (i: number) => revealed || i === 0;
  const inside = beakers.map((b, i) =>
    known(i)
      ? `${b.name}: ${b.molecules} eindir í ${b.volumeML} mL, ${formatDecimal(b.molarity, 2)} M.`
      : `${b.name}: styrkurinn er það sem spurt er um.`
  );
  return (
    <CardPicture
      width={WIDTH}
      height={HEIGHT}
      label={`Bikarglös með uppleystum eindum. ${inside.join(' ')}`}
      columns={beakers.map((b, i) => ({
        at: middle(i),
        name: b.name,
        value: known(i) ? `${formatDecimal(b.molarity, 2)} M` : '?',
        asked: !known(i),
      }))}
    >
      {beakers.map((b, i) => {
        const left = middle(i) - GLASS_WIDTH / 2;
        const level = FOOT - b.volumeML * PER_ML;
        return (
          <Glass
            key={b.name}
            x={left}
            y={TOP}
            width={GLASS_WIDTH}
            height={FOOT - TOP}
            level={known(i) ? level : null}
            color={known(i) ? solutionColor(b.molarity) : undefined}
          >
            {known(i) ? (
              <Scattered
                groups={[{ kind: 'eind', count: b.molecules, color: PARTICLE_COLOR, r: PARTICLE }]}
                room={(r) => ({
                  left: left + r + 6,
                  right: left + GLASS_WIDTH - r - 6,
                  top: level + r + 4,
                  bottom: FOOT - r - 4,
                })}
              />
            ) : (
              <Unknown x={middle(i)} y={(TOP + FOOT) / 2 + 4} size={52} />
            )}
          </Glass>
        );
      })}
    </CardPicture>
  );
}
