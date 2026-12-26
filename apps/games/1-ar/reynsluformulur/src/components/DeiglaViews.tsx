import { BalanceView, darker, lighter, metal } from '@shared/components';

import {
  ATOMS_DRAWN,
  BAR,
  LONG,
  MIDDLE,
  SHORT,
  STRIP_G,
  atomText,
  grams,
  perGram,
  percentText,
  readingAfter,
  weighings,
  type Strip,
} from '../data/deigla';

/** The drawings of Kanna's first four pages: a crucible on the balance, strips, and a mass bar. */

// --- The crucible -----------------------------------------------------------------------------

/** In the balance's own coordinates: the pan's top is y = 44. */
const CUP = 'M46 18 l5 21 q1 5 6 5 h16 q5 0 6 -5 l5 -21 z';
/** The magnesium strip, curled up to fit in it. */
const CURL = 'M54 20 q-2 -10 5 -11 q7 -1 6 6 q-1 5 -4 3 q-2 -3 3 -7 q7 -4 10 2 q2 4 0 8';
const RIBBON = '#8d979f';
const PORCELAIN = '#ebe7e1';
const PORCELAIN_EDGE = '#8a8178';
const EDGE = { stroke: PORCELAIN_EDGE, strokeWidth: 1 };

/** The crucible as it stands on the pan: open with the strip in it, or with the lid on. */
function Crucible({ open }: { open: boolean }) {
  return (
    <>
      {open && (
        <path
          d={CURL}
          fill="none"
          stroke={darker(RIBBON, 0.3)}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      )}
      {open && (
        <path
          d={CURL}
          fill="none"
          stroke={lighter(RIBBON, 0.55)}
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      )}
      <path
        d={CUP}
        fill={metal(PORCELAIN)}
        stroke={PORCELAIN_EDGE}
        strokeWidth="1"
        strokeLinejoin="round"
      />
      {open ? (
        <path
          d="M90 43 l16 -22 l3 2 l-15 21 z"
          fill={metal(PORCELAIN, 'across')}
          stroke={PORCELAIN_EDGE}
        />
      ) : (
        <>
          <rect x="61" y="9" width="8" height="6" rx="2" fill={metal(PORCELAIN)} {...EDGE} />
          <path d="M43 18 q0 -4 5 -4 h34 q5 0 5 4 z" fill={metal(PORCELAIN)} {...EDGE} />
        </>
      )}
    </>
  );
}

const CRUCIBLE_SIZE = 'w-40 phone:w-28';

/** Kanna's first picture: the strip in the crucible, and the same crucible once it was heated. */
export function BurningView({ revealed }: { revealed: boolean }) {
  return (
    <div className="mt-3 flex justify-center gap-6 phone:mt-1.5 phone:gap-3">
      <BalanceView
        caption="Fyrir"
        shown={grams(readingAfter(0))}
        load={<Crucible open />}
        size={CRUCIBLE_SIZE}
      />
      <BalanceView
        caption="Eftir"
        shown={revealed ? grams(readingAfter(1)) : '?'}
        load={<Crucible open={false} />}
        size={CRUCIBLE_SIZE}
      />
    </div>
  );
}

