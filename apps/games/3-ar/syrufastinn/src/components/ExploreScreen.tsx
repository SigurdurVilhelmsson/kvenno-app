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
 *  3. the table again with Ka in it, free to measure more and to change the
 *     acid, and `Áfram` to Skilja.
 */

import { useLayoutEffect, useMemo, useRef, useState, type Ref } from 'react';

import { PredictionStep, SectionBar } from '@shared/components';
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

import { KlofnunBar } from './KlofnunBar';
import { EXPLORABLE_ACIDS, exploreSeries } from '../data/problems';
import { percentDissociation } from '../engine/grade';
import { kaFromMeasuredPH, solveWeakAcid } from '../engine/ka';

const fmt = formatDecimal;

/**
 * Two figures, the source's: Appendix D gives every Ka to two, so the column
 * recovering Ka prints `1,8 × 10⁻⁵` as Beita does, not `1,80 × 10⁻⁵`, and [H⁺]
 * read from a two-decimal pH carries no more (decision 108).
 */
const sci = (n: number) => formatScientific(n, 2);

/** How many solutions show the pattern. */
const NEEDED = 3;

type Stage = 'maela' | 'spa' | 'sed';

interface Row {
  c: number;
  pH: number;
  h: number;
  ka: number;
  pct: number;
}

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
  rows: Row[];
  ka: 'hidden' | 'shown' | 'alone';
  tableRef?: Ref<HTMLTableElement>;
}) {
  const measured = ka !== 'alone';
  return (
    // On the narrowest phones the four columns fit only at 12 px, and the
    // column that would otherwise scroll out of sight is Ka's.
    <table ref={tableRef} tabIndex={-1} className="w-full text-sm outline-none max-[359px]:text-xs">
      <caption className="sr-only">
        {measured
          ? 'Mældar lausnir: styrkur, pH, styrkur vetnisjóna og reiknaður sýrufasti'
          : 'Sýrufastinn reiknaður út frá hverri mælingu'}
      </caption>
      <thead>
        <tr className="border-b border-warm-200 text-left text-warm-600">
          <th scope="col" className="py-2 pr-1.5 sm:pr-3">
            C (mól/L)
          </th>
          {measured && (
            <>
              <th scope="col" className="py-2 pr-1.5 sm:pr-3">
                Mælt pH
              </th>
              <th scope="col" className="py-2 pr-1.5 sm:pr-3">
                [H⁺]
              </th>
            </>
          )}
          <th scope="col" className="py-2">
            {KA_HEADING}
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.c} className="border-b border-warm-100">
            <td className="py-2 pr-1.5 sm:pr-3">{fmt(r.c, 3)}</td>
            {measured && (
              <>
                <td className="py-2 pr-1.5 font-semibold text-kvenno-orange-700 sm:pr-3">
                  {fmt(r.pH, 2)}
                </td>
                {/* A number in scientific notation is one token: it must not
                    break at the spaces around × on a phone. */}
                <td className="whitespace-nowrap py-2 pr-1.5 text-warm-600 sm:pr-3">{sci(r.h)}</td>
              </>
            )}
            <td className="whitespace-nowrap py-2 font-semibold text-indigo-700">
              {ka === 'hidden' ? (
                <>
                  <span aria-hidden="true" className="text-warm-400">
                    ?
                  </span>
                  <span className="sr-only">falið þar til þú hefur spáð</span>
                </>
              ) : (
                sci(r.ka)
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

interface ExploreScreenProps {
  onComplete: () => void;
  onBack: () => void;
}

export function ExploreScreen({ onComplete, onBack }: ExploreScreenProps) {
  const [acid, setAcid] = useState(EXPLORABLE_ACIDS[0]);
  const [measured, setMeasured] = useState<number[]>([]);
  const [stage, setStage] = useState<Stage>('maela');

  const series = useMemo(() => exploreSeries(acid), [acid]);
  const rows: Row[] = measured
    .map((c) => {
      const { hExact } = solveWeakAcid(acid.ka, c);
      const pH = -Math.log10(hExact);
      return {
        c,
        pH,
        h: hExact,
        ka: kaFromMeasuredPH(pH, c),
        pct: percentDissociation(acid.ka, c),
      };
    })
    .sort((a, b) => b.c - a.c);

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
            setup={
              <>
                <p className="mb-2 text-sm text-warm-700">
                  Þú hefur mælt {rows.length} lausnir af {acid.nameDative}. pH-gildin eru ólík.
                </p>
                <MeasuredTable rows={rows} ka="hidden" />
              </>
            }
            question="Hvað heldurðu að Ka-dálkurinn sýni þegar hann birtist?"
            options={[
              { id: 'sami', label: 'Hann helst sá sami' },
              { id: 'breytist', label: 'Hann breytist með styrknum' },
            ]}
            outcome="sami"
            explanation={
              <>
                Þynntu lausnina tífalt og pH hækkar, [H⁺] fellur, en{' '}
                <strong>Ka kemur eins út í hvert einasta skipti</strong>. Það er ekki tilviljun:
                hlutfallið x²/(C − x) er einmitt smíðað þannig að styrkurinn styttist út.
              </>
            }
            onDone={() => setStage('sed')}
          >
            <MeasuredTable rows={rows} ka="alone" />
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
        <p className="mb-6 text-warm-600 phone:mb-3">
          Þú ert með sýru og pH-mæli. Mældu nokkrar lausnir af sömu sýru, hverja með sínum styrk, og
          reiknaðu Ka út frá hverri mælingu. Fylgstu með hvað breytist og hvað gerir það ekki.
        </p>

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
          <p className="mb-2 text-sm font-semibold text-warm-700">Veldu styrk og mældu (mól/L)</p>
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

            <div className="mt-4">
              <p className="mb-2 text-sm font-semibold text-warm-700">
                Hversu mikið af sýrunni klofnaði í þynnstu lausninni?
              </p>
              <KlofnunBar
                percent={rows[rows.length - 1].pct}
                valid={rows[rows.length - 1].pct < 5}
              />
            </div>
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
            className="mb-6 rounded-lg border-2 border-purple-300 bg-purple-50 p-4 outline-none phone:mb-3 phone:p-3"
          >
            <h3 id="kanna-payoff" className="mb-2 font-semibold text-purple-900">
              Ka er fasti — pH er það ekki
            </h3>
            <p className="mb-3 text-sm text-purple-900">
              Þess vegna heitir hann <strong>sýrufasti</strong> en ekki „sýrustyrkur“. Hann lýsir
              sýrunni sjálfri, ekki lausninni sem þú bjóst til. Sama tala gildir í maganum á þér og
              í tilraunaglasi.
            </p>
            <p className="text-sm text-purple-900">
              Hitt sem taflan sýnir: <strong>klofnunarhlutfallið hækkar við þynningu.</strong> Því
              minna sem er af sýrunni, því stærri hluti hennar klofnar — jafnvel þótt [H⁺] lækki.
              Það kemur flestum á óvart og er beinlínis það sem Ka-jafnan spáir fyrir um.
            </p>
          </div>
        )}

        {/* The one orange button stands where the line saying what is left stood. */}
        <div ref={footRef}>
          {seen ? (
            <button
              key="onward"
              type="button"
              onClick={armed(onComplete)}
              className="game-btn w-full rounded-xl bg-kvenno-orange px-4 py-3 font-bold text-white hover:bg-kvenno-orange-600"
            >
              Áfram
            </button>
          ) : enough ? (
            <button
              key="predict"
              type="button"
              onClick={armed(() => setStage('spa'))}
              className="game-btn w-full rounded-xl bg-kvenno-orange px-4 py-3 font-bold text-white hover:bg-kvenno-orange-600"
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
