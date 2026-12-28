/**
 * Varmamælingar: q = m·c·ΔT and the calorimeter, from the book's ch. 5 (m68724, m68726). The
 * course meets both before ΔH, so the card stands between Kanna and part 1. A teaching page
 * with a hot metal to drop into water, then seven problems on `HeatPractice`.
 *
 * It shared a card with Tengjaorka, as Varmamælingar og tengjaorka, until 2026-12-28.
 */

import { useState } from 'react';

import { InfoBox } from '@shared/components';
import { printDecimal } from '@shared/utils';

import { KANNA_METALS, VARMAMAELINGAR_PROBLEMS } from '../data/varmamaelingar';
import { SPECIFIC_HEAT, finalTemperature, heat } from '../engine/varmi';
import { HeatPractice } from './HeatPractice';

/** The section's name, on its menu card, its bar and its result. */
export const VARMAMAELINGAR_TITLE = 'Varmamælingar';

interface Props {
  /** Called once, when the result opens. A right second try counts. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

const WATER_G = 200;
const WATER_T = 20;
const METAL_T = 100;

/** Something to try before the problems, never marked: a hot metal dropped into water. */
function HotMetal() {
  const [metal, setMetal] = useState<(typeof KANNA_METALS)[number]['id']>('al');
  const [mass, setMass] = useState(100);
  const c = SPECIFIC_HEAT[metal];
  const tf = finalTemperature([
    { massG: mass, c, t: METAL_T },
    { massG: WATER_G, c: SPECIFIC_HEAT.vatn, t: WATER_T },
  ]);
  const q = heat(WATER_G, SPECIFIC_HEAT.vatn, tf - WATER_T);
  const pos = ((tf - WATER_T) / (METAL_T - WATER_T)) * 100;
  return (
    <section
      aria-labelledby="heitur-malmur"
      className="space-y-3 rounded-xl border border-teal-200 bg-gradient-to-br from-teal-50 to-cyan-50 p-4 phone:p-3"
    >
      <h2 id="heitur-malmur" className="text-lg font-bold text-teal-800">
        Kannaðu: heitur málmur í {WATER_G} g af vatni
      </h2>
      <p className="text-sm text-teal-900">
        Málmurinn er hitaður í sjóðandi vatni, {METAL_T} °C, og settur í vatn við {WATER_T} °C.
      </p>
      <fieldset>
        <legend className="mb-1 text-sm font-semibold text-teal-900">Málmur</legend>
        <div className="flex flex-wrap gap-2">
          {KANNA_METALS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMetal(m.id)}
              aria-pressed={m.id === metal}
              className={`rounded-lg border-2 px-3 py-1.5 text-sm pointer-coarse:min-h-11 ${
                m.id === metal
                  ? 'border-teal-700 bg-teal-700 text-white'
                  : 'border-teal-300 bg-white text-teal-900 hover:bg-teal-100'
              }`}
            >
              {m.name}
            </button>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="massi-malms" className="block text-sm font-semibold text-teal-900">
          Massi málmsins: {mass} g
        </label>
        <input
          id="massi-malms"
          type="range"
          min={20}
          max={400}
          step={10}
          value={mass}
          onChange={(e) => setMass(Number(e.target.value))}
          aria-valuetext={`${mass} g`}
          className="w-full pointer-coarse:h-11"
        />
      </div>
      <div aria-hidden="true">
        <p className="mb-6 text-sm font-semibold text-teal-900">Hitastig vatnsins og málmsins</p>
        <div className="relative h-4 rounded-full bg-gradient-to-r from-sky-200 to-red-300">
          {/* The mark's own name and number ride with it, held inside the strip at its ends. */}
          <span
            className="absolute bottom-6 whitespace-nowrap text-xs font-semibold text-warm-900"
            style={{
              left: `${pos}%`,
              transform: `translateX(-${Math.min(100, Math.max(0, pos))}%)`,
            }}
          >
            í lokin: {printDecimal(tf, 1)} °C
          </span>
          <div
            className="absolute top-[-4px] h-6 w-1.5 -translate-x-1/2 rounded bg-warm-900"
            style={{ left: `${pos}%` }}
          />
        </div>
        <div className="mt-1 flex justify-between text-xs text-warm-600">
          <span>vatnið í upphafi: {WATER_T} °C</span>
          <span>málmurinn í upphafi: {METAL_T} °C</span>
        </div>
      </div>
      <p aria-live="polite" className="text-sm text-warm-900">
        Lokahitastig: <strong>{printDecimal(tf, 1)} °C</strong>. Vatnið tók til sín{' '}
        {printDecimal(q / 1000, 2)} kJ, og málmurinn gaf jafnmikið frá sér. Eðlisvarmi:{' '}
        {printDecimal(c, 3)} J/(g·°C).
      </p>
      <p className="text-sm text-warm-700">
        Berðu saman ál og blý með sama massa: ál hefur næstum sjöfaldan eðlisvarma blýs og hitar
        vatnið miklu meira, þótt báðir málmarnir séu jafnheitir í upphafi.
      </p>
    </section>
  );
}

export function Varmamaelingar(props: Props) {
  return (
    <HeatPractice
      {...props}
      title={VARMAMAELINGAR_TITLE}
      problems={VARMAMAELINGAR_PROBLEMS}
      summary="Varmamælir mælir q með q = m·c·ΔT. Varminn sem lausnin tekur til sín kom frá hvarfinu, og því er q(hvarf) = −q(lausn)."
      teaching={
        <>
          <InfoBox level={2} heading="Varmi og eðlisvarmi">
            <p>
              <strong>Eðlisvarmi</strong> efnis, c, er varminn sem þarf til að hita 1 g af því um 1
              °C. Vatn hefur háan eðlisvarma, {printDecimal(SPECIFIC_HEAT.vatn, 3)} J/(g·°C), en
              flestir málmar undir 1 J/(g·°C). Varminn sem efni tekur til sín eða gefur frá sér er
            </p>
            <p className="my-2 text-center text-base font-semibold text-warm-900">q = m · c · ΔT</p>
            <p>
              Hér er q varminn í júlum (J), m massinn í grömmum og ΔT = T(lok) − T(upphaf). Hitni
              efnið er q jákvætt, kólni það er q neikvætt. Massi sinnum eðlisvarmi, m · c, er{' '}
              <strong>varmarýmd</strong> hlutarins.
            </p>
          </InfoBox>

          <InfoBox level={2} heading="Varmamælir">
            <p>
              Í varmamæli fer enginn varmi út í umhverfið. Lausnin tekur til sín varmann sem hvarfið
              gefur frá sér, og því er
            </p>
            <p className="my-2 text-center text-base font-semibold text-warm-900">
              q(hvarf) = −q(lausn)
            </p>
            <p>
              Hitni lausnin er hvarfið útvermið og q(hvarf) neikvætt. Kólni hún er hvarfið innvermið
              og q(hvarf) jákvætt.
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>
                <strong>Kaffibollavarmamælir</strong> er tveir frauðbollar með loki. Lausnin er
                talin eins og vatn: 1 mL er 1,0 g og eðlisvarminn er{' '}
                {printDecimal(SPECIFIC_HEAT.vatn, 3)} J/(g·°C).
              </li>
              <li>
                <strong>Sprengivarmamælir</strong> er lokað stálhylki í vatni, og efnið er brennt
                inni í hylkinu. Hylkið er kallað sprengja. Það hitnar líka, svo að varminn sem það
                tekur til sín bætist við varmann sem vatnið tekur til sín.
              </li>
            </ul>
          </InfoBox>

          <HotMetal />
        </>
      }
    />
  );
}
