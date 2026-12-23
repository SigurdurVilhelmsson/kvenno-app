import { type ReactNode } from 'react';

import { type Glass, type Pairing, mixedLine } from '../data/kanna';

/**
 * What Kanna draws: the beakers of the pouring bench and of the predictions
 * before it, so a glass looks the same in both.
 */

/**
 * A beaker. Three states only — clear, cloudy, and not yet poured.
 *
 * Deliberately not colour-coded per precipitate: the colours are named in
 * words instead, because a student reading this on a phone in a lit classroom
 * should not have to distinguish pale yellow from white.
 */
export function Beaker({
  label,
  tone,
}: {
  label: string;
  tone: 'clear' | 'precipitate' | 'unknown';
}) {
  const fill =
    tone === 'precipitate' ? 'bg-amber-200' : tone === 'clear' ? 'bg-sky-100' : 'bg-warm-100';
  return (
    <div className="text-center">
      <div className="relative mx-auto h-24 w-20 rounded-b-xl border-2 border-warm-400 border-t-0 phone:h-14 phone:w-14">
        <div className={`absolute inset-x-0 bottom-0 h-16 rounded-b-lg phone:h-10 ${fill}`} />
        {tone === 'precipitate' && (
          <div className="absolute inset-x-1 bottom-0 h-4 rounded-b-lg bg-amber-500/70" />
        )}
      </div>
      <p className="mt-2 font-mono text-sm text-warm-700 phone:mt-1">{label}</p>
    </div>
  );
}

const toneOf = (glass: Glass) => (glass.reaction.formsPrecipitate ? 'precipitate' : 'clear');

/** The two solutions and the empty glass they will be poured into. */
export function Unpoured({ glass }: { glass: Glass }) {
  const [a, b] = glass.reaction.reactants;
  return (
    <div className="grid grid-cols-3 items-end gap-2 sm:gap-4" data-kanna-glasses>
      <Beaker label={a.formula} tone="clear" />
      <Beaker label={b.formula} tone="clear" />
      <Beaker label="?" tone="unknown" />
    </div>
  );
}

/**
 * The glass once poured, with what it shows in words. `named` is false while
 * the student has yet to work out what the solid is.
 */
export function Poured({ glass, named = true }: { glass: Glass; named?: boolean }) {
  return (
    <div
      className={`flex items-center gap-3 rounded-lg border-2 p-3 phone:gap-2 phone:p-2 ${
        glass.reaction.formsPrecipitate
          ? 'border-amber-300 bg-amber-50'
          : 'border-sky-200 bg-sky-50'
      }`}
      data-kanna-poured
    >
      <div className="shrink-0">
        <Beaker label="Blandað" tone={toneOf(glass)} />
      </div>
      <p className="min-w-0 font-semibold text-warm-800 phone:text-sm">{mixedLine(glass, named)}</p>
    </div>
  );
}

/** The poured glass beside the sentence that sets up a question about it. */
export function PouredBeside({ glass, children }: { glass: Glass; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 phone:gap-2" data-kanna-glasses>
      <div className="shrink-0">
        <Beaker label="Blandað" tone={toneOf(glass)} />
      </div>
      <p className="min-w-0 text-sm text-warm-700">{children}</p>
    </div>
  );
}

/** What a pairing does in water, from where it was met. */
function inWater(pair: Pairing): string {
  if (pair.fromBottle) return 'tær lausn, var í glasi';
  return pair.soluble ? 'leysist upp í vatni' : 'leysist ekki upp: botnfallið';
}

/**
 * The four ways the ions of a glass can pair up, and what each does in water.
 * The pair that stays solid is marked by more than colour.
 */
export function PairTable({ pairs }: { pairs: Pairing[] }) {
  return (
    <table className="w-full border-collapse text-sm" data-kanna-pairs>
      <caption className="sr-only">Pörin fjögur og hvað hvert þeirra gerir í vatni</caption>
      <thead>
        <tr className="text-left text-xs uppercase tracking-wide text-warm-600">
          <th scope="col" className="py-1 pr-2 font-semibold">
            Par
          </th>
          <th scope="col" className="py-1 pr-2 font-semibold">
            Efni
          </th>
          <th scope="col" className="py-1 font-semibold">
            Í vatni
          </th>
        </tr>
      </thead>
      <tbody>
        {pairs.map((pair) => {
          const solid = !pair.soluble;
          return (
            <tr
              key={pair.id}
              className={`border-t border-warm-200 ${solid ? 'bg-amber-50 font-semibold' : ''}`}
            >
              <th
                scope="row"
                className="whitespace-nowrap py-1.5 pr-2 text-left font-mono font-normal"
              >
                {pair.ions}
              </th>
              <td className="whitespace-nowrap py-1.5 pr-2 font-mono">{pair.salt.formula}</td>
              <td className="py-1.5 text-warm-800">
                {solid && <span aria-hidden="true">▼ </span>}
                {inWater(pair)}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
