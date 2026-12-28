import { InfoBox, TaughtSection, Unbroken, type SectionProps } from '@shared/components';

import { KOLEFNI_ITEMS, KOLEFNI_TITLE } from '../data/kolefni';
import { TrePicture } from './TrePicture';

/** 4. Aldur með kolefni-14. */
export function KolefniScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={KOLEFNI_TITLE}
      heading="Klukka sem fer af stað þegar lífveran deyr"
      items={KOLEFNI_ITEMS}
      words={
        <>
          <p>
            Hátt uppi í loftinu verður kolefni-14 til þegar nifteindir úr geimgeislun rekast á
            nitur-14. Plöntur taka það til sín með koldíoxíði og dýr með fæðunni.
          </p>
          <p>
            Á meðan lífveran lifir er hlutfall kolefnis-14 í henni það sama og í loftinu. Þegar hún
            deyr bætist ekkert við, og það sem er fyrir sundrast.
          </p>
          <p>
            Þetta er notað við <strong>kolefnisaldursgreiningu</strong>.{' '}
            <Unbroken text="Helmingunartíminn er {5730 ár}. Aldurinn fæst með sömu jöfnu og áður, {ln(N/N₀) = −kt}, og virkni má setja í stað N." />
          </p>
          <InfoBox kind="watch">
            <Unbroken text="Aðferðin nær um {50 000 ár} aftur. Eftir það er of lítið kolefni-14 eftir til að mæla það vel. Hún á aðeins við um það sem var lifandi." />
          </InfoBox>
        </>
      }
      beside={<TrePicture />}
    />
  );
}
