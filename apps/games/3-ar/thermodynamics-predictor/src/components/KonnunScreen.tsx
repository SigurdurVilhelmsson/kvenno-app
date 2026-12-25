import { useEffect, useRef, useState } from 'react';

import { SectionBar } from '@shared/components';
import { printDecimal, revealSpan, useArmedAfter, useIsWide } from '@shared/utils';

import { formatRounded } from '../utils/format';
import { getSpontaneity } from '../utils/thermo-calculations';
import { TugOfWar } from './TugOfWar';

/**
 * Könnun — the warm-up before any level. Nothing in it is graded.
 *
 * One made-up reaction that gives off heat while its entropy falls: ΔH° = −100 kJ/mól and
 * ΔS° = −200 J/(mól·K), so the two terms pull against each other and change places at 500 K.
 * The student drags the temperature and watches ΔG° change sign, which is the intuition the
 * levels then ask for as a sum.
 *
 * It is a page to try things on (`docs/game-ux-standard.md`): a line says what is left to
 * try, and the orange `Byrja` takes its place once the temperature has been dragged past the
 * point where the reaction stops being spontaneous. Its panels are neutral: the outcome at a
 * temperature is something seen, not an answer marked right or wrong.
 */

interface Props {
  /** `Byrja`: on to the first level. */
  onStart: () => void;
  onBack: () => void;
}

const DEMO = { deltaH: -100, deltaS: -200 } as const;
const START_T = 298;

const OUTCOME = {
  spontaneous: { word: 'Sjálfgengt', sign: 'ΔG < 0' },
  equilibrium: { word: 'Jafnvægi', sign: 'ΔG ≈ 0' },
  'non-spontaneous': { word: 'Ekki sjálfgengt', sign: 'ΔG > 0' },
} as const;

