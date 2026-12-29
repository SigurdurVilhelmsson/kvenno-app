import {
  FormulaLine,
  InfoBox,
  TaughtSection,
  Unbroken,
  type SectionProps,
} from '@shared/components';

import { STEPS, STRAUMUR_ITEMS, STRAUMUR_TITLE } from '../data/straumur';

/** 3. Frá straumi til massa: the chain from the current to the grams, and back. */
export function StraumurScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={STRAUMUR_TITLE}
      heading="Straumurinn telur rafeindirnar"
      items={STRAUMUR_ITEMS}
      words={
        <>
          <p>
            <Unbroken text="Straumur er hleðsla á tímaeiningu: {1 amper} er {1 kúlomb} á sekúndu. Ef straumurinn og tíminn eru þekktir er hleðslan það líka og hún segir hve margar rafeindir fóru um kerið." />
          </p>
          <FormulaLine>Q = I · t = n(e⁻) · F</FormulaLine>
          <p>
            <Unbroken text="{Fasti Faradays}, F, er hleðsla eins móls af rafeindum: {96 485 C/mól}. Hálfhvarfið segir svo hve margar rafeindir hvert atóm þarf." />
          </p>
          <InfoBox kind="watch">
            Tíminn þarf að vera í sekúndum, því amper er kúlomb á sekúndu.
          </InfoBox>
        </>
      }
      beside={
        <div className="rounded-lg bg-warm-50 p-3">
          <h3 className="font-semibold text-warm-800">
            <Unbroken text="Kopar sest á katóðuna í {30 mínútur} við {2,0 A}" />
          </h3>
          <ol className="mt-2 space-y-1.5 text-sm text-warm-700">
            {STEPS.map(({ name, working }) => (
              <li key={name} className="rounded-lg bg-white px-3 py-2 phone:px-2 phone:py-1.5">
                <span className="block text-xs text-warm-600">{name}</span>
                <span className="font-semibold text-warm-900">
                  <Unbroken text={working} />
                </span>
              </li>
            ))}
          </ol>
        </div>
      }
    />
  );
}
