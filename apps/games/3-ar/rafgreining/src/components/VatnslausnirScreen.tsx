import {
  EquationText,
  InfoBox,
  PotentialTable,
  TaughtSection,
  Unbroken,
  type ItemPictures,
  type SectionProps,
} from '@shared/components';
import { E, volts } from '@shared/engine/potentials';

import { ROWS, TAUGHT, VATNSLAUSNIR_ITEMS, VATNSLAUSNIR_TITLE } from '../data/vatnslausnir';

const PICTURES: ItemPictures = Object.fromEntries(
  Object.entries(ROWS).map(([id, rows]) => [
    id,
    () => <PotentialTable rows={rows} caption="E° fyrir hálfhvörfin" />,
  ])
);

/** 2. Vatnslausnir: what reacts when water is there too. */
export function VatnslausnirScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={VATNSLAUSNIR_TITLE}
      heading="Vatnið er líka í kerinu"
      items={VATNSLAUSNIR_ITEMS}
      pictures={PICTURES}
      words={
        <>
          <p>
            Vatn getur bæði tekið við rafeindum og látið þær af hendi. Í lausn eru því alltaf fleiri
            en eitt hvarf möguleg við hvort raftroð. Það hvarf verður sem þarf minnsta spennu.
          </p>
          <p>
            <strong>Við katóðuna</strong> afoxast það sem hefur <strong>hæst E°</strong>. Málmjónir
            fyrir ofan vatn í töflunni verða að málmi. Ef málmurinn er neðar kemur vetni úr vatninu
            í staðinn.
          </p>
          <p>
            <strong>Við anóðuna</strong> oxast það sem hefur <strong>lægst E°</strong>. Oftast er
            valið milli anjónarinnar og vatns:
          </p>
          <p className="rounded-lg bg-warm-50 p-2 text-sm">
            <EquationText equation="2H₂O → O₂ + 4H⁺ + 4e⁻" />{' '}
            <Unbroken text={`(E° er {${volts(E('O2/H2O'))}})`} />
          </p>
        </>
      }
      beside={
        <>
          <PotentialTable rows={TAUGHT} caption="E° fyrir málma og vatn, það hæsta efst" />
          <InfoBox kind="watch">
            Klóríð er undantekning. E° er lægra fyrir vatn en Cl⁻, en súrefni myndast svo hægt að
            klórgas kemur í staðinn ef nóg er af Cl⁻.
          </InfoBox>
          <InfoBox kind="remember">
            Súlfat og nítrat oxast ekki. Í lausnum með þeim myndast súrefni úr vatninu.
          </InfoBox>
        </>
      }
    />
  );
}
