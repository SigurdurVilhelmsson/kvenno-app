/**
 * Frá grömmum í kJ: ΔH belongs to the equation as written, so a mass goes by way of its moles.
 * It follows part 1, whose rule on multiplying an equation it puts to use. A teaching page with a
 * mass to set, then six problems on `HeatPractice`.
 */

import { InfoBox } from '@shared/components';
import { useKept } from '@shared/hooks';
import { printDecimal } from '@shared/utils';

import { GROMM_PROBLEMS, KANNA_FUELS, heatOfMass, molarMass } from '../data/gromm';
import { fig3 } from '../data/heat-problem';
import { kjLabel } from '../utils/kj-label';
import { HeatPractice, type HeatSectionProps } from './HeatPractice';

/** The section's name, on its menu card, its bar and its result. */
export const GROMM_TITLE = 'Frá grömmum í kJ';

/** Something to try before the problems, never marked: a mass, its moles and its heat. */
function MassToHeat() {
  const [fuelId, setFuelId] = useKept<(typeof KANNA_FUELS)[number]['id']>(
    'MassToHeat.fuel',
    'metan'
  );
  const [mass, setMass] = useKept('MassToHeat.mass', 20);
  const fuel = KANNA_FUELS.find((f) => f.id === fuelId) ?? KANNA_FUELS[0];
  const M = molarMass(fuel.formula);
  const moles = mass / M;
  const boxes = [
    { name: 'Massi', value: `${mass} g`, how: `M = ${printDecimal(M, 2)} g/mól` },
    {
      name: 'Efnismagn',
      value: `${fig3(moles)} mól`,
      how: `${mass} g / ${printDecimal(M, 2)} g/mól`,
    },
    {
      name: 'Varmi',
      value: `${fig3(heatOfMass(fuel, mass), true)} kJ`,
      how: `${fig3(moles)} mól × (${kjLabel(fuel.deltaH)} kJ / ${fuel.coefficient} mól)`,
    },
  ];
  return (
    <section
      aria-labelledby="massi-og-varmi"
      className="space-y-3 rounded-xl border border-teal-200 bg-gradient-to-br from-teal-50 to-cyan-50 p-4 phone:p-3"
    >
      <h2 id="massi-og-varmi" className="text-lg font-bold text-teal-800">
        Kannaðu: hve mikill varmi losnar?
      </h2>
      <fieldset>
        <legend className="mb-1 text-sm font-semibold text-teal-900">Eldsneyti</legend>
        <div className="flex flex-wrap gap-2">
          {KANNA_FUELS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFuelId(f.id)}
              aria-pressed={f.id === fuel.id}
              className={`rounded-lg border-2 px-3 py-1.5 text-sm pointer-coarse:min-h-11 ${
                f.id === fuel.id
                  ? 'border-teal-700 bg-teal-700 text-white'
                  : 'border-teal-300 bg-white text-teal-900 hover:bg-teal-100'
              }`}
            >
              {f.name}
            </button>
          ))}
        </div>
      </fieldset>
      <p className="font-mono text-sm text-warm-900">
        {fuel.equation} <span className="whitespace-nowrap">ΔH = {kjLabel(fuel.deltaH)} kJ</span>
      </p>
      <div>
        <label htmlFor="massi-eldsneytis" className="block text-sm font-semibold text-teal-900">
          Massi: {mass} g af {fuel.formula}
        </label>
        <input
          id="massi-eldsneytis"
          type="range"
          min={2}
          max={100}
          step={2}
          value={mass}
          onChange={(e) => setMass(Number(e.target.value))}
          aria-valuetext={`${mass} g`}
          className="w-full pointer-coarse:h-11"
        />
      </div>
      <ol aria-live="polite" className="grid gap-2 sm:grid-cols-3">
        {boxes.map((b) => (
          <li key={b.name} className="rounded-lg border border-teal-200 bg-white px-3 py-2">
            <span className="block text-xs font-semibold text-teal-800">{b.name}</span>
            <span className="block font-mono text-lg font-bold text-warm-900">{b.value}</span>
            <span className="block font-mono text-xs text-warm-600">{b.how}</span>
          </li>
        ))}
      </ol>
      <p className="text-sm text-warm-700">
        Tvöfaldaðu massann og varminn tvöfaldast líka. Berðu svo saman eldsneytin með sama massa: í
        20 g af vetni eru miklu fleiri mól en í 20 g af metani.
      </p>
    </section>
  );
}

export function FraGrommum(props: HeatSectionProps) {
  return (
    <HeatPractice
      {...props}
      title={GROMM_TITLE}
      problems={GROMM_PROBLEMS}
      summary="ΔH á við mólin sem standa í jöfnunni. Breyttu grömmum fyrst í mól og notaðu svo hlutfallið milli kJ og móla."
      teaching={
        <>
          <InfoBox level={2} heading="ΔH á við jöfnuna eins og hún er skrifuð">
            <p>
              Þegar jafnan <span className="whitespace-nowrap">2H₂(g) + O₂(g) → 2H₂O(l)</span> er
              skrifuð með <span className="whitespace-nowrap">ΔH = −571,7 kJ</span> losna 571,7 kJ
              þegar <strong>2 mól</strong> af H₂ brenna. Stuðullinn gefur því hlutfall milli kJ og
              móla, sem má nota eins og umreiknistuðul:
            </p>
            <p className="my-2 text-center text-base font-semibold text-warm-900">
              −571,7 kJ / 2 mól H₂
            </p>
          </InfoBox>
          <InfoBox level={2} heading="Leiðin frá grömmum">
            <ol className="list-decimal space-y-1 pl-5">
              <li>
                Breyttu grömmum í mól: <strong className="whitespace-nowrap">n = m / M</strong>.
              </li>
              <li>
                Margfaldaðu mólin með hlutfallinu úr jöfnunni:{' '}
                <strong className="whitespace-nowrap">kJ / stuðull efnisins</strong>.
              </li>
              <li>Gáðu að formerkinu: neikvætt þegar varmi losnar.</li>
            </ol>
            <p className="mt-2">Sé spurt um grömm er farin sama leið til baka.</p>
          </InfoBox>
          <MassToHeat />
        </>
      }
    />
  );
}
