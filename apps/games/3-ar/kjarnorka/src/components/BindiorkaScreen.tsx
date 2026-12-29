import {
  FormulaLine,
  InfoBox,
  StepsList,
  TaughtSection,
  Unbroken,
  type SectionProps,
} from '@shared/components';

import { BINDIORKA_ITEMS, BINDIORKA_STEPS, BINDIORKA_TITLE } from '../data/bindiorka';

/** 1. Massarýrð og bindiorka. */
export function BindiorkaScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={BINDIORKA_TITLE}
      heading="Frá massa í töflu til bindiorku"
      items={BINDIORKA_ITEMS}
      words={
        <>
          <p>
            <strong>Massarýrðin</strong>, Δm, er munurinn á massa lausu eindanna og massa kjarnans
            sem er gerður úr þeim.
          </p>
          <p>
            <strong>Bindiorka</strong> kjarnans er orkan sem þarf til að sundra honum í stakar
            eindir. Hún finnst með jöfnu Einsteins:
          </p>
          <FormulaLine>E = Δm · c²</FormulaLine>
          <p>
            <Unbroken text="Orkan er í J þegar massinn er í kg og {c = 2,998 × 10⁸ m/s}. Oft er hún líka gefin upp í milljónum rafeindarvolta: {1 MeV = 1,602 × 10⁻¹³ J}." />
          </p>
          <InfoBox kind="watch">
            Í töflum er massi atómsins, með rafeindunum. Dragðu massa þeirra frá til að fá massa
            kjarnans.
          </InfoBox>
        </>
      }
      beside={<StepsList heading="Dæmi: {⁷₃Li}" steps={BINDIORKA_STEPS} />}
    />
  );
}
