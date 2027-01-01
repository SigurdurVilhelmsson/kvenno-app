import {
  FormulaLine,
  InfoBox,
  TaughtSection,
  Unbroken,
  type SectionProps,
} from '@shared/components';

import { RAFHLODUR_ITEMS, RAFHLODUR_TITLE } from '../data/rafhlodur';
import { DryCellPicture } from './DryCellPicture';

/** 7. Rafhlöður og efnarafalar: galvanic cells that are made to be used. */
export function RafhlodurScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={RAFHLODUR_TITLE}
      heading="Galvaníker til að nota"
      items={RAFHLODUR_ITEMS}
      words={
        <>
          <p>
            <strong>Rafhlaða</strong> er eitt eða fleiri galvaníker í lokuðu hylki. Í þurrkeri er
            mauk í stað lausnar, svo ekkert hellist niður.
          </p>
          <DryCellPicture />
          <p>
            <Unbroken text="Hvarfefnin ráða spennunni, en magn þeirra ræður því hve lengi rafhlaðan endist. Spennur kera sem eru raðtengd leggjast saman." />
          </p>
        </>
      }
      beside={
        <>
          <InfoBox heading="Frumker: aðeins notuð einu sinni" level={3}>
            <Unbroken text="Alkalínrafhlaða gefur um {1,5 V}. Sink oxast og MnO₂ afoxast í basískri raflausn." />
          </InfoBox>
          <InfoBox heading="Aukaker: má hlaða aftur" level={3}>
            <Unbroken text="Blýsýruker gefur um {2 V} og liþíumjónaker um {3,7 V}. Við hleðslu er straumi hleypt í gegn í öfuga átt og þá snýst hvarfið við." />
          </InfoBox>
          <InfoBox heading="Efnarafall" level={3}>
            <p>
              Eldsneyti og súrefni streyma stöðugt inn. Vetni oxast við anóðuna, súrefni afoxast við
              katóðuna og vatn er eina myndefnið:
            </p>
            <FormulaLine>2H₂ + O₂ → 2H₂O</FormulaLine>
          </InfoBox>
          <InfoBox kind="remember">
            Þegar rafhlaða gefur straum er anóðan mínuspóll og katóðan plúspóll.
          </InfoBox>
        </>
      }
    />
  );
}
