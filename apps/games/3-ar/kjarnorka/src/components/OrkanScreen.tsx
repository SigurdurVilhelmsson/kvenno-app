import {
  FormulaLine,
  InfoBox,
  StepsList,
  TaughtSection,
  Unbroken,
  type SectionProps,
} from '@shared/components';

import { DT, ORKAN_ITEMS, ORKAN_STEPS, ORKAN_TITLE } from '../data/orkan';

/** 4. Orka úr kjarnahvarfi. */
export function OrkanScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={ORKAN_TITLE}
      heading="Massinn sem hverfur segir til um orkuna"
      items={ORKAN_ITEMS}
      words={
        <>
          <p>
            Leggðu saman massa alls sem fer inn í hvarfið og svo massa alls sem kemur út. Munurinn
            er Δm og orkan finnst með sömu jöfnu og áður:
          </p>
          <FormulaLine>E = Δm · c²</FormulaLine>
          <p>Ef massinn minnkar losnar orka. Ef hann eykst tekur hvarfið til sín orku.</p>
          <InfoBox kind="remember">
            Hér má nota massa atómanna beint úr töflu. Rafeindirnar eru jafnmargar hvorum megin og
            styttast út.
          </InfoBox>
          <p>
            <Unbroken text="Orkan úr einu hvarfi er örlítil, en í einu móli eru {6,022 × 10²³} kjarnar." />
          </p>
        </>
      }
      beside={<StepsList heading={`Dæmi: {${DT.equation}}`} steps={ORKAN_STEPS} />}
    />
  );
}
