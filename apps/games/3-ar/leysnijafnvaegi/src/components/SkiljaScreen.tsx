import { useLayoutEffect, useRef } from 'react';

import { InfoBox, SectionBar } from '@shared/components';
import { useKept } from '@shared/hooks';
import { focusTarget, revealSpan, useArmedAfter } from '@shared/utils';

import { saltBy } from '../data/salts';
import {
  dissolutionEquation,
  formatScientific,
  kspExpression,
  molarSolubility,
} from '../engine/ksp';
import { Sci } from './Sci';

/**
 * Part 1 — from the dissolution equation to a molar solubility, one rung at a
 * time.
 *
 * **Worked on Ag₂CrO₄ deliberately.** A 1:1 salt lets a student write
 * `s = √Ksp`, get the right answer, and learn nothing transferable — and then
 * fail on the next question. Silver chromate is 2:1, so the square root is
 * wrong by a factor of sixty, and the only way through is to write each ion's
 * concentration out. The contrast panel at the end shows both numbers side by side,
 * because seeing the wrong method's answer is what makes the right one stick.
 */

interface Props {
  onComplete: () => void;
  onBack: () => void;
}

const SALT = saltBy('Ag₂CrO₄');

export function SkiljaScreen({ onComplete, onBack }: Props) {
  const [step, setStep] = useKept('SkiljaScreen.step', 0);
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);
  const onwardRef = useRef<HTMLButtonElement>(null);
  const shownStep = useRef(step);
  const s = molarSolubility(SALT);

  // Each `Áfram` opens the next rung above the button. Focus moves to the
  // new rung (a group named by its heading), since the button just pressed may
  // be gone; on a phone the rung is brought in down to the button where both
  // fit, or from its heading where they do not (design §3 Reading).
  useLayoutEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    const rung = stepRefs.current[step];
    focusTarget(rung);
    revealSpan(onwardRef.current, [rung]);
  }, [step]);
  // A double tap on `Áfram` must not press the next one, or `Byrja`.
  const armed = useArmedAfter(400, step);
  const naive = Math.sqrt(SALT.ksp);
  // "um 60 sinnum": to one figure, so it holds for the two numbers as they are printed.
  const wrongBy = Number((s / naive).toPrecision(1));

  const steps = [
    {
      title: '1. Skrifaðu upplausnarjöfnuna',
      body: 'Fast efni er í jafnvægi við jónir sínar í lausninni. Stuðullinn 2 segir að hver formúlueining af Ag₂CrO₄ gefi tvær silfurjónir.',
      content: dissolutionEquation(SALT),
    },
    {
      title: '2. Skrifaðu leysnimargfeldið',
      body: 'Hver jón fer í veldi sem er stuðullinn hennar í jöfnunni. Fasta efnið er ekki með, því styrkur þess er alltaf sá sami.',
      content: kspExpression(SALT),
    },
    {
      title: '3. Settu mólarleysnina inn',
      body: 'Mólarleysnin s segir hve mörg mól af saltinu leysast upp í einum lítra af lausn. Þá verða 2s mól af silfurjónum og s mól af krómatjónum í lítranum.',
      content: (
        <>
          <span className="block">[Ag⁺] = 2s, [CrO₄²⁻] = s</span>
          <span className="whitespace-nowrap">Ksp = (2s)² · s</span>{' '}
          <span className="whitespace-nowrap">= 4s² · s</span>{' '}
          <span className="whitespace-nowrap">= 4s³</span>
        </>
      ),
    },
    {
      title: '4. Finndu s',
      body: 'Deildu fyrst með 4. Taktu svo þriðju rótina, því s er í þriðja veldi.',
      // Held together in three pieces, so a phone breaks the line at an
      // equals sign and never inside a number.
      content: (
        <>
          <span className="whitespace-nowrap">s = ∛(Ksp / 4)</span>{' '}
          <span className="whitespace-nowrap">= ∛({formatScientific(SALT.ksp)} / 4)</span>{' '}
          <span className="whitespace-nowrap">= {formatScientific(s)} M</span>
        </>
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-3xl">
      <SectionBar
        title="1. Frá Ksp til mólarleysni"
        onBack={onBack}
        position={{ current: step + 1, total: steps.length }}
      />
      <div className="rounded-lg bg-white p-4 shadow-md sm:p-6 md:p-8 phone:p-3">
        <h2 className="mb-4 text-xl font-bold text-warm-800 sm:text-2xl phone:mb-2 phone:text-base">
          Frá Ksp til mólarleysni
        </h2>

        <p className="mb-6 text-warm-700 phone:mb-3">
          Dæmið er silfurkrómat, <span className="font-mono">Ag₂CrO₄</span>. Í því er hlutfall
          jónanna 2:1, svo það þarf svolítið meiri reikning en silfurklóríð. Sama aðferð virkar
          fyrir öll söltin.
        </p>

        <div className="space-y-4 phone:space-y-3">
          {steps.map((s2, i) => (
            <div
              key={s2.title}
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
                {s2.title}
              </h3>
              {i <= step && (
                <>
                  <p className="mb-3 text-sm text-warm-700">{s2.body}</p>
                  <p className="overflow-x-auto font-mono text-sm text-warm-900 md:text-base">
                    {s2.content}
                  </p>
                </>
              )}
            </div>
          ))}
        </div>

        {step === steps.length - 1 && (
          <InfoBox level={3} heading="Hvers vegna ekki kvaðratrótin?" className="mt-6 phone:mt-3">
            <p>
              Í salti með hlutfallinu 1:1 er{' '}
              <span className="whitespace-nowrap">Ksp = s · s = s²</span> og þá er s = √Ksp. Hér er
              Ksp = 4s³. Kvaðratrótin gæfi <Sci value={naive} unit="M" />, sem er um {wrongBy}{' '}
              sinnum of lítið.
            </p>
            <p className="mt-2">
              Almenna reglan: ef hver eining af saltinu gefur x katjónir og y anjónir, er{' '}
              <span className="whitespace-nowrap font-mono">
                Ksp = x<sup>x</sup> · y<sup>y</sup> · s<sup>x + y</sup>
              </span>
              .
            </p>
          </InfoBox>
        )}

        {/* What Kanna let the student see and did not explain: it opens with the last rung. */}
        {step === steps.length - 1 && (
          <InfoBox
            level={3}
            heading="Samjónahrif: hvers vegna leysnin minnkar"
            className="mt-4 phone:mt-3"
          >
            <p>
              Ksp breytist ekki þótt jón sé bætt við. Þegar styrkur annarrar jónarinnar eykst verður
              styrkur hinnar að minnka, svo að margfeldið haldist það sama. Þess vegna leysist um{' '}
              <span className="whitespace-nowrap">7 000</span> sinnum minna af silfurklóríði í 0,10
              M NaCl-lausn en í hreinu vatni.
            </p>
            <p className="mt-2">
              Þetta er lögmál Le Chateliers: jafnvægið hliðrast frá jóninni sem bætt er við. Þú
              hefur séð sams konar dæmi í viðfangsefninu Hliðrun jafnvægis.
            </p>
          </InfoBox>
        )}

        {/* One orange way on, as on every teaching page (docs/game-ux-standard.md):
            "Áfram" to the next rung, and "Byrja" from the last, since part 2
            follows. Separate keyed buttons, so the one that replaces "Áfram" is
            a new element, not the same one relabelled. */}
        {step < steps.length - 1 ? (
          <button
            key="next-step"
            ref={onwardRef}
            type="button"
            onClick={armed(() => setStep(step + 1))}
            className="game-btn mt-6 w-full rounded-xl bg-kvenno-orange-600 px-4 py-3 font-bold text-white hover:bg-kvenno-orange-700 phone:mt-4"
          >
            Áfram
          </button>
        ) : (
          <button
            key="onward"
            ref={onwardRef}
            type="button"
            onClick={armed(onComplete)}
            className="game-btn mt-6 w-full rounded-xl bg-kvenno-orange-600 px-4 py-3 font-bold text-white hover:bg-kvenno-orange-700 phone:mt-4"
          >
            Byrja
          </button>
        )}
      </div>
    </div>
  );
}
