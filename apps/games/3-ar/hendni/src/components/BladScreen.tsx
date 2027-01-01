import type { ReactNode } from 'react';

import { FischerView, fischerInWords, LineView } from '@shared/components/LineDrawing';
import { PaperSection } from '@shared/components/PaperTasks';
import { mirrored } from '@shared/engine/fischer';

import { PAIRS, PAPER_TASKS, SEARCHED } from '../data/bladaverkefni';

const ROW = 'flex flex-wrap items-end justify-center gap-x-6 gap-y-3';

/** Three seats in a protein, and a molecule whose groups meet them or do not. */
function Seat({
  groups,
  name,
  label,
}: {
  groups: readonly [string, string, string];
  name: string;
  label: string;
}) {
  const SEATS = [
    { x: 30, color: '#c04e0e' },
    { x: 75, color: '#0f766e' },
    { x: 120, color: '#4338ca' },
  ];
  const COLOR: Record<string, string> = { A: '#c04e0e', B: '#0f766e', C: '#4338ca' };
  const WANTED = ['A', 'B', 'C'];
  return (
    <figure className="w-36">
      <svg viewBox="0 0 150 132" role="img" aria-label={label} className="block h-auto w-full">
        <g aria-hidden="true" fontSize={14} fontWeight={700} textAnchor="middle">
          <path d="M4 82H146V128H4Z" fill="#e7e5e4" />
          {SEATS.map(({ x, color }, index) => (
            <g key={x}>
              <circle cx={x} cy={82} r={15} fill="#fff" stroke={color} strokeWidth={2.5} />
              <text x={x} y={118} fill={color}>
                {WANTED[index]}
              </text>
            </g>
          ))}
          {SEATS.map(({ x }, index) => (
            <line
              key={x}
              x1={75}
              y1={22}
              x2={x}
              y2={62}
              stroke="#57534e"
              strokeWidth={3}
              data-arm={index}
            />
          ))}
          <circle cx={75} cy={20} r={9} fill="#57534e" />
          {SEATS.map(({ x }, index) => (
            <g key={x}>
              <circle cx={x} cy={64} r={12} fill={COLOR[groups[index]]} />
              <text x={x} y={69} fill="#fff">
                {groups[index]}
              </text>
            </g>
          ))}
        </g>
      </svg>
      <figcaption className="text-center text-sm font-bold text-warm-700">{name}</figcaption>
    </figure>
  );
}

const FIGURES: Record<string, ReactNode> = {
  ...Object.fromEntries(
    Object.entries(SEARCHED).map(([id, set]) => [
      id,
      <div key={id} className={ROW}>
        {set.map(({ mol, name, centres }) => (
          <figure key={name}>
            <LineView
              mol={mol}
              starred={new Set(centres)}
              compact
              label={`${name}. Fjöldi hendnimiðja: ${centres.length}`}
            />
            <figcaption className="text-center text-sm text-warm-700">{name}</figcaption>
          </figure>
        ))}
      </div>,
    ])
  ),
  ...Object.fromEntries(
    Object.entries(PAIRS).map(([id, { drawing }]) => [
      id,
      <div key={id} className={ROW}>
        {[drawing, mirrored(drawing)].map((each, index) => (
          <FischerView key={index} drawing={each} label={fischerInWords(each)} />
        ))}
      </div>,
    ])
  ),
  lykt: (
    <div className={ROW}>
      <Seat
        groups={['A', 'B', 'C']}
        name="Passar"
        label="Hóparnir þrír á handhverfunni falla í sætin þrjú í próteininu."
      />
      <Seat
        groups={['C', 'B', 'A']}
        name="Passar ekki"
        label="Á hinni handhverfunni eru tveir hópanna yfir röngum sætum."
      />
    </div>
  ),
};

export const BladScreen = ({ onBack }: { onBack: () => void }) => (
  <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-100 px-3 py-4 sm:p-4 phone:pt-2">
    <PaperSection tasks={PAPER_TASKS} onBack={onBack} figures={FIGURES} />
  </div>
);
