import {
  HalfBox,
  InfoBox,
  TaughtSection,
  type ItemPictures,
  type SectionProps,
} from '@shared/components';
import { reads } from '@shared/engine/potentials';

import { KERID_ITEMS, KERID_TITLE } from '../data/kerid';
import { ecell2 } from '../engine/ker';
import { cellWords, TwoHalfCells } from './cells';

const PICTURES: ItemPictures = {
  anoda: (out) => (
    <TwoHalfCells
      left="Sn"
      right="Fe"
      anode={out ? 'right' : undefined}
      reading={reads(ecell2({ anode: 'Fe', cathode: 'Sn' }))}
      electrons={out ? 'left' : undefined}
      label={`${cellWords('Sn', 'Fe')}${out ? ' Járnið er anóða og rafeindirnar fara frá því.' : ''}`}
    />
  ),
  rafeindir: (out) => (
    <TwoHalfCells
      left="Ag"
      right="Cu"
      anode={out ? 'right' : undefined}
      reading={reads(ecell2({ anode: 'Cu', cathode: 'Ag' }))}
      electrons={out ? 'left' : undefined}
      label={`${cellWords('Ag', 'Cu')}${out ? ' Rafeindirnar fara um vírinn frá kopar til silfurs.' : ''}`}
    />
  ),
  saltbru: () => (
    <TwoHalfCells
      left="Zn"
      right="Cu"
      anode="left"
      bridge="KNO₃"
      reading={reads(ecell2({ anode: 'Zn', cathode: 'Cu' }))}
      label={`${cellWords('Zn', 'Cu')} Í saltbrúnni er KNO₃.`}
    />
  ),
  platina: () => (
    <TwoHalfCells
      left="Zn"
      right="Fe3"
      reading={reads(ecell2({ anode: 'Zn', cathode: 'Fe3' }))}
      label={cellWords('Zn', 'Fe3')}
    />
  ),
};

/** 1. Kerið: where each half of the reaction is, and what moves through the wire and the bridge. */
export function KeridScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={KERID_TITLE}
      heading="Hvarfið er klofið í tvennt"
      items={KERID_ITEMS}
      pictures={PICTURES}
      words={
        <>
          <p>
            Sinkplata í lausn með Cu²⁺ gefur jónunum rafeindir beint. Í <strong>galvaníkeri</strong>{' '}
            eru oxunin og afoxunin hvor í sínu <strong>hálfkeri</strong>, svo rafeindirnar þurfa að
            fara um vír. Þann straum má nota.
          </p>
          <HalfBox half="oxun" heading="Anóða (−): oxun" level={3} equation="Zn → Zn²⁺ + 2e⁻">
            <p>Raftroðið með lægra E°. Það gefur rafeindir og léttist.</p>
          </HalfBox>
          <HalfBox half="afoxun" heading="Katóða (+): afoxun" level={3} equation="Cu²⁺ + 2e⁻ → Cu">
            <p>Raftroðið með hærra E°. Málmur sest á það.</p>
          </HalfBox>
        </>
      }
      beside={
        <>
          <TwoHalfCells
            left="Zn"
            right="Cu"
            anode="left"
            reading={reads(ecell2({ anode: 'Zn', cathode: 'Cu' }))}
            electrons="right"
            label={`${cellWords('Zn', 'Cu')} Sinkið er anóða og koparinn katóða. Rafeindirnar fara um vírinn frá sinki til kopars.`}
          />
          <InfoBox kind="remember">
            Rafeindir fara um vírinn en jónir um saltbrúna. Án hennar safnast jákvæð hleðsla fyrir í
            annarri lausninni og neikvæð hleðsla í hinni og straumurinn stöðvast strax.
          </InfoBox>
          <InfoBox heading="Óvirkt raftroð" level={3}>
            Ef enginn fastur málmur er í hálfhvarfinu er notað raftroð sem leiðir straum en hvarfast
            ekki, oftast platína.
          </InfoBox>
        </>
      }
    />
  );
}
