import { PouringPicture } from '@shared/components';
import { formatDecimal } from '@shared/utils';

import { ION, PBI2_COLOR, type Kind } from '../data/naermynd-colors';
import { PREDICTION } from '../data/naermynd-steps';
import {
  LEAD_VOLUME_ML,
  PRECIPITATE_FORMULA,
  REACTION,
  amountsAt,
  countsAt,
} from '../engine/naermynd';

/**
 * The picture on Nærmynd's opening card: the two solutions, and the beaker once all the lead has
 * come down. What is in the liquid over the solid is the question.
 */

const [LEAD_SALT, IODIDE_SALT] = REACTION.reactants;
const start = countsAt(0);
const end = countsAt(PREDICTION.iodide);
/** Every I⁻ of the KI solution, before any of it has met a lead ion. */
const iodide = end.I + (IODIDE_SALT.anionCount / IODIDE_SALT.cationCount) * end.K;

const group = (kind: Kind, count: number) => ({
  kind,
  count,
  color: ION[kind].color,
  r: kind === 'NO3' ? 6 : 5.4,
});
const inWords = (counts: [Kind, number][]) =>
  counts.map(([kind, n]) => `${n} ${ION[kind].label}`).join(' og ');
const mL = (volume: number) => `${formatDecimal(volume, 1)} mL`;

export function OpeningPicture({ revealed }: { revealed: boolean }) {
  const volumes = [LEAD_VOLUME_ML, amountsAt(PREDICTION.iodide).addedMl];
  const left = inWords([
    ['K', end.K],
    ['NO3', end.NO3],
  ]);
  return (
    <PouringPicture
      label={
        `Tvær tærar lausnir. ${LEAD_SALT.formula}: ${inWords([
          ['Pb2', start.Pb2],
          ['NO3', start.NO3],
        ])}. ${IODIDE_SALT.formula}: ${inWords([
          ['K', end.K],
          ['I', iodide],
        ])}. Eftir blöndun: ${end.PbI2} einingar af ${PRECIPITATE_FORMULA} í gulu botnfalli; ` +
        `${revealed ? `${left} í vökvanum` : 'innihald vökvans er það sem spurt er um'}.`
      }
      from={[
        {
          name: LEAD_SALT.formula,
          value: mL(volumes[0]),
          particles: [group('NO3', start.NO3), group('Pb2', start.Pb2)],
        },
        {
          name: IODIDE_SALT.formula,
          value: mL(volumes[1]),
          particles: [group('K', end.K), group('I', iodide)],
        },
      ]}
      into={{
        name: `${PRECIPITATE_FORMULA} á botninum`,
        value: revealed ? 'K⁺ og NO₃⁻ í vökvanum' : '? í vökvanum',
        particles: [group('NO3', end.NO3), group('K', end.K)],
        solid: { count: end.PbI2, color: PBI2_COLOR },
      }}
      revealed={revealed}
      keys={(['Pb2', 'NO3', 'K', 'I'] as const).map((kind) => ({
        color: ION[kind].color,
        name: ION[kind].label,
      }))}
    />
  );
}
