import {
  CLEAR_SOLUTION,
  InfoBox,
  METAL_COLOR,
  TaughtSection,
  Unbroken,
  type ItemPictures,
  type SectionProps,
} from '@shared/components';

import { RAFHUDUN_ITEMS, RAFHUDUN_TITLE } from '../data/rafhudun';
import { AlverPicture } from './AlverPicture';
import { RafkerPicture } from './RafkerPicture';

const PICTURES: ItemPictures = {
  skeid: (out) => (
    <RafkerPicture
      left={{ metal: 'Ag', symbol: 'Ag' }}
      right={{ kind: 'spoon', coat: out ? { color: METAL_COLOR.Ag, thick: 3 } : undefined }}
      minus="right"
      signs={out}
      electrons={out}
      reading="1 A"
      liquid={CLEAR_SOLUTION}
      ions={[{ text: 'Ag⁺', to: out ? 'right' : undefined }]}
      label={`Silfurraftroð vinstra megin og skeið hægra megin í lausn með Ag⁺.${out ? ' Skeiðin er tengd við mínus og silfur sest á hana.' : ''}`}
    />
  ),
  styrkur: () => (
    <RafkerPicture
      left={{ metal: 'Ag', symbol: 'Ag', half: 'oxun' }}
      right={{ kind: 'spoon', coat: { color: METAL_COLOR.Ag, thick: 3 }, half: 'afoxun' }}
      minus="right"
      electrons
      reading="1 A"
      liquid={CLEAR_SOLUTION}
      ions={[{ text: 'Ag⁺' }]}
      label="Silfurraftroð er anóðan og skeiðin katóðan, í lausn með Ag⁺."
    />
  ),
};

/** 4. Rafhúðun og ál: what the same cell is used for, from a spoon to a smelter. */
export function RafhudunScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={RAFHUDUN_TITLE}
      heading="Sama ker, ólík not"
      items={RAFHUDUN_ITEMS}
      pictures={PICTURES}
      words={
        <>
          <p>
            <strong>Rafhúðun:</strong> hluturinn er katóðan og málmurinn sem á að húða með er
            anóðan. Málmurinn leysist upp öðrum megin og sest hinum megin, í jöfnu lagi.
          </p>
          <p>
            <strong>Hreinsun:</strong> óhreinn málmur er anóðan og hreinn málmur sest á katóðuna.
            Þannig er kopar í rafmagnsvíra hreinsaður.
          </p>
          <p>
            <strong>Ál:</strong> ál fæst ekki úr vatnslausn. Það er rafgreint úr súráli, Al₂O₃, sem
            er leyst upp í bráðnu krýólíti.
          </p>
          <InfoBox kind="remember">
            <Unbroken text="Orka er spenna sinnum hleðsla: {1 V · 1 C = 1 J}. Ein kílóvattstund, kWh, er {3,6 × 10⁶ J}." />
          </InfoBox>
        </>
      }
      beside={
        <>
          <AlverPicture />
          <p className="text-center text-sm text-warm-700">
            Ker í álveri. Bráðið ál er þyngra en krýólítið og safnast á botninn, sem er katóðan.
          </p>
        </>
      }
    />
  );
}
