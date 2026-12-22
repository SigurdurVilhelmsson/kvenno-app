import { useSyncExternalStore, type Ref } from 'react';

import { PHONE_LAND_QUERY, useIsWide } from '@shared/utils';

import type { ShiftDirection } from '../types';

/**
 * The three answers, left to right as the equation reads: reactants on the
 * left, products on the right. The arrows are part of the answer, not
 * decoration, so they stay on the labels.
 */
export const DIRECTIONS: { id: ShiftDirection; label: string }[] = [
  { id: 'left', label: '← Til vinstri' },
  { id: 'none', label: '⇌ Engin hliðrun' },
  { id: 'right', label: 'Til hægri →' },
];

/**
 * Which way the equilibrium shifts: three radios in one row, the choice in
 * orange and no green or red on an option, since the verdict panel says which
 * was right (`docs/game-ux-standard.md`). Closed after Athuga and cleared by
 * "Reyna aftur". `3-ar/jafnvaegisfasti` and `2-ar/kinetics` build the same
 * list one under another; the shared one replaces all three when it reaches
 * `@shared/components`.
 */
export function DirectionChoice({
  label,
  value,
  onChange,
  disabled = false,
  listRef,
}: {
  /** The question, for a screen reader. */
  label: string;
  value: ShiftDirection | null;
  onChange: (id: ShiftDirection) => void;
  disabled?: boolean;
  listRef?: Ref<HTMLDivElement>;
}) {
  return (
    <div
      ref={listRef}
      role="radiogroup"
      tabIndex={-1}
      aria-label={label}
      className="grid grid-cols-3 gap-2 outline-none sm:gap-3"
    >
      {DIRECTIONS.map((option) => {
        const chosen = value === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={chosen}
            disabled={disabled}
            onClick={() => onChange(option.id)}
            className={`min-h-11 rounded-lg border-2 px-1 py-2 text-center text-pretty transition-colors disabled:cursor-not-allowed sm:px-3 sm:py-3 ${
              chosen
                ? 'border-kvenno-orange bg-orange-50 font-semibold text-warm-900'
                : 'border-warm-300 bg-white text-warm-700 hover:border-warm-500'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

const onItsSide = () =>
  typeof window.matchMedia === 'function' && window.matchMedia(PHONE_LAND_QUERY).matches;

function subscribeSide(onChange: () => void): () => void {
  if (typeof window.matchMedia !== 'function') return () => {};
  const list = window.matchMedia(PHONE_LAND_QUERY);
  list.addEventListener?.('change', onChange);
  return () => list.removeEventListener?.('change', onChange);
}

/**
 * True where the reaction and its pictures stand beside the task rather than
 * above it: a phone on its side and a laptop, the two places the card is a
 * grid of two columns in CSS. For markup that has to change place with it,
 * which CSS cannot do for a block that takes focus. False in jsdom, so tests
 * see one column.
 */
export function useBeside(): boolean {
  const wide = useIsWide();
  const land = useSyncExternalStore(subscribeSide, onItsSide, () => false);
  return land || wide;
}
