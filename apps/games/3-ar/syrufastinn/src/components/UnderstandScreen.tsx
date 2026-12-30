/**
 * Part 1 — the ICE table, and where √(Ka·C) comes from.
 *
 * A walk-through, not a test. Kanna established that Ka is a constant recovered
 * from a measurement; this derives the expression that made it come out
 * constant, and then derives the approximation *from an assumption the student
 * can see stated*, so that the 5 % rule arrives as the condition on that
 * assumption rather than as a rule to memorise.
 *
 * The order is load-bearing: the exact expression first, the approximation
 * second and explicitly as a simplification. Teaching √(Ka·C) first and the
 * quadratic as an advanced afterthought is what produces students who cannot say
 * when the approximation stops working — which is the habit this game exists to
 * replace.
 *
 * One page per step under the section's bar (`docs/game-ux-standard.md`): each
 * ends in one orange "Áfram", and the last in "Byrja", since part 2 follows. The
 * chips are grey and open any step, which is also the way back to an earlier
 * one.
 */

import { useEffect, useRef } from 'react';

import { InfoBox, SectionBar, STEP_CHIP } from '@shared/components';
import { APPENDIX_D2_BASES } from '@shared/data/appendix-d';
import { useKept } from '@shared/hooks';
import {
  formatDecimal,
  formatScientific,
  isPhone,
  revealTop,
  usableArea,
  useArmedAfter,
  useIsPhone,
  useItemTop,
} from '@shared/utils';

import { MONOPROTIC_ACIDS } from '../data/acids';
import { percentDissociation } from '../engine/grade';
import { kaFromKb, kbFromKa, pKa, solveWeakAcid, solveWeakBase } from '../engine/ka';
import { KlofnunBar } from './KlofnunBar';
import { Prose } from './Prose';

const fmt = formatDecimal;

const STEPS = [
  'Efnajafnan',
  'ICE-taflan',
  'Sýrufastinn',
  'Nálgunin',
  '5 % reglan',
  'Basar og sölt',
] as const;

interface UnderstandScreenProps {
  onComplete: () => void;
  onBack: () => void;
}

