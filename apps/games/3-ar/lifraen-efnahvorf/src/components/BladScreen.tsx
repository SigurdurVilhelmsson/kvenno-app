import type { ReactNode } from 'react';

import { LineView } from '@shared/components/LineDrawing';
import { PaperSection } from '@shared/components/PaperTasks';

import { ADDITION_STEPS, type Drawn, PAPER_TASKS, REACTION_PRODUCTS } from '../data/bladaverkefni';
import { Cation } from './Cation';

function Named({ name, children }: { name: string; children: ReactNode }) {
  return (
    <figure className="flex flex-col items-center">
      {children}
      <figcaption className="max-w-48 text-center text-sm text-warm-700">{name}</figcaption>
    </figure>
  );
}
const ROW = 'flex flex-wrap items-end justify-center gap-x-4 gap-y-3';

const Product = ({ mol, name }: Drawn) => (
  <Named name={name}>
    <LineView mol={mol} label={name} dots={false} compact />
  </Named>
);

const Steps = ({ id }: { id: string }) => {
  const { cations, product } = ADDITION_STEPS[id];
  return (
    <div className={ROW}>
      {cations.map(({ mol, plus, degree }, index) => {
        const name = `${degree}° katjón, ${index === 0 ? 'stöðugri' : 'óstöðugri'}`;
        return (
          <Named key={degree} name={name}>
            <Cation mol={mol} plus={plus} label={name} compact />
          </Named>
        );
      })}
      <Product mol={product.mol} name={product.name} />
    </div>
  );
};

/** The energy of a reaction in one step or in two, drawn by shape alone. */
function Profile({
  name,
  path,
  label,
  children,
}: {
  name: string;
  path: string;
  label: string;
  children?: ReactNode;
}) {
  return (
    <figure className="w-full max-w-56">
      <svg viewBox="0 0 200 130" role="img" aria-label={label} className="block h-auto w-full">
        <g aria-hidden="true">
          <path d="M22 8V112H194" fill="none" stroke="#57534e" strokeWidth={1.6} />
          <text
            x={12}
            y={60}
            fontSize={12}
            fill="#57534e"
            textAnchor="middle"
            transform="rotate(-90 12 60)"
          >
            Orka
          </text>
          <text x={108} y={126} fontSize={12} fill="#57534e" textAnchor="middle">
            Hvarfgangur
          </text>
          <path d={path} fill="none" stroke="#c04e0e" strokeWidth={3} strokeLinecap="round" />
          {children}
        </g>
      </svg>
      <figcaption className="text-center text-sm font-bold text-warm-700">{name}</figcaption>
    </figure>
  );
}

const FIGURES: Record<string, ReactNode> = {
  ...Object.fromEntries(
    Object.entries(REACTION_PRODUCTS).map(([id, products]) => [
      id,
      <div key={id} className={ROW}>
        {products.map((product) => (
          <Product key={product.name} {...product} />
        ))}
      </div>,
    ])
  ),
  ...Object.fromEntries(Object.keys(ADDITION_STEPS).map((id) => [id, <Steps key={id} id={id} />])),
  leidir: (
    <div className={ROW}>
      <Profile
        name="SN2"
        path="M30 78H50C82 78 78 24 104 24S126 98 158 98H186"
        label="Orkurit með einum toppi."
      />
      <Profile
        name="SN1"
        path="M30 78H44C64 78 60 18 80 18S92 52 106 52S118 34 130 34S146 98 166 98H186"
        label="Orkurit með tveimur toppum. Sá fyrri er hærri og katjónin er í lægðinni á milli þeirra."
      >
        <text x={106} y={70} fontSize={12} fontWeight={700} fill="#292524" textAnchor="middle">
          katjón
        </text>
      </Profile>
    </div>
  ),
};

export const BladScreen = ({ onBack }: { onBack: () => void }) => (
  <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-100 px-3 py-4 sm:p-4 phone:pt-2">
    <PaperSection tasks={PAPER_TASKS} onBack={onBack} figures={FIGURES} />
  </div>
);
