import { useEffect, useRef } from 'react';

import { InfoBox, SectionBar } from '@shared/components';
import { useKept } from '@shared/hooks';
import { printDecimal, revealSpan, useArmedAfter, useIsWide } from '@shared/utils';

import { TEMPERATURE_TITLE } from '../levels';
import { formatRounded } from '../utils/format';
import { getSpontaneity } from '../utils/thermo-calculations';
import { TugOfWar } from './TugOfWar';

/**
 * Kanna — the warm-up before any level. Nothing in it is graded.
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
  spontaneous: { word: 'Sjálfgengt', sign: 'ΔG° < 0' },
  equilibrium: { word: 'Jafnvægi', sign: 'ΔG° ≈ 0' },
  'non-spontaneous': { word: 'Ekki sjálfgengt', sign: 'ΔG° > 0' },
} as const;

export function KonnunScreen({ onStart, onBack }: Props) {
  const wide = useIsWide();
  const [temperature, setTemperature] = useKept('KonnunScreen.temperature', START_T);
  // Whether the slider has been past the point where the reaction stops being spontaneous.
  const [crossed, setCrossed] = useKept('KonnunScreen.crossed', false);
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
        <div className="mt-1 text-xs text-warm-700">Losar varma: stuðlar að sjálfgengi</div>
      </div>
      <div className="min-w-0 rounded-lg border border-violet-200 bg-violet-50 p-3 phone:p-2">
        <div className="text-xs font-semibold text-warm-700">ΔS° (óreiðubreyting)</div>
        <div className="text-xl font-bold text-warm-900 phone:text-lg">
          {printDecimal(DEMO.deltaS)} J/(mól·K)
        </div>
        <div className="mt-1 text-xs text-warm-700">Óreiða minnkar: vinnur gegn því</div>
      </div>
    </div>
  );

  const slider = (
    <div className="rounded-xl border-2 border-warm-200 bg-white p-4 phone:p-3">
      <label htmlFor="thermo-discover-temp" className="mb-2 block font-semibold phone:mb-1">
        🌡️ Hitastig: {temperature} K ({printDecimal(temperature - 273)} °C)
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
        aria-valuetext={`${temperature} kelvin`}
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
        <strong>{OUTCOME[outcome].word}</strong>: {OUTCOME[outcome].sign}
      </div>
    </div>
  );

  const tug = (
    <div ref={tugRef}>
      <TugOfWar deltaH={DEMO.deltaH} deltaS={DEMO.deltaS} temperature={temperature} />
    </div>
  );

  // Only once the student has been past the turning point: until then it is what they look for.
  const seen = crossed && (
    <InfoBox heading="Hvað sést?" level={3}>
      <ul className="list-outside list-disc space-y-2 pl-5 text-sm phone:space-y-1.5">
        <li>
          ΔH° er −100 kJ/mól við öll hitastig. Liðurinn −TΔS° er plústala hér, af því að ΔS° er
          mínustala og hann stækkar með hitastiginu.
        </li>
        <li>
          Við lágt hitastig vegur ΔH° þyngra. Þá er ΔG° neikvætt og hvarfið{' '}
          <strong>sjálfgengt</strong>.
        </li>
        <li>
          Við {formatRounded(crossover, 0)} K eru liðirnir jafnstórir og ΔG° = 0. Það er{' '}
          <strong>umbreytingarhitastigið</strong>:{' '}
          <span className="whitespace-nowrap">T = ΔH° / ΔS°</span> ={' '}
          <span className="whitespace-nowrap">−100 ÷ (−0,2)</span> ={' '}
          <span className="whitespace-nowrap">{formatRounded(crossover, 0)} K</span>.
        </li>
        <li>
          Við hærra hitastig vegur −TΔS° þyngra og hvarfið er <strong>ekki sjálfgengt</strong>.
        </li>
      </ul>
    </InfoBox>
  );

  const foot = crossed ? (
    <button
      ref={startRef}
      type="button"
      onClick={armed(onStart)}
      className="game-btn w-full rounded-xl bg-kvenno-orange-600 px-4 py-3 font-bold text-white hover:bg-kvenno-orange-700"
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
      <SectionBar title={TEMPERATURE_TITLE} onBack={onBack} />

      <div className="space-y-4 rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:space-y-3 phone:p-3">
        <h2 className="text-xl font-bold text-warm-900 phone:text-lg">
          Hvernig breytist ΔG° með hitastigi?
        </h2>
        <p className="text-warm-700 phone:text-sm">
          Hvarfið hér losar varma en óreiða þess minnkar, svo liðirnir tveir toga hvor í sína átt.
          Hringurinn (°) merkir staðalaðstæður: gas við 1 bar og leyst efni í 1 M.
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
