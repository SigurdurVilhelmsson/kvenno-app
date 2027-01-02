import {
  FormulaLine,
  InfoBox,
  TaughtSection,
  Unbroken,
  type SectionProps,
} from '@shared/components';

import { RODUN_ITEMS, RODUN_TITLE } from '../data/rodun';
import { UPPHAF_ITEMS, UPPHAF_TITLE } from '../data/upphafsstyrkur';

/** What the size of Ka says, before anything is calculated. */
export function RodunScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={RODUN_TITLE}
      heading="Ka er mælikvarði á styrk sýru"
      items={RODUN_ITEMS}
      words={
        <>
          <p>
            Því hærra sem Ka er, því stærri hluti sýrunnar klofnar. Sýran er þá sterkari og pH
            lægra, ef lausnirnar eru með sama styrk.
          </p>
          <p>
            <Unbroken text="Berðu fyrst saman veldisvísana: {2 × 10⁻⁴} er stærra en {9 × 10⁻⁵}." />
          </p>
        </>
      }
      beside={
        <>
          <InfoBox heading="Samoka basinn fer öfugt" level={3}>
            <p>Veik sýra á sterkari samoka basa, því margfeldið er alltaf það sama:</p>
            <FormulaLine>Ka · Kb = Kw</FormulaLine>
          </InfoBox>
          <InfoBox kind="remember">pKa = −log Ka, svo lágt pKa þýðir sterkari sýru.</InfoBox>
        </>
      }
    />
  );
}

/** The ICE table backwards: from the pH to what was put in. */
export function UpphafScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={UPPHAF_TITLE}
      heading="ICE-taflan lesin aftur á bak"
      items={UPPHAF_ITEMS}
      words={
        <>
          <p>
            Þegar pH er mælt er [H⁺] þekkt, og það er x í ICE-töflunni. Þá vantar aðeins styrk
            sýrunnar.
          </p>
          <p>
            <Unbroken text="Við jafnvægi er {[HA] = x² / Ka}. Í upphafi var líka það sem klofnaði, svo x er lagt við." />
          </p>
        </>
      }
      beside={
        <>
          <FormulaLine>C = x² / Ka + x</FormulaLine>
          <InfoBox heading="Dæmi" level={3}>
            <Unbroken text="Í lausn af sýru með {Ka = 1,0 × 10⁻⁵} er pH 3,00. Þá er {x = 1,0 × 10⁻³ M}, {x² / Ka = 0,100 M} og upphafsstyrkurinn {0,100 M + 0,001 M} {≈ 0,10 M}." />
          </InfoBox>
          <InfoBox kind="remember">
            Veikur basi myndar OH⁻. Finndu þá pOH fyrst og notaðu Kb.
          </InfoBox>
        </>
      }
    />
  );
}
