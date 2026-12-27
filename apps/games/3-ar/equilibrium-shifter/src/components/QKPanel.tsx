import type { ReactNode } from 'react';

import { ExtraMark, InfoBox, Unbroken } from '@shared/components';
import { printDecimal } from '@shared/utils';

import type { ConstantKind, EquilibriumConstant } from '../data/constants';
import { VOLUME_FACTOR, type StressOutcome } from '../engine/stress';
import type { Equilibrium, ShiftDirection, Stress } from '../types';
import { deltaHText, show } from '../utils/numbers';
import { quotientStory } from '../utils/quotient';
import { QKAxis } from './QKAxis';

/**
 * Q against K after the stress: the fraction of this reaction, an axis with the two on it, what
 * the stress did to each, and the numbers where the game has them.
 *
 * Two panels until 2026-12-26, one with bars whose lengths were made up and one with bars on a
 * logarithmic scale, Q over K in the first and under it in the second. Where the game has no new
 * K after a change of temperature, the first said Q < K and the second Q = K. Now one drawing
 * takes its order from the shift, and a number stands on it only where one was worked out.
 *
 * **How far K moves with temperature is Ítarefni** (Siggi's ruling, 2026-12-23): the course
 * teaches which way heating or cooling shifts an equilibrium, and not the size of the change in
 * K. So those numbers stand in a part of their own, with the mark beside its heading.
 */

/** What each constant is called, with the symbol the source writes. */
const KIND: Record<ConstantKind, string> = {
  Kc: 'Kc, jafnvægisfasti reiknaður úr styrk',
  Ka: 'Ka, sýrufastinn',
  Kb: 'Kb, basafastinn',
  Ksp: 'Ksp, leysnimargfeldið',
  Kw: 'Kw, klofningsfasti vatns',
  Kf: 'Kf, myndunarfasti flókajónarinnar',
  Kd: 'Kd, sem er 1 deilt með myndunarfasta flókajónarinnar',
};

const HALF = 50;

/** What the stress did to the column `Strax eftir álagið`. */
function footnote(stress: Stress): string {
  switch (stress.type) {
    case 'add-reactant':
    case 'add-product':
      return `Hér eykur álagið styrk ${stress.target} um ${HALF} %.`;
    case 'remove-reactant':
    case 'remove-product':
      return `Hér minnkar álagið styrk ${stress.target} um ${HALF} %.`;
    case 'increase-pressure':
      return `Rúmmálið er helmingað, svo styrkur hverrar gastegundar verður ${VOLUME_FACTOR} sinnum meiri.`;
    case 'decrease-pressure':
      return `Rúmmálið er tvöfaldað, svo styrkur hverrar gastegundar verður ${VOLUME_FACTOR} sinnum minni.`;
    default:
      return 'Hitabreytingin breytir ekki blöndunni sjálfri, aðeins K.';
  }
}

/**
 * The mixture in equilibrium, disturbed and settled again, with Q under it. On a phone the
 * numbers keep whole and the columns get a gutter; if the table is still wider than the card it
 * scrolls inside its own box, with the first column pinned.
 */
