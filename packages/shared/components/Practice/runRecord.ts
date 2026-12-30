/**
 * How each question of a counted run went, for the result that follows it (`ResultScreen`): how
 * many were right on the first try and on the second, and which ones were not.
 *
 * `usePracticeRun` keeps the record and leaves it here as it changes, since many sections take the
 * run off the page before their result goes up. A run of other questions replaces it.
 */

/**
 * `told`: right, once a hint or the page itself had given the answer, so it does not count.
 * `mended`: missed in the run, and right when the student practised the missed ones again.
 */
export type HowItWent = 'first' | 'second' | 'told' | 'missed' | 'mended';

export interface RunRecord {
  total: number;
  /** By the question's place in the run, from 0: how it went, and the question as it was read. */
  items: Record<number, { how: HowItWent; question: string }>;
  /** Questions that hang together, as the steps of one problem do, are practised again as one. */
  group: number;
  /** The last practice of the missed ones, once there has been one. */
  repeated?: { asked: number; right: number };
}

export const newRecord = (total: number, group = 1): RunRecord => ({ total, group, items: {} });

const tally = (record: RunRecord, how: HowItWent) =>
  Object.values(record.items).filter((item) => item.how === how).length;

export const firstTries = (record: RunRecord) => tally(record, 'first');
export const secondTries = (record: RunRecord) => tally(record, 'second');

/** Places of the questions still to be practised, in the order of the run. */
export const missedPlaces = (record: RunRecord): number[] =>
  Object.keys(record.items)
    .map(Number)
    .filter((place) => ['missed', 'told'].includes(record.items[place].how))
    .sort((a, b) => a - b);

/** The questions a practice of the missed ones asks: a missed step brings its whole problem. */
export function placesToRepeat(record: RunRecord): number[] {
  const groups = new Set(missedPlaces(record).map((place) => Math.floor(place / record.group)));
  return Array.from({ length: record.total }, (_, place) => place).filter((place) =>
    groups.has(Math.floor(place / record.group))
  );
}

/** A missed question that was right when it was practised again. */
export function mend(record: RunRecord, place: number): RunRecord {
  const { asked: of = 0, right = 0 } = record.repeated ?? {};
  return {
    ...record,
    repeated: { asked: of, right: right + 1 },
    items: { ...record.items, [place]: { ...record.items[place], how: 'mended' } },
  };
}

const LONGEST = 110;

/** The words of a drawing, and what is hidden from a screen reader, are no part of a question. */
const NOT_READ = 'svg, canvas, button, input, [aria-hidden="true"]';

/**
 * The question on screen, as the student read it: the start of the item (`data-item-start`),
 * without the labels of its drawings. Where that says too little or too much, the section names
 * its questions itself (`question` in `RunRecordOptions`).
 */
export function questionOnScreen(): string {
  const start = document.querySelector<HTMLElement>('[data-item-start]');
  if (!start) return '';
  const words: string[] = [];
  let block: Element | null = null;
  const walker = document.createTreeWalker(start, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const { parentElement: parent, data = '' } = walker.currentNode as Text;
    if (!parent || parent.closest(NOT_READ)) continue;
    // Text runs on inside a block (`H₂` of three spans) and breaks between two.
    let around: Element | null = parent;
    while (around && around !== start && getComputedStyle(around).display === 'inline')
      around = around.parentElement;
    if (around !== block) words.push(' ');
    block = around;
    words.push(data);
  }
  const text = words.join('').replace(/\s+/g, ' ').trim();
  if (text.length <= LONGEST) return text;
  return `${text.slice(0, LONGEST).replace(/\s+\S*$/, '')} …`;
}

/** One record of several runs that end in one result, in their order. Its items are not repeated. */
export function joinRecords(records: readonly RunRecord[]): RunRecord {
  const joined = newRecord(records.reduce((sum, { total }) => sum + total, 0));
  let from = 0;
  for (const { total, items } of records) {
    for (const [place, item] of Object.entries(items)) joined.items[from + Number(place)] = item;
    from += total;
  }
  return joined;
}

let last: RunRecord | null = null;
let asked: RunRecord | null = null;

export const lastRecord = () => last;
export function leaveRecord(record: RunRecord | null): void {
  last = record;
}

/** The next run to start is of the questions missed in this one. */
export function askRepeat(record: RunRecord): void {
  asked = record;
}
/** Whether the run about to start is of the missed questions: a deck shuffled anew must not be. */
export const repeatIsAsked = () => asked !== null;
/** What was asked for, once: the run that starts takes it. */
export function takeRepeat(total: number): RunRecord | null {
  const record = asked;
  asked = null;
  if (record?.total !== total) return null;
  return { ...record, repeated: { asked: missedPlaces(record).length, right: 0 } };
}