export function KonnunScreen({ onStart, onBack }: Props) {
  const wide = useIsWide();
  const [temperature, setTemperature] = useState(START_T);
  // Whether the slider has been past the point where the reaction stops being spontaneous.
  const [crossed, setCrossed] = useState(false);
  const sliderRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const tugRef = useRef<HTMLDivElement>(null);
  const startRef = useRef<HTMLButtonElement>(null);
  // The slider brings `Byrja` in: a press that lands on it at once is dropped.
  const armed = useArmedAfter(400, crossed);

  const deltaG = DEMO.deltaH - (temperature * DEMO.deltaS) / 1000;
  const crossover = Math.abs(DEMO.deltaH / (DEMO.deltaS / 1000));
  // The same verdict the levels use, so ΔG° = 0 at 500 K reads as equilibrium.
  const outcome = getSpontaneity(deltaG, DEMO.deltaH);

  const move = (kelvin: number) => {
    setTemperature(kelvin);
    const at = DEMO.deltaH - (kelvin * DEMO.deltaS) / 1000;
    if (getSpontaneity(at, DEMO.deltaH) !== 'spontaneous') setCrossed(true);
  };

  // When the student lets go of the slider (its native `change`, not the `input` React's
  // onChange follows, so the page never moves under a finger still dragging), the button the
  // drag brought is shown with as much of what the slider drives above it as fits. At any
  // width.
  useEffect(() => {
    const slider = sliderRef.current;
    if (!slider) return;
    const reveal = () =>
      revealSpan(startRef.current, [resultRef.current, tugRef.current, slider], {
        anyWidth: true,
      });
    let again: ReturnType<typeof setTimeout> | undefined;
    const settle = () => {
      requestAnimationFrame(reveal);
      // With reduced motion a new block's margin lands a frame after the block: measured once
      // more, or the button ends a few pixels under the screen.
      clearTimeout(again);
      again = setTimeout(reveal, 80);
    };
    slider.addEventListener('change', settle);
    return () => {
      clearTimeout(again);
      slider.removeEventListener('change', settle);
    };
    // The slider is a new element when the layout changes with the width.
  }, [wide]);

  const given = (
    <div className="grid grid-cols-2 gap-3 text-center phone:gap-2">
      <div className="min-w-0 rounded-lg border border-amber-200 bg-amber-50 p-3 phone:p-2">
        <div className="text-xs font-semibold text-warm-700">ΔH° (vermibreyting)</div>
        <div className="text-xl font-bold text-warm-900 phone:text-lg">
          {printDecimal(DEMO.deltaH)} kJ/mól
        </div>
        <div className="mt-1 text-xs text-warm-700">Losun varma → styður sjálfgengi</div>
      </div>
      <div className="min-w-0 rounded-lg border border-violet-200 bg-violet-50 p-3 phone:p-2">
        <div className="text-xs font-semibold text-warm-700">ΔS° (óreiðubreyting)</div>
        <div className="text-xl font-bold text-warm-900 phone:text-lg">
          {printDecimal(DEMO.deltaS)} J/(mól·K)
        </div>
        <div className="mt-1 text-xs text-warm-700">Minni óreiða → andmælir</div>
      </div>
    </div>
  );

  const slider = (
    <div className="rounded-xl border-2 border-warm-200 bg-white p-4 phone:p-3">
      <label htmlFor="thermo-discover-temp" className="mb-2 block font-semibold phone:mb-1">
        🌡️ Hitastig: {temperature} K ({printDecimal(temperature - 273)}°C)
      </label>
      <input
        ref={sliderRef}
        id="thermo-discover-temp"
        type="range"
        min={200}
        max={1200}
        value={temperature}
        onChange={(e) => move(parseInt(e.target.value, 10))}
        className="w-full"
        aria-valuetext={`${temperature} Kelvin`}
      />
      <div className="mt-1 flex justify-between text-xs text-warm-600">
        <span>200 K</span>
        <span>1200 K</span>
      </div>
    </div>
  );

  const result = (
    <div
      ref={resultRef}
      className="rounded-lg border-2 border-blue-200 bg-blue-50 p-4 text-blue-900 phone:p-3"
    >
      <div className="text-sm font-bold">
        ΔG° = ΔH° − TΔS° = {printDecimal(DEMO.deltaH)}{' '}
        <span className="whitespace-nowrap">
          − ({temperature})({printDecimal(DEMO.deltaS / 1000)})
        </span>{' '}
        ={' '}
        <span className="whitespace-nowrap text-xl" data-konnun-value>
          {formatRounded(deltaG, 1)} kJ/mól
        </span>
      </div>
      <div className="mt-1 text-sm" data-konnun-outcome>
        <strong>{OUTCOME[outcome].word}</strong> — {OUTCOME[outcome].sign}
      </div>
    </div>
  );

  const tug = (
    <div ref={tugRef}>
      <TugOfWar deltaH={DEMO.deltaH} deltaS={DEMO.deltaS} temperature={temperature} />
    </div>
  );

  const seen = (
    <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 phone:p-3">
      <h3 className="mb-2 font-bold text-blue-900">Hvað sést?</h3>
      <ul className="list-inside list-disc space-y-2 text-sm text-blue-900 phone:space-y-1.5">
        <li>
          Við lágt hitastig vinnur <strong>ΔH</strong> og hvarfið er <strong>sjálfgengt</strong> (ΔG
          &lt; 0).
        </li>
        <li>
          Þegar T vex, vex <strong>TΔS</strong>-liðurinn. Þar sem ΔS er neikvætt, þýðir það stórt
          jákvætt tillag til ΔG.
        </li>
        <li>
          Við <strong>umbreytingarhitastig T = ΔH/ΔS ≈ {formatRounded(crossover, 0)} K</strong>{' '}
          verða liðurnir jafnir og hvarfið nær jafnvægi.
        </li>
        <li>Ofan við umbreytingarhitastigið verður hvarfið ekki sjálfgengt.</li>
      </ul>
    </div>
  );

  const foot = crossed ? (
    <button
      ref={startRef}
      type="button"
      onClick={armed(onStart)}
      className="game-btn w-full rounded-xl bg-kvenno-orange px-4 py-3 font-bold text-white hover:bg-kvenno-orange-600"
    >
      Byrja
    </button>
  ) : (
    <p role="status" className="text-center text-sm text-warm-600">
      Dragðu sleðann þar til hvarfið hættir að vera sjálfgengt.
    </p>
  );

  return (
    <div className="mx-auto max-w-5xl">
      <SectionBar title="Könnun" onBack={onBack} />

      <div className="space-y-4 rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:space-y-3 phone:p-3">
        <h2 className="text-xl font-bold text-warm-900 phone:text-lg">
          Hvernig hitastig hefur áhrif á ΔG
        </h2>
        <p className="text-warm-700 phone:text-sm">
          Hér er dæmi um efnahvarf sem losar varma (ΔH = −100 kJ/mól) en óreiða minnkar (ΔS = −200
          J/(mól·K)). Dragðu hitastigs-sleðann og sjáðu hvernig ΔG breytist.
        </p>

        {/* On a laptop the slider sits beside what it drives, and the way on under the ΔG°
            line it changes. On a phone the ΔG° line and the two bars come before the slider, so
            the thumb is under everything it moves, and the way on is under the thumb. What was
            seen is summed up last, for reading. */}
        {wide ? (
          <div className="grid grid-cols-[5fr_7fr] items-start gap-6">
            <div className="space-y-4">
              {given}
              {slider}
              {result}
              {foot}
            </div>
            <div className="space-y-4">
              {tug}
              {seen}
            </div>
          </div>
        ) : (
          <>
            {given}
            {result}
            {tug}
            {slider}
            {foot}
            {seen}
          </>
        )}
      </div>
    </div>
  );
}
