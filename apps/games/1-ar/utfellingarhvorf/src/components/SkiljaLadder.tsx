import { useEffect, useRef, type ReactNode } from 'react';

import { EquationText, InfoBox } from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  focusTarget,
  isPhone,
  revealOnDesktop,
  revealSpan,
  useArmedAfter,
  useIsWide,
} from '@shared/utils';

import { SCENARIOS } from '../data/problems';
import { renderEquation } from '../engine/precipitation';
import { Leysnireglur } from './Leysnireglur';

/**
 * The three-equation ladder, revealed one rung at a time: the second half of
 * part 1, after the rule sheet (`SkiljaScreen.tsx`).
 *
 * **This is the lesson the platform never had.** Net ionic equations were
 * absent from all three years, and the old `jonir-i-lausn` printed its eight of
 * them as post-answer decoration — display, not teaching
 * (`docs/FEBRUARY-DECISIONS-RECOVERED.md:234`). Here the ladder is the lesson:
 *
 *  1. **Sameindajafna** — the bottles as labelled
 *  2. **Heildarjónajafna** — every dissolved salt is really loose ions, so write them
 *  3. **Nettójónajafna** — cross out what is identical on both sides
 *
 * Step 3 is subtraction, and showing it as subtraction is the whole point: the
 * spectators are struck through in place before they disappear, so the student
 * sees where the short equation came from rather than being handed it.
 *
 * The solubility table (`Leysnireglur.tsx`) stands under the worked example, not
 * behind a hint button. The old game charged 50 points for a hint that was the answer
 * (`ORPHANED_GAMES_ASSESSMENT.md:548`); hints are never penalised here, so
 * there is no reason to hide the reference at all.
 *
 * A teaching page in the terms of `docs/game-ux-standard.md`: it opens with
 * part 1's bar, whose position counts the rungs on from the rule sheet's
 * pages, `Áfram` opens the next rung and `Byrja` opens part 2.
 */

const ORANGE =
  'w-full rounded-xl bg-kvenno-orange-600 px-3 py-3 text-lg font-bold text-white transition-colors hover:bg-kvenno-orange-700';

interface Props {
  /** Part 1's bar at a page of it: `SkiljaScreen` holds the one bar of its three sections. */
  bar: (page: number) => ReactNode;
  /** The place of the first rung among part 1's pages. */
  first: number;
  onComplete: () => void;
}

const WORKED = SCENARIOS.find((s) => s.id === 'pbno3-ki')!;

const STEPS = [
  {
    title: '1. Sameindajafna',
    blurb:
      'Fyrst eins og flöskurnar eru merktar: hvert efni með heilli formúlu, þótt jónaefni séu ekki sameindir. (aq) þýðir uppleyst í vatni og (s) þýðir fast efni.',
  },
  {
    title: '2. Heildarjónajafna',
    blurb:
      'Uppleyst jónaefni er ekki heilt í vatninu: það hefur klofnað í lausar jónir. Skrifum þær allar. Botnfallið er fast efni og klofnar ekki, svo það stendur óbreytt.',
  },
  {
    title: '3. Nettójónajafna',
    blurb:
      'Sumar jónir eru eins beggja vegna örvarinnar. Þær heita meðjónir og taka ekki þátt í hvarfinu, svo þær styttast út. Hér eru þær yfirstrikaðar. Það sem eftir stendur er nettójónajafnan.',
  },
] as const;

/** How many pages the ladder is: one for each rung. */
export const LADDER_STEPS = STEPS.length;

