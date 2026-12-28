import {
  HalfBox,
  InfoBox,
  TaughtSection,
  type ItemPictures,
  type SectionProps,
} from '@shared/components';

import { PROTECT_ROWS, TAERING_ITEMS, TAERING_TITLE } from '../data/taering';
import { PotentialTable } from './PotentialTable';
import { RustPicture } from './RustPicture';

const PICTURES: ItemPictures = {
  fornaranoda: () => <PotentialTable rows={PROTECT_ROWS} caption="E° fyrir málmana" />,
};

/** 6. Tæring: rust as a galvanic cell, and how a metal is kept from being its anóða. */
export function TaeringScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={TAERING_TITLE}
      heading="Galvaníker sem enginn setti saman"
      items={TAERING_ITEMS}
      pictures={PICTURES}
      words={
        <>
          <p>
            <strong>Tæring</strong> er oxun málms af völdum efna í umhverfinu. Í vatnsdropa á járni
            verður til lítið galvaníker: járnið er sjálft raftroð og vír, og vatnið er lausnin.
          </p>
          <RustPicture />
          <HalfBox half="oxun" heading="Anóða" level={3} equation="Fe → Fe²⁺ + 2e⁻" />
          <HalfBox half="afoxun" heading="Katóða" level={3} equation="O₂ + 2H₂O + 4e⁻ → 4OH⁻" />
          <p>Fe²⁺ hvarfast síðan áfram við súrefni og vatn og verður að ryði.</p>
        </>
      }
      beside={
        <>
          <InfoBox heading="Að halda súrefni og vatni frá" level={3}>
            Málning gerir það á meðan hún er heil. Á áli og krómi myndast þétt oxíðhúð sem ver
            málminn, en ryð flagnar af járni og ver það ekki.
          </InfoBox>
          <InfoBox heading="Galvanísering" level={3}>
            Járn er húðað með sinki. Sinkið oxast frekar en járnið, svo járnið er varið þótt húðin
            rispist.
          </InfoBox>
          <InfoBox heading="Katóðuvörn" level={3}>
            Járnið er tengt við málm með lægra E°. Hann verður anóða og eyðist í stað járnsins, og
            kallast því <strong>fórnaranóða</strong>.
          </InfoBox>
          <InfoBox kind="remember">
            Málmurinn sem er katóða tærist ekki. Hann leiðir aðeins rafeindirnar til súrefnisins.
          </InfoBox>
        </>
      }
    />
  );
}
