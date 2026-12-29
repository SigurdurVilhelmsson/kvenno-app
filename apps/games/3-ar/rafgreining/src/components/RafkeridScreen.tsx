import {
  HalfBox,
  InfoBox,
  METAL_COLOR,
  TaughtSection,
  type ItemPictures,
  type SectionProps,
} from '@shared/components';

import { RAFKERID_ITEMS, RAFKERID_TITLE } from '../data/rafkerid';
import { MOLTEN_BROMIDE, MOLTEN_SALT, SODIUM } from './colors';
import { RafkerPicture } from './RafkerPicture';

const PICTURES: ItemPictures = {
  katoda: (out) => (
    <RafkerPicture
      left={{ kind: 'carbon', half: out ? 'oxun' : undefined }}
      right={{ kind: 'carbon', half: out ? 'afoxun' : undefined }}
      minus="right"
      reading="5 V"
      liquid={MOLTEN_SALT}
      electrons
      label={`Rafker með tveimur raftroðum. Rafeindirnar fara um vírinn frá því vinstra að því hægra.${out ? ' Það hægra er katóða og það vinstra anóða.' : ''}`}
    />
  ),
  jonir: (out) => (
    <RafkerPicture
      left={{ kind: 'carbon' }}
      right={{ kind: 'carbon' }}
      minus="left"
      signs
      reading="5 V"
      liquid={MOLTEN_SALT}
      ions={
        out
          ? [
              { text: 'Mg²⁺', to: 'left' },
              { text: 'Cl⁻', to: 'right' },
            ]
          : [{ text: 'Mg²⁺' }, { text: 'Cl⁻' }]
      }
      label={`Rafker með bráðnu MgCl₂. Raftroðið vinstra megin er tengt við mínus.${out ? ' Mg²⁺ fer til vinstri og Cl⁻ til hægri.' : ''}`}
    />
  ),
  pbbr2: (out) => (
    <RafkerPicture
      left={{ kind: 'carbon', half: 'oxun', gas: out ? 'Br₂' : undefined }}
      right={{
        kind: 'carbon',
        half: 'afoxun',
        coat: out ? { color: METAL_COLOR.Pb, thick: 5 } : undefined,
      }}
      minus="right"
      reading="3 V"
      liquid={MOLTEN_BROMIDE}
      ions={[{ text: 'Pb²⁺' }, { text: 'Br⁻' }]}
      label={`Rafker með bráðnu PbBr₂. Anóðan er vinstra megin og katóðan hægra megin.${out ? ' Bróm stígur upp við anóðuna og blý sest á katóðuna.' : ''}`}
    />
  ),
};

/** 1. Rafkerið: what a power supply does to the two halves, in a salt with no water in it. */
export function RafkeridScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={RAFKERID_TITLE}
      heading="Rafeindum er dælt í kerið"
      items={RAFKERID_ITEMS}
      pictures={PICTURES}
      words={
        <>
          <p>
            Í <strong>rafkeri</strong> knýr spennugjafi hvarf sem er ekki sjálfgengt. Hann sogar
            rafeindir úr öðru raftroðinu og dælir þeim í hitt. Hvarfið heitir{' '}
            <strong>rafgreining</strong>.
          </p>
          <HalfBox half="afoxun" heading="Katóða (−): afoxun" level={3} equation="Na⁺ + e⁻ → Na">
            <p>Hingað dælir gjafinn rafeindum. Katjónir dragast að og taka við þeim.</p>
          </HalfBox>
          <HalfBox half="oxun" heading="Anóða (+): oxun" level={3} equation="2Cl⁻ → Cl₂ + 2e⁻">
            <p>Héðan sogar gjafinn rafeindir. Anjónir dragast að og láta þær af hendi.</p>
          </HalfBox>
        </>
      }
      beside={
        <>
          <RafkerPicture
            left={{ kind: 'carbon', half: 'afoxun', coat: { color: SODIUM, thick: 6 }, note: 'Na' }}
            right={{ kind: 'carbon', half: 'oxun', gas: 'Cl₂' }}
            minus="left"
            reading="5 V"
            liquid={MOLTEN_SALT}
            ions={[
              { text: 'Na⁺', to: 'left' },
              { text: 'Cl⁻', to: 'right' },
            ]}
            electrons
            label="Rafker með bráðnu NaCl. Katóðan er vinstra megin og natríum sest á hana. Anóðan er hægra megin og klórgas stígur upp við hana."
          />
          <InfoBox kind="watch">
            Oxun er við anóðu og afoxun við katóðu, alveg eins og í galvaníkeri. Formerkin eru hins
            vegar öfug: hér er katóðan mínus.
          </InfoBox>
        </>
      }
    />
  );
}
