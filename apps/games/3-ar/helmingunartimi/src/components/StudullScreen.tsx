import {
  FormulaLine,
  InfoBox,
  TaughtSection,
  Unbroken,
  type SectionProps,
} from '@shared/components';

import { STEPS, STUDULL_ITEMS, STUDULL_TITLE } from '../data/reiknad';
import { StepsList } from './StepsList';

/** 2. Reiknað með sundrunarstuðli: the time that is not a whole number of half-lives. */
export function StudullScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={STUDULL_TITLE}
      heading="Þegar tíminn stendur ekki á heilum helmingunartíma"
      items={STUDULL_ITEMS}
      words={
        <>
          <p>
            Geislasundrun er fyrsta stigs hvarf. <strong>Sundrunarstuðullinn</strong>{' '}
            <Unbroken text="{k} segir hve stór hluti kjarnanna sundrast á hverri tímaeiningu, og hann fæst úr helmingunartímanum:" />
          </p>
          <FormulaLine>k = 0,693 / t½</FormulaLine>
          <p>
            <Unbroken text="Ef {N₀} er magnið í upphafi og {N} það sem er eftir þegar tíminn {t} er liðinn, þá er" />
          </p>
          <FormulaLine>ln(N/N₀) = −kt</FormulaLine>
          <p>
            <Unbroken text="N má vera fjöldi kjarna, massi eða virkni, því hlutfallið er það sama." />
          </p>
          <InfoBox kind="watch">
            <Unbroken text="Tíminn og k þurfa að vera í sömu tímaeiningu. Í íslensku bókinni stendur λ í stað k og jafnan er skrifuð {N = N₀e^(−λt)}, sem er sama jafnan." />
          </InfoBox>
        </>
      }
      beside={
        <StepsList heading="Hve mikið er eftir af radoni-222 eftir {10 daga}?" steps={STEPS} />
      }
    />
  );
}
