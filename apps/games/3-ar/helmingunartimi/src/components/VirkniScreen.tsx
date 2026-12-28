import {
  FormulaLine,
  InfoBox,
  TaughtSection,
  Unbroken,
  type SectionProps,
} from '@shared/components';

import { VIRKNI_ITEMS, VIRKNI_TITLE } from '../data/virkni';
import { GeigerPicture } from './GeigerPicture';

/** 3. Virkni og mælingar. */
export function VirkniScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={VIRKNI_TITLE}
      heading="Virknin er það sem mælist"
      items={VIRKNI_ITEMS}
      words={
        <>
          <p>
            <Unbroken text="Kjarnarnir sjálfir verða ekki taldir, en það má telja hve margir sundrast." />{' '}
            <strong>Virknin</strong>, A, er fjöldi sundrana á tímaeiningu:
          </p>
          <FormulaLine>A = k · N</FormulaLine>
          <p>
            <Unbroken text="Einingin {bekerel} (Bq) er ein sundrun á sekúndu. Eldri eining er {curie} (Ci), {3,7 × 10¹⁰ Bq}. Virknin helmingast á hverjum helmingunartíma, eins og fjöldinn." />
          </p>
          <p>
            <strong>Geiger-nemi</strong> telur geislunina sem fer inn í hann. Hver eind jónar gasið
            í rörinu, og þá fer stuttur straumpúls um vírinn.
          </p>
          <InfoBox kind="remember">
            Efni með geislavirkri samsætu sem hægt er að fylgjast með kallast{' '}
            <strong>geislavirkt sporefni</strong>.
          </InfoBox>
        </>
      }
      beside={<GeigerPicture />}
    />
  );
}
