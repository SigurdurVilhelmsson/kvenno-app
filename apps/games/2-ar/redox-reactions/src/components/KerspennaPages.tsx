/**
 * Kerspenna's three teaching pages: the galvanic cell and its words, the potentials and what
 * they say about the direction of a reaction, and half-reactions in acid. Until 2026-12-26 the
 * page opened on the table of potentials with no picture of a cell, while the cell and a second
 * way to balance half-reactions stood under part 2's questions, which use neither.
 *
 * No worked example here is an item of the practice (`kerspenna.test.ts`).
 */

import { InfoBox } from '@shared/components';
import { standardPotential, type Couple } from '@shared/data/electrode-potentials';
import { useKept } from '@shared/hooks';

import { ACID_EXAMPLE, EXAMPLE_COUPLES, KANNA_COUPLES, coupleLabel } from '../data/kerspenna';
import {
  cellHalves,
  deltaG,
  ecell,
  electronsTransferred,
  spontaneousCell,
} from '../engine/kerspenna';
import { volts } from '../utils/volts';
import { ElectrochemicalCell } from './ElectrochemicalCell';
import { HalfBox } from './HalfBox';

const HEADING = 'text-xl font-bold text-warm-800';
const EQUATION = 'text-center font-mono font-bold text-warm-800';

function GalvanicCellPage() {
  return (
    <>
      <h2 className={HEADING}>Hvað er galvaníker?</h2>
      <p className="text-warm-700">
        Í galvaníkeri er redox-hvarfi skipt á tvö hálfker, svo að rafeindirnar þurfa að fara eftir
        vír. Þannig breytist efnaorka í raforku. Í hvoru hálfkeri stendur raftroð úr málmi í lausn
        með jónum málmsins. Raftroðið þar sem oxun verður heitir <strong>anóða</strong> og raftroðið
        þar sem afoxun verður heitir <strong>katóða</strong>. Um saltbrúna fara neikvæðar jónir að
        anóðunni og jákvæðar að katóðunni, svo að lausnirnar haldast óhlaðnar.
      </p>
      <p className="text-warm-700">
        Skiptu um málma og sjáðu hvernig spennan breytist. Ýttu á Spila til að sjá hvarfið.
      </p>
      <ElectrochemicalCell />
    </>
  );
}

function Kanna() {
  const [a, setA] = useKept<Couple>('Kanna.a', EXAMPLE_COUPLES[0]);
  const [b, setB] = useKept<Couple>('Kanna.b', EXAMPLE_COUPLES[1]);
  const cell = spontaneousCell(a, b);
  const select = (id: string, label: string, value: Couple, set: (c: Couple) => void) => (
    <div className="min-w-0 flex-1">
      <label htmlFor={id} className="block text-sm font-semibold text-warm-700">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(ev) => set(ev.target.value as Couple)}
        className="w-full rounded-lg border-2 border-warm-300 bg-white px-2 py-2 pointer-coarse:min-h-11"
      >
        {KANNA_COUPLES.map((c) => (
          <option key={c} value={c}>
            {coupleLabel(c)} ({volts(standardPotential(c))} V)
          </option>
        ))}
      </select>
    </div>
  );
  return (
    <section
      aria-labelledby="ker-kanna"
      className="space-y-3 rounded-xl border border-warm-200 p-4 phone:p-3"
    >
      <h2 id="ker-kanna" className="text-lg font-bold text-warm-800">
        Kannaðu: settu saman galvaníker
      </h2>
      <p className="text-sm text-warm-700">
        Veldu tvö hálfker. Í svigunum stendur E° hvors um sig.
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        {select('ker-a', 'Hálfker 1', a, setA)}
        {select('ker-b', 'Hálfker 2', b, setB)}
      </div>
      <div aria-live="polite" className="space-y-2 text-sm text-warm-800">
        {a === b ? (
          <p>Sama hálfker er báðum megin, svo engin spenna er á milli þeirra.</p>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-2 min-[600px]:grid-cols-2">
              {/* Each under its own menu, with the electrons matched, so n can be read off. */}
              {[a, b].map((couple) =>
                couple === cell.anode ? (
                  <HalfBox
                    key={couple}
                    half="oxun"
                    heading={`${coupleLabel(couple)} er anóðan, með lægra E°`}
                    equation={cellHalves(cell).anode}
                  />
                ) : (
                  <HalfBox
                    key={couple}
                    half="afoxun"
                    heading={`${coupleLabel(couple)} er katóðan, með hærra E°`}
                    equation={cellHalves(cell).cathode}
                  />
                )
              )}
            </div>
            <p>
              E°cell = {volts(standardPotential(cell.cathode))} − (
              {volts(standardPotential(cell.anode))}) = <strong>{volts(ecell(cell), 2)} V</strong>
            </p>
            <p>
              n = {electronsTransferred(cell)}, svo ΔG° ={' '}
              <strong>{volts(deltaG(cell), 0)} kJ</strong>
            </p>
          </>
        )}
      </div>
      <p className="text-sm text-warm-700">
        Því meiri munur sem er á E° hálfkeranna, því hærri er spennan. Katóðan er alltaf hálfkerið
        með hærra E°, í hvorri röð sem þú velur þau.
      </p>
    </section>
  );
}

