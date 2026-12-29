import {
  FormulaLine,
  InfoBox,
  TaughtSection,
  type ItemPictures,
  type SectionProps,
} from '@shared/components';

import { FISSION, FUSION, KLOFNUN_ITEMS, KLOFNUN_TITLE } from '../data/klofnun';
import { BindingCurve } from './BindingCurve';
import { HvarfPicture } from './HvarfPicture';

const PICTURES: ItemPictures = {
  losnar: () => (
    <div className="mx-auto max-w-md phone:max-w-[18rem]">
      <BindingCurve
        line
        height={190}
        label="Bindiorka á hverja kjarnaeind eftir massatölu. Ferillinn rís bratt frá léttustu kjörnunum, er hæstur um 60 og lækkar svo hægt til þyngstu kjarnanna."
      />
    </div>
  ),
};

/** 3. Klofnun og samruni. */
export function KlofnunScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={KLOFNUN_TITLE}
      heading="Tvær leiðir upp ferilinn"
      items={KLOFNUN_ITEMS}
      pictures={PICTURES}
      words={
        <>
          <p>
            Við <strong>kjarnaklofnun</strong> gleypir þungur kjarni nifteind og klofnar í tvo
            meðalstóra kjarna og nokkrar nifteindir. Kjarnarnir eru ekki alltaf þeir sömu.
          </p>
          <FormulaLine>{FISSION}</FormulaLine>
          <p>
            Við <strong>kjarnasamruna</strong> renna tveir léttir kjarnar saman í einn þyngri. Þaðan
            kemur orka sólarinnar.
          </p>
          <FormulaLine>{FUSION}</FormulaLine>
          <InfoBox kind="remember">
            Orka losnar þegar kjarnaeindirnar eru fastar bundnar á eftir en á undan.
          </InfoBox>
        </>
      }
      beside={<HvarfPicture />}
    />
  );
}
