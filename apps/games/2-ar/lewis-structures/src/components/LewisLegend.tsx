import { LEWIS_COLORS } from '../utils/lewisLayout';

/** What a line and two dots stand for: on the page part 1 opens on and under a finished drawing. */
export function LewisLegend({ className = 'text-xs' }: { className?: string }) {
  return (
    <div className={`flex flex-wrap gap-x-4 gap-y-1 phone:gap-x-3 ${className}`}>
      <div className="flex items-center gap-1.5">
        <svg width="20" height="8" viewBox="0 0 20 8" aria-hidden="true">
          <line x1="1" y1="4" x2="19" y2="4" stroke={LEWIS_COLORS.bond} strokeWidth="2.5" />
        </svg>
        <span>Tengi (rafeindapar sem atómin deila)</span>
      </div>
      <div className="flex items-center gap-1.5">
        <svg width="14" height="8" viewBox="0 0 14 8" aria-hidden="true">
          <circle cx="4" cy="4" r="2.5" fill={LEWIS_COLORS.pair} />
          <circle cx="10" cy="4" r="2.5" fill={LEWIS_COLORS.pair} />
        </svg>
        <span>Ótengt rafeindapar</span>
      </div>
    </div>
  );
}
