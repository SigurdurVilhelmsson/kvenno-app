import { type ReactNode } from 'react';

import { Beaker as Glass, Sediment, WATER, mix } from '@shared/components';

import { type Glass as PouredGlass, type Pairing, mixedLine } from '../data/kanna';
import { solidColor, solutionColor } from '../data/litir';
import type { Reaction, Salt } from '../engine/precipitation';

/**
 * What Kanna draws: the beakers of the pouring bench and of the predictions
 * before it, so a glass looks the same in both.
 */

interface BeakerProps {
  label: string;
  /** The colour of the solution; colourless when left out. */
  solution?: string;
  /** The colour of the solid on the bottom, when one has formed. */
  solid?: string;
  /** Nothing has been poured into it yet. */
  empty?: boolean;
}

/**
 * A beaker: clear, cloudy over a solid, or not yet poured.
 *
 * The solutions and the solids have their own colours (`data/litir.ts`), and the words beside
 * them say the same, because a student reading this on a phone in a lit classroom should not
 * have to tell pale yellow from white.
 */
export function Beaker({ label, solution, solid, empty = false }: BeakerProps) {
  return (
    <div className="text-center">
      <svg
        viewBox="0 0 84 96"
        className="mx-auto block h-24 w-auto phone:h-16"
        aria-hidden="true"
        data-kanna-beaker={empty ? 'empty' : solid ? 'solid' : 'clear'}
      >
        <Glass
          x={10}
          y={8}
          width={64}
          height={80}
          level={empty ? null : 32}
          color={solid ? mix(solution ?? WATER, solid, 0.45) : solution}
        >
          {solid && <Sediment x={11} foot={87.4} width={62} height={17} color={solid} />}
        </Glass>
      </svg>
      <p className="mt-1 font-mono text-sm text-warm-700 phone:mt-0.5">{label}</p>
    </div>
  );
}

const solidIn = (reaction: Reaction): string | undefined =>
  reaction.precipitates[0] && solidColor(reaction.precipitates[0].formula);

/** One of the two solutions, by the ions it holds. */
export function Bottle({ salt }: { salt: Salt }) {
  return (
    <Beaker
      label={salt.formula}
      solution={solutionColor([salt.cation.formula, salt.anion.formula])}
    />
  );
}

/** The two solutions poured together. The ions that gave a solution its colour go into the solid. */
export function Mixed({ reaction }: { reaction: Reaction }) {
  return <Beaker label="Blandað" solid={solidIn(reaction)} />;
}

/** The two solutions and the empty glass they will be poured into. */
export function Unpoured({ glass }: { glass: PouredGlass }) {
  const [a, b] = glass.reaction.reactants;
  return (
    <div className="grid grid-cols-3 items-end gap-2 sm:gap-4" data-kanna-glasses>
      <Bottle salt={a} />
      <Bottle salt={b} />
      <Beaker label="?" empty />
    </div>
  );
}

/**
 * The glass once poured, with what it shows in words. `named` is false while
 * the student has yet to work out what the solid is.
 */
export function Poured({ glass, named = true }: { glass: PouredGlass; named?: boolean }) {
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
        <Mixed reaction={glass.reaction} />
      </div>
      <p className="min-w-0 font-semibold text-warm-800 phone:text-sm">{mixedLine(glass, named)}</p>
    </div>
  );
}

/** The poured glass beside the sentence that sets up a question about it. */
export function PouredBeside({ glass, children }: { glass: PouredGlass; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 phone:gap-2" data-kanna-glasses>
      <div className="shrink-0">
        <Mixed reaction={glass.reaction} />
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
