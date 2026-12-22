import type { ReactNode } from 'react';

export interface SectionBarProps {
  /** The section's name: "Stig 1: Einfaldar jöfnur", "Kanna", "Mælibekkurinn". */
  title: ReactNode;
  onBack: () => void;
  /** Where the student is in the section, from 1. Left out on a page with no sequence. */
  position?: { current: number; total: number };
  className?: string;
}

/**
 * The bar every section screen opens with (`docs/game-ux-standard.md`): the way
 * back on the left, the section's name in the middle, the position on the
 * right and a thin progress line under them. The back control always sits here
 * and always says "Til baka", so a student never has to look for it.
 */
export function SectionBar({ title, onBack, position, className = '' }: SectionBarProps) {
  const share = position
    ? Math.max(0, Math.min(1, position.current / Math.max(1, position.total)))
    : null;
  return (
    <div
      className={`bg-white rounded-xl shadow-md p-4 mb-4 phone:px-3 phone:py-2 phone:mb-2 ${className}`}
    >
      <div className="flex justify-between items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          className="shrink-0 whitespace-nowrap text-warm-600 hover:text-warm-800 font-semibold text-sm pointer-coarse:py-3 pointer-coarse:-my-3 pointer-coarse:pr-2"
        >
          ← Til baka
        </button>
        <h1 className="min-w-0 text-center text-pretty text-base leading-tight sm:text-lg sm:leading-7 font-bold text-warm-800">
          {title}
        </h1>
        {/* An empty cell keeps the title centred where there is no position. */}
        <span
          className="shrink-0 whitespace-nowrap text-sm font-semibold text-warm-600 min-w-[4.5rem] text-right phone:min-w-[3rem]"
          {...(position
            ? { 'aria-label': `${position.current} af ${position.total}` }
            : { 'aria-hidden': true })}
        >
          {position ? `${position.current}/${position.total}` : ''}
        </span>
      </div>
      {share !== null && (
        <div
          className="mt-3 h-2 bg-warm-200 rounded-full overflow-hidden phone:mt-2 phone:h-1.5"
          aria-hidden="true"
        >
          <div
            className="h-full bg-kvenno-orange transition-all duration-500"
            style={{ width: `${share * 100}%` }}
          />
        </div>
      )}
    </div>
  );
}
