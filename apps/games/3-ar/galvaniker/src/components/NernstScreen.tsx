import { InfoBox, TaughtSection, type ItemPictures, type SectionProps } from '@shared/components';

import { NERNST_ITEMS, NERNST_TITLE } from '../data/nernst';
import { cellWords, TwoHalfCells } from './cells';
import { Formula } from './KerspennaScreen';

const PICTURES: ItemPictures = {
  styrksker: (out) => (
    <TwoHalfCells
      left="Ni"
      right="Ni"
      anode={out ? 'right' : undefined}
      reading="? V"
      electrons={out ? 'left' : undefined}
      notes={['1,0 M', '0,0010 M']}
      label={`${cellWords('Ni', 'Ni')} Styrkurinn er 1,0 M vinstra megin og 0,0010 M hægra megin.${out ? ' Þynnra hálfkerið er anóða.' : ''}`}
    />
  ),
};

/** 5. Nernst-jafnan: the voltage at any concentration, and a concentration from a voltage. */
export function NernstScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={NERNST_TITLE}
      heading="Þegar styrkurinn er ekki 1 M"
      items={NERNST_ITEMS}
      pictures={PICTURES}
      words={
        <>
          <p>
            E°ker á við þegar allar lausnir eru 1 M. Annars bætist við liður sem fer eftir{' '}
            <strong>hvarfstuðlinum Q</strong>. Við 25 °C er spennan:
          </p>
          <Formula>E = E°ker − (0,0592 V / n) · log Q</Formula>
          <p>Í Q er styrkur myndefna yfir styrk hvarfefna, hver í veldi síns stuðuls:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Q minni en 1: spennan er hærri en E°ker.</li>
            <li>Q stærri en 1: spennan er lægri en E°ker.</li>
            <li>Q = K: spennan er núll og kerið er tómt.</li>
          </ul>
          <InfoBox kind="watch">
            Föst efni eru ekki í Q. Gas er í Q með þrýstingi sínum í atm og jónir með styrk sínum í
            M.
          </InfoBox>
        </>
      }
      beside={
        <>
          <InfoBox heading="Dæmi: Zn + Ni²⁺ → Zn²⁺ + Ni" level={3}>
            <p>
              E°ker er <span className="whitespace-nowrap">0,50 V</span> og n er 2. Styrkur Zn²⁺ er{' '}
              <span className="whitespace-nowrap">1,0 M</span> og Ni²⁺{' '}
              <span className="whitespace-nowrap">0,0010 M</span>.
            </p>
            <p className="mt-1.5">
              <span className="whitespace-nowrap">Q = [Zn²⁺] / [Ni²⁺] = 1000</span>, svo log Q er 3.
            </p>
            <p className="mt-1.5">
              <span className="whitespace-nowrap">E = 0,50 − 0,0296 · 3 = 0,41 V</span>
            </p>
          </InfoBox>
          <InfoBox heading="Styrksker" level={3}>
            Þegar bæði raftroðin eru úr sama málmi er E°ker núll, en spenna verður samt ef
            styrkurinn er ólíkur. Slíkt ker heitir <strong>styrksker</strong>.
          </InfoBox>
          <InfoBox heading="Frá spennu til styrks" level={3}>
            Jöfnuna má nota öfugt. Ef spennan er mæld og annar styrkurinn þekktur má reikna hinn.
          </InfoBox>
        </>
      }
    />
  );
}