function MixtureTable({
  outcome,
  order,
  note,
}: {
  outcome: StressOutcome;
  order: string[];
  note: ReactNode;
}) {
  const { before, afterStress, afterEquilibrium, q, kBefore, kAfter } = outcome;
  const cell = 'py-1 pl-2 text-right whitespace-nowrap';
  // Three values in standard form are wider than a phone, so one may break before its ×.
  const value = (n: number) => {
    const [digits, power] = show(n).split(' × ');
    if (!power) return digits;
    return (
      <span className="phone:whitespace-normal">
        {digits} <span className="whitespace-nowrap">× {power}</span>
      </span>
    );
  };
  // Q is worked out again from the mixture, so it can miss K by the last bit of a float.
  const qMoved = Math.abs(q / kBefore - 1) > 1e-9;
  return (
    <div className="mt-3 rounded-lg bg-white px-1.5 py-2 sm:p-3">
      <div className="table-scroll-cue overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="pb-1 text-left font-semibold text-warm-800">
            Styrkur efnanna í mól/L
          </caption>
          <thead>
            <tr className="border-b border-warm-200 text-xs text-warm-600">
              <th className="table-pin py-1 text-left">Efni</th>
              <th className="py-1 pl-2 text-right">Í jafnvægi</th>
              <th className="py-1 pl-2 text-right">Strax eftir álagið</th>
              <th className="py-1 pl-2 text-right">Nýtt jafnvægi</th>
            </tr>
          </thead>
          <tbody className="text-warm-800">
            {order.map((formula) => (
              <tr key={formula} className="border-b border-warm-100">
                <th scope="row" className="table-pin py-1 text-left font-normal whitespace-nowrap">
                  {formula}
                </th>
                <td className={cell}>{value(before[formula])}</td>
                <td className={cell}>
                  {afterStress[formula] === before[formula] ? (
                    <span className="text-warm-500">óbreytt</span>
                  ) : (
                    value(afterStress[formula])
                  )}
                </td>
                <td className={cell}>
                  {afterEquilibrium ? value(afterEquilibrium[formula]) : '?'}
                </td>
              </tr>
            ))}
            <tr className="font-semibold">
              <th scope="row" className="table-pin py-1 text-left">
                Q
              </th>
              <td className={cell}>{value(kBefore)}</td>
              <td className={cell}>
                {!qMoved ? <span className="text-warm-500">óbreytt</span> : value(q)}
              </td>
              <td className={cell}>{value(kAfter)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-warm-600">{note}</p>
    </div>
  );
}

interface Props {
  equilibrium: Equilibrium;
  stress: Stress;
  direction: ShiftDirection;
  /** Absent where the sources state no constant for the reaction. */
  constant?: EquilibriumConstant;
  /** Absent where there is no mixture to settle. */
  outcome: StressOutcome | null;
}

export function QKPanel({ equilibrium, stress, direction, constant, outcome }: Props) {
  const story = quotientStory(equilibrium, stress, direction);
  const kMoved = outcome !== null && outcome.kAfter !== outcome.kBefore;
  // A K that moved has its numbers in the part marked Ítarefni, and one the game cannot work out
  // has none, so the axis then shows the order alone.
  const numbers =
    outcome && story.moved !== 'K' ? { q: show(outcome.q), k: show(outcome.kAfter) } : null;
  const order = outcome
    ? [...equilibrium.reactants, ...equilibrium.products]
        .filter((m) => m.phase === 'g' || m.phase === 'aq')
        .map((m) => m.formula)
    : [];

  return (
    <InfoBox heading="Q borið saman við K" level={3}>
      <div className="space-y-3">
        <div>
          <p className="text-base font-semibold text-warm-800">
            <Unbroken text={brokenAtSlash(story.expression)} />
          </p>
          {story.leftOut && <p className="mt-0.5 text-xs">{story.leftOut}</p>}
        </div>

        <div className="rounded-lg bg-white px-2 py-2">
          <QKAxis story={story} direction={direction} numbers={numbers} />
          {direction !== 'none' && (
            <p className="text-center text-xs text-warm-600">
              Myndin sýnir aðeins hvort er stærra, ekki hve miklu munar.
            </p>
          )}
        </div>

        <ul className="list-disc space-y-1 pl-5">
          <li>{story.q}</li>
          <li>{story.k}</li>
        </ul>
        <p className="font-semibold text-warm-800">{story.conclusion}</p>
      </div>

      {outcome && story.moved === 'Q' && (
        <MixtureTable outcome={outcome} order={order} note={footnote(stress)} />
      )}

      {outcome && kMoved && (
        <div className="mt-4 border-t border-warm-200 pt-3">
          <h4 className="font-bold text-warm-800">
            Hve mikið breytist K?
            <ExtraMark afterWords className="ml-2 align-middle" />
          </h4>
          <p className="mt-1">
            <Unbroken
              text={`Hitinn fer úr {${printDecimal(constant!.temperatureC!)} °C} í {${printDecimal(outcome.temperatureAfterC!)} °C} og K úr {${show(outcome.kBefore)}} í {${show(outcome.kAfter)}}. Reiknað með {${deltaHText(outcome.deltaH!)}} úr myndunarvermum bókarinnar.`}
            />
          </p>
          <MixtureTable outcome={outcome} order={order} note={footnote(stress)} />
        </div>
      )}

      {outcome?.kUnknown && (
        <p className="mt-3">
          Gögn vantar til að reikna nýja K-gildið, svo hér er aðeins sýnt í hvora átt það breytist.
        </p>
      )}

      {constant && (
        <p className="mt-3 border-t border-warm-200 pt-2 text-xs text-warm-600">
          <Unbroken
            text={`K er hér ${KIND[constant.kind]}: {${show(constant.value)}}${
              constant.temperatureC === undefined ? '' : ` við {${constant.temperatureC} °C}`
            }. ${
              constant.reversedFrom
                ? `Heimildin skrifar jöfnuna í hina áttina, ${constant.reversedFrom}, og K er 1 deilt með því. `
                : ''
            }Heimild: ${constant.source}.`}
          />
        </p>
      )}
    </InfoBox>
  );
}

/** `Q = [NH₃]² / ([N₂]·[H₂]³)` with a break allowed at the division sign alone. */
function brokenAtSlash(expression: string): string {
  const [top, bottom] = expression.split(' / ');
  return bottom === undefined ? `{${top}}` : `{${top} /} {${bottom}}`;
}