export function SkiljaLadder({ bar, first, onComplete }: Props) {
  const [step, setStep] = useKept('SkiljaLadder.step', 0);
  const { reaction } = WORKED;
  const spectators = new Set(reaction.spectators.map((s) => s.formula));

  // `Áfram` opens the next rung above the button. On a phone the rung
  // just opened comes into view with the button under it (design §4), and where
  // the two do not fit together the rung's top is brought under the header and
  // the student reads down to the button. Focus moves to the rung, which is what
  // changed; the button stays where it was. A desktop window keeps what the
  // game's own helper did there: the rung, brought into view if it is not.
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);
  const actionRef = useRef<HTMLDivElement>(null);
  const shownStep = useRef(step);
  useEffect(() => {
    if (step === shownStep.current) return;
    shownStep.current = step;
    const rung = stepRefs.current[step];
    if (isPhone()) revealSpan(actionRef.current, [rung]);
    else revealOnDesktop(rung);
    focusTarget(rung);
  }, [step]);

  // `Áfram` and `Byrja` are separate buttons, and neither takes a press within
  // 400 ms of appearing or of opening a rung: a double tap cannot open the next
  // rung unread, or leave the phase from the last.
  const armed = useArmedAfter(400, step);
  const wide = useIsWide();

  const summary =
    step === STEPS.length - 1 ? (
      <InfoBox heading="Nettójónajafnan" level={3} className={wide ? 'mb-4' : 'mt-6 phone:mt-3'}>
        <p className="font-mono text-base text-warm-900">
          <EquationText equation={renderEquation(reaction.net)} />
        </p>
        <p className="mt-2">
          Meðjónirnar hér eru {reaction.spectators.map((s) => s.formula).join(' og ')}. Þær eru
          lausar í vatninu bæði fyrir og eftir hvarfið, svo þær eru ekki í jöfnunni.
        </p>
        <p className="mt-2">
          Jafnan segir að Pb²⁺ og I⁻ myndi botnfall, hvaðan sem jónirnar koma. Öll auðleyst blýsölt
          og joðíðsölt gefa því sama botnfall þegar lausnum þeirra er hellt saman.
        </p>
      </InfoBox>
    ) : null;

  const context = (
    <div
      className={`rounded-lg border border-warm-200 bg-warm-50 p-4 phone:mb-3 phone:p-3 ${
        wide ? 'mb-4' : 'mb-6'
      }`}
    >
      <p className="text-sm text-warm-700">
        Blý(II)nítratlausn og kalíumjoðíðlausn er hellt saman. {WORKED.context}
      </p>
    </div>
  );

  const action = (
    <div
      ref={actionRef}
      className={wide ? '' : 'mt-8 border-t border-warm-200 pt-6 phone:mt-4 phone:pt-3'}
    >
      {/* Two elements, not one relabelled: `Byrja` is a new button under the
          finger, so it starts unarmed. */}
      {step < STEPS.length - 1 ? (
        <button
          key="next"
          type="button"
          onClick={armed(() => setStep(step + 1))}
          className={ORANGE}
        >
          Áfram
        </button>
      ) : (
        <button key="onward" type="button" onClick={armed(onComplete)} className={ORANGE}>
          Byrja
        </button>
      )}
    </div>
  );

  const rules = <Leysnireglur className={wide ? 'mt-4' : 'mt-8 phone:mt-4'} />;

  const ladder = (
    <div className="space-y-4 phone:space-y-3">
      {STEPS.map((s, i) => (
        <div
          key={s.title}
          ref={(el) => {
            stepRefs.current[i] = el;
          }}
          role="group"
          aria-labelledby={`skilja-step-${i}`}
          className={`rounded-lg border-2 p-4 transition-opacity phone:p-3 ${
            i <= step ? 'border-warm-300 bg-white' : 'border-warm-200 bg-warm-50 opacity-40'
          }`}
        >
          <h3 id={`skilja-step-${i}`} className="mb-2 font-semibold text-warm-800">
            {s.title}
          </h3>
          {i <= step && (
            <>
              <p className="mb-3 text-sm text-warm-700 phone:mb-2">{s.blurb}</p>
              <p className="overflow-x-auto font-mono text-sm text-warm-900 md:text-base">
                {i === 0 && <EquationText equation={renderEquation(reaction.molecular)} />}
                {i === 1 && <EquationText equation={renderEquation(reaction.complete)} />}
                {i === 2 && <StruckThrough />}
              </p>
            </>
          )}
        </div>
      ))}
    </div>
  );

  return (
    <div className={`mx-auto ${wide ? 'max-w-5xl' : 'max-w-3xl'}`}>
      {bar(first + step)}

      <div className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
        <h2 className="mb-3 text-lg font-bold text-warm-800 phone:mb-2 phone:text-base">
          Þrjár jöfnur, ein saga
        </h2>

        <p className="mb-6 text-warm-700 phone:mb-3">
          Hér er sama efnahvarfið skrifað á þrjá vegu. Allar jöfnurnar eru réttar, en sú síðasta
          sýnir aðeins þær jónir sem breytast.
        </p>

        {wide ? (
          // On a laptop the ladder is on the left; what is poured, what the
          // ladder leads to, the way on and the rules are on the right, so the
          // button is on screen at every rung.
          <div className="grid grid-cols-2 items-start gap-6">
            <div className="min-w-0">{ladder}</div>
            <div className="min-w-0">
              {context}
              {summary}
              {action}
              {rules}
            </div>
          </div>
        ) : (
          <>
            {context}
            {ladder}
            {summary}
            {action}
            {rules}
          </>
        )}
      </div>
    </div>
  );

  /**
   * The complete ionic equation with the spectators struck through, which is
   * the picture of step 3 rather than its result.
   */
  function StruckThrough() {
    const side = (terms: typeof reaction.complete.left) =>
      terms.map((t, i) => (
        <span key={`${t.species}-${i}`}>
          {i > 0 && ' + '}
          <span className={spectators.has(t.species) ? 'text-warm-500 line-through' : ''}>
            {t.coefficient === 1 ? '' : t.coefficient}
            {t.species}({t.state})
          </span>
        </span>
      ));
    return (
      <>
        {/* It breaks at its arrow only, as `EquationText` does. */}
        <span className="inline-block">{side(reaction.complete.left)} →</span>{' '}
        <span className="inline-block">{side(reaction.complete.right)}</span>
      </>
    );
  }
}
