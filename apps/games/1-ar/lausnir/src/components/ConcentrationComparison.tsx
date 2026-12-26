import { ballCss } from '@shared/components';
import { formatDecimal } from '@shared/utils';

/** Most dots drawn for one solution; the rest are a number after them. */
const MOST = 20;

/** A solution's particles as dots. */
function Dots({ count }: { count: number }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-0.5">
      {Array.from({ length: Math.min(count, MOST) }, (_, i) => (
        <span key={i} className="h-2 w-2 rounded-full" style={{ background: ballCss('#f97316') }} />
      ))}
      {count > MOST && <span className="ml-1 text-xs text-warm-500">+{count - MOST}</span>}
    </div>
  );
}

interface ConcentrationComparisonProps {
  before: { molecules: number; volumeML: number };
  after: { molecules: number; volumeML: number };
}

/**
 * Visual comparison of concentration before and after an operation
 */
export function ConcentrationComparison({ before, after }: ConcentrationComparisonProps) {
  const calcConcentration = (molecules: number, volumeML: number) =>
    (molecules * 0.01) / (volumeML / 1000);

  const beforeConc = calcConcentration(before.molecules, before.volumeML);
  const afterConc = calcConcentration(after.molecules, after.volumeML);

  return (
    <div className="flex items-center justify-center gap-2 sm:gap-6">
      {/* Before state */}
      <div className="text-center min-w-0 flex-1 sm:flex-initial">
        <div className="text-sm font-semibold text-warm-600 mb-2">Fyrir</div>
        <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-2 sm:p-4 sm:min-w-[120px]">
          <div className="mb-2">
            <Dots count={before.molecules} />
          </div>
          <div className="text-xs text-warm-500">{before.molecules} eindir</div>
          <div className="text-xs text-warm-500">{before.volumeML} mL</div>
          <div className="text-lg font-bold text-blue-600 mt-1">
            {formatDecimal(beforeConc, 2)} M
          </div>
        </div>
      </div>

      {/* Arrow */}
      <div className="text-3xl text-warm-400">→</div>

      {/* After state. It stands under a verdict, so it is not green: green
          and red are the verdict's (`docs/game-ux-standard.md`). */}
      <div className="text-center min-w-0 flex-1 sm:flex-initial">
        <div className="text-sm font-semibold text-warm-600 mb-2">Eftir</div>
        <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-2 sm:p-4 sm:min-w-[120px]">
          <div className="mb-2">
            <Dots count={after.molecules} />
          </div>
          <div className="text-xs text-warm-500">{after.molecules} eindir</div>
          <div className="text-xs text-warm-500">{after.volumeML} mL</div>
          <div className="text-lg font-bold text-blue-600 mt-1">
            {formatDecimal(afterConc, 2)} M
          </div>
        </div>
      </div>
    </div>
  );
}
