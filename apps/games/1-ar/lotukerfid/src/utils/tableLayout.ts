import { useSyncExternalStore } from 'react';

/**
 * A phone on its side, narrower than Tailwind's `md` (48rem).
 *
 * Below `md` the periodic table keeps 46 px columns and scrolls sideways inside
 * its own box, so half the screen's width is enough for it: the question, the
 * answer and the action row stand on the left and the table on the right, and
 * all of them show on a screen 340 px tall. From `md` up the table's columns
 * share its width, and half a phone's width would make them too narrow to read.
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

const subscribeOnSide = subscribe(PHONE_ON_SIDE_QUERY);

/** `PHONE_ON_SIDE_QUERY` as React state. False in jsdom, so tests see one column. */
export function usePhoneOnSide(): boolean {
  return useSyncExternalStore(
    subscribeOnSide,
    () => matches(PHONE_ON_SIDE_QUERY),
    () => false
  );
}
