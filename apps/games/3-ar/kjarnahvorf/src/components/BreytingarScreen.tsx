import {
  InfoBox,
  NucleusKey,
  TaughtSection,
  Unbroken,
  type SectionProps,
} from '@shared/components';

import { BREYTINGAR_ITEMS, BREYTINGAR_TITLE } from '../data/breytingar';
import { EquationLine } from './JofnurScreen';
import { SkotPicture } from './NucleusPicture';

/** Rutherford's reaction, the first one made on purpose. */
export const RUTHERFORD = '¹⁴₇N + ⁴₂He → ¹⁷₈O + ¹₁p';

/** 5. Frumefnabreytingar: making one element from another by hitting its nucleus. */
export function BreytingarScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={BREYTINGAR_TITLE}
      heading="Eind skotið á kjarna"
      items={BREYTINGAR_ITEMS}
      words={
        <>
          <p>
            Frumefni getur breyst án þess að kjarni þess sé óstöðugur. Þá er eind skotið á hann og
            nýr kjarni verður til. Þetta heitir <strong>frumefnabreyting</strong>. Ernest Rutherford
            varð fyrstur til að gera þetta, árið 1919:
          </p>
          <EquationLine equation={RUTHERFORD} />
          <p>
            <Unbroken text="Summurnar þurfa að stemma eins og áður: {14 + 4 = 17 + 1} og {7 + 2 = 8 + 1}." />
          </p>
          <p>
            Hlaðnar eindir þurfa mikinn hraða til að komast að kjarnanum. Hann fá þær í{' '}
            <strong>eindahraðli</strong>. Ein gerð hans er hringhraðall.
          </p>
        </>
      }
      beside={
        <>
          <SkotPicture />
          <NucleusKey />
          <InfoBox heading="Styttri mynd">
            <p className="text-center text-lg font-semibold text-warm-900">
              <Unbroken text="{¹⁴₇N(α,p)¹⁷₈O}" />
            </p>
            <p className="mt-1">
              Fyrst er kjarninn sem skotið er á. Í sviganum er það sem fer inn og svo það sem kemur
              út. Aftast er nýi kjarninn.
            </p>
          </InfoBox>
        </>
      }
    />
  );
}
