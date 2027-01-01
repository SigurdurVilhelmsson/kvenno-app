import {
  InfoBox,
  TaughtSection,
  Unbroken,
  type ItemPictures,
  type SectionProps,
} from '@shared/components';

import { STODUGLEIKI_ITEMS, STODUGLEIKI_TITLE } from '../data/stodugleiki';
import { KjarnaKort, WHOLE } from './KjarnaKort';

/** The belt, for every version of the task read off it. */
const belt = () => (
  <KjarnaKort
    {...WHOLE}
    // Low enough that a phone shows the question, the chart and the field over its keyboard.
    height={222}
    label="Stöðugleikabeltið. Það fylgir línunni upp að 20 róteindum og sveigir svo frá henni. Við 40 róteindir eru nifteindirnar um 50 og við 80 róteindir um 120."
  />
);
const PICTURES: ItemPictures = { lesa: belt, 'lesa-2': belt, 'lesa-3': belt };

/** 2. Stöðugir kjarnar: the ratio, even numbers and magic numbers. */
export function StodugleikiScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={STODUGLEIKI_TITLE}
      heading="Hvað einkennir stöðuga kjarna?"
      items={STODUGLEIKI_ITEMS}
      pictures={PICTURES}
      words={
        <>
          <p>
            <strong>Sterki kjarnakrafturinn</strong> heldur kjarnaeindunum saman. Hann verkar milli
            allra kjarnaeinda en nær aðeins til þeirra næstu. Róteindirnar hrinda líka hver annarri
            frá sér.
          </p>
          <p>Þrennt segir til um hvort kjarni er líklegur til að vera stöðugur:</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <strong>Hlutfallið n/p.</strong>{' '}
              <Unbroken text="Það er um 1 upp að 20 róteindum og hækkar svo jafnt og þétt upp í um 1,5." />
            </li>
            <li>
              <strong>Sléttar tölur.</strong> Af 266 stöðugum kjörnum hafa 157 slétta tölu bæði
              róteinda og nifteinda en aðeins fimm hafa oddatölu af hvoru.
            </li>
            <li>
              <strong>Töfratölur.</strong> Kjarnar með 2, 8, 20, 28, 50 eða 82 róteindir eða
              nifteindir, eða með 126 nifteindir, eru óvenju stöðugir.
            </li>
          </ul>
        </>
      }
      beside={
        <>
          <KjarnaKort
            {...WHOLE}
            regions={[{ z: 64, n: 38, lines: ['Jafnmargar'], color: '#78716c' }]}
            label="Stöðugleikabeltið: punktur fyrir hvern stöðugan kjarna. Beltið fylgir línunni þar sem fjöldinn er jafn upp að 20 róteindum og sveigir svo upp frá henni."
          />
          <InfoBox kind="remember">
            Enginn kjarni með fleiri en 83 róteindir er stöðugur, sama hve margar nifteindirnar eru.
          </InfoBox>
        </>
      }
    />
  );
}