export function UnderstandScreen({ onComplete, onBack }: UnderstandScreenProps) {
  const [step, setStep] = useKept('UnderstandScreen.step', 0);
  const phone = useIsPhone();

  // A step change from the buttons under the step would otherwise open the
  // next one already scrolled past its heading on a phone: its top comes back
  // under the header. Focus moves to the new step, which is named by its
  // heading, so a screen reader starts reading it rather than staying on the
  // button that was pressed.
  const stepRef = useItemTop<HTMLDivElement>(step);
  // A desktop window keeps what the game's own helper did there, at any width:
  // only a step whose top went up under the header moves the page.
  const shownStep = useRef(step);
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    const el = stepRef.current;
    if (!el || isPhone()) return;
    if (el.getBoundingClientRect().top < usableArea().top) revealTop(el, { anyWidth: true });
  }, [step, stepRef]);
  // A double tap on "Áfram" must not press the next one, or "Byrja".
  const armed = useArmedAfter(400, step);
  const last = step + 1 >= STEPS.length;

  // The worked example throughout: the one the whole platform already uses.
  const acid = MONOPROTIC_ACIDS.find((a) => a.id === 'ediksyra')!;
  const C = 0.1;
  const s = solveWeakAcid(acid.ka, C);
  const pct = percentDissociation(acid.ka, C);

  // Step 6: a weak base and the salts of weak acids and bases, at 0,10 M.
  const ammoniakKb = APPENDIX_D2_BASES.ammonia.kb;
  const base = solveWeakBase(ammoniakKb, C);
  const basePOH = -Math.log10(base.hApprox);
  const acetateKb = kbFromKa(acid.ka);
  const acetatePH = 14 + Math.log10(solveWeakAcid(acetateKb, C).hApprox);
  const ammoniumKa = kaFromKb(ammoniakKb);
  const ammoniumPH = -Math.log10(solveWeakAcid(ammoniumKa, C).hApprox);

  // The counter-example: the same acid thinned a hundredfold, where the rule fails. It was
  // another acid at another concentration, so what had carried the share over the limit was
  // not to be seen from the pair.
  const thinC = 0.001;
  const thin = solveWeakAcid(acid.ka, thinC);
  const thinPct = percentDissociation(acid.ka, thinC);

  return (
    <div className="mx-auto max-w-3xl">
      <SectionBar
        title="1. Sýrufastajafnan"
        onBack={onBack}
        position={{ current: step + 1, total: STEPS.length }}
      />

      <div className="rounded-lg bg-white p-4 shadow-md sm:p-6 md:p-8 phone:p-3">
        <h2 className="mb-2 text-xl font-bold text-warm-800 phone:mb-1 phone:text-base">
          Hvaðan jafnan kemur
        </h2>
        <p className="mb-6 text-warm-600 phone:mb-3">
          Dæmið í fyrstu fimm skrefunum er ediksýra, CH₃COOH.
        </p>

        {/* On a phone the five steps are one row: the current step is named and
            the others show their number, with the name kept for a screen reader.
            Five full labels were three rows of 44 px pills on a touch screen.
            The split is made in script, not CSS: an extra inline box around the
            name shifts its glyphs by a subpixel, and a desktop must not change. */}
        <ol className="mb-6 flex flex-wrap gap-2 phone:mb-3 phone:gap-1" aria-label="Skref">
          {STEPS.map((label, i) => (
            <li key={label}>
              <button
                type="button"
                onClick={() => setStep(i)}
                aria-current={i === step ? 'step' : undefined}
                className={`rounded-full border px-3 py-1 text-xs transition-colors pointer-coarse:min-h-11 pointer-coarse:px-4 pointer-coarse:text-sm phone:min-w-11 phone:px-2.5 phone:text-xs ${
                  i === step
                    ? STEP_CHIP.open
                    : i < step
                      ? STEP_CHIP.other
                      : 'border-warm-200 bg-warm-100 text-warm-600'
                }`}
              >
                {phone && i !== step ? (
                  <>
                    {i + 1}. <span className="sr-only">{label}</span>
                  </>
                ) : (
                  <>
                    {i + 1}. {label}
                  </>
                )}
              </button>
            </li>
          ))}
        </ol>

        <div
          ref={stepRef}
          role="group"
          aria-labelledby="skilja-step"
          className="fade-in min-h-[18rem]"
        >
          {step === 0 && (
            <div>
              <h3 id="skilja-step" className="mb-3 text-lg font-semibold text-warm-800">
                Sýran klofnar að hluta
              </h3>
              <div className="mb-4 rounded-lg bg-warm-50 p-4 text-center font-mono text-base text-warm-800 sm:text-lg">
                CH₃COOH ⇌ H⁺ + CH₃COO⁻
              </div>
              <p className="mb-3 text-warm-700">
                Örin snýr í báðar áttir og það er munurinn á veikri sýru og sterkri. Saltsýra er
                sterk og klofnar öll: 0,1 mól í lítra af lausn gefur 0,1 mól af H⁺. Ediksýra er veik
                og kemst í jafnvægi þar sem meirihlutinn er enn óklofinn.
              </p>
              <p className="text-warm-700">
                Hve stór hluti klofnar? Því svarar ein tala fyrir hverja sýru, sýrufastinn Ka, og
                næstu skref sýna hvernig.
              </p>
            </div>
          )}

          {step === 1 && (
            <div>
              <h3 id="skilja-step" className="mb-3 text-lg font-semibold text-warm-800">
                ICE: byrjun, breyting, jafnvægi
              </h3>
              <p className="mb-3 text-warm-700">
                Styrkur efnanna er settur upp í <strong>ICE-töflu</strong>. Nafnið er úr ensku:{' '}
                <i lang="en">initial</i>, <i lang="en">change</i> og <i lang="en">equilibrium</i>.
                Hér stendur x fyrir styrk þeirrar sýru sem klofnar.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-center text-sm">
                  <thead>
                    <tr className="border-b border-warm-200 text-warm-600">
                      <th scope="col" className="py-2 text-left font-normal">
                        Styrkur (M)
                      </th>
                      <th scope="col" className="py-2">
                        CH₃COOH
                      </th>
                      <th scope="col" className="py-2">
                        H⁺
                      </th>
                      <th scope="col" className="py-2">
                        CH₃COO⁻
                      </th>
                    </tr>
                  </thead>
                  <tbody className="font-mono">
                    <tr className="border-b border-warm-100">
                      <th scope="row" className="py-2 text-left font-sans text-warm-700">
                        Byrjun
                      </th>
                      <td className="py-2">0,100</td>
                      <td className="py-2">≈ 0</td>
                      <td className="py-2">0</td>
                    </tr>
                    <tr className="border-b border-warm-100">
                      <th scope="row" className="py-2 text-left font-sans text-warm-700">
                        Breyting
                      </th>
                      <td className="py-2">−x</td>
                      <td className="py-2">+x</td>
                      <td className="py-2">+x</td>
                    </tr>
                    <tr>
                      <th scope="row" className="py-2 text-left font-sans text-warm-700">
                        Jafnvægi
                      </th>
                      <td className="py-2 font-semibold">0,100 − x</td>
                      <td className="py-2 font-semibold">x</td>
                      <td className="py-2 font-semibold">x</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="mt-4 text-warm-700">
                Neðsta línan er sú sem reiknað er með. Sýran sem klofnaði er ekki lengur CH₃COOH og
                þess vegna stendur þar 0,100 − x en ekki 0,100. Á móti hefur myndast jafnmikið, x,
                af hvorri jón. Í byrjun er styrkur H⁺ nánast 0 (≈ 0), því hreint vatn gefur aðeins{' '}
                <span className="whitespace-nowrap">1,0 × 10⁻⁷ M</span>.
              </p>
            </div>
          )}

          {step === 2 && (
            <div>
              <h3 id="skilja-step" className="mb-3 text-lg font-semibold text-warm-800">
                Neðsta línan sett inn í Ka
              </h3>
              {/* Each side of an = stays whole, so a phone breaks the chain at an
                  equals sign rather than inside a fraction. */}
              <div className="mb-4 rounded-lg bg-warm-50 p-4 text-center font-mono text-warm-800">
                <span className="whitespace-nowrap">Ka = [H⁺][A⁻] / [HA]</span>{' '}
                <span className="whitespace-nowrap">= x · x / (C − x)</span>{' '}
                <span className="whitespace-nowrap">= x² / (C − x)</span>
              </div>
              <p className="mb-3 text-warm-700">
                HA stendur fyrir veika sýru, hér CH₃COOH, og A⁻ fyrir samoka basa hennar, CH₃COO⁻. C
                er upphafsstyrkur sýrunnar, hér 0,100 M.
              </p>
              <p className="mb-3 text-warm-700">
                Þetta er sama jafna og í Kanna. Þar var x þekkt, úr mældu pH, og Ka reiknað. Hér er
                Ka þekkt og x óþekkt. Þá er jöfnunni umraðað:
              </p>
              <div className="mb-3 rounded-lg bg-warm-50 p-4 text-center font-mono text-warm-800">
                x² + Ka·x − Ka·C = 0
              </div>
              <p className="text-warm-700">
                Þetta er annars stigs jafna þar sem x er óþekkta stærðin. Fyrir 0,100 M ediksýru
                gefur hún{' '}
                <span className="whitespace-nowrap">x = {formatScientific(s.hExact, 3)} M</span>,
                sem gefur pH <strong>{fmt(s.pH, 4)}</strong>.
              </p>
              <InfoBox heading="pKa er sama tala á lograkvarða" className="mt-4">
                <p className="mb-2 text-center font-mono text-base text-warm-800">pKa = −log Ka</p>
                <p>
                  Sýrufastar eru mjög misstórir, svo í töflum stendur oft pKa í stað Ka, á sama hátt
                  og pH í stað [H⁺]. Fyrir ediksýru er{' '}
                  <span className="whitespace-nowrap">
                    pKa = −log({formatScientific(acid.ka, 2)}) = {fmt(pKa(acid.ka), 2)}
                  </span>
                  . Því sterkari sem sýran er, því lægra er pKa.
                </p>
              </InfoBox>
            </div>
          )}

          {step === 3 && (
            <div>
              <h3 id="skilja-step" className="mb-3 text-lg font-semibold text-warm-800">
                Nálgunin og forsendan sem hún byggist á
              </h3>
              <p className="mb-3 text-warm-700">
                Annars stigs jafnan gefur alltaf rétt svar en það er seinlegt að leysa hana. Oft má
                stytta sér leið með einni <strong>forsendu</strong>:
              </p>
              <div className="mb-4 rounded-lg bg-warm-50 p-4 text-center text-warm-800">
                <span className="font-mono">x ≪ C</span>
                <span className="mt-1 block text-sm">
                  x er miklu minna en C, svo C − x er nánast C
                </span>
              </div>
              <p className="mb-3 text-warm-700">
                Þá má setja C í stað C − x undir strikið og eftir stendur (≈ merkir „um það bil
                jafnt og“):
              </p>
              <div className="mb-4 rounded-lg bg-warm-50 p-4 text-center font-mono text-warm-800">
                <span className="whitespace-nowrap">Ka ≈ x² / C &nbsp;→&nbsp;</span>{' '}
                <span className="whitespace-nowrap">x ≈ √(Ka · C)</span>
              </div>
              <p className="text-warm-700">
                Fyrir 0,100 M ediksýru gefur nálgunin pH <strong>{fmt(s.pHApprox, 4)}</strong> á
                móti {fmt(s.pH, 4)} úr annars stigs jöfnunni. Munurinn er aðeins{' '}
                {fmt(Math.abs(s.pH - s.pHApprox), 4)}, svo nálgunin dugir vel. Í bókinni stendur{' '}
                <strong>{fmt(s.pHApprox, 2)}</strong>, svar nálgunarinnar.
              </p>
            </div>
          )}

          {step === 4 && (
            <div>
              <h3 id="skilja-step" className="mb-3 text-lg font-semibold text-warm-800">
                5 % reglan: hvenær forsendan heldur
              </h3>
              <p className="mb-4 text-warm-700">
                Forsendan var að x væri miklu minna en C. Hlutfallið x / C er{' '}
                <strong>klofnunarhlutfallið</strong>, svo það segir til um hvort forsendan hélt.
                Venjan er að miða við 5 %: sé hlutfallið lægra má nota nálgunina.
              </p>

              <InfoBox heading="0,100 M ediksýra: forsendan heldur" className="mb-4">
                <KlofnunBar percent={pct} valid />
                <p className="mt-2">
                  {/* Three decimals, not two: 0,100 M ediksýra sits on a rounding
                      boundary, so to two decimals the roots print as 2,87 and 2,88,
                      and a gap of 0,003 would read as 0,01. */}
                  Nálgunin gefur pH {fmt(s.pHApprox, 3)} og annars stigs jafnan {fmt(s.pH, 3)}.
                  Munurinn er aðeins {fmt(Math.abs(s.pH - s.pHApprox), 3)}.
                </p>
              </InfoBox>

              <InfoBox heading="0,0010 M ediksýra: forsendan heldur ekki">
                <KlofnunBar percent={thinPct} valid={false} />
                <p className="mt-2">
                  Nú gefur nálgunin pH {fmt(thin.pHApprox, 3)} en annars stigs jafnan{' '}
                  {fmt(thin.pH, 3)}. Munurinn, {fmt(Math.abs(thin.pH - thin.pHApprox), 3)}, sést í
                  svari með tveimur aukastöfum. Þá þarf að leysa annars stigs jöfnuna.
                </p>
              </InfoBox>

              <p className="mt-4 text-warm-700">
                Þetta er sama sýran með sama Ka. Það var þynningin sem hækkaði klofnunarhlutfallið
                og færði það yfir mörkin, eins og súlurnar í Kanna sýndu.
              </p>
            </div>
          )}

          {step === 5 && (
            <div>
              <h3 id="skilja-step" className="mb-3 text-lg font-semibold text-warm-800">
                Veikir basar og vatnsrof salta
              </h3>
              <p className="mb-3 text-warm-700">
                Veikur basi tekur við róteind frá vatni og þá myndast OH⁻ í stað H⁺:
              </p>
              <div className="mb-4 rounded-lg bg-warm-50 p-4 text-center font-mono text-warm-800">
                <span className="block">NH₃ + H₂O ⇌ NH₄⁺ + OH⁻</span>
                <span className="block whitespace-nowrap">Kb = [NH₄⁺][OH⁻] / [NH₃]</span>
              </div>
              <p className="mb-3 text-warm-700">
                Reikningurinn er sá sami, nema x er nú [OH⁻]. Fyrir 0,10 M ammóníak er{' '}
                <Prose text={`{Kb = ${formatScientific(ammoniakKb, 2)}}`} />:
              </p>
              <div className="mb-4 rounded-lg bg-warm-50 p-4 text-center font-mono text-warm-800 phone:px-2 phone:text-sm">
                <span className="block whitespace-nowrap">
                  x = √(Kb · C) = {formatScientific(base.hApprox, 3)} M
                </span>
                <span className="block whitespace-nowrap">pOH = −log x = {fmt(basePOH, 2)}</span>
                <span className="block whitespace-nowrap">
                  pH = 14,00 − pOH = <strong>{fmt(14 - basePOH, 2)}</strong>
                </span>
              </div>
              <p className="mb-2 text-warm-700">
                Lausnir salta geta líka verið súrar eða basískar. Jónir sem koma frá sterkri sýru
                eða sterkum basa, eins og Cl⁻ og Na⁺, hafa engin áhrif á pH og kallast hér meðjónir.
                Jón sem kemur frá veikri sýru er samoka basi hennar og jón sem kemur frá veikum basa
                er samoka sýra hans. Dæmi um þrjár 0,10 M lausnir:
              </p>
              <ul className="mb-4 space-y-2 text-sm text-warm-700">
                <li className="rounded-lg border border-warm-200 bg-warm-50 p-3">
                  <strong>Natríumasetat:</strong> Na⁺ er meðjón; asetatjónin er samoka basi
                  ediksýru, með{' '}
                  <Prose text={`Kb = {Kw / Ka} = ${formatScientific(acetateKb, 2)}`} />. Lausnin er
                  basísk, pH {fmt(acetatePH, 2)}.
                </li>
                <li className="rounded-lg border border-warm-200 bg-warm-50 p-3">
                  <strong>Ammóníumklóríð:</strong> Cl⁻ er meðjón; ammóníumjónin er samoka sýra
                  ammóníaks, með{' '}
                  <Prose text={`Ka = {Kw / Kb} = ${formatScientific(ammoniumKa, 2)}`} />. Lausnin er
                  súr, pH {fmt(ammoniumPH, 2)}.
                </li>
                <li className="rounded-lg border border-warm-200 bg-warm-50 p-3">
                  <strong>Natríumklóríð:</strong> báðar jónirnar eru meðjónir, svo lausnin er
                  hlutlaus, pH 7.
                </li>
              </ul>
              <p className="text-warm-700">
                Þegar jónir úr salti hvarfast svona við vatn heitir það{' '}
                <strong>vatnsrof salta</strong>. Fyrir samoka par gildir Ka · Kb = Kw, svo því
                veikari sem sýran er, því sterkari er samoka basi hennar.
              </p>
            </div>
          )}
        </div>

        {/* Separate keyed buttons, so the one that replaces "Áfram" on the last
            step is a new element, not the same one relabelled. */}
        {last ? (
          <button
            key="finish"
            type="button"
            onClick={armed(onComplete)}
            className="game-btn mt-6 w-full rounded-xl bg-kvenno-orange-600 px-4 py-3 font-bold text-white hover:bg-kvenno-orange-700 phone:mt-4"
          >
            Byrja
          </button>
        ) : (
          <button
            key="next"
            type="button"
            onClick={armed(() => setStep(step + 1))}
            className="game-btn mt-6 w-full rounded-xl bg-kvenno-orange-600 px-4 py-3 font-bold text-white hover:bg-kvenno-orange-700 phone:mt-4"
          >
            Áfram
          </button>
        )}
      </div>
    </div>
  );
}
