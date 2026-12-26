import { ConicalFlask, liquid, matte } from '@shared/components';
import type { Amounts } from '@shared/engine/equilibrium';
import { formatDecimal } from '@shared/utils';

import { LAST_WORDS, SEARCH_WORDS, molar, twoFigures } from '../data/kanna';
import {
  FLASKS,
  IODIDE_COMBINATIONS,
  IODIDE_FLASKS,
  OPENING,
  valuesOf,
  type CombinationId,
} from '../engine/kanna';

/** What Kanna draws before the water-gas page. */

/** The strongest colour drawn, for the most NO₂ any flask of the prediction holds. */
const DARKEST = 0.9;
/** NO₂ is a red-brown gas. */
const NO2_BROWN = '#a34a10';
const MOST_NO2 = Math.max(...OPENING.map((flask) => flask.start['NO₂']));

const FLASK = { cx: 35, y: 8, width: 58, height: 62, neck: 21, neckShare: 0.26 };

/** A closed flask of gas, as brown as its NO₂ makes it. N₂O₄ has no colour. */
function GasFlask({ no2 }: { no2: number }) {
  return (
    <svg viewBox="0 0 72 76" className="mx-auto h-20 w-auto phone:h-14" aria-hidden="true">
      <ConicalFlask {...FLASK} />
      {/* The gas fills the whole flask, so it is a tint of the glass and has no surface */}
      <path
        d="M25 12 V24 L7.6 63 Q6 70 12 70 H58 Q64 70 62.4 63 L45 24 V12 Z"
        fill={liquid(NO2_BROWN)}
        fillOpacity={(no2 / MOST_NO2) * DARKEST}
      />
      <path
        d="M30.5 27 L15.5 60"
        stroke="#ffffff"
        strokeWidth="2.6"
        strokeLinecap="round"
        opacity="0.5"
      />
      <rect x="23" y="2" width="24" height="9" rx="2.5" fill={matte('#6b5a4a')} />
    </svg>
  );
}

/** The two flasks of the first prediction, as they were filled or as they end. */
export function OpeningFlasks({ revealed }: { revealed: boolean }) {
  const show = (value: number) => (revealed ? molar(value) : formatDecimal(value, 2));
  return (
    <div className="grid grid-cols-2 gap-2" data-opening-flasks={revealed ? 'end' : 'start'}>
      {OPENING.map((flask) => {
        const held: Amounts = revealed ? flask.end : flask.start;
        return (
          <div
            key={flask.id}
            className="rounded-lg border-2 border-warm-200 bg-warm-50 p-2 text-center text-sm text-warm-800"
          >
            <p className="font-semibold">
              {LAST_WORDS.flask} {flask.id}
            </p>
            <GasFlask no2={held['NO₂']} />
            <p className="mt-1 whitespace-nowrap">[NO₂] = {show(held['NO₂'])} M</p>
            <p className="whitespace-nowrap">[N₂O₄] = {show(held['N₂O₄'])} M</p>
          </div>
        );
      })}
    </div>
  );
}

const CELL = 'whitespace-nowrap px-1 py-1 sm:px-2 phone:py-0.5';

/**
 * The five flasks of the search: what went in, what is there at equilibrium, and what the
 * expression being tried gives, as a number on a bar. Bars of one length are the find.
 */
export function FlaskTable({ tried }: { tried: CombinationId | null }) {
  const values = tried ? valuesOf(tried) : null;
  const most = values ? Math.max(...values) : 1;
  return (
    <table
      className="w-full border-collapse text-center font-mono text-xs text-warm-800 sm:text-sm"
      aria-label={SEARCH_WORDS.table}
    >
      <thead className="font-sans text-warm-600">
        <tr>
          <th scope="colgroup" colSpan={2} className={`${CELL} font-semibold`}>
            {SEARCH_WORDS.start}
          </th>
          <th scope="colgroup" colSpan={2} className={`${CELL} font-semibold`}>
            {SEARCH_WORDS.end}
          </th>
          <th scope="col" rowSpan={2} className={`${CELL} w-[30%] align-bottom font-semibold`}>
            {SEARCH_WORDS.value}
          </th>
        </tr>
        <tr>
          {['NO₂', 'N₂O₄', '[NO₂]', '[N₂O₄]'].map((head) => (
            <th key={head} scope="col" className={`${CELL} font-normal`}>
              {head}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {FLASKS.map((flask, index) => (
          <tr key={flask.id} className="border-t border-warm-200">
            <td className={CELL}>{formatDecimal(flask.start['NO₂'], 2)}</td>
            <td className={CELL}>{formatDecimal(flask.start['N₂O₄'], 2)}</td>
            <td className={CELL}>{molar(flask.end['NO₂'])}</td>
            <td className={CELL}>{molar(flask.end['N₂O₄'])}</td>
            <td className={CELL}>
              <span className="relative block rounded bg-warm-100 px-1.5 text-left font-semibold">
                {values && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 rounded bg-blue-200"
                    style={{ width: `${(values[index] / most) * 100}%` }}
                    data-bar
                  />
                )}
                <span className="relative" data-value>
                  {values ? twoFigures(values[index]) : '?'}
                </span>
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const IODIDE_SPECIES = ['H₂', 'I₂', 'HI'] as const;

/** What the three flasks of the last prediction hold, so the prediction can be worked out. */
export function IodideFlasks() {
  return (
    <table
      className="mt-2 w-full border-collapse text-center font-mono text-xs text-warm-800 sm:text-sm"
      aria-label={SEARCH_WORDS.end}
    >
      <thead className="font-sans text-warm-600">
        <tr>
          <th scope="col" className={`${CELL} font-semibold`}>
            {LAST_WORDS.flask}
          </th>
          {IODIDE_SPECIES.map((species) => (
            <th key={species} scope="col" className={`${CELL} font-semibold`}>
              [{species}]
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {IODIDE_FLASKS.map((flask) => (
          <tr key={flask.id} className="border-t border-warm-200">
            <th scope="row" className={`${CELL} font-semibold`}>
              {flask.id}
            </th>
            {IODIDE_SPECIES.map((species) => (
              <td key={species} className={CELL}>
                {molar(flask.end[species])} M
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** What each of the four fractions gives in the three flasks. */
export function IodideValues() {
  return (
    <table
      className="w-full border-collapse text-center font-mono text-xs text-warm-800 sm:text-sm"
      data-iodide-values
    >
      <thead className="font-sans text-warm-600">
        <tr>
          <th scope="col" className={`${CELL} text-left font-semibold`}>
            {LAST_WORDS.expression}
          </th>
          {IODIDE_FLASKS.map((flask) => (
            <th
              key={flask.id}
              scope="col"
              className={`${CELL} font-semibold phone:whitespace-normal`}
            >
              {LAST_WORDS.flask} {flask.id}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {IODIDE_COMBINATIONS.map((combination) => (
          <tr
            key={combination.id}
            className={`border-t border-warm-200 ${
              combination.id === LAST_WORDS.outcome ? 'bg-blue-100 font-bold' : ''
            }`}
          >
            <th scope="row" className={`${CELL} text-left font-[inherit]`}>
              {combination.label}
            </th>
            {IODIDE_FLASKS.map((flask) => (
              <td key={flask.id} className={CELL}>
                {twoFigures(combination.of(flask.end))}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
