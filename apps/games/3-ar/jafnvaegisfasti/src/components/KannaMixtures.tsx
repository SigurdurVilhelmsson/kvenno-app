import { useId, useLayoutEffect, useMemo, useRef } from 'react';

import { EquationText, ExploreOnward } from '@shared/components/Practice';
import {
  amountsAtExtent,
  directionFromQ,
  equationOf,
  kcExpression,
  reactionQuotient,
  solveExtent,
} from '@shared/engine/equilibrium';
import { useKept } from '@shared/hooks';
import { focusTarget, formatDecimal, revealSpan, useIsWide } from '@shared/utils';

import { reactionBy } from '../data/reactions';
import { written } from '../engine/written';

/**
 * Kanna's last page: push a mixture around and watch Q move. No right or wrong.
 *
 * The one thing this page has to land is that **K is a property of the
 * reaction and Q is a property of the flask**. Every mixture the student can
 * build here settles to the same K, the constant the page before it named. It
 * is what `equilibrium-shifter` asserts in words without ever showing a number.
 *
 * One orange "Áfram" stands at its foot once all four mixtures have been
 * tried. Until then a line says how many are left, in place of a button that
 * cannot be pressed. Nothing here is a verdict, so nothing is green or red.
 */

const reaction = reactionBy('vatnsgas');
const K = reaction.constant!.value;

const PRESETS: { label: string; amounts: Record<string, number> }[] = [
  { label: 'Bara hvarfefni', amounts: { CO: 0.02, 'H₂O': 0.02, 'CO₂': 0, 'H₂': 0 } },
  { label: 'Bara myndefni', amounts: { CO: 0, 'H₂O': 0, 'CO₂': 0.02, 'H₂': 0.02 } },
  // Not the book's second experiment, which parts 2 and 3 ask about.
  { label: 'Mikið af myndefnum', amounts: { CO: 0.01, 'H₂O': 0.002, 'CO₂': 0.03, 'H₂': 0.04 } },
  { label: 'Þynnri hvarfefni', amounts: { CO: 0.002, 'H₂O': 0.002, 'CO₂': 0, 'H₂': 0 } },
];

const SPECIES = ['CO', 'H₂O', 'CO₂', 'H₂'] as const;

