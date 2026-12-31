import { PaperSection } from '@shared/components/PaperTasks';

import {
  CH2O,
  FORMLEG_HLEDSLA,
  FORMLEG_HLEDSLA_2,
  HCLO,
  HCN,
  HNC,
  HOCL,
  PAPER_TASKS,
  PCL3,
  TEIKNA,
} from '../data/bladaverkefni';
import type { LewisDrawing } from '../utils/lewisLayout';
import { LewisStructure } from './LewisStructure';

type Shown = readonly { drawing: LewisDrawing; caption: string; label: string }[];

const Two = ({ shown }: { shown: Shown }) => (
  <div className="grid gap-3 sm:grid-cols-2">
    {shown.map(({ drawing, caption, label }) => (
      <figure key={caption} className="rounded-lg border border-warm-200 bg-white p-2 text-center">
        <LewisStructure drawing={drawing} label={label} maxWidth={220} className="mx-auto" />
        <figcaption className="text-sm font-semibold text-warm-800">{caption}</figcaption>
      </figure>
    ))}
  </div>
);

const FIGURES = {
  [TEIKNA.id]: (
    <Two
      shown={[
        {
          drawing: PCL3,
          caption: 'a) PCl₃',
          label:
            'Lewis-mynd af PCl₃: P í miðju með eitt ótengt rafeindapar og þrjú eintengi við Cl. Hvert Cl hefur þrjú ótengd pör.',
        },
        {
          drawing: CH2O,
          caption: 'b) CH₂O',
          label:
            'Lewis-mynd af CH₂O: C í miðju með tvö eintengi við H og tvítengi við O. O hefur tvö ótengd pör.',
        },
      ]}
    />
  ),
  [FORMLEG_HLEDSLA.id]: (
    <Two
      shown={[
        {
          drawing: HOCL,
          caption: 'H–O–Cl',
          label: 'H–O–Cl með eintengjum. Formleg hleðsla allra atóma er 0.',
        },
        {
          drawing: HCLO,
          caption: 'H–Cl–O',
          label: 'H–Cl–O með eintengjum. Formleg hleðsla er +1 á Cl og −1 á O.',
        },
      ]}
    />
  ),
  [FORMLEG_HLEDSLA_2.id]: (
    <Two
      shown={[
        {
          drawing: HCN,
          caption: 'H–C–N',
          label:
            'H–C–N með eintengi við H og þrítengi á milli C og N. Formleg hleðsla allra atóma er 0.',
        },
        {
          drawing: HNC,
          caption: 'H–N–C',
          label:
            'H–N–C með eintengi við H og þrítengi á milli N og C. Formleg hleðsla er +1 á N og −1 á C.',
        },
      ]}
    />
  ),
};

export const BladScreen = ({ onBack }: { onBack: () => void }) => (
  <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 phone:p-2">
    <PaperSection tasks={PAPER_TASKS} onBack={onBack} figures={FIGURES} />
  </div>
);
