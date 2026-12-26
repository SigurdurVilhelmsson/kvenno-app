import { useEffect, useRef, useState, type ReactNode } from 'react';

import { EquationText } from '@shared/components';
import {
  focusTarget,
  isPhone,
  revealOnDesktop,
  revealSpan,
  useArmedAfter,
  useIsWide,
} from '@shared/utils';

import { SOLUBILITY_RULES } from '../data/ions';
import { SCENARIOS } from '../data/problems';
import { renderEquation, renderSide } from '../engine/precipitation';

/**
 * The three-equation ladder, revealed one rung at a time: the second half of
 * Skilja, after the rule sheet (`SkiljaScreen.tsx`).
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
 * The solubility table sits open beside the worked example, not behind a hint
 * button. The old game charged 50 points for a hint that was the answer
 * (`ORPHANED_GAMES_ASSESSMENT.md:548`); hints are never penalised here, so
 * there is no reason to hide the reference at all.
 *
 * A teaching page in the terms of `docs/game-ux-standard.md`: it opens with
 * Skilja's bar, whose position counts the rungs on from the rule sheet's
 * pages, `Áfram` opens the next rung and `Byrja` opens Æfa.
 */

const ORANGE =
  'w-full rounded-xl bg-kvenno-orange px-3 py-3 text-lg font-bold text-white transition-colors hover:bg-kvenno-orange-600';

interface Props {
  /** Skilja's bar at a page of it: `SkiljaScreen` holds the one bar of the three parts. */
  bar: (page: number) => ReactNode;
  /** The place of the first rung among Skilja's pages. */
  first: number;
  onComplete: () => void;
}

const WORKED = SCENARIOS.find((s) => s.id === 'pbno3-ki')!;

const STEPS = [
  {
    title: '1. Sameindajafna',
    blurb:
      'Fyrst eins og flöskurnar eru merktar: heil efnasambönd, stillt. (aq) þýðir uppleyst í vatni, (s) þýðir fast efni.',
  },
  {
    title: '2. Heildarjónajafna',
    blurb:
      'Uppleyst jónaefni er ekki heilt í vatninu — það er sundrað í lausar jónir. Skrifum þær allar. Botnfallið er fast og sundrast ekki, svo það stendur óbreytt.',
  },
  {
    title: '3. Nettójónajafna',
    blurb:
      'Sumar jónir standa óbreyttar beggja vegna örvarinnar. Þær heita meðjónir og þær gera ekkert — styttum þær út. Eftir stendur efnahvarfið sjálft.',
  },
] as const;

/** How many pages the ladder is: one for each rung. */
export const LADDER_STEPS = STEPS.length;

export function SkiljaLadder({ bar, first, onComplete }: Props) {
  const [step, setStep] = useState(0);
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
      <div
        className={`rounded-lg border-2 border-green-300 bg-green-50 p-4 phone:p-3 ${
          wide ? 'mb-4' : 'mt-6 phone:mt-3'
        }`}
      >
        <h3 className="mb-2 font-semibold text-green-900">Nettójónajafnan</h3>
        <p className="font-mono text-base text-green-900">{renderEquation(reaction.net)}</p>
        <p className="mt-3 text-sm text-green-800">
          Meðjónirnar hér eru {reaction.spectators.map((s) => s.formula).join(' og ')}. Þær voru í
          glasinu allan tímann og eru það enn — þær breyttust hvorki efnafræðilega né
          eðlisfræðilega, og þess vegna eiga þær ekki heima í jöfnunni.
        </p>
        <p className="mt-2 text-sm text-green-800">
          Taktu eftir hvað þetta þýðir: nettójónajafnan segir að{' '}
          <span className="font-mono">{renderSide(reaction.net.left)}</span> gefi botnfall{' '}
          <em>hvaðan sem jónirnar koma</em>. Það þarf hvorki að vera blý(II)nítrat né kalíumjoðíð —
          hvaða uppleysta blý- og joðíðsalt sem er gerir það sama.
        </p>
      </div>
    ) : null;

  const context = (
    <div
      className={`rounded-lg border border-warm-200 bg-warm-50 p-4 phone:mb-3 phone:p-3 ${
        wide ? 'mb-4' : 'mb-6'
      }`}
    >
      <p className="text-sm text-warm-700">{WORKED.context}</p>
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

  const rules = (
    <details
      className={`rounded-lg border border-warm-200 bg-white p-4 phone:p-3 ${
        wide ? 'mt-4' : 'mt-8 phone:mt-4'
      }`}
    >
      <summary className="cursor-pointer font-semibold text-warm-800 pointer-coarse:-my-2.5 pointer-coarse:py-2.5">
        Leysnireglurnar — hafðu þær opnar
      </summary>
      <ul className="mt-3 space-y-2 text-sm text-warm-700">
        {SOLUBILITY_RULES.map((r) => (
          <li key={r.id} className="border-l-4 border-warm-200 pl-3">
            <span className={r.soluble ? 'text-sky-800' : 'text-amber-800'}>{r.text}</span>{' '}
            <span className="text-warm-500">{r.exceptionText}</span>
          </li>
        ))}
      </ul>
    </details>
  );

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
            i <= step ? 'border-orange-300 bg-orange-50' : 'border-warm-200 bg-white opacity-40'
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
          Sama efnahvarfið, skrifað á þrjá vegu. Hver þeirra segir satt — en þær segja ekki það
          sama, og sú síðasta segir það sem raunverulega gerðist.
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
          <span className={spectators.has(t.species) ? 'text-warm-400 line-through' : ''}>
            {t.coefficient === 1 ? '' : t.coefficient}
            {t.species}({t.state})
          </span>
        </span>
      ));
    return (
      <>
        {side(reaction.complete.left)} → {side(reaction.complete.right)}
      </>
    );
  }
}
