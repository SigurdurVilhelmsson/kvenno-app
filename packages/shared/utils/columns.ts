import { useSyncExternalStore } from 'react';

import { PHONE_LAND_QUERY, useIsWide } from './reveal';

const onItsSide = () =>
  typeof window.matchMedia === 'function' && window.matchMedia(PHONE_LAND_QUERY).matches;

function subscribeSide(onChange: () => void): () => void {
  if (typeof window.matchMedia !== 'function') return () => {};
  const list = window.matchMedia(PHONE_LAND_QUERY);
  list.addEventListener?.('change', onChange);
  return () => list.removeEventListener?.('change', onChange);
}

/**
 * Where a problem stands beside the step being worked rather than above it: a
 * phone on its side (`land`), and a laptop too (`beside`). For markup that has
 * to move between the two columns, which CSS cannot do for a block that takes
 * focus. Both are false in jsdom, so tests see one column.
 */
export function useColumns(): { land: boolean; beside: boolean } {
  const wide = useIsWide();
  const land = useSyncExternalStore(subscribeSide, onItsSide, () => false);
  return { land, beside: land || wide };
}