function PotentialPage() {
  const example = spontaneousCell(...EXAMPLE_COUPLES);
  return (
    <>
      <h2 className={HEADING}>Staðalkerspenna</h2>
      <p className="text-warm-700">
        Hvert hálfker hefur <strong>staðalafoxunarspennu</strong>, E°. Merkið ° þýðir að hún á við
        staðalaðstæður: styrkur lausna er 1 M, þrýstingur 1 bar og hitinn 25 °C. Hún stendur í töflu
        í viðauka kennslubókarinnar, í voltum (V), og þar er hvert hálfhvarf skrifað sem afoxun. Í
        galvaníkeri er hálfkerið með hærra E° katóðan og hitt er anóðan. Staðalkerspennan, E°cell,
        er munurinn:
      </p>
      <p className={EQUATION}>E°cell = E°katóða − E°anóða</p>
      <InfoBox heading={`Dæmi: ${EXAMPLE_COUPLES.map(coupleLabel).join(' og ')}`}>
        E°cell = {volts(standardPotential(example.cathode))} − (
        {volts(standardPotential(example.anode))}) = {volts(ecell(example), 2)} V
      </InfoBox>
      <InfoBox kind="watch">
        Hálfhvarfið við anóðuna gengur öfugt við það sem stendur í töflunni. Formerki E° er samt
        ekki snúið við, því frádrátturinn sér um það. E° breytist ekki heldur þótt hálfhvarf sé
        margfaldað með tölu.
      </InfoBox>

      <h2 className={HEADING}>Er hvarfið sjálfgengt?</h2>
      <p className="text-warm-700">
        Sjálfgengt hvarf gerist af sjálfu sér, eins og hvarfið í galvaníkeri. E°cell þess er jákvæð.
        Sé sama hvarf skrifað í hina áttina skiptast anóðan og katóðan á, svo E°cell verður neikvæð:
        í þá átt er hvarfið ekki sjálfgengt.
      </p>
      <p className="text-warm-700">
        Af E°cell má reikna breytingu á frjálsri orku, ΔG°. Hún segir hve mikilli vinnu hvarfið
        getur skilað í mesta lagi, hér sem raforku, og er neikvæð þegar hvarfið er sjálfgengt:
      </p>
      <p className={EQUATION}>ΔG° = −n · F · E°cell</p>
      <ul className="list-disc space-y-1 pl-5 text-sm text-warm-700">
        <li>n er fjöldi rafeinda sem flytjast í stilltu jöfnunni, í mólum.</li>
        <li>
          F er Faraday-fastinn, 96 485 C/mól: hleðsla eins móls af rafeindum, mæld í kúlombum (C).
        </li>
        <li>Volt sinnum kúlomb er júl. Svarið fæst því í J og er deilt með 1000 til að fá kJ.</li>
      </ul>

      <Kanna />
      <p className="text-xs text-warm-600">
        Heimild: Efnafræði 2e, kafli 17, og viðauki um staðalafoxunarspennu.
      </p>
    </>
  );
}

function AcidPage() {
  return (
    <>
      <h2 className={HEADING}>Hálfhvörf í súrri lausn</h2>
      <p className="text-warm-700">
        Mörg hálfhvörf í töflunni yfir E° verða í súrri lausn. Þar eru bæði H₂O og H⁺ og þau má nota
        til að stilla O og H í hálfhvarfinu. Skrefin eru fjögur. Dæmið er {ACID_EXAMPLE.from}, sem
        afoxast í {ACID_EXAMPLE.to}.
      </p>
      <ol className="space-y-3">
        {ACID_EXAMPLE.steps.map(({ rule, why, equation }, i) => (
          <li key={rule}>
            <InfoBox heading={`${i + 1}. ${rule}`}>
              <p>{why}</p>
              <p className="mt-1 font-mono text-base text-warm-900">{equation}</p>
            </InfoBox>
          </li>
        ))}
      </ol>
      <p className="text-xs text-warm-600">Heimild: Efnafræði 2e, kafli 17.</p>
    </>
  );
}

/** The pages in the order they are taught. */
export const KERSPENNA_PAGES = [GalvanicCellPage, PotentialPage, AcidPage] as const;
export type KerspennaPage = 0 | 1 | 2;
