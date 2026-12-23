import { useSyncExternalStore } from 'react';

import { PHONE_LAND_QUERY } from '@shared/utils';

function subscribe(onChange: () => void): () => void {
  if (typeof window.matchMedia !== 'function') return () => {};
  const mql = window.matchMedia(PHONE_LAND_QUERY);
  mql.addEventListener('change', onChange);
  return () => mql.removeEventListener('change', onChange);
}

const matches = () =>
  typeof window.matchMedia === 'function' && window.matchMedia(PHONE_LAND_QUERY).matches;

/**
 * A phone on its side, for the one place where the order in the page differs from a phone
 * standing up: CSS `order` may not move a block that holds a control, since the focus order
 * would no longer follow the screen. False in jsdom.
 */
export function usePhoneLand(): boolean {
  return useSyncExternalStore(subscribe, matches, () => false);
}
