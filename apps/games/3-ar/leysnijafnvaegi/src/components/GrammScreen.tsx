import {
  FormulaLine,
  InfoBox,
  TaughtSection,
  Unbroken,
  type SectionProps,
} from '@shared/components';

import { GRAMM_ITEMS, GRAMM_TITLE } from '../data/gramm';

/** A solubility in grams, and a Ksp from the pH of a saturated hydroxide. */
export function GrammScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={GRAMM_TITLE}
      heading="Leysni sem hægt er að vigta eða mæla"
      items={GRAMM_ITEMS}
      words={
        <>
          <p>
            <Unbroken text="Í Ksp-stæðunni er alltaf mólstyrkur. Í töflum er leysni oft gefin í {g/L}, því massann er hægt að vigta. Mólmassinn tengir tölurnar tvær." />
          </p>
          <FormulaLine>mól/L · g/mól = g/L</FormulaLine>
        </>
      }
      beside={
        <>
          <InfoBox heading="Þegar saltið er hýdroxíð" level={3}>
            <p>Þá má mæla pH í mettaðri lausn og finna styrk beggja jóna úr því:</p>
            <FormulaLine>M(OH)₂(s) ⇌ M²⁺(aq) + 2OH⁻(aq)</FormulaLine>
            <p>
              <Unbroken text="Úr pH fæst [OH⁻]. Helmingurinn af því er {[M²⁺]}." />
            </p>
          </InfoBox>
          <InfoBox kind="remember">
            <Unbroken text="{Ksp = [M²⁺][OH⁻]²}. [OH⁻] er sett inn eins og það mælist, í öðru veldi." />
          </InfoBox>
        </>
      }
    />
  );
}
