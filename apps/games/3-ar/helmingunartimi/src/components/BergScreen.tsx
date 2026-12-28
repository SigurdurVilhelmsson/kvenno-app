import {
  FormulaLine,
  InfoBox,
  TaughtSection,
  Unbroken,
  type SectionProps,
} from '@shared/components';

import { BERG_ITEMS, BERG_TITLE, STEPS } from '../data/berg';
import { StepsList } from './StepsList';

/** 5. Aldur bergs. */
export function BergScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={BERG_TITLE}
      heading="Lokaefnið segir hve mikið var í upphafi"
      items={BERG_ITEMS}
      words={
        <>
          <p>
            Enginn mældi úranið þegar bergið storknaði. En hvert atóm sem hefur sundrast varð að
            einu blýatómi, og það er enn í berginu:
          </p>
          <FormulaLine>N₀ = N(úran) + N(blý)</FormulaLine>
          <p>
            Svo er aldurinn reiknaður eins og áður. Þetta er <strong>geislaaldursgreining</strong>.
            Hún segir hve langt er síðan bergið storknaði og efnin lokuðust inni.
          </p>
          <InfoBox kind="watch">
            <Unbroken text="Atómin eru lögð saman, ekki grömmin. Úran-238 verður að blýi-206, sem er léttara, svo massa þarf fyrst að breyta í mól." />
          </InfoBox>
        </>
      }
      beside={
        <StepsList
          heading="Berg með {4,0 µmól} af úrani-238 og {1,0 µmól} af blýi-206"
          steps={STEPS}
        />
      }
    />
  );
}