export function KannaMixtures({ onDone }: { onDone: () => void }) {
  const wide = useIsWide();
  const [chosen, setChosen] = useKept('KannaMixtures.chosen', 0);
  const amounts: Record<string, number> = PRESETS[chosen].amounts;
  // The first mixture is on screen from the start, highlighted as the one
  // chosen, so it counts as tried: otherwise the counter reads 0/4 beside its
  // result, and a student who taps the other three is left at 3/4.
  const [seen, setSeen] = useKept<number[]>('KannaMixtures.seen', [0]);
  // Counts every pick, so picking the same mixture again still brings its
  // result back into view.
  const [picks, setPicks] = useKept('KannaMixtures.picks', 0);
  const settledId = useId();
  const presetsRef = useRef<HTMLDivElement>(null);
  const settledRef = useRef<HTMLDivElement>(null);
  const directionRef = useRef<HTMLDivElement>(null);
  const payoffRef = useRef<HTMLDivElement>(null);
  const onwardRef = useRef<HTMLButtonElement>(null);
  const shownPicks = useRef(picks);

  const q = reactionQuotient(reaction, amounts);
  const direction = directionFromQ(q, K);

  const settled = useMemo(() => {
    try {
      const x = solveExtent(reaction, amounts, K);
      return amountsAtExtent(reaction, amounts, x);
    } catch {
      return null;
    }
  }, [amounts]);

  const settledQ = settled ? reactionQuotient(reaction, settled) : null;

  const choose = (index: number) => {
    setChosen(index);
    if (!seen.includes(index)) setSeen([...seen, index]);
    setPicks((n) => n + 1);
  };

  const allSeen = seen.length >= PRESETS.length;
  const shownAllSeen = useRef(allSeen);

  // A pick puts its result on screen with the mixtures (design §4): on a phone
  // the mixtures and the Q-against-K line are brought in together, and once
  // the fourth mixture has been tried, what they have in common with "Áfram".
  // Focus moves to the settled mixture, a group named by its heading, at every
  // width; the mixture buttons stay where they were for the next pick.
  useLayoutEffect(() => {
    if (shownPicks.current === picks) return;
    shownPicks.current = picks;
    const firstAllSeen = allSeen && !shownAllSeen.current;
    shownAllSeen.current = allSeen;
    focusTarget(settledRef.current);
    if (firstAllSeen) revealSpan(onwardRef.current, [directionRef.current, payoffRef.current]);
    else revealSpan(directionRef.current, [presetsRef.current, settledRef.current]);
  }, [picks, allSeen]);

  return (
    <div className="rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3">
      {/* On a laptop and on a phone held sideways the reaction and the
            mixtures sit beside their result. */}
      <div
        className={
          wide
            ? 'grid grid-cols-[2fr_3fr] items-start gap-6'
            : 'mx-auto max-w-2xl phone-land:grid phone-land:max-w-none phone-land:grid-cols-2 phone-land:items-start phone-land:gap-4'
        }
      >
        <div>
          <div className="mb-4 rounded-xl border-2 border-warm-200 bg-warm-50 p-4 sm:p-5 phone:mb-3 phone:p-3">
            <h2 data-item-start className="font-bold text-warm-800 outline-none">
              Vatnsgashvarfið við {reaction.constant!.temperatureC} °C
            </h2>
            {/* Small enough on a phone held sideways to keep to one line in its column,
                so all four mixtures stand on screen beside their result. */}
            <p className="my-1 font-mono text-lg text-warm-800 phone-land:text-sm">
              <EquationText equation={equationOf(reaction)} />
            </p>
            <p className="text-sm text-warm-700">
              Q er sama stæða og K, reiknuð úr blöndunni eins og hún er. Veldu upphafsblöndu og
              sjáðu hvar hún endar.
            </p>
          </div>

          <div ref={presetsRef} className="mb-4 grid grid-cols-2 gap-2 sm:gap-3 phone:mb-3">
            {PRESETS.map((preset, index) => (
              <button
                key={preset.label}
                type="button"
                aria-pressed={chosen === index}
                onClick={() => choose(index)}
                className={`game-btn rounded-lg border-2 px-2 py-3 text-sm font-semibold transition-colors sm:px-4 phone:relative phone:py-2 pointer-coarse:min-h-11 ${
                  chosen === index
                    ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                    : 'border-warm-300 bg-white text-warm-700 hover:border-warm-400'
                }`}
              >
                {preset.label}
                {/* On a phone, a badge in the corner, so the label keeps its line. */}
                {seen.includes(index) && (
                  <span className="ml-2 text-xs text-warm-500 phone:absolute phone:right-1 phone:top-0.5 phone:ml-0">
                    ✓
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div>
          {/* Start and end side by side even on a phone: the comparison is the
            point of the phase, and stacked, the settled mixture a preset
            produces lands below the fold of the button that chose it. */}
          <div className="mb-4 grid grid-cols-2 gap-2 sm:gap-4 phone:mb-3">
            <div className="min-w-0 rounded-lg border-2 border-warm-200 p-2.5 sm:p-4">
              <h3 className="mb-3 font-semibold text-warm-800 phone:mb-1">Í upphafi</h3>
              <dl className="space-y-1 font-mono text-xs text-warm-700 min-[360px]:text-sm">
                {SPECIES.map((s) => (
                  <div key={s} className="flex justify-between gap-1">
                    <dt>[{s}]</dt>
                    <dd className="whitespace-nowrap">
                      {amounts[s] === 0 ? '0' : formatDecimal(amounts[s], 4)} M
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 border-t border-warm-200 pt-3 font-mono text-xs text-warm-800 min-[360px]:text-sm phone:mt-2 phone:pt-2">
                Q = <span className="whitespace-nowrap">{written(q, 3)}</span>
              </p>
            </div>

            {/* The group focus moves to after a pick, named by its heading. */}
            <div
              ref={settledRef}
              role="group"
              aria-labelledby={settledId}
              className="min-w-0 rounded-lg border-2 border-warm-400 bg-warm-50 p-2.5 sm:p-4"
            >
              <h3 id={settledId} className="mb-3 font-semibold text-warm-900 phone:mb-1">
                Í jafnvægi
              </h3>
              {settled ? (
                <>
                  <dl className="space-y-1 font-mono text-xs text-warm-900 min-[360px]:text-sm">
                    {SPECIES.map((s) => (
                      <div key={s} className="flex justify-between gap-1">
                        <dt>[{s}]</dt>
                        <dd className="whitespace-nowrap">{formatDecimal(settled[s], 4)} M</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-3 border-t border-warm-300 pt-3 font-mono text-xs font-semibold text-warm-900 min-[360px]:text-sm phone:mt-2 phone:pt-2">
                    Q = {formatDecimal(settledQ!, 2)}
                  </p>
                </>
              ) : (
                <p className="text-sm text-warm-900">
                  Þessi blanda getur ekki hvarfast, því það vantar bæði hvarfefni og myndefni.
                </p>
              )}
            </div>
          </div>

          {/* One neutral box for both directions: the words say which, and blue and amber boxes
              mean something else on the explanation pages. */}
          <div ref={directionRef} className="rounded-lg border-2 border-warm-300 bg-warm-50 p-3">
            <p className="text-sm text-warm-800">
              {direction === 'afram' && (
                <>
                  Q er minna en K, svo hvarfið gengur <strong>áfram</strong>, til hægri, í átt að
                  myndefnunum.
                </>
              )}
              {direction === 'afturabak' && (
                <>
                  Q er stærra en K, svo hvarfið gengur <strong>afturábak</strong>, til vinstri, í
                  átt að hvarfefnunum.
                </>
              )}
              {direction === 'jafnvaegi' && <>Q er þegar jafnt K. Styrkirnir breytast ekki.</>}
            </p>
          </div>

          {allSeen ? (
            <ExploreOnward boxRef={payoffRef} buttonRef={onwardRef} onNext={onDone}>
              <p className="font-bold">Q endar alltaf á {formatDecimal(K, 2)}.</p>
              <p className="mt-1">
                Það er K þessa hvarfs við{' '}
                <span className="whitespace-nowrap">{reaction.constant!.temperatureC} °C</span>. K
                fer eftir hvarfinu og hitastiginu, ekki eftir því hvað þú settir í flöskuna.
              </p>
              <p className="mt-1 font-mono">{kcExpression(reaction)}</p>
            </ExploreOnward>
          ) : (
            <p role="status" className="mt-3 text-center text-sm text-warm-600">
              Prófaðu allar fjórar blöndurnar ({seen.length}/4)
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
