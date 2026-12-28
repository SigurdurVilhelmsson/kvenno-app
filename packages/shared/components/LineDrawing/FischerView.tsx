import type { ReactNode, Ref } from 'react';

import { fischerMolecule, type Fischer, type FischerGroup } from '../../engine/fischer';

/**
 * A Fischer drawing: the chain stands upright and there is a carbon at every crossing. With
 * `onTap` every carbon is a button, those of the end groups too, and each crossing gets a dot to
 * press. Orange is the student's own mark and teal with a star is the answer, as in `LineView`.
 */
export interface FischerViewProps {
  drawing: Fischer;
  /** What the drawing shows, for a screen reader. */
  label: string;
  marked?: ReadonlySet<number>;
  /** The chirality centres, once they may be shown. */
  starred?: ReadonlySet<number>;
  /** Is given the atom's id in `fischerMolecule(drawing).mol`. */
  onTap?: (id: number) => void;
  rootRef?: Ref<HTMLDivElement>;
}

/** A group on the left is written the other way round, so that its bond meets the right atom. */
const ON_THE_LEFT: Record<FischerGroup, string> = {
  H: 'H',
  OH: 'HO',
  'NH₂': 'H₂N',
  'CH₃': 'H₃C',
  'CH₂OH': 'HOCH₂',
  CHO: 'OHC',
  COOH: 'HOOC',
};

const STEP = 44;
const ARM = 26;
const HALF = 76;
const EDGE = 18;

/** The drawing in words: its ends, and what stands on each side from the top down. */
export function fischerInWords({ top, bottom, crossings }: Fischer): string {
  const rows = crossings
    .map(({ left, right }, index) =>
      crossings.length === 1
        ? `Til vinstri ${left} og til hægri ${right}.`
        : `Kross ${index + 1}: ${left} til vinstri og ${right} til hægri.`
    )
    .join(' ');
  return `Efst ${top}. ${rows} Neðst ${bottom}.`;
}

export function FischerView({ drawing, label, marked, starred, onTap, rootRef }: FischerViewProps) {
  const { crossings, top, bottom } = fischerMolecule(drawing);
  const height = EDGE * 2 + STEP * (crossings.length + 1);
  const rowAt = (index: number) => EDGE + STEP * (index + 1);
  const letters = 'absolute whitespace-nowrap text-sm font-bold leading-none text-warm-900';

  const mark = (id: number) =>
    starred?.has(id)
      ? 'border-teal-700 bg-teal-700 text-white'
      : marked?.has(id)
        ? 'border-kvenno-orange bg-orange-50 text-warm-900'
        : null;

  /** A press on a carbon, or only its look where nothing can be pressed. */
  const carbon = (id: number, words: string, face: ReactNode, place: { top: number }) => {
    const box = { left: HALF, top: place.top, transform: 'translate(-50%, -50%)' };
    return onTap ? (
      <button
        key={id}
        type="button"
        data-atom={id}
        aria-pressed={marked?.has(id) ?? false}
        aria-label={words}
        onClick={() => onTap(id)}
        className="absolute flex h-11 min-w-11 items-center justify-center rounded-full"
        style={box}
      >
        {face}
      </button>
    ) : (
      <span
        key={id}
        aria-hidden="true"
        data-atom={id}
        className="absolute flex items-center justify-center"
        style={box}
      >
        {face}
      </span>
    );
  };

  /** The group at an end of the chain, and the carbon in it where it has one. */
  const end = (group: FischerGroup, id: number | null, y: number, words: string) => {
    const look = id === null ? null : mark(id);
    const face = (
      <span
        className={`whitespace-nowrap rounded-full px-1.5 py-1 text-sm font-bold leading-none ${
          look ? `border-2 ${look}` : 'text-warm-900'
        }`}
      >
        {group}
      </span>
    );
    if (id !== null) return carbon(id, words, face, { top: y });
    return (
      <span
        aria-hidden="true"
        className="absolute"
        style={{ left: HALF, top: y, transform: 'translate(-50%, -50%)' }}
      >
        {face}
      </span>
    );
  };

  return (
    <div
      ref={rootRef}
      {...(onTap ? { role: 'group' } : { role: 'img' })}
      aria-label={label}
      data-fischer
      className="relative mx-auto outline-none"
      style={{ width: HALF * 2, height }}
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        width={HALF * 2}
        height={height}
      >
        <line
          x1={HALF}
          y1={EDGE + 11}
          x2={HALF}
          y2={height - EDGE - 11}
          className="stroke-warm-600"
          strokeWidth={2.5}
        />
        {crossings.map((id, index) => (
          <line
            key={id}
            x1={HALF - ARM}
            y1={rowAt(index)}
            x2={HALF + ARM}
            y2={rowAt(index)}
            className="stroke-warm-600"
            strokeWidth={2.5}
          />
        ))}
      </svg>
      {drawing.crossings.map(({ left, right }, index) => (
        <div key={index} aria-hidden="true">
          <span
            className={letters}
            style={{
              right: HALF + ARM + 4,
              top: rowAt(index) - 7,
            }}
          >
            {ON_THE_LEFT[left]}
          </span>
          <span className={letters} style={{ left: HALF + ARM + 4, top: rowAt(index) - 7 }}>
            {right}
          </span>
        </div>
      ))}
      {end(drawing.top, top, EDGE, `Kolefnið efst, í ${drawing.top}`)}
      {crossings.map((id, index) => {
        const look = mark(id);
        const { left, right } = drawing.crossings[index];
        if (!onTap && !look) return null;
        return carbon(
          id,
          `Kolefni í krossi ${index + 1}. ${left} til vinstri og ${right} til hægri.`,
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-full border-2 text-sm font-bold leading-none ${
              look ?? 'border-warm-400 bg-white text-warm-700'
            }`}
          >
            {starred?.has(id) ? '*' : ''}
          </span>,
          { top: rowAt(index) }
        );
      })}
      {end(
        drawing.bottom,
        bottom,
        rowAt(crossings.length - 1) + STEP,
        `Kolefnið neðst, í ${drawing.bottom}`
      )}
    </div>
  );
}
