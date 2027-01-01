import {
  FormulaLine,
  InfoBox,
  TaughtSection,
  Unbroken,
  type SectionProps,
} from '@shared/components';

import { RBE, SKAMMTUR_ITEMS, SKAMMTUR_TITLE } from '../data/skammtur';
import { ReachPicture } from './ReachPicture';

const RBE_ROWS = [
  ['alfageislar', RBE.alfa],
  ['nifteindir', RBE.nifteindir],
  ['beta- og gammageislar', RBE.beta],
] as const;

/** 6. Geislaskammtur: Gy for the energy taken up, Sv for the harm it can do. */
export function SkammturScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={SKAMMTUR_TITLE}
      heading="Hve mikið lendir í líkamanum?"
      items={SKAMMTUR_ITEMS}
      words={
        <>
          <p>
            Virknin segir hve margir kjarnar sundrast í sýninu. <strong>Geislaskammtur</strong>{' '}
            segir hve mikla orku líkaminn tekur í sig.
          </p>
          <p>
            <Unbroken text="Einingin {gray} (Gy) er eitt júl á hvert kílógramm af vef:" />
          </p>
          <FormulaLine>1 Gy = 1 J/kg</FormulaLine>
          <p>
            <Unbroken text="Sama orka skaðar mismikið eftir tegund geislunar. Það er tekið með í {sívert} (Sv):" />
          </p>
          <FormulaLine>Sv = RBE · Gy</FormulaLine>
          <p>RBE segir hve skaðleg geislunin er miðað við gammageislun.</p>
          <p>
            <Unbroken text="Eldri einingar eru {rad} og {rem}: {1 Gy = 100 rad} og {1 Sv = 100 rem}." />
          </p>
        </>
      }
      beside={
        <>
          <InfoBox heading="RBE, um það bil" level={3}>
            <table className="w-full text-sm text-warm-800">
              <caption className="sr-only">Hve skaðleg hver tegund geislunar er</caption>
              <tbody>
                {RBE_ROWS.map(([kind, value]) => (
                  <tr key={kind} className="border-b border-warm-100">
                    <th scope="row" className="py-0.5 text-left font-normal">
                      {kind}
                    </th>
                    <td className="py-0.5 text-right font-semibold">{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </InfoBox>
          <ReachPicture />
          <InfoBox kind="remember">
            Þrennt minnkar skammtinn: meiri fjarlægð, styttri tími og þétt efni á milli.
          </InfoBox>
        </>
      }
    />
  );
}
