import { ActionButton, ExtraMark } from '@shared/components';

import type { LewisDrawing } from '../utils/lewisLayout';
import { LewisStructure } from './LewisStructure';

/**
 * The page part 3's Ítarefni open on, before the questions on vokmyndir: the two forms of SO₂,
 * which no question asks about. They are drawn without formal charges: whether S takes an
 * expanded octet in SO₂ is argued over, and this page is about the forms, not about that.
 */

const SO2_FORMS: LewisDrawing[] = [
  {
    central: { symbol: 'S', lonePairs: 1 },
    outer: [
      { symbol: 'O', lonePairs: 2, bond: 'double' },
      { symbol: 'O', lonePairs: 3, bond: 'single' },
    ],
  },
  {
    central: { symbol: 'S', lonePairs: 1 },
    outer: [
      { symbol: 'O', lonePairs: 3, bond: 'single' },
      { symbol: 'O', lonePairs: 2, bond: 'double' },
    ],
  },
];

export function VokExample({ onDone }: { onDone: () => void }) {
  return (
    <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 phone:p-3 space-y-5 phone:space-y-3">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-warm-800 phone:text-lg">
          Vokmyndir: brennisteinsdíoxíð, SO₂
          <ExtraMark afterWords className="ml-2 align-middle" />
        </h2>
        <p className="text-sm text-warm-600 mt-1">SO₂ kemur ekki fyrir í spurningunum á eftir.</p>
      </div>

      <p className="text-sm text-warm-700">
        Stundum má teikna fleiri en eina jafngilda Lewis-mynd þar sem eini munurinn er hvar tengin
        liggja. Þær kallast <strong>vokmyndir</strong>. Í SO₂ getur tvítengið verið við hvort
        O-atómið sem er. Formlegu hleðslurnar eru jafnstórar í báðum, svo þær skera ekki úr. Þeim er
        sleppt á myndunum:
      </p>
      <div className="flex justify-center items-center gap-3 phone:flex-col phone:gap-1">
        <LewisStructure
          drawing={SO2_FORMS[0]}
          label="Vokmynd 1 af 2 fyrir SO₂: tvítengið við fyrra O-atómið"
          showFormalCharges={false}
          maxWidth={200}
        />
        <div className="text-2xl text-warm-500 font-bold phone:rotate-90" aria-hidden="true">
          ⟷
        </div>
        <LewisStructure
          drawing={SO2_FORMS[1]}
          label="Vokmynd 2 af 2 fyrir SO₂: tvítengið við seinna O-atómið"
          showFormalCharges={false}
          maxWidth={200}
        />
      </div>
      <p className="text-sm text-warm-700">
        Sameindin sveiflast ekki á milli vokmyndanna. Raunveruleg rafeindabygging hennar er alltaf
        meðaltal þeirra, <strong>vokblendingur</strong> og bæði S–O-tengin eru jafnlöng.
      </p>

      {/* The questions follow: the one word every teaching page ends in. */}
      <div className="flex">
        <ActionButton onClick={onDone}>Byrja</ActionButton>
      </div>
    </div>
  );
}
