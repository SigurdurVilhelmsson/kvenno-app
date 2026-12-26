import { VerdictDetail } from '@shared/components';
import { formatDecimal } from '@shared/utils';

import { Compound } from '../data/compounds';
import { generateCalculationBreakdown } from '../utils/calculations';

interface CalculationBreakdownProps {
  compound: Compound;
}

export function CalculationBreakdown({ compound }: CalculationBreakdownProps) {
  const breakdown = generateCalculationBreakdown(compound);

  const isHydrate = compound.formula.includes('·');

  return (
    <VerdictDetail>
      <h2 className="mb-2 font-semibold">Útreikningur</h2>
      {isHydrate && (
        <p className="mb-2">
          Efnið er hýdrat: salt með kristalvatni. Fyrst er saltið reiknað, svo vatnið, og það er
          lagt saman.
        </p>
      )}
      <div className="space-y-2">
        {breakdown.map((step, index) => (
          <div key={index}>
            {step.type === 'section' ? (
              <h3 className="mt-3 mb-1 font-semibold phone:mt-2">{step.label}</h3>
            ) : (
              // On a narrow phone the product drops to its own line, right-aligned,
              // rather than splitting every number from its unit. From 360 px the
              // tighter phone spacing keeps the row on one line.
              <div className="flex flex-wrap items-center justify-between gap-x-2 bg-white rounded px-3 py-2 phone:px-2">
                <div className="flex items-center gap-2 phone:gap-1">
                  <span className="font-mono text-lg font-bold text-warm-800">{step.symbol}:</span>
                  <span className="font-semibold text-warm-800">{step.count}</span>
                  <span className="text-warm-600">×</span>
                  <span className="text-sm text-warm-600 whitespace-nowrap">
                    {formatDecimal(step.atomicMass ?? 0, 3)} g/mól
                  </span>
                </div>
                <span className="ml-auto font-semibold text-warm-800 whitespace-nowrap phone:text-sm">
                  = {formatDecimal(step.total ?? 0, 3)} g/mól
                </span>
              </div>
            )}
          </div>
        ))}
        <div className="border-t-2 border-blue-200 pt-2 mt-3 phone:mt-2">
          <div className="flex flex-wrap items-center justify-between gap-x-2 rounded px-3 py-2 phone:px-2">
            <span className="font-bold text-warm-800">Mólmassi:</span>
            <span className="ml-auto text-xl font-bold text-warm-900 whitespace-nowrap">
              {formatDecimal(compound.molarMass, 3)} g/mól
            </span>
          </div>
        </div>
      </div>
    </VerdictDetail>
  );
}
