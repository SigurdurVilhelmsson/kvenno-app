/**
 * Kanna — where Ka comes from.
 *
 * No right or wrong, per the April restructure. The student picks an acid,
 * measures a solution at whatever concentration they like, and the table fills
 * in: pH moves every time, Ka does not. That is the whole phase. Ka arrives as
 * something recovered from an observation rather than a number handed over in a
 * table, which is what `kaFromMeasuredPH` exists for.
 *
 * Three stages under one bar (`docs/game-ux-standard.md`):
 *
 *  1. measure at least three solutions, with the Ka column showing `?`, since
 *     it is the answer to the question that follows;
 *  2. the shared prediction step: what will that column show? Never counted;
 *  3. the table again with Ka in it, how large a share came apart in each solution,
 *     free to measure more and to change the acid, and `Áfram` to part 1.
 *
 * Every number in a row follows from the ones before it on a calculator: [H⁺] from the pH as
 * printed, and Ka from C and that [H⁺]. That is why the meter reads three decimals
 * (`kanna-table.test.ts`).
 */

import { useLayoutEffect, useMemo, useRef, type Ref } from 'react';

import { InfoBox, PhoneDisclosure, PredictionStep, SectionBar, Unbroken } from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  formatDecimal,
  focusTarget,
  formatScientific,
  isPhone,
  revealSpan,
  usableArea,
  useArmedAfter,
  useItemTop,
} from '@shared/utils';

import { EXPLORABLE_ACIDS, exploreSeries } from '../data/problems';
import { type Measurement, measureSolution, niceScale } from '../engine/measure';
import { formatPercent } from './KlofnunBar';

const fmt = formatDecimal;

/** How many solutions show the pattern. */
const NEEDED = 3;

/** Part 1 works ediksýra through and looks back at what was measured here, so it opens on it. */
const FIRST_ACID = EXPLORABLE_ACIDS.find((a) => a.id === 'ediksyra') ?? EXPLORABLE_ACIDS[0];

/** The number of solutions as a sentence opens on it: `Þrjár lausnir`. */
const COUNT_WORDS = ['', '', '', 'Þrjár', 'Fjórar', 'Fimm', 'Sex', 'Sjö'];

type Stage = 'maela' | 'spa' | 'sed';

const KA_HEADING = (
  <>
    Ka = x² / <span className="whitespace-nowrap">(C − x)</span>
  </>
);

