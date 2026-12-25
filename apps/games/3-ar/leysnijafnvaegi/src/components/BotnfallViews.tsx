import { type ReactNode } from 'react';

import { formatDecimal } from '@shared/utils';

import { LOOK, lookOf, power } from '../data/botnfall';
import {
  EXPONENTS,
  SEARCH_STEPS,
  glassBy,
  glassId,
  searchCloudy,
  searchProduct,
  type Column,
  type SearchStep,
} from '../engine/botnfall';
import { formatScientific } from '../engine/ksp';
import { AGCL } from '../engine/naermynd';

/** What `Hvenær myndast botnfall?` draws. */

/** A sentence from the data, with each number in braces kept on one line. */
export function Num({ text }: { text: string }) {
  return (
    <>
      {text.split(/\{([^}]*)\}/).map((part, index) =>
        index % 2 === 0 ? (
          part
        ) : (
          <span key={index} className="whitespace-nowrap">
            {part}
          </span>
        )
      )}
    </>
  );
}

export type GlassState = 'empty' | 'clear' | 'cloudy';
export const stateOf = (cloudy: boolean): GlassState => (cloudy ? 'cloudy' : 'clear');

/**
 * One glass, at any size. The two kinds differ in shape as well as in colour: a cloudy glass
 * has grains in the liquid and a layer on the bottom, a clear one has neither, so they are
 * told apart in greyscale too. AgCl is white, drawn grey here to be seen on white.
 */
export function GlassMark({ state, className = '' }: { state: GlassState; className?: string }) {
  return (
    <svg viewBox="0 0 24 26" className={className} aria-hidden="true" data-glass={state}>
      {state !== 'empty' && (
        <path
          d="M4 8 H20 V21 Q20 24 17 24 H7 Q4 24 4 21 Z"
          className={state === 'cloudy' ? 'fill-stone-300' : 'fill-sky-100'}
        />
      )}
      {state === 'cloudy' && (
        <>
          <path d="M4 20 H20 V21 Q20 24 17 24 H7 Q4 24 4 21 Z" className="fill-stone-600" />
          {[
            [8, 11],
            [13, 10.5],
            [17, 13],
            [10.5, 15],
            [15, 16.5],
            [7, 17],
          ].map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.1" className="fill-stone-600" />
          ))}
        </>
      )}
      <path
        d="M3.5 3 V21 Q3.5 24.5 7 24.5 H17 Q20.5 24.5 20.5 21 V3"
        fill="none"
        className={state === 'empty' ? 'stroke-warm-300' : 'stroke-warm-500'}
        strokeWidth="1.2"
        strokeDasharray={state === 'empty' ? '2 1.6' : undefined}
      />
    </svg>
  );
}

/** A glass with what is in it written underneath: the opening prediction's pictures. */
export function BigGlass({ state, children }: { state: GlassState; children: ReactNode }) {
  return (
    <div className="text-center">
      <GlassMark state={state} className="mx-auto h-20 w-20 phone:h-14 phone:w-14" />
      <p className="mt-1 text-sm text-warm-700">{children}</p>
    </div>
  );
}

/** What the two kinds look like, beside a picture that names neither in words. */
export function GlassKey() {
  return (
    <p className="flex items-center justify-center gap-4 text-xs text-warm-600">
      {(['cloudy', 'clear'] as const).map((state) => (
        <span key={state} className="flex items-center gap-1">
          <GlassMark state={state} className="h-4 w-4" />
          {LOOK[state]}
        </span>
      ))}
    </p>
  );
}

/** The sixteen glasses. A tap mixes one; a glass already mixed only says again what it did. */
export function GlassGrid({
  mixed,
  last,
  onMix,
}: {
  mixed: ReadonlySet<string>;
  last: string | null;
  onMix: (id: string) => void;
}) {
  const head = 'text-center text-xs leading-tight text-warm-600';
  return (
    <div
      role="group"
      aria-label="Sextán glös"
      className="grid grid-cols-[2.75rem_repeat(4,minmax(0,1fr))] items-center gap-1.5 phone:gap-1"
      data-glass-grid
    >
      <span aria-hidden="true" />
      {EXPONENTS.map((cl) => (
        <span key={cl} className={head} aria-hidden="true">
          [Cl⁻]
          <br />
          <strong className="whitespace-nowrap text-warm-800">{power(cl)} M</strong>
        </span>
      ))}
      {EXPONENTS.map((ag) => [
        <span key={`head${ag}`} className={head} aria-hidden="true">
          [Ag⁺]
          <br />
          <strong className="whitespace-nowrap text-warm-800">{power(ag)} M</strong>
        </span>,
        ...EXPONENTS.map((cl) => {
          const id = glassId(ag, cl);
          const seen = mixed.has(id);
          const look = seen ? lookOf(glassBy(id).cloudy) : null;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onMix(id)}
              aria-label={`[Ag⁺] ${power(ag)} M og [Cl⁻] ${power(cl)} M${look ? `: ${look}` : ''}`}
              data-mixed={seen || undefined}
              className={`flex h-16 flex-col items-center justify-center rounded-lg border-2 transition-colors phone:h-[3.25rem] ${
                last === id
                  ? 'border-sky-500 bg-sky-50'
                  : seen
                    ? 'border-warm-200 bg-white'
                    : 'border-sky-300 bg-sky-50 hover:bg-sky-100'
              }`}
            >
              <GlassMark
                state={seen ? stateOf(glassBy(id).cloudy) : 'empty'}
                className="h-8 w-8 phone:h-7 phone:w-7"
              />
              <span className="text-xs leading-none text-warm-700">{look ?? '?'}</span>
            </button>
          );
        }),
      ])}
    </div>
  );
}

