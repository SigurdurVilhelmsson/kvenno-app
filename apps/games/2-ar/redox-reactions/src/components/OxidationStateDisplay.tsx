import { useEffect, useMemo } from 'react';

import { ballCss } from '@shared/components';
import { useKept } from '@shared/hooks';

import { ELECTRON_COLOR } from '../data/colors';
import { signed } from '../utils/slips';
import { HalfBox } from './HalfBox';

export interface OxidationChange {
  element: string;
  before: number;
  after: number;
}

interface OxidationStateDisplayProps {
  /** The two elements whose oxidation number changes. */
  changes: OxidationChange[];
  /**
   * Whether to say which element is oxidised and which reduced. Off, the picture shows only the
   * oxidation numbers before and after, which is the route to the answer without the answer, and
   * no electron moves, since the way it moves is the verdict too.
   */
  revealVerdict?: boolean;
}

/** `Hvert atóm tapar 1 rafeind.`: `tapa` and `taka við` both take the dative. */
export function electronsPerAtom({ before, after }: OxidationChange): string {
  const count = Math.abs(after - before);
  return after > before
    ? `Hvert atóm tapar ${count} ${count === 1 ? 'rafeind' : 'rafeindum'}.`
    : `Hvert atóm tekur við ${count} ${count === 1 ? 'rafeind' : 'rafeindum'}.`;
}

const TOKEN =
  'flex h-12 w-12 items-center justify-center rounded-full border-2 border-warm-300 bg-warm-50 ' +
  'text-lg font-bold text-warm-900 phone:h-10 phone:w-10 phone:text-base';

/**
 * The oxidation numbers of a reaction's two elements, before and after it.
 *
 * The numbers carry no colour. They were blue below zero and orange above it until 2026-12-26,
 * beside labels where orange is oxun and blue afoxun, so a +2 that was reduced stood in the
 * colour of oxidation. Now a colour comes in with the labels and means the half alone.
 */
export function OxidationStateDisplay({
  changes,
  revealVerdict = true,
}: OxidationStateDisplayProps) {
  // The electrons cross once, half a second after the labels arrive.
  const [flying, setFlying] = useKept('OxidationStateDisplay.flying', false);

  const oxidised = changes.findIndex((c) => c.after > c.before);
  const reduced = changes.findIndex((c) => c.after < c.before);
  // From the element that is oxidised to the one that is reduced, whichever side each is on.
  const fliesLeft = oxidised > reduced;
  const count = useMemo(
    () => (oxidised < 0 ? 0 : changes[oxidised].after - changes[oxidised].before),
    [changes, oxidised]
  );

  // Keyed on values, not on the `changes` array: a parent that builds that array inline hands
  // over a new one on every render, which replayed the electrons on every hint.
  useEffect(() => {
    if (!revealVerdict) return;
    const start = setTimeout(() => setFlying(true), 500);
    const stop = setTimeout(() => setFlying(false), 2500);
    return () => {
      clearTimeout(start);
      clearTimeout(stop);
      setFlying(false);
    };
  }, [revealVerdict, count, setFlying]);

  return (
    <div
      data-testid="oxidation-numbers"
      className="rounded-xl border border-warm-200 bg-white p-4 phone:p-3"
    >
      <h3 className="mb-3 text-center text-sm font-bold text-warm-800 phone:mb-2">
        Oxunartölur fyrir og eftir hvarfið
      </h3>

      <div className="relative grid grid-cols-2 gap-4 phone:gap-3">
        {changes.map((change) => (
          <div key={change.element} className="flex flex-col items-center">
            <div className="mb-2 text-2xl font-bold text-warm-800 phone:mb-1">{change.element}</div>
            <div className="flex items-center gap-2 phone:gap-1">
              <div
                className={TOKEN}
                aria-label={`Oxunartala ${change.element} fyrir hvarfið: ${signed(change.before)}`}
              >
                {signed(change.before)}
              </div>
              <span className="text-xl text-warm-600" aria-hidden="true">
                →
              </span>
              <div
                className={TOKEN}
                aria-label={`Oxunartala ${change.element} eftir hvarfið: ${signed(change.after)}`}
              >
                {signed(change.after)}
              </div>
            </div>
            {revealVerdict && (
              <HalfBox
                half={change.after > change.before ? 'oxun' : 'afoxun'}
                heading={`${change.element} ${change.after > change.before ? 'oxast' : 'afoxast'}`}
                className="mt-3 w-full text-center phone:mt-2"
              >
                {electronsPerAtom(change)}
              </HalfBox>
            )}
          </div>
        ))}

        {flying && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            {Array.from({ length: count }, (_, i) => (
              <div
                key={i}
                className={`absolute top-1/2 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white ${
                  fliesLeft ? 'animate-electron-left' : 'animate-electron-right'
                }`}
                style={{
                  background: ballCss(ELECTRON_COLOR),
                  ...(fliesLeft ? { right: '25%' } : { left: '25%' }),
                  animationDelay: `${i * 150}ms`,
                }}
              >
                e⁻
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
