import { PaperSection } from '@shared/components/PaperTasks';
import { ball, Beaker } from '@shared/components/Shaded';

import { PAPER_TASKS } from '../data/bladaverkefni';
import { ION } from '../data/naermynd-colors';

const LOOK = {
  'Ag⁺': { color: '#94a3b8', text: '#1c1917' },
  'Cl⁻': { color: '#4ade80', text: '#14532d' },
  'Na⁺': { color: '#fbbf24', text: '#451a03' },
  'NO₃⁻': ION.NO3,
} as const;
/** Each ion's place in the glass: the solid's ions touch, the others stand apart. */
const SOLID = (['Ag⁺', 'Cl⁻', 'Ag⁺', 'Cl⁻', 'Ag⁺', 'Cl⁻'] as const).map((ion, i) => ({
  ion,
  x: 70 + (i % 3) * 30,
  y: 158 - Math.floor(i / 3) * 30,
}));
const FREE = [
  { ion: 'Na⁺', x: 52, y: 62 },
  { ion: 'NO₃⁻', x: 100, y: 56 },
  { ion: 'Na⁺', x: 146, y: 66 },
  { ion: 'NO₃⁻', x: 54, y: 96 },
  { ion: 'Na⁺', x: 102, y: 92 },
  { ion: 'NO₃⁻', x: 150, y: 98 },
] as const;

const Ion = ({ ion, x, y }: { ion: keyof typeof LOOK; x: number; y: number }) => (
  <g>
    <circle cx={x} cy={y} r={15} fill={ball(LOOK[ion].color)} />
    <text x={x} y={y + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill={LOOK[ion].text}>
      {ion}
    </text>
  </g>
);

const Glass = () => (
  <svg
    viewBox="0 0 200 196"
    role="img"
    aria-label="Glas eftir blöndun. Á botninum liggja 3 Ag⁺ og 3 Cl⁻ þétt saman. Í lausninni eru 3 Na⁺ og 3 NO₃⁻, dreifðar."
    className="block w-full max-w-[16rem] rounded-lg border border-blue-200 bg-white"
  >
    <Beaker x={26} y={14} width={150} height={166} level={36} color="#a9d8e7" />
    {[...SOLID, ...FREE].map((place) => (
      <Ion key={`${place.x}-${place.y}`} {...place} />
    ))}
  </svg>
);

const FIGURES = { teikning: <Glass /> };

export const BladScreen = ({ onBack }: { onBack: () => void }) => (
  <PaperSection tasks={PAPER_TASKS} onBack={onBack} figures={FIGURES} />
);
