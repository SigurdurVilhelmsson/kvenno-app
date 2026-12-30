import {
  FormulaLine,
  InfoBox,
  NuclideText,
  TaughtSection,
  Unbroken,
  type SectionProps,
} from '@shared/components';
import { decayEquation, PARTICLES, type Particle } from '@shared/engine/nuclei';

import { JOFNUR_ITEMS, JOFNUR_TITLE } from '../data/jofnur';

const SHOWN: readonly Particle[] = ['alfa', 'beta', 'jaeind', 'roteind', 'nifteind', 'gamma'];

/** 1. Kjarnajöfnur: how nuclei and particles are written, and the two sums that must agree. */
export function JofnurScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={JOFNUR_TITLE}
      heading="Tvær summur þurfa að stemma"
      items={JOFNUR_ITEMS}
      words={
        <>
          <p>
            <Unbroken text="Í {²³⁸₉₂U} er efri talan {massatalan}, fjöldi allra kjarnaeinda. Neðri talan er {sætistalan}, fjöldi róteinda. Nifteindirnar eru munurinn: {238 − 92 = 146}." />
          </p>
          <p>
            Í kjarnahvarfi er summa efri talnanna sú sama báðum megin við örina. Það sama gildir um
            neðri tölurnar. Hér sendir úran frá sér alfaeind:
          </p>
          <EquationLine equation={decayEquation('U-238', 'alfa')} />
          <p className="text-sm">
            <Unbroken text="Efri tölurnar: {238 = 234 + 4}. Neðri tölurnar: {92 = 90 + 2}." />
          </p>
          <InfoBox kind="watch">
            Neðri talan við betaeind er −1. Það er hleðsla hennar, því í rafeind er engin róteind.
          </InfoBox>
        </>
      }
      beside={
        <table className="w-full rounded-lg bg-warm-50 text-left text-warm-800">
          <caption className="pb-1 text-left text-sm font-semibold text-warm-700">
            Eindir í kjarnahvörfum
          </caption>
          <thead>
            <tr className="text-xs text-warm-600">
              <th scope="col" className="px-3 py-1 font-normal">
                Heiti
              </th>
              <th scope="col" className="px-3 py-1 font-normal">
                Tákn
              </th>
              <th scope="col" className="px-3 py-1 font-normal">
                Hvað er hún?
              </th>
            </tr>
          </thead>
          <tbody className="text-sm">
            {SHOWN.map((particle) => (
              <tr key={particle} className="border-t border-warm-200">
                <th scope="row" className="px-3 py-1.5 font-semibold phone:py-1">
                  {PARTICLES[particle].name}
                </th>
                <td className="whitespace-nowrap px-3 py-1.5 text-base font-semibold phone:py-1">
                  <NuclideText text={PARTICLES[particle].symbol} />
                </td>
                <td className="px-3 py-1.5 phone:py-1">{WHAT[particle]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    />
  );
}

const WHAT: Record<Particle, string> = {
  alfa: 'Helíumkjarni',
  beta: 'Rafeind úr kjarna',
  jaeind: 'Eins og rafeind en með hleðsluna +1',
  roteind: 'Vetniskjarni',
  nifteind: 'Óhlaðin kjarnaeind',
  gamma: 'Ljós með mikilli orku',
};

/** A nuclear equation on a line of its own. */
export function EquationLine({ equation }: { equation: string }) {
  return <FormulaLine>{equation}</FormulaLine>;
}
