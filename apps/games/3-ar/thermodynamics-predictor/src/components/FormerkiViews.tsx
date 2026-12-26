/**
 * The drawings of Formerki ΔS: the particles before and after a change, S° of seven substances
 * side by side, and the twelve answers on one scale. Nothing here is pressed or graded, and
 * every number comes from `data/formerki.ts`.
 */

import type { ReactNode } from 'react';

import { Crystal, GasBox, WATER, pool, token } from '@shared/components';
import type { EnthalpyTerm } from '@shared/data/thermo';
import { formatDecimal } from '@shared/utils';

import { changeLabel, COMPARED, GROUP_ORDER, signedValue, valuesOf } from '../data/formerki';
import { gasMoles, type Equation } from '../utils/entropy-sign';

// --- the particles ------------------------------------------------------------------------------

/** Where the moles of gas float, for up to four of them. */
const FLOAT = [
  { x: 24, y: 18 },
  { x: 92, y: 24 },
  { x: 58, y: 38 },
  { x: 30, y: 50 },
];

const SOLID = '#b9ada0';

const FILL: Record<string, string> = {
  'H₂O': '#0369a1',
  'N₂': '#4338ca',
  'H₂': '#57534e',
  'NH₃': '#6d28d9',
  'O₂': '#b91c1c',
  NO: '#9a3412',
  'Na⁺': '#7e22ce',
  'Cl⁻': '#15803d',
};

/** One side of the equation in a flask: a ball for each mole of gas, a block, a pool or ions. */
function Flask({
  side,
  water,
  name,
}: {
  side: readonly EnthalpyTerm[];
  water: boolean;
  name: string;
}) {
  const balls = side
    .filter(({ phase }) => phase === 'g')
    .flatMap(({ formula, coefficient }) => Array.from({ length: coefficient }, () => formula));
  const ions = side.filter(({ phase }) => phase === 'aq');
  const solid = side.some(({ phase }) => phase === 's');
  const liquid = side.some(({ phase }) => phase === 'l') || (water && ions.length > 0);
  return (
    <figure className="min-w-0 flex-1">
      <svg viewBox="0 0 120 66" className="block w-full" aria-hidden="true">
        <GasBox x={1.5} y={1.5} width={117} height={63} />
        {liquid && (
          <path
            d="M2.6 38 H117.4 V56.5 Q117.4 63.4 110.5 63.4 H9.5 Q2.6 63.4 2.6 56.5 Z"
            fill={pool(WATER)}
          />
        )}
        {solid &&
          // From the back and the bottom, so every grain stands in front of the one before it.
          Array.from({ length: 12 }, (_, i) => (
            <Crystal
              key={i}
              x={76 - (i % 4) * 11}
              y={57 - Math.floor(i / 4) * 11}
              size={11}
              color={SOLID}
            />
          ))}
        {balls.map((formula, i) => (
          <g key={i}>
            <circle cx={FLOAT[i].x} cy={FLOAT[i].y} r="12.5" fill={token(FILL[formula])} />
            <text
              x={FLOAT[i].x}
              y={FLOAT[i].y + 3.5}
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              fill="#fff"
            >
              {formula}
            </text>
          </g>
        ))}
        {ions.map(({ formula }, i) => (
          <g key={formula}>
            <circle cx={36 + i * 48} cy={50} r="11.5" fill={token(FILL[formula])} />
            <text
              x={36 + i * 48}
              y={53.5}
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              fill="#fff"
            >
              {formula}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="mt-0.5 text-center text-xs text-warm-600 phone:hidden">
        {name}
      </figcaption>
    </figure>
  );
}

/** Before and after, for the first items: what `(g)` and the numbers before it mean. */
export function ChangePicture({ equation, caption }: { equation: Equation; caption: string }) {
  const water = [...equation.reactants, ...equation.products].some(({ phase }) => phase === 'aq');
  const [before, after] = gasMoles(equation);
  return (
    <div data-formerki-picture>
      <p className="sr-only">
        Mynd af efnunum. Kúlur í gasi: {before} fyrir og {after} eftir.
      </p>
      <div className="mx-auto flex max-w-xs items-center gap-2" aria-hidden="true">
        <Flask side={equation.reactants} water={water} name="Fyrir" />
        <span className="text-xl text-warm-500">→</span>
        <Flask side={equation.products} water={water} name="Eftir" />
      </div>
      {before + after > 0 && <p className="mt-0.5 text-center text-xs text-warm-600">{caption}</p>}
    </div>
  );
}

// --- S° side by side ----------------------------------------------------------------------------

const TALLEST = Math.max(...COMPARED.map(({ value }) => value));

/** S° of three substances that are not gases and four that are. */
export function EntropyBars({ caption }: { caption: ReactNode }) {
  return (
    <table className="w-full text-sm" data-formerki-bars>
      <caption className="pb-1 text-left text-xs text-warm-600">{caption}</caption>
      <tbody>
        {COMPARED.map(({ name, gas, value: entropy }) => (
          <tr key={name}>
            <th
              scope="row"
              className="w-20 whitespace-nowrap py-0.5 pr-2 text-left font-mono font-semibold text-warm-800"
            >
              {name}
            </th>
            <td className="py-0.5">
              <span className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`block h-3.5 rounded-sm ${gas ? 'bg-sky-600' : 'bg-warm-400'}`}
                  style={{ width: `${(entropy / TALLEST) * 78}%` }}
                />
                <span className="font-mono text-warm-900">{formatDecimal(entropy, 1)}</span>
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// --- the twelve answers -------------------------------------------------------------------------

/** The scale runs this far to either side of zero. */
const REACH = 300;
const place = (value: number): string => `${((value + REACH) / (2 * REACH)) * 100}%`;

/** Every item's ΔS° on one scale, a row for each kind of change. */
export function EntropyScale() {
  return (
    <div data-formerki-scale>
      <dl className="space-y-2 text-left text-sm phone:space-y-1.5">
        {GROUP_ORDER.map((change) => {
          const values = valuesOf(change);
          return (
            <div key={change}>
              <dt className="text-warm-800">{changeLabel(change)}</dt>
              <dd>
                <span className="sr-only">{values.map(signedValue).join(', ')}</span>
                <span
                  aria-hidden="true"
                  className="relative mt-0.5 block h-5 rounded-md bg-warm-100"
                >
                  <span className="absolute inset-y-0 left-1/2 w-px bg-warm-500" />
                  {values.map((entropy) => (
                    <span
                      key={entropy}
                      className={`absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white ${
                        entropy < 0 ? 'bg-amber-600' : 'bg-teal-600'
                      }`}
                      style={{ left: place(entropy) }}
                    />
                  ))}
                </span>
              </dd>
            </div>
          );
        })}
      </dl>
      <div className="mt-1 flex justify-between font-mono text-xs text-warm-600" aria-hidden="true">
        <span>−{REACH}</span>
        <span>0</span>
        <span>+{REACH}</span>
      </div>
    </div>
  );
}
