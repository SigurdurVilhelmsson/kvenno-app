import {
  InfoBox,
  PotentialTable,
  TaughtSection,
  type ItemPictures,
  type SectionProps,
} from '@shared/components';
import { byPotential } from '@shared/engine/potentials';

import { OXARAR_ITEMS, OXARAR_TITLE, ROWS, TAUGHT } from '../data/oxarar';

const PICTURES: ItemPictures = Object.fromEntries(
  Object.entries(ROWS).map(([id, rows]) => [
    id,
    () => <PotentialTable rows={byPotential(rows)} caption="E° fyrir efnin í verkefninu" />,
  ])
);

/** 3. Oxarar og afoxarar: the table of E° read from both sides. */
export function OxararScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={OXARAR_TITLE}
      heading="Taflan segir hvað hvarfast"
      items={OXARAR_ITEMS}
      pictures={PICTURES}
      words={
        <>
          <p>
            Öll hálfhvörf í töflunni eru skrifuð sem afoxun. Vinstra megin við örina er{' '}
            <strong>oxari</strong>, sem tekur við rafeindum. Hægra megin er <strong>afoxari</strong>
            , sem getur gefið þær.
          </p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              Því hærra sem E° er, þeim mun <strong>sterkari er oxarinn</strong>.
            </li>
            <li>
              Því lægra sem E° er, þeim mun <strong>sterkari er afoxarinn</strong>.
            </li>
          </ul>
          <p>
            Hvarf er sjálfgengt við staðalaðstæður þegar oxarinn hefur hærra E° en afoxarinn. E°
            fyrir hvarfið er munurinn: E° efnisins sem afoxast mínus E° efnisins sem oxast.
          </p>
          <InfoBox kind="watch">
            E° breytist ekki þótt hálfhvarf sé margfaldað. Rafeindirnar verða fleiri, en hver þeirra
            fær jafnmikla orku.
          </InfoBox>
        </>
      }
      beside={
        <>
          <PotentialTable rows={byPotential(TAUGHT)} sides caption="Hluti af töflu yfir E°" />
          <InfoBox heading="Dæmi: Zn og Cl₂" level={3}>
            Cl₂ er efst til vinstri og Zn neðarlega til hægri. Þau hvarfast því af sjálfu sér:{' '}
            <span className="whitespace-nowrap">1,36 − (−0,76) = 2,12 V</span>.
          </InfoBox>
        </>
      }
    />
  );
}