/** The crucible with its lid on, and every weighing so far. The lid hides what is left unburnt. */
export function WeighingView({ heatings }: { heatings: number }) {
  return (
    <div className="flex items-center justify-center gap-5 phone:gap-3">
      <div className="shrink-0">
        <BalanceView
          shown={grams(readingAfter(heatings))}
          load={<Crucible open={false} />}
          size={CRUCIBLE_SIZE}
        />
      </div>
      <table className="text-sm text-warm-800" data-weighings>
        <thead className="sr-only">
          <tr>
            <th>Vigtun</th>
            <th>Massi</th>
          </tr>
        </thead>
        <tbody>
          {weighings(heatings).map(({ id, label, mass }) => (
            <tr key={id} className="border-b border-warm-200 last:border-b-0">
              <th scope="row" className="py-1 pr-3 text-left font-normal phone:py-0.5 phone:pr-2">
                {label}
              </th>
              <td className="whitespace-nowrap py-1 text-right font-mono font-semibold phone:py-0.5">
                {mass} g
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// --- The strips -------------------------------------------------------------------------------

/**
 * Two strips and the oxygen they took up; the longer one's is asked for. Afterwards a third strip
 * stands between them, and a column that comes out the same for all three.
 */
export function StripTable({ revealed }: { revealed: boolean }) {
  const rows: Strip[] = revealed ? [SHORT, MIDDLE, LONG] : [SHORT, LONG];
  const cell = 'whitespace-nowrap py-1.5 pl-3 text-right font-mono font-semibold phone:pl-2.5';
  return (
    <table className="mx-auto mt-3 text-sm text-warm-800 phone:mt-1.5" data-strips>
      <thead className="text-xs text-warm-600">
        <tr>
          <th className="pb-1 text-left font-semibold">Bútur</th>
          <th className="pb-1 pl-3 text-right font-semibold phone:pl-2.5">Magnesíum</th>
          <th className="pb-1 pl-3 text-right font-semibold phone:pl-2.5">Súrefni</th>
          {revealed && (
            <th className="pb-1 pl-3 text-right font-semibold phone:pl-2.5">
              Súrefni á hvert <span className="whitespace-nowrap">g af Mg</span>
            </th>
          )}
        </tr>
      </thead>
      <tbody>
        {rows.map((strip) => (
          <tr key={strip.magnesium} className="border-t border-warm-200">
            <td className="py-1.5">
              <span
                aria-hidden="true"
                className="block h-2 rounded-sm"
                style={{
                  width: `${(strip.magnesium / STRIP_G) * 1.75}rem`,
                  background: `linear-gradient(${lighter(RIBBON, 0.55)}, ${RIBBON} 45%, ${darker(RIBBON, 0.45)})`,
                }}
              />
            </td>
            <td className={cell}>{grams(strip.magnesium)} g</td>
            <td className={cell}>
              {strip === LONG && !revealed ? '?' : `${grams(strip.oxygen)} g`}
            </td>
            {revealed && <td className={cell}>{perGram(strip)} g</td>}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// --- The bar ----------------------------------------------------------------------------------

const LOOK = {
  Mg: { fill: 'bg-teal-600', part: 'text-teal-800' },
  O: { fill: 'bg-red-600', part: 'text-red-800' },
} as const;

const WHOLE = BAR.reduce((sum, { atomic }) => sum + atomic, 0);

/**
 * The powder's mass as one bar, 60 % and 40 %. Afterwards the bar is cut where one atom ends and
 * the next begins: the wide pieces and the narrow ones are as many.
 */
export function PowderBar({ cut }: { cut: boolean }) {
  const pieces = cut ? ATOMS_DRAWN : 1;
  const label = BAR.map(({ element, name }) =>
    cut
      ? `${ATOMS_DRAWN} atóm af ${name.toLowerCase()}`
      : `${name.toLowerCase()} ${percentText(element)}`
  ).join(', ');
  return (
    <div role="img" aria-label={`Massi duftsins: ${label}.`} data-powder-bar>
      <div className="mx-auto mt-3 flex max-w-md phone:mt-2">
        {BAR.map(({ element, name, atomic }) => (
          <div key={element} style={{ width: `${(atomic / WHOLE) * 100}%` }}>
            <div className="flex h-10 phone:h-8">
              {Array.from({ length: pieces }, (_, i) => (
                <span
                  key={`${pieces}-${i}`}
                  className={`block flex-1 rounded-sm border border-white ${LOOK[element].fill}`}
                  data-piece={element}
                />
              ))}
            </div>
            <p className={`mt-1 text-center text-sm font-semibold ${LOOK[element].part}`}>
              {name} {percentText(element)}
            </p>
            {cut && (
              <p className="text-center text-xs text-warm-700">
                {ATOMS_DRAWN} atóm,{' '}
                <span className="whitespace-nowrap">{atomText(atomic)} hvert</span>
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
