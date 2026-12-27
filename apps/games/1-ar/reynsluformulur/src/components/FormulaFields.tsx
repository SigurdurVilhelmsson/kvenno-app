import type { Ref } from 'react';

import { isEnterPress } from '@shared/utils';

interface Props {
  /** `Reynsluformúla:` or `Sameindaformúla:`, what the two counts make. */
  label: string;
  c: string;
  h: string;
  /** A verdict is on screen: the counts cannot be changed until `Reyna aftur`. */
  locked: boolean;
  onC: (value: string) => void;
  onH: (value: string) => void;
  /** Enter in either field, as Athuga. */
  onEnter: () => void;
  firstRef?: Ref<HTMLInputElement>;
}

/**
 * A hydrocarbon's formula as two counts, C and H. Whole numbers of atoms, so
 * these are the game's only `type="number"` fields
 * (`decimal-input.test.ts` lists this file for it); every other field here
 * takes a decimal comma.
 */
export function FormulaFields({ label, c, h, locked, onC, onH, onEnter, firstRef }: Props) {
  const field = (name: 'C' | 'H', value: string, onChange: (value: string) => void) => (
    <span className="inline-flex items-center gap-2">
      <span>{name}</span>
      <input
        ref={name === 'C' ? firstRef : undefined}
        type="number"
        min={1}
        inputMode="numeric"
        aria-label={`Fjöldi ${name}`}
        value={value}
        readOnly={locked}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => isEnterPress(e) && onEnter()}
        className="w-16 rounded-lg border-2 border-warm-300 px-2 py-1 text-center"
      />
    </span>
  );
  return (
    <div className="flex flex-wrap items-center gap-2 font-mono text-lg">
      <span className="phone:text-base">{label}</span>
      {field('C', c, onC)}
      {field('H', h, onH)}
    </div>
  );
}
