import { PouringPicture } from '@shared/components';
import { formatScientific } from '@shared/utils';

import { ION } from '../data/naermynd-colors';
import { PREDICTION, type IonKind } from '../data/naermynd-steps';
import { MIX_VOLUME_ML } from '../engine/naermynd';
import { mixPicture } from './mix-picture';

/**
 * The picture on Nærmynd's opening card: the two solutions, and the beaker they are poured into.
 * Whether a solid stands on its bottom is the question. The outcome draws the same ions as the
 * mixing scene, all of them in solution.
 */

const mixed = mixPicture(PREDICTION.concentration);
const counted = (kinds: IonKind[]) => mixed.ions.filter((g) => kinds.includes(g.kind));
const particles = (kinds: IonKind[]) =>
  counted(kinds).map(({ kind, count }) => ({ kind, count, color: ION[kind].color, r: 6.5 }));
const inWords = (kinds: IonKind[]) =>
  counted(kinds)
    .map((g) => `${g.count} ${ION[g.kind].label}`)
    .join(', ');

const SILVER: IonKind[] = ['Ag', 'NO3'];
const CHLORIDE: IonKind[] = ['Na', 'Cl'];
const ALL: IonKind[] = ['Ag', 'Cl', 'Na', 'NO3'];
const strength = `${formatScientific(PREDICTION.concentration, 2)} M`;

export function OpeningPicture({ revealed }: { revealed: boolean }) {
  const mixture = revealed
    ? `${inWords(ALL)}, allar í lausn, ekkert botnfall`
    : 'hvort botnfall myndast er það sem spurt er um';
  return (
    <PouringPicture
      label={
        `Tvær lausnir, ${MIX_VOLUME_ML} mL af hvorri, báðar ${strength}. ` +
        `AgNO₃: ${inWords(SILVER)}. NaCl: ${inWords(CHLORIDE)}. Eftir blöndun: ${mixture}.`
      }
      from={[
        { name: 'AgNO₃', value: strength, particles: particles(SILVER) },
        { name: 'NaCl', value: strength, particles: particles(CHLORIDE) },
      ]}
      into={{
        name: 'Eftir blöndun',
        value: revealed ? 'Ekkert botnfall' : 'Botnfall?',
        particles: particles(ALL),
      }}
      revealed={revealed}
      keys={ALL.map((kind) => ({ color: ION[kind].color, name: ION[kind].label }))}
    />
  );
}
