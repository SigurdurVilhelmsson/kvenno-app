import { LineView } from '@shared/components/LineDrawing';
import { PaperSection } from '@shared/components/PaperTasks';
import { parseSmiles } from '@shared/engine/molecule';

import {
  CORRECTED,
  DRAWN,
  type Drawn,
  PAPER_TASKS,
  PENTANES,
  RONG_NOFN,
  TEIKNA,
  THRJU_EFNI,
} from '../data/bladaverkefni';

const Drawings = ({ drawn }: { drawn: readonly Drawn[] }) => (
  <div className="grid gap-3 sm:grid-cols-3">
    {drawn.map(({ name, smiles, tag }) => (
      <figure key={name} className="rounded-lg border border-warm-200 bg-white p-2 text-center">
        <LineView mol={parseSmiles(smiles)} label={`Grindarmynd af ${name}`} compact dots={false} />
        <figcaption className="text-sm font-semibold text-warm-800">
          {tag ? `${tag}) ${name}` : name}
        </figcaption>
      </figure>
    ))}
  </div>
);

const FIGURES = {
  [TEIKNA.id]: <Drawings drawn={DRAWN} />,
  [THRJU_EFNI.id]: <Drawings drawn={PENTANES} />,
  [RONG_NOFN.id]: <Drawings drawn={CORRECTED} />,
};

export const BladScreen = ({ onBack }: { onBack: () => void }) => (
  <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 phone:p-2">
    <PaperSection tasks={PAPER_TASKS} onBack={onBack} figures={FIGURES} />
  </div>
);
