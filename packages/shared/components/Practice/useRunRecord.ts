import { useCallback, useEffect, useRef } from 'react';

import { useKept } from '../../hooks/useKept';
import {
  firstTries,
  leaveRecord,
  mend,
  newRecord,
  placesToRepeat,
  questionOnScreen,
  secondTries,
  takeRepeat,
  type RunRecord,
} from './runRecord';

export interface RunStart {
  /** False when the missed items of the run just finished are practised again. */
  fresh: boolean;
  index: number;
}

export interface RunNote {
  right: boolean;
  /** The page had given the answer before it was right, so it does not count. */
  told?: boolean;
  /** A wrong answer was given before this one, so a right one is not a first try. */
  tried?: boolean;
}

export interface KeptRunRecord {
  record: RunRecord;
  /** Right on the first try or the second: the N of `N af M rétt`. */
  correctCount: number;
  /** The missed items of a finished run are asked again, and nothing counts. */
  repeating: boolean;
  /** The item this run opens on. */
  start: number;
  /** How the item at `place` went. The last note on an item is the one that stands. */
  note: (place: number, how: RunNote) => void;
  /** The item after this one, or null on the last. */
  following: (place: number) => number | null;
  restart: () => RunStart;
}

export interface RunRecordOptions {
  /** Tells two runs on one screen apart, so that both are there after a reload. */
  name?: string;
  /** How many items in a row make one problem (its steps). They are practised again together. */
  group?: number;
  /** False for a run that ends in no result of its own, as Ítarefni items do. */
  counted?: boolean;
  /**
   * The question at a place, as the result lists it when it was missed. Left out, it is the text
   * the item opens with on screen (`questionOnScreen`). It must not give the answer, since the
   * student may practise it again.
   */
  question?: (place: number) => string;
}

/**
 * How each item of a run went, and which items it asks: all of them, or the missed ones of the run
 * just finished once the student has asked for those (`ResultScreen`). `usePracticeRun` is built on
 * it; a section that keeps its own steps and tries uses it directly.
 */
export function useRunRecord(
  total: number,
  { name = 'run', group = 1, counted = true, question: asks }: RunRecordOptions = {}
): KeptRunRecord {
  const [record, setRecord] = useKept<RunRecord>(
    `${name}.record`,
    () => (counted && takeRepeat(total)) || newRecord(total, group)
  );
  /** The places of the missed items, while they are practised again. */
  const [places, setPlaces] = useKept<number[] | null>(`${name}.places`, () =>
    record.repeated ? placesToRepeat(record) : null
  );

  useEffect(() => {
    if (counted) leaveRecord(record);
  }, [counted, record]);

  const asksNow = useRef(asks);
  asksNow.current = asks;

  const note = useCallback(
    (place: number, { right, told = false, tried = false }: RunNote) => {
      const question = asksNow.current?.(place) ?? questionOnScreen();
      setRecord((was) => {
        const good = right && !told;
        if (places !== null) {
          // Practised again: only what was missed can change, and only for the better.
          const before = was.items[place]?.how;
          if (!good || (before !== 'missed' && before !== 'told')) return was;
          return mend(was, place);
        }
        const how = good ? (tried ? 'second' : 'first') : right ? 'told' : 'missed';
        return { ...was, items: { ...was.items, [place]: { how, question } } };
      });
    },
    [places, setRecord]
  );

  const following = useCallback(
    (place: number) => {
      const next = places === null ? place + 1 : places[places.indexOf(place) + 1];
      return next === undefined || next >= total ? null : next;
    },
    [places, total]
  );

  const restart = useCallback(() => {
    const repeat = counted ? takeRepeat(total) : null;
    const from = repeat && placesToRepeat(repeat);
    setRecord(repeat ?? newRecord(total, group));
    setPlaces(from);
    return { fresh: from === null, index: from?.[0] ?? 0 };
  }, [counted, group, setPlaces, setRecord, total]);

  return {
    record,
    correctCount: firstTries(record) + secondTries(record),
    repeating: places !== null,
    start: places?.[0] ?? 0,
    note,
    following,
    restart,
  };
}
