import type { ReactNode } from 'react';

import {
  FormulaLine,
  InfoBox,
  TaughtSection,
  Unbroken,
  type ItemPictures,
  type SectionProps,
} from '@shared/components';
import { formatScientific } from '@shared/utils';

import { KJARNAEIND_ITEMS, KJARNAEIND_TITLE, LETTERS } from '../data/kjarnaeind';
import { bindingEnergy, perNucleon } from '../engine/orka';
import { BindingCurve, type CurveMark } from './BindingCurve';

const small = (picture: ReactNode) => (
  <div className="mx-auto max-w-md phone:max-w-[18rem]">{picture}</div>
);

/** The letter of each point stands below the curve, except on the steep part. */
const LETTER_MARKS: readonly CurveMark[] = LETTERS.map(({ id, letter }) => ({
  id,
  text: letter,
  ...(letter === 'A' ? { dx: 12, dy: 5, anchor: 'start' as const } : { dy: 21 }),
}));

const PICTURES: ItemPictures = {
  ferill: () =>
    small(
      <BindingCurve
        line
        height={200}
        marks={LETTER_MARKS}
        label="Bindiorka á hverja kjarnaeind eftir massatölu, með fjórum merktum kjörnum. A er við massatöluna 7 og 0,9. B er við 16 og 1,28. C er við 56 og 1,41. D er við 235 og 1,22."
      />
    ),
  rod: (out) =>
    small(
      <BindingCurve
        line
        height={200}
        marks={
          out
            ? [
                { id: 'H-2', text: 'H-2', dx: 10, dy: 5, anchor: 'start' },
                { id: 'He-4', text: 'He-4', dx: 10, dy: 20, anchor: 'start' },
                { id: 'Ni-62', text: 'Ni-62' },
                { id: 'U-238', text: 'U-238', dx: 4, dy: 21, anchor: 'end' },
              ]
            : []
        }
        label="Bindiorka á hverja kjarnaeind eftir massatölu. Ferillinn byrjar í 0,18 við massatöluna 2, fer upp í 1,13 við 4, er hæstur í 1,41 um 60 og endar í 1,21 við 238."
      />
    ),
};

/** 2. Bindiorka á hverja kjarnaeind. */
export function KjarnaeindScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={KJARNAEIND_TITLE}
      heading="Hvaða kjarni er stöðugastur?"
      items={KJARNAEIND_ITEMS}
      pictures={PICTURES}
      words={
        <>
          <p>
            Úran-238 hefur miklu meiri bindiorku en járn-56, enda eru fleiri eindir í því. Til að
            bera kjarna saman er orkunni deilt með fjölda kjarnaeinda:
          </p>
          <FormulaLine>bindiorka / massatala</FormulaLine>
          <p>
            <Unbroken
              text={`Járn-56: {${formatScientific(bindingEnergy('Fe-56'), 3)} J / 56 = ${formatScientific(perNucleon('Fe-56'), 3)} J}`}
            />
          </p>
          <p>
            <Unbroken
              text={`Úran-238: {${formatScientific(bindingEnergy('U-238'), 3)} J / 238 = ${formatScientific(perNucleon('U-238'), 3)} J}`}
            />
          </p>
          <InfoBox kind="remember">
            Því meiri sem bindiorkan er á hverja kjarnaeind, þeim mun stöðugri er kjarninn.
          </InfoBox>
        </>
      }
      beside={
        <div className="mx-auto max-w-md">
          <BindingCurve
            line
            marks={[
              { id: 'He-4', text: 'He-4', dx: 10, dy: 20, anchor: 'start' },
              { id: 'Fe-56', text: 'Fe-56' },
              { id: 'U-238', text: 'U-238', dx: 4, dy: 21, anchor: 'end' },
            ]}
            label="Bindiorka á hverja kjarnaeind eftir massatölu. Ferillinn rís bratt, er hæstur nærri járni-56 og lækkar svo hægt til úrans-238. Helíum-4 er hátt yfir næstu kjörnum."
          />
        </div>
      }
    />
  );
}
