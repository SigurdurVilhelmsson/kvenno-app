import { ItemPractice, type ItemPictures, type SectionProps } from '@shared/components';

import { BILUN_ITEMS, BILUN_TITLE } from '../data/bilun';
import { cellWords, TwoHalfCells } from './cells';

const PICTURES: ItemPictures = {
  'engin-bru': () => (
    <TwoHalfCells
      left="Zn"
      right="Cu"
      bridge={null}
      reading="0 V"
      label={`${cellWords('Zn', 'Cu')} Vír er á milli raftroðanna, en ekkert tengir lausnirnar. Mælirinn sýnir 0 V.`}
    />
  ),
  'sami-malmur': () => (
    <TwoHalfCells
      left="Cu"
      right="Cu"
      reading="0 V"
      label={`${cellWords('Cu', 'Cu')} Saltbrú og vír eru á sínum stað. Mælirinn sýnir 0 V.`}
    />
  ),
  'laus-vir': () => (
    <TwoHalfCells
      left="Zn"
      right="Cu"
      loose
      reading="0 V"
      label={`${cellWords('Zn', 'Cu')} Saltbrú er á sínum stað, en vírinn nær ekki í raftroðið hægra megin. Mælirinn sýnir 0 V.`}
    />
  ),
  'vixladir-virar': () => (
    <TwoHalfCells
      left="Zn"
      right="Cu"
      reading="−1,10 V"
      label={`${cellWords('Zn', 'Cu')} Mælirinn sýnir −1,10 V.`}
    />
  ),
  sykur: () => (
    <TwoHalfCells
      left="Zn"
      right="Cu"
      bridge="Sykurlausn"
      reading="0 V"
      label={`${cellWords('Zn', 'Cu')} Sykurlausn er í rörinu á milli lausnanna. Mælirinn sýnir 0 V.`}
    />
  ),
  oxidhud: () => (
    <TwoHalfCells
      left="Al"
      right="Cu"
      reading="< 2 V"
      label={`${cellWords('Al', 'Cu')} Mælirinn sýnir minna en 2 V.`}
    />
  ),
  'vixladar-lausnir': () => (
    <TwoHalfCells
      left="Zn"
      right="Cu"
      loose
      swapped
      reading="0 V"
      label="Raftroð úr sinki í blárri lausn með Cu²⁺ vinstra megin og úr kopar í litlausri lausn með Zn²⁺ hægra megin. Vírinn er laus."
    />
  ),
};

/** Hvað er að kerinu?: cells that do not do what was worked out for them. */
export function BilunScreen(props: SectionProps) {
  return <ItemPractice {...props} title={BILUN_TITLE} items={BILUN_ITEMS} pictures={PICTURES} />;
}