/** The measured solutions. `ka` is `hidden` until the student has predicted what it does. */
function MeasuredTable({
  rows,
  ka,
  tableRef,
}: {
  rows: Measurement[];
  ka: 'hidden' | 'shown';
  tableRef?: Ref<HTMLTableElement>;
}) {
  return (
    // On the narrowest phones the four columns fit only at 12 px, and the
    // column that would otherwise scroll out of sight is Ka's.
    <table ref={tableRef} tabIndex={-1} className="w-full text-sm outline-none max-[374px]:text-xs">
      <caption className="sr-only">
        Mældar lausnir: styrkur, pH, styrkur vetnisjóna og reiknaður sýrufasti
      </caption>
      <thead>
        <tr className="border-b border-warm-200 text-left text-warm-600">
          <th scope="col" className="py-2 pr-1.5 sm:pr-3">
            C (M)
          </th>
          <th scope="col" className="py-2 pr-1.5 sm:pr-3">
            Mælt pH
          </th>
          <th scope="col" className="py-2 pr-1.5 sm:pr-3">
            <Unbroken text="{x = [H⁺]} (M)" />
          </th>
          <th scope="col" className="py-2">
            {KA_HEADING}
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.c} className="border-b border-warm-100">
            <td className="py-2 pr-1.5 sm:pr-3">{fmt(r.c, 3)}</td>
            <td className="py-2 pr-1.5 font-semibold text-kvenno-orange-700 sm:pr-3">
              {fmt(r.pH, 3)}
            </td>
            {/* A number in scientific notation is one token: it must not
                break at the spaces around × on a phone. */}
            <td className="whitespace-nowrap py-2 pr-1.5 text-warm-600 sm:pr-3">
              {formatScientific(r.x, 3)}
            </td>
            <td className="whitespace-nowrap py-2 font-semibold text-indigo-700">
              {ka === 'hidden' ? (
                <>
                  <span aria-hidden="true" className="text-warm-500">
                    ?
                  </span>
                  <span className="sr-only">falið þar til þú hefur spáð</span>
                </>
              ) : (
                formatScientific(r.ka, 2)
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * How large a share of the acid came apart in each solution measured: a bar for each, on a scale
 * that ends just past the acid's own largest share, since what is compared is one solution with
 * the next. The 5 % rule's limit is not on it: the rule is taught two pages on.
 */
function SharePerSolution({ rows, scale }: { rows: Measurement[]; scale: number }) {
  return (
    <div>
      <ul className="space-y-1.5 text-xs sm:text-sm">
        {rows.map((r) => (
          <li key={r.c} className="grid grid-cols-[3.75rem_1fr_4.25rem] items-center gap-2">
            <span className="whitespace-nowrap text-warm-700">{fmt(r.c, 3)} M</span>
            <span aria-hidden="true" className="block h-4 rounded bg-warm-100">
              <span
                data-share={r.pct}
                className="block h-4 min-w-[3px] rounded bg-indigo-600"
                style={{ width: `${(r.pct / scale) * 100}%` }}
              />
            </span>
            <span className="whitespace-nowrap font-semibold text-indigo-700">
              {formatPercent(r.pct)} %
            </span>
          </li>
        ))}
      </ul>
      <div
        aria-hidden="true"
        className="mt-1 grid grid-cols-[3.75rem_1fr_4.25rem] gap-2 text-xs text-warm-600"
      >
        <span className="col-start-2 flex justify-between">
          <span className="whitespace-nowrap">0 %</span>
          <span className="whitespace-nowrap">{String(scale).replace('.', ',')} %</span>
        </span>
      </div>
    </div>
  );
}

interface ExploreScreenProps {
  onComplete: () => void;
  onBack: () => void;
}

export function ExploreScreen({ onComplete, onBack }: ExploreScreenProps) {
  const [acid, setAcid] = useKept('ExploreScreen.acid', FIRST_ACID);
  const [measured, setMeasured] = useKept<number[]>('ExploreScreen.measured', []);
  const [stage, setStage] = useKept<Stage>('ExploreScreen.stage', 'maela');

  const series = useMemo(() => exploreSeries(acid), [acid]);
  const rows = measured.map((c) => measureSolution(acid, c)).sort((a, b) => b.c - a.c);
  // One scale for the acid, whatever has been measured of it: a new row moves no other bar.
  const scale = niceScale(
    Math.max(...series.map(({ concentration }) => measureSolution(acid, concentration).pct))
  );

  const measure = (c: number) => setMeasured((prev) => (prev.includes(c) ? prev : [...prev, c]));

  // Another acid starts its own table. The prediction is not asked twice: once
  // made, the Ka column stays in view for every acid measured after it.
  const switchAcid = (id: string) => {
    const next = EXPLORABLE_ACIDS.find((a) => a.id === id);
    if (!next) return;
    setAcid(next);
    setMeasured([]);
  };

  const enough = rows.length >= NEEDED;
  const seen = stage === 'sed';

  const concRef = useRef<HTMLDivElement>(null);
  const rowsRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const payoffRef = useRef<HTMLDivElement>(null);
  const footRef = useRef<HTMLDivElement>(null);

  // A new stage starts at its top at any width: the button that opened it stood
  // at the foot of the one before. Focus moves to the prediction's question;
  // the stage after it is placed below.
  const stageRef = useItemTop<HTMLDivElement>(stage, { anyWidth: true });
  const shownStage = useRef(stage);
  useLayoutEffect(() => {
    if (shownStage.current === stage) return;
    shownStage.current = stage;
    if (stage !== 'sed') return;
    // Back from the prediction: the table with Ka in it and what it means,
    // through "Áfram" where that fits.
    revealSpan(footRef.current, [rowsRef.current, payoffRef.current], { anyWidth: true });
    focusTarget(payoffRef.current);
  }, [stage]);

  // Each measurement: the button just pressed turns disabled, so focus would
  // fall to <body>. It moves to the table, where the new row is.
  //
  // On a phone the table opens under the concentration buttons, below the
  // bottom edge, so the first measurement looked as if nothing had happened.
  // The buttons stay anchored on screen with the table and the bar under them,
  // so the next tap shows its row without a scroll, and once there are enough
  // rows "Áfram" comes in with as much of the table as fits.
  //
  // A wider window keeps what the game's own helper did there: only a first
  // row that opened within 48 px of the bottom edge moves the page. The row
  // that makes the pattern is the exception, since "Áfram" opens under the
  // table with it and must be seen.
  const shownRows = useRef(rows.length);
  useLayoutEffect(() => {
    if (shownRows.current === rows.length) return;
    shownRows.current = rows.length;
    if (rows.length === 0) return;
    if (isPhone()) {
      revealSpan(footRef.current ?? rowsRef.current, [concRef.current, tableRef.current]);
    } else if (rows.length === NEEDED) {
      revealSpan(footRef.current, [concRef.current, tableRef.current], { anyWidth: true });
    } else {
      const first = tableRef.current?.querySelector('tbody tr');
      if (first && first.getBoundingClientRect().top + 48 > usableArea().bottom) {
        revealSpan(tableRef.current, [], { anyWidth: true, gap: 16 });
      }
    }
    focusTarget(tableRef.current);
  }, [rows.length]);

  // The third measurement brings "Áfram" in under the finger: a double tap on
  // that concentration must not press it.
  const armed = useArmedAfter(400, `${stage}:${enough}`);

  if (stage === 'spa') {
    return (
      // A prediction is as wide as a lab bench on a laptop, and centres itself elsewhere.
      <div className="mx-auto max-w-4xl">
        <SectionBar title="Kanna" onBack={onBack} />
        <div ref={stageRef}>
          <PredictionStep
            // One table: it gives way to the same table with its last column filled in.
            setup={(revealed) =>
              revealed ? null : (
                <>
                  <p className="mb-2 text-sm text-warm-700">
                    {COUNT_WORDS[rows.length]} lausnir af {acid.nameDative}, hver með sitt pH.
                    Taflan á eftir að reikna Ka úr hverri mælingu.
                  </p>
                  <MeasuredTable rows={rows} ka="hidden" />
                </>
              )
            }
            question="Hvað heldurðu að Ka-dálkurinn sýni?"
            options={[
              { id: 'sami', label: 'Sama gildi í öllum lausnunum' },
              { id: 'breytist', label: 'Ólík gildi, eftir styrk lausnarinnar' },
            ]}
            outcome="sami"
            explanation={
              <>
                <strong>Ka er sama talan í öllum lausnunum</strong>, þótt pH og [H⁺] séu ólík. Ka er
                jafnvægisfasti hvarfsins HA ⇌ H⁺ + A⁻. Þegar lausn er þynnt hliðrast jafnvægið þar
                til x² / (C − x) hefur aftur sama gildi.
              </>
            }
            onDone={() => setStage('sed')}
          >
            <MeasuredTable rows={rows} ka="shown" />
          </PredictionStep>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <SectionBar title="Kanna" onBack={onBack} />

      <div ref={stageRef} className="rounded-lg bg-white p-4 shadow-md sm:p-6 md:p-8 phone:p-3">
        <h2 className="mb-2 text-xl font-bold text-warm-800 phone:mb-1 phone:text-base">
          Hvaðan kemur Ka?
        </h2>
        <p className="mb-3 text-warm-600">
          Þú ert með sýru og pH-mæli. Mældu pH í nokkrum lausnum af sömu sýru, hverri með sínum
          styrk. Taflan reiknar síðan eina tölu, Ka, úr hverri mælingu.
        </p>
        <PhoneDisclosure
          summary="Táknin í töflunni"
          className="mb-6 phone:mb-3"
          buttonClassName="text-sm text-warm-700"
        >
          <InfoBox heading={<span className="phone:sr-only">Táknin í töflunni</span>}>
            <ul className="space-y-1">
              <li>
                <strong>HA</strong> er sýran. Hluti hennar klofnar í vatni: HA ⇌ H⁺ + A⁻
              </li>
              <li>
                <strong>C</strong> er styrkur sýrunnar áður en hún klofnar, í mól/L (stytt M).
              </li>
              <li>
                <strong>x</strong> er það sem klofnaði, jafnt [H⁺], og finnst úr pH: x = 10
                <sup>−pH</sup>
              </li>
              <li>
                <strong>Ka</strong> er jafnvægisfasti hvarfsins. Af hvorri jón er x en C − x er
                eftir af HA, svo Ka = [H⁺][A⁻] / [HA] = <Unbroken text="{x² / (C − x)}" />.
              </li>
            </ul>
          </InfoBox>
        </PhoneDisclosure>

        <div className="mb-6 phone:mb-3">
          <label htmlFor="acid-picker" className="mb-2 block text-sm font-semibold text-warm-700">
            Sýra
          </label>
          <select
            id="acid-picker"
            value={acid.id}
            onChange={(e) => switchAcid(e.target.value)}
            className="w-full rounded-lg border border-warm-300 bg-white p-3 text-warm-800"
          >
            {EXPLORABLE_ACIDS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.formula})
              </option>
            ))}
          </select>
          <p className="mt-2 text-sm text-warm-600">{acid.context}</p>
        </div>

        <div ref={concRef} className="mb-6 phone:mb-3">
          <p className="mb-2 text-sm font-semibold text-warm-700">Veldu styrk og mældu pH</p>
          {/* On a phone the seven concentrations are two rows of four (one row
              of seven on its side) rather than three ragged rows. They are the
              page's own control, so they are grey. */}
          <div className="flex flex-wrap gap-2 phone:grid phone:grid-cols-4 phone-land:grid-cols-7">
            {series.map(({ concentration }) => (
              <button
                key={concentration}
                type="button"
                onClick={() => measure(concentration)}
                disabled={measured.includes(concentration)}
                className={`game-btn rounded-lg border-2 px-4 py-2 text-sm font-semibold transition-colors pointer-coarse:min-h-11 phone:whitespace-nowrap phone:px-1 ${
                  measured.includes(concentration)
                    ? 'cursor-default border-warm-100 bg-warm-100 text-warm-400'
                    : 'border-warm-300 bg-white text-warm-800 hover:border-warm-500'
                }`}
              >
                {fmt(concentration, 3)} M
              </button>
            ))}
          </div>
        </div>

        {rows.length > 0 && (
          <div ref={rowsRef} className="fade-in mb-6 overflow-x-auto phone:mb-3">
            <MeasuredTable rows={rows} ka={seen ? 'shown' : 'hidden'} tableRef={tableRef} />
          </div>
        )}

        {seen && (
          <div
            ref={payoffRef}
            // Where this stage starts: what the Ka column means. The table above
            // it was read in the prediction.
            data-item-start
            role="group"
            tabIndex={-1}
            aria-labelledby="kanna-payoff"
            className="mb-6 outline-none phone:mb-3"
          >
            <h3 id="kanna-payoff" className="mb-2 font-semibold text-warm-800">
              Ka er fasti en pH ekki
            </h3>
            <InfoBox kind="remember">
              Talan heitir <strong>sýrufasti</strong>. Hún lýsir sýrunni sjálfri en ekki lausninni
              sem þú bjóst til. Við sama hita er Ka alltaf eins, hvort sem styrkur lausnarinnar er
              hár eða lágur.
            </InfoBox>
            {rows.length > 0 && (
              <>
                <h3 className="mb-2 mt-4 font-semibold text-warm-800">
                  Hve stór hluti sýrunnar klofnaði: x / C
                </h3>
                <SharePerSolution rows={rows} scale={scale} />
                <p className="mt-2 text-sm text-warm-700">
                  Þetta er <strong>klofnunarhlutfallið</strong>. Það hækkar við þynningu: því lægri
                  sem styrkurinn er, því stærri hluti sýrunnar klofnar, þótt [H⁺] lækki um leið.
                </p>
              </>
            )}
          </div>
        )}

        {/* The one orange button stands where the line saying what is left stood. */}
        <div ref={footRef}>
          {seen ? (
            <button
              key="onward"
              type="button"
              onClick={armed(onComplete)}
              className="game-btn w-full rounded-xl bg-kvenno-orange-600 px-4 py-3 font-bold text-white hover:bg-kvenno-orange-700"
            >
              Áfram
            </button>
          ) : enough ? (
            <button
              key="predict"
              type="button"
              onClick={armed(() => setStage('spa'))}
              className="game-btn w-full rounded-xl bg-kvenno-orange-600 px-4 py-3 font-bold text-white hover:bg-kvenno-orange-700"
            >
              Áfram
            </button>
          ) : (
            <p role="status" className="text-center text-sm text-warm-600">
              Mældu að minnsta kosti þrjár lausnir til að sjá mynstrið ({rows.length}/{NEEDED})
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
