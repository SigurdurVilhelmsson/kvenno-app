/**
 * What a student has done in the section on screen, kept so that a reload, a tab the phone put
 * to sleep, or the browser's Back button does not throw it away.
 *
 * Every state of a section is held by `useKept` under a name of its own. While the page is open
 * the values live in React and nothing is written. As the page is hidden or left they are written
 * once to `sessionStorage`, under the run's id, and the run's id stands in the history entry
 * (`useScreen`). So a reload finds its own run again, and a new visit finds nothing.
 *
 * A run is given back only while the section is being put up again: the first press or key closes
 * it, so a card that comes up later starts as it always did.
 */

const STORE_PREFIX = 'kvenno-run:';

/** Replaced by the build (`createGameViteConfig`): a new version of a game starts its runs afresh. */
declare const __GAME_BUILD__: string | undefined;
const BUILD = typeof __GAME_BUILD__ === 'string' ? __GAME_BUILD__ : 'dev';

type Values = Record<string, unknown>;

/** Every kept state now on screen. Two of one name at once cannot be told apart, so no run is kept. */
const live = new Map<string, Set<() => unknown>>();
/** The run being put up again, and nothing the rest of the time. */
let restoring: Values | null = null;
let closeTimer: ReturnType<typeof setTimeout> | undefined;
/** Result screens on screen: a finished run is not taken up again from the menu. */
let results = 0;

class NotKept extends Error {}

/** JSON for what a game's state holds: sets, maps and undefined too, and never half a value. */
export function encodeKept(value: unknown): unknown {
  if (value === undefined) return { $: 'undefined' };
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : { $: 'number', v: String(value) };
  }
  if (Array.isArray(value)) return value.map(encodeKept);
  if (value instanceof Set) return { $: 'set', v: [...value].map(encodeKept) };
  if (value instanceof Map) {
    return { $: 'map', v: [...value].map(([k, v]) => [encodeKept(k), encodeKept(v)]) };
  }
  if (typeof value === 'object') {
    const plain = Object.getPrototypeOf(value) === Object.prototype;
    // A React element or a class of the game's own would come back as something else.
    if (!plain || '$$typeof' in value || '$' in value) throw new NotKept();
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, encodeKept(v)]));
  }
  throw new NotKept();
}

export function decodeKept(value: unknown): unknown {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(decodeKept);
  if ('$' in value) {
    const { $: kind, v } = value as { $: string; v?: unknown };
    if (kind === 'number') return Number(v);
    if (kind === 'set') return new Set((v as unknown[]).map(decodeKept));
    if (kind === 'map') {
      return new Map((v as [unknown, unknown][]).map(([k, w]) => [decodeKept(k), decodeKept(w)]));
    }
    return undefined;
  }
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, decodeKept(v)]));
}

/** The run on screen, or null where one of its values cannot be kept: all of a run or none of it. */
export function captureRun(): string | null {
  const values: Values = {};
  try {
    for (const [name, readers] of live) {
      if (readers.size > 1) throw new NotKept();
      for (const read of readers) values[name] = encodeKept(read());
    }
  } catch (error) {
    if (error instanceof NotKept) return null;
    throw error;
  }
  return JSON.stringify(values);
}

export const isFinished = () => results > 0;

function closeRestoring() {
  restoring = null;
  clearTimeout(closeTimer);
  for (const type of CLOSES) window.removeEventListener(type, closeRestoring, true);
}
const CLOSES = ['pointerdown', 'keydown', 'click', 'input'] as const;

/** Hand this run's values to the states that are about to be put up. */
export function restoreRun(captured: string): void {
  closeRestoring();
  try {
    restoring = JSON.parse(captured) as Values;
  } catch {
    return;
  }
  for (const type of CLOSES) window.addEventListener(type, closeRestoring, true);
  closeTimer = setTimeout(closeRestoring, 1500);
}

/** Start the section afresh, whatever was being given back. */
export const forgetRestoring = closeRestoring;

export function keptValue<T>(name: string): { value: T } | null {
  return restoring && name in restoring ? { value: decodeKept(restoring[name]) as T } : null;
}

export function registerKept(name: string, read: () => unknown): () => void {
  const readers = live.get(name) ?? new Set();
  readers.add(read);
  live.set(name, readers);
  return () => {
    readers.delete(read);
    if (readers.size === 0) live.delete(name);
  };
}

export function registerResult(): () => void {
  results += 1;
  return () => {
    results -= 1;
  };
}

const storeKey = () => STORE_PREFIX + window.location.pathname;

export function writeRun(run: string): void {
  const captured = captureRun();
  try {
    if (captured === null) sessionStorage.removeItem(storeKey());
    else sessionStorage.setItem(storeKey(), JSON.stringify({ build: BUILD, run, captured }));
  } catch {
    // Storage is full or refused: the run is lost on a reload, as it always was.
  }
}

/**
 * The stored run, taken out of the store: a run that breaks the page it is given back to is then
 * gone at the next reload, and the section opens as new.
 */
export function takeRun(run: string): string | null {
  try {
    const raw = sessionStorage.getItem(storeKey());
    sessionStorage.removeItem(storeKey());
    if (!raw) return null;
    const stored = JSON.parse(raw) as { build?: string; run?: string; captured?: string };
    return stored.build === BUILD && stored.run === run && typeof stored.captured === 'string'
      ? stored.captured
      : null;
  } catch {
    return null;
  }
}
