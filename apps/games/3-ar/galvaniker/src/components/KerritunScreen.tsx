import {
  InfoBox,
  TaughtSection,
  type ItemControls,
  type ItemPictures,
  type SectionProps,
} from '@shared/components';

import { isLine, KERRITUN_ITEMS, KERRITUN_TITLE, type Line } from '../data/kerritun';
import { cellWords, TwoHalfCells } from './cells';
import { LineBuilder } from './LineBuilder';

const PICTURES: ItemPictures = {
  'zn-cu': () => (
    <TwoHalfCells
      left="Zn"
      right="Cu"
      anode="left"
      reading="1,10 V"
      label={`${cellWords('Zn', 'Cu')} Anóðan er vinstra megin.`}
    />
  ),
  'sn-ag': () => (
    <TwoHalfCells
      left="Ag"
      right="Sn"
      anode="right"
      reading="0,94 V"
      label={`${cellWords('Ag', 'Sn')} Anóðan er hægra megin.`}
    />
  ),
  'h2-cu': () => (
    <TwoHalfCells
      left="H2"
      right="Cu"
      anode="left"
      reading="0,34 V"
      label={`${cellWords('H2', 'Cu')} Anóðan er vinstra megin.`}
    />
  ),
};

const CONTROLS: ItemControls = Object.fromEntries(
  KERRITUN_ITEMS.filter(isLine).map((item) => [
    item.id,
    ({ entry, onChange, answered }) => (
      <LineBuilder item={item} entry={entry as Line} onChange={onChange} answered={answered} />
    ),
  ])
);

const EXAMPLE = [
  { sign: '|', name: 'Eitt strik', what: 'skil milli tveggja fasa, til dæmis málms og lausnar' },
  { sign: '||', name: 'Tvö strik', what: 'saltbrúin' },
  { sign: ',', name: 'Komma', what: 'milli efna í sama fasa, til dæmis tveggja jóna í lausn' },
];

/** 2. Kerritun: a whole cell on one line, from the anóða to the katóða. */
export function KerritunScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={KERRITUN_TITLE}
      heading="Heilt ker í einni línu"
      items={KERRITUN_ITEMS}
      pictures={PICTURES}
      controls={CONTROLS}
      words={
        <>
          <p>
            <strong>Kerritun</strong> lýsir keri án þess að það sé teiknað. Farið er frá anóðunni,
            um lausnirnar, að katóðunni.
          </p>
          <p className="whitespace-nowrap rounded-lg bg-warm-50 p-3 text-center text-lg font-bold text-warm-800">
            <span className="text-orange-800">Mg | Mg²⁺</span> ||{' '}
            <span className="text-blue-800">Cu²⁺ | Cu</span>
          </p>
          <dl className="space-y-1.5">
            {EXAMPLE.map(({ sign, name, what }) => (
              <div key={sign} className="grid grid-cols-[2rem_1fr] gap-2">
                <dt className="text-center font-bold text-warm-900" aria-label={name}>
                  {sign}
                </dt>
                <dd>{what}</dd>
              </div>
            ))}
          </dl>
          <InfoBox kind="remember">
            Anóðan stendur alltaf vinstra megin, hvernig sem kerinu er snúið. Raftroðin eru yst.
          </InfoBox>
        </>
      }
      beside={
        <>
          <TwoHalfCells
            left="Mg"
            right="Cu"
            anode="left"
            reading="2,71 V"
            label={`${cellWords('Mg', 'Cu')} Magnesíum er anóða og kopar katóða.`}
          />
          <InfoBox heading="Dæmi: jónir án málms" level={3}>
            <p>
              Í hálfkeri með Sn²⁺ og Sn⁴⁺ eru báðar jónirnar í lausn. Platína er þá raftroðið og
              komma er á milli jónanna:
            </p>
            <p className="mt-2 whitespace-nowrap text-center text-base font-bold text-warm-900">
              Pt | Sn²⁺, Sn⁴⁺ || Ag⁺ | Ag
            </p>
          </InfoBox>
        </>
      }
    />
  );
}
