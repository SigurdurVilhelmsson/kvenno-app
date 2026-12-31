import { type PaperSlot, versionsOf } from './task';

/** The games share an origin, so each keeps its versions under its own address. */
const keyOf = () => `kvenno-blad:${window.location.pathname}`;

/** The version each place shows next. A browser that keeps nothing always gets the first. */
export function nextVersions(slots: readonly PaperSlot[]): number[] {
  let saved: unknown;
  try {
    saved = JSON.parse(localStorage.getItem(keyOf()) ?? '[]');
  } catch {
    saved = [];
  }
  return slots.map((slot, i) => {
    const version: unknown = Array.isArray(saved) ? saved[i] : 0;
    return typeof version === 'number' && Number.isInteger(version) && version >= 0
      ? version % versionsOf(slot).length
      : 0;
  });
}

/** The answer to a place's version has been seen, so its next version stands there next time. */
export function markSeen(slots: readonly PaperSlot[], place: number, version: number): void {
  const next = nextVersions(slots);
  next[place] = (version + 1) % versionsOf(slots[place]).length;
  try {
    localStorage.setItem(keyOf(), JSON.stringify(next));
  } catch {
    // Without storage the first version stands again, which is no worse than one version.
  }
}