/** The most glasses one column can hold, over every number they are sorted by. */
const TALLEST = 7;

/** The glasses stacked in columns, largest number first; the height never changes. */
export function GlassColumns({ columns, label }: { columns: Column[]; label: string }) {
  return (
    <div>
      <div
        className="grid h-[11.5rem] items-end gap-1 phone:h-[9.25rem]"
        style={{ gridTemplateColumns: `repeat(${TALLEST}, minmax(0, 1fr))` }}
        role="list"
        aria-label={label}
        data-columns
      >
        {columns.map((column) => {
          const cloudy = column.glasses.filter((g) => g.cloudy).length;
          const clear = column.glasses.length - cloudy;
          return (
            <div
              key={column.exponent}
              role="listitem"
              aria-label={`${power(column.exponent)}: ${cloudy} ${cloudy === 1 ? 'skýjað' : 'skýjuð'}, ${clear} ${clear === 1 ? 'tært' : 'tær'}`}
              data-column={column.mixed ? 'mixed' : 'pure'}
              className={`flex flex-col items-center rounded-t-md border-b-2 pt-0.5 ${
                column.mixed ? 'border-amber-500 bg-amber-50' : 'border-warm-400'
              }`}
            >
              {column.glasses.map((glass) => (
                <GlassMark
                  key={glass.id}
                  state={stateOf(glass.cloudy)}
                  className="h-[1.4rem] w-[1.4rem] phone:h-[1.1rem] phone:w-[1.1rem]"
                />
              ))}
              <span
                aria-hidden="true"
                className="mt-0.5 whitespace-nowrap text-xs font-semibold text-warm-700"
              >
                {power(column.exponent)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const RULER = { width: 320, left: 24, right: 296, y: 34 };
const LOW = Math.log10(searchProduct(SEARCH_STEPS[0]));
const HIGH = Math.log10(searchProduct(SEARCH_STEPS[SEARCH_STEPS.length - 1]));
const xOf = (product: number) =>
  RULER.left + ((Math.log10(product) - LOW) / (HIGH - LOW)) * (RULER.right - RULER.left);

/**
 * The product on a scale of powers of ten, with every glass tested on it and the gap still
 * open between the highest clear one and the lowest cloudy one.
 */
export function ProductRuler({
  tested,
  clear,
  cloudy,
  named,
}: {
  tested: readonly SearchStep[];
  clear: SearchStep;
  cloudy: SearchStep;
  named: boolean;
}) {
  const from = xOf(searchProduct(clear));
  const to = xOf(searchProduct(cloudy));
  const ksp = xOf(AGCL.ksp);
  return (
    <svg
      viewBox={`0 0 ${RULER.width} 72`}
      className="block w-full"
      role="img"
      aria-label={`Kvarði fyrir [Ag⁺] · [Cl⁻]. Tært við ${formatScientific(searchProduct(clear))}, skýjað við ${formatScientific(searchProduct(cloudy))}.`}
      data-ruler
    >
      <rect x={from} y={RULER.y - 12} width={to - from} height={24} className="fill-amber-100" />
      <line
        x1={RULER.left}
        x2={RULER.right}
        y1={RULER.y}
        y2={RULER.y}
        className="stroke-warm-400"
        strokeWidth="2"
      />
      {[LOW, (LOW + HIGH) / 2, HIGH].map((exponent) => (
        <g key={exponent}>
          <line
            x1={xOf(10 ** exponent)}
            x2={xOf(10 ** exponent)}
            y1={RULER.y + 8}
            y2={RULER.y + 14}
            className="stroke-warm-400"
            strokeWidth="1.5"
          />
          <text
            x={xOf(10 ** exponent)}
            y={RULER.y + 28}
            textAnchor="middle"
            className="fill-warm-700"
            fontSize="13"
          >
            {power(Math.round(exponent))}
          </text>
        </g>
      ))}
      {tested.map((step) => (
        <circle
          key={step}
          cx={xOf(searchProduct(step))}
          cy={RULER.y}
          r="6"
          className={
            searchCloudy(step) ? 'fill-stone-600 stroke-stone-700' : 'fill-white stroke-sky-600'
          }
          strokeWidth="2"
          data-tested={step}
        />
      ))}
      {named && (
        <g data-ksp-mark>
          <line
            x1={ksp}
            x2={ksp}
            y1={RULER.y - 16}
            y2={RULER.y + 12}
            className="stroke-kvenno-orange-600"
            strokeWidth="2.5"
          />
          <text
            x={ksp}
            y={RULER.y - 20}
            textAnchor="middle"
            className="fill-kvenno-orange-700"
            fontSize="13"
            fontWeight="700"
          >
            Ksp
          </text>
        </g>
      )}
    </svg>
  );
}

/** The step as its button prints it: `1,6`, `20`. */
export const stepLabel = (step: SearchStep): string => formatDecimal(step, step < 10 ? 1 : 0);
