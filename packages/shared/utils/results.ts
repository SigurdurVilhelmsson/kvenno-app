/**
 * The results a browser holds, for the page that shows them all (`/efnafraedi/nidurstodur`).
 *
 * Each game keeps its progress under a key and in a shape of its own, so the page cannot read
 * them. Instead every `ResultScreen` notes its result here, in one shape, under the address it is
 * on. Nothing leaves the browser, and no name is kept: who sat at it is not recorded.
 */
const KEY = 'kvenno-nidurstodur';

export interface SavedResult {
  /** Left out where the section cannot end wrong. */
  correct?: number;
  total?: number;
  /** How many of them were right on the first try, where the run told. */
  first?: number;
  /** The day it was last finished, `2027-01-31`. */
  day: string;
}

/** By the game's address, then by the section's name. */
export type SavedResults = Record<string, Record<string, SavedResult>>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isCount = (value: unknown) =>
  value === undefined || (typeof value === 'number' && Number.isInteger(value) && value >= 0);

const isResult = (value: unknown): value is SavedResult =>
  isRecord(value) &&
  typeof value.day === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(value.day) &&
  [value.correct, value.total, value.first].every(isCount);

/** What the browser holds, without anything that is not a result. */
export function savedResults(): SavedResults {
  let saved: unknown;
  try {
    saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
  if (!isRecord(saved)) return {};
  const results: SavedResults = {};
  for (const [address, sections] of Object.entries(saved)) {
    if (!isRecord(sections)) continue;
    const kept = Object.entries(sections).filter((entry): entry is [string, SavedResult] =>
      isResult(entry[1])
    );
    if (kept.length > 0) results[address] = Object.fromEntries(kept);
  }
  return results;
}

/** Whether `now` is at least as good as `before`. Runs over another number of questions replace. */
function asGood(now: Omit<SavedResult, 'day'>, before: SavedResult): boolean {
  if (now.total !== before.total) return true;
  const [a, b] = [now.correct ?? 0, before.correct ?? 0];
  return a !== b ? a > b : (now.first ?? 0) >= (before.first ?? 0);
}

const two = (n: number) => String(n).padStart(2, '0');
/** The day by the clock on the wall, which the UTC of `toISOString` is not everywhere. */
export const dayOf = (date: Date) =>
  `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;

/** Notes a finished section. The best result stands, with the day it was last finished. */
export function saveResult(
  address: string,
  section: string,
  result: Omit<SavedResult, 'day'>,
  today = new Date()
): void {
  const results = savedResults();
  const before = results[address]?.[section];
  const best = before && !asGood(result, before) ? before : result;
  results[address] = { ...results[address], [section]: { ...best, day: dayOf(today) } };
  try {
    localStorage.setItem(KEY, JSON.stringify(results));
  } catch {
    // A browser that keeps nothing has no list; the result on screen is the same.
  }
}

/** Empties the list. The games' own progress is theirs and stays. */
export function clearResults(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was kept.
  }
}
