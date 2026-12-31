import { ActionButton } from '@shared/components';

import { chargeLines, signed, withCharges } from '../utils/formalCharge';
import type { LewisDrawing } from '../utils/lewisLayout';
import { ChargeFormula } from './ChargeFormula';
import { LewisStructure } from './LewisStructure';

// The counting moved to `utils/formalCharge`, which the practice Besta myndin shares.
export { chargeLines, type ChargeLine } from '../utils/formalCharge';

/**
 * The worked step part 3 opens on, before its first question (docs/REVIEW-QUEUE.md
 * C6, teach before test): formal charge on CO₂, the textbook's own example (ch. 7,
 * m68740), which the level never asks about. O=C=O against O≡C–O: both give every
 * atom an octet, so formal charge decides. Part 3's CO question then meets the
 * other case, where it does not. Vokmyndir have a page of their own (`VokExample`).
 *
 * Every number on screen is computed from the drawings, so a charge cannot
 * disagree with the structure it labels.
 */

const CO2_DOUBLE: LewisDrawing = {
  central: { symbol: 'C', lonePairs: 0 },
  outer: [
    { symbol: 'O', lonePairs: 2, bond: 'double' },
    { symbol: 'O', lonePairs: 2, bond: 'double' },
  ],
};

const CO2_TRIPLE: LewisDrawing = {
  central: { symbol: 'C', lonePairs: 0 },
  outer: [
    { symbol: 'O', lonePairs: 1, bond: 'triple' },
    { symbol: 'O', lonePairs: 3, bond: 'single' },
  ],
};

function Calculation({ drawing, names }: { drawing: LewisDrawing; names: string[] }) {
  return (
    <ul className="text-sm font-mono space-y-0.5 text-warm-800">
      {chargeLines(drawing).map((l, i) => (
        <li key={i}>
          {names[i]}: {l.valence} − ({l.lone} + ½ × {l.bonding}) ={' '}
          <strong>{signed(l.charge)}</strong>
        </li>
      ))}
    </ul>
  );
}

export function FormalChargeExample({ onDone }: { onDone: () => void }) {
  return (
    <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 phone:p-3 space-y-5 phone:space-y-3">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-warm-800 phone:text-lg">
          Sýnidæmi: koldíoxíð
        </h2>
        <p className="text-sm text-warm-600 mt-1">CO₂ kemur ekki fyrir í spurningunum á eftir.</p>
      </div>

      <section className="space-y-2">
        <h3 className="font-bold text-warm-800">1. Formleg hleðsla</h3>
        <p className="text-sm text-warm-700">
          Formleg hleðsla er hleðslan sem atóm hefði ef rafeindunum í hverju tengi væri skipt jafnt
          á milli atómanna tveggja. Hún er reiknuð fyrir hvert atóm:
        </p>
        <ChargeFormula />
        <p className="text-sm text-warm-700">
          Þetta er ekki raunveruleg hleðsla atómsins, heldur bókhald sem hjálpar til við að velja á
          milli Lewis-mynda.
        </p>
      </section>

      <section className="space-y-3">
        <h3 className="font-bold text-warm-800">2. Tvær mögulegar myndir fyrir CO₂</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <figure className="space-y-2">
            <LewisStructure
              drawing={withCharges(CO2_DOUBLE)}
              label="O=C=O, allar formlegar hleðslur núll"
              maxWidth={220}
              className="mx-auto"
            />
            <figcaption className="text-center text-sm font-semibold text-warm-800">
              O=C=O
            </figcaption>
            <Calculation drawing={CO2_DOUBLE} names={['C', 'O', 'O']} />
          </figure>
          <figure className="space-y-2">
            <LewisStructure
              drawing={withCharges(CO2_TRIPLE)}
              label="O≡C–O, formleg hleðsla +1 á þrítengda O-inu og −1 á eintengda O-inu"
              maxWidth={220}
              className="mx-auto"
            />
            <figcaption className="text-center text-sm font-semibold text-warm-800">
              O≡C–O
            </figcaption>
            <Calculation drawing={CO2_TRIPLE} names={['C', 'O (þrítengt)', 'O (eintengt)']} />
          </figure>
        </div>
        <p className="text-sm text-warm-700">
          Summa formlegu hleðslnanna er 0 í báðum, eins og hún á að vera fyrir óhlaðna sameind. Í
          báðum hefur hvert atóm áttuhvolf, svo formleg hleðsla ræður: <strong>O=C=O</strong> er
          æskilegri, því þar eru allar formlegar hleðslur núll. Áttuhvolfið gengur þó fyrir: vanti
          atóm áttuhvolf í annarri myndinni skera formlegu hleðslurnar ekki úr.
        </p>
      </section>

      {/* The questions follow: the one word every teaching page ends in. */}
      <div className="flex">
        <ActionButton onClick={onDone}>Byrja</ActionButton>
      </div>
    </div>
  );
}
