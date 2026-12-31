import { createContext, useContext, type ReactNode } from 'react';

/**
 * The one word for the parts of a game to take first when time is short. Siggi approved the list
 * of them, course by course, and that the menus show it as a mark (2026-12-31).
 *
 * The word stands here and nowhere else, so a ruling on it is a one-line change.
 */
export const CORE_LABEL = 'Aðalatriði';

/** What the mark means, said once above the cards. */
export const CORE_NOTE = 'Byrjaðu á þessum hlutum ef tíminn er naumur.';

const CoreTitles = createContext<readonly string[]>([]);

/** Whether a card with this title is one of the menu's core parts. */
export function useIsCore(title: ReactNode): boolean {
  const titles = useContext(CoreTitles);
  return typeof title === 'string' && titles.includes(title);
}

/** The chip on a core card. Orange outline: neither a result (green, grey) nor `Ítarefni` (grey). */
export function CoreMark() {
  return (
    <span
      data-core-mark
      className="inline-flex items-center rounded-full border border-kvenno-orange-600 bg-white px-2 py-0.5 text-xs font-semibold text-kvenno-orange-700 whitespace-nowrap"
    >
      {CORE_LABEL}
    </span>
  );
}

export interface CorePartsProps {
  /**
   * The titles of the core cards in the course the game was opened from, as the cards say them.
   * Empty where no list has been approved for that course: then nothing is marked or explained.
   */
  titles: readonly string[];
  /** The menu's cards. */
  children: ReactNode;
}

/**
 * Wraps the cards of a menu, marks the core ones and says above them what the mark means.
 * `core-parts.test.tsx` holds each game to the approved list.
 */
export function CoreParts({ titles, children }: CorePartsProps) {
  return (
    <CoreTitles.Provider value={titles}>
      {titles.length > 0 && (
        <p
          data-core-note
          className="mb-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm text-warm-700 phone:mb-3"
        >
          <CoreMark />
          <span>{CORE_NOTE}</span>
        </p>
      )}
      {children}
    </CoreTitles.Provider>
  );
}
