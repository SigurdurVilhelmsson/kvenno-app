import { PaperSection, PaperTable } from '@shared/components/PaperTasks';
import { SmallMolecule } from '@shared/components/Shaded';

import { COUNTS, PAPER_TASKS } from '../data/bladaverkefni';

/** 2CO + O₂ → 2CO₂, molecule by molecule, as the student is asked to draw it. */
const Drawing = () => (
  <svg
    viewBox="0 0 300 110"
    role="img"
    aria-label="Fyrir hvarfið: tvær CO-sameindir og ein O₂-sameind. Eftir hvarfið: tvær CO₂-sameindir."
    className="block w-full max-w-md rounded-lg border border-blue-200 bg-white"
  >
    <g textAnchor="middle" fontSize="12" className="fill-warm-700">
      <text x="72" y="16">
        Fyrir
      </text>
      <text x="232" y="16">
        Eftir
      </text>
      <text x="38" y="104">
        2 CO
      </text>
      <text x="108" y="104">
        1 O₂
      </text>
      <text x="232" y="104">
        2 CO₂
      </text>
    </g>
    <SmallMolecule name="CO" x={38} y={38} scale={1.7} />
    <SmallMolecule name="CO" x={38} y={74} scale={1.7} />
    <SmallMolecule name="O2" x={108} y={56} scale={1.7} />
    <path d="M150 56h26m-7-6 7 6-7 6" fill="none" stroke="#57534e" strokeWidth="2" />
    <SmallMolecule name="CO2" x={232} y={38} scale={1.7} />
    <SmallMolecule name="CO2" x={232} y={74} scale={1.7} />
  </svg>
);

const FIGURES = {
  ...Object.fromEntries(
    Object.entries(COUNTS).map(([id, rows]) => [
      id,
      <PaperTable
        key={id}
        head={['Frumefni', 'Vinstra megin', 'Hægra megin']}
        rows={rows.map(({ element, left, right }) => [element, left, right])}
      />,
    ])
  ),
  teikning: <Drawing />,
};

export const BladScreen = ({ onBack }: { onBack: () => void }) => (
  <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white px-3 py-4 sm:p-4 phone:pt-2">
    <PaperSection tasks={PAPER_TASKS} onBack={onBack} figures={FIGURES} />
  </div>
);
