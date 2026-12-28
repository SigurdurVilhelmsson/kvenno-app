import { useSyncExternalStore } from 'react';

import { PHONE_LAND_QUERY } from '../../utils/reveal';

/**
 * A phone on its side, narrower than Tailwind's `md` (48rem): where a periodic
 * table that scrolls sideways (Lotukerfið's) has a column of its own.
 *
 * Below `md` that table keeps 46 px columns and scrolls sideways inside
 * its own box, so half the screen's width is enough for it: the question, the
 * answer and the action row stand on the left and the table on the right, and
 * all of them show on a screen 340 px tall. From `md` up the table's columns
 * share its width, and half a phone's width would make them too narrow to read.
 *
 * A table that shrinks to the width it is given (`ElementTable`) has its own
 * column on every phone on its side: `PHONE_LAND_QUERY`.
 */
export const PHONE_ON_SIDE_QUERY =
  '(orientation: landscape) and (max-height: 500px) and (max-width: 767.98px)';

function matches(query: string): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia(query).matches
  );
}

function subscribe(query: string) {
  return (onChange: () => void): (() => void) => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return () => {};
    }
    const list = window.matchMedia(query);
    if (typeof list.addEventListener === 'function') {
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    }
    // Safari before 14 has only the deprecated pair.
    list.addListener?.(onChange);
    return () => list.removeListener?.(onChange);
  };
}

/** The two queries, subscribed to once each so that React sees a stable function. */
const ON_SIDE = {
  scrolls: { subscribe: subscribe(PHONE_ON_SIDE_QUERY), read: () => matches(PHONE_ON_SIDE_QUERY) },
  shrinks: { subscribe: subscribe(PHONE_LAND_QUERY), read: () => matches(PHONE_LAND_QUERY) },
};

/**
 * Whether a phone lies on its side with room for the table beside the question, as React state.
 * False in jsdom, so tests see one column.
 */
export function usePhoneOnSide(table: 'scrolls' | 'shrinks' = 'scrolls'): boolean {
  const { subscribe: listen, read } = ON_SIDE[table];
  return useSyncExternalStore(listen, read, () => false);
}
