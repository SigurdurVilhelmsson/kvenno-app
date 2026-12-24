/**
 * Earlier reviews, kept in this browser and nowhere else.
 *
 * Only a student's answer is kept: it holds passages of the reader's own report. A teacher's
 * answer holds passages of somebody else's, with the reference, and is never written here. A
 * review is listed for the account that made it, since a school computer is shared.
 *
 * The tool that was paused in November 2026 kept its results under another key and in another
 * shape, with points that did not follow the marking sheet. A student's results from it are
 * listed below the new ones, to read only and without the points. A teacher's are left where
 * they are and never listed: they hold other people's file names.
 */
import type { Assessment } from './types';

const PREFIX = 'lab-report-review:';
const OLD_PREFIX = 'grading_session:';

/** The newest reviews an account keeps; an older one goes when a new one is saved. */
export const KEPT = 20;

export interface SavedReview {
  id: string;
  /** The account that made it; empty where there is no sign-in (development). */
  owner: string;
  /** ISO time. */
  savedAt: string;
  assessment: Assessment;
}

/** A result of the old tool, as much of it as is shown. */
export interface OldReview {
  id: string;
  savedAt: string;
  /** The lab's id as it is today, where the old id is known. */
  lab?: string;
  parts: { title: string; lines: string[] }[];
}

/** The ids the labs had in the old tool. */
const OLD_LAB_IDS: Record<string, string> = {
  jafnvaegi: 'jafnvaegi',
  hlutleysing_syru: 'hlutleysing-syru',
  'orka-2ar': 'orka',
};

/** The old tool's chapters, by the ids it gave them. */
const OLD_CHAPTERS: [id: string, title: string][] = [
  ['tilgangur', 'Tilgangur'],
  ['fraedi', 'Fræðikafli'],
  ['taeki', 'Tæki og efni'],
  ['framkvamd', 'Framkvæmd'],
  ['nidurstodur', 'Niðurstöður'],
  ['lokaord', 'Lokaorð'],
  ['undirskrift', 'Undirskrift'],
  ['samhengi', 'Heildarsamhengi'],
];

function storage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    // A browser that refuses storage: the page works, it only remembers nothing.
    return undefined;
  }
}

function keys(store: Storage, prefix: string): string[] {
  const found: string[] = [];
  for (let at = 0; at < store.length; at += 1) {
    const key = store.key(at);
    if (key?.startsWith(prefix)) found.push(key);
  }
  return found;
}

function read(store: Storage, key: string): unknown {
  try {
    return JSON.parse(store.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

function isSaved(value: unknown): value is SavedReview {
  if (typeof value !== 'object' || value === null) return false;
  const review = value as Partial<SavedReview>;
  return (
    typeof review.id === 'string' &&
    typeof review.owner === 'string' &&
    typeof review.savedAt === 'string' &&
    typeof review.assessment === 'object' &&
    review.assessment !== null &&
    Array.isArray(review.assessment.chapters)
  );
}

const newestFirst = (a: { savedAt: string }, b: { savedAt: string }) =>
  b.savedAt.localeCompare(a.savedAt);

/** The reviews this account has saved here, newest first. */
export function savedReviews(owner: string): SavedReview[] {
  const store = storage();
  if (!store) return [];
  return keys(store, PREFIX)
    .map((key) => read(store, key))
    .filter(isSaved)
    .filter((review) => review.owner === owner)
    .sort(newestFirst);
}

/**
 * Keeps a student's answer. Returns the saved review, or nothing where the browser would not
 * take it (storage refused or full), which costs the reader only the list of earlier reviews.
 */
export function saveReview(
  owner: string,
  assessment: Assessment,
  now = new Date()
): SavedReview | undefined {
  const store = storage();
  if (!store) return undefined;
  const id = `${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const review: SavedReview = { id, owner, savedAt: now.toISOString(), assessment };
  try {
    for (const old of savedReviews(owner).slice(KEPT - 1)) store.removeItem(PREFIX + old.id);
    store.setItem(PREFIX + id, JSON.stringify(review));
    return review;
  } catch {
    return undefined;
  }
}

export function deleteReview(id: string): void {
  storage()?.removeItem(PREFIX + id);
}

const texts = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((line): line is string => typeof line === 'string' && line.trim() !== '')
    : typeof value === 'string' && value.trim() !== ''
      ? [value]
      : [];

/** What is shown of one old result: its sentences, chapter by chapter, and none of its points. */
function oldParts(result: Record<string, unknown>): OldReview['parts'] {
  const parts: OldReview['parts'] = [];
  const general = [
    ...texts(result.overallAssessment),
    ...texts(result.styrkir),
    ...texts(result.almennarAthugasemdir),
  ];
  if (general.length > 0) parts.push({ title: 'Almennt', lines: general });

  const sections =
    typeof result.sections === 'object' && result.sections !== null
      ? (result.sections as Record<string, Record<string, unknown> | undefined>)
      : {};
  for (const [id, title] of OLD_CHAPTERS) {
    const section = sections[id];
    if (!section) continue;
    const lines = [
      ...texts(section.strengths),
      ...texts(section.improvements),
      ...texts(section.suggestions),
      ...texts(section.athugasemdir),
    ];
    if (lines.length > 0) parts.push({ title, lines });
  }

  const next = [...texts(result.næstuSkref), ...texts(result.nextSteps)];
  if (next.length > 0) parts.push({ title: 'Næstu skref', lines: next });
  return parts;
}

/** A student's results from the tool as it was before the rewrite, newest first. */
export function oldReviews(): OldReview[] {
  const store = storage();
  if (!store) return [];
  const found: OldReview[] = [];
  for (const key of keys(store, OLD_PREFIX)) {
    const session = read(store, key) as Record<string, unknown> | null;
    if (!session || session.mode !== 'student' || !Array.isArray(session.results)) continue;
    const parts = session.results
      .filter((result): result is Record<string, unknown> => typeof result === 'object' && !!result)
      .flatMap(oldParts);
    if (parts.length === 0) continue;
    found.push({
      id: key.slice(OLD_PREFIX.length),
      savedAt: typeof session.timestamp === 'string' ? session.timestamp : '',
      lab: typeof session.experiment === 'string' ? OLD_LAB_IDS[session.experiment] : undefined,
      parts,
    });
  }
  return found.sort(newestFirst);
}

export function deleteOldReview(id: string): void {
  storage()?.removeItem(OLD_PREFIX + id);
}
