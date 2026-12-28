/**
 * Tengjaorka: ΔH estimated from the bonds that break and form, from the book's ch. 7 (m68741).
 * It comes after part 3, whose ΔH from formation enthalpies it is measured against. A teaching
 * page, then six problems on `HeatPractice`.
 */

import { InfoBox } from '@shared/components';

import { TENGJAORKA_PROBLEMS } from '../data/tengjaorka';
import { BOND_ENERGY } from '../engine/varmi';
import { HeatPractice } from './HeatPractice';

/** The section's name, on its menu card, its bar and its result. */
export const TENGJAORKA_TITLE = 'Tengjaorka';

interface Props {
  /** Called once, when the result opens. A right second try counts. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

export function Tengjaorka(props: Props) {
  return (
    <HeatPractice
      {...props}
      title={TENGJAORKA_TITLE}
      problems={TENGJAORKA_PROBLEMS}
      summary="Tengjaorka metur ΔH út frá tengjunum sem rofna og myndast. Myndunarvermi gefur nákvæmara gildi."
      teaching={
        <>
          <InfoBox level={2} heading="Tengjaorka">
            <p>
              <strong>Tengjaorka</strong>, D, er orkan sem þarf til að rjúfa eitt mól af tilteknu
              tengi í gasi. Hún er alltaf jákvæð tala, í kJ/mól. Það kostar orku að rjúfa tengi, en
              orka losnar þegar tengi myndast. Vermibreyting hvarfs er því um það bil
            </p>
            <p className="my-2 text-center text-base font-semibold text-warm-900">
              ΔH ≈ <span className="whitespace-nowrap">Σ D(rofin tengi)</span> −{' '}
              <span className="whitespace-nowrap">Σ D(mynduð tengi)</span>
            </p>
            <p>
              Σ merkir að leggja saman. Gildin eru meðaltöl úr mörgum sameindum, svo að útkoman er
              mat.
            </p>
          </InfoBox>
          <InfoBox level={2} heading="Að telja tengin">
            <p>
              Hvert tengi er talið jafnoft og það kemur fyrir í jöfnunni, með stuðlunum: í 2NH₃ eru
              sex N–H-tengi. Tengi sem er bæði í hvarfefni og myndefni má sleppa.
            </p>
            <p className="mt-2">
              <strong>Dæmi: H₂ + Cl₂ → 2HCl.</strong> Tengin H–H ({BOND_ENERGY['H–H']}) og Cl–Cl (
              {BOND_ENERGY['Cl–Cl']}) rofna og tvö H–Cl ({BOND_ENERGY['H–Cl']}) myndast. ΔH ≈{' '}
              {BOND_ENERGY['H–H']} + {BOND_ENERGY['Cl–Cl']} − 2 × {BOND_ENERGY['H–Cl']} = −185 kJ.
              Reiknað úr myndunarvermi er ΔH = −184,6 kJ.
            </p>
          </InfoBox>
        </>
      }
    />
  );
}
