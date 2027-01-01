import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';

import { EquationText, InfoBox, SectionBar, Unbroken } from '@shared/components';
import {
  equationOf,
  kcExpression,
  kpExpression,
  omittedFromK,
  reverseReaction,
  R_GAS,
  scaleReaction,
  type Reaction,
} from '@shared/engine/equilibrium';
import { useKept } from '@shared/hooks';
import {
  focusTarget,
  formatDecimal,
  revealSpan,
  useArmedAfter,
  useRevealTopOnDesktop,
} from '@shared/utils';

import {
  SMALL_LINES,
  SMALL_PERCENT,
  SMALL_REACTION,
  SMALL_START_WRITTEN,
  TABLE_END,
  TABLE_K,
  TABLE_LINES,
  TABLE_REACTION,
  TABLE_ROWS,
} from '../data/ice-example';
import { reactionBy } from '../data/reactions';
import { deltaNLine, kelvinLine, kpLine, written, writtenK } from '../engine/written';
import { CHIP } from './practice';

/**
 * Part 1 — what K is, how it is written, and what it is used for.
 *
 * The order is the book's: write the expression, see solids drop out of it, write the constant
 * with pressures, meet Q as the same expression away from equilibrium, combine equations, and
 * last the ICE table, which part 3 is all about. Until 2026-12-27 the table and the five per cent
 * rule were named on the menu and used in part 3, and explained nowhere.
 *
 * **No example here is an item of part 2 or part 3** (`worked-examples.test.ts`). Four of them were:
 * three expressions, a Kp and two of the coupled constants stood here worked out before the
 * practice asked for them.
 *
 * **Nothing here leans on a later game.** This one comes second in the third year, before
 * Hliðrun jafnvægis and Leysnijafnvægi, so a sentence may point on to them and never back.
 *
 * A teaching page in six steps (`docs/game-ux-standard.md`): the bar counts
 * the steps, each ends in one orange "Áfram", and the last in "Byrja", since
 * practice follows. Nothing here is a verdict, so nothing is green or red, and a box is plain
 * unless it opens on `Mundu` or `Athugaðu` (`InfoBox`).
 */

const so2 = reactionBy('so2-so3');
const so2K = so2.constant!.value;
const kobolt = reactionBy('kobolt-koloxid');
const ammoniumklorid = reactionBy('ammoniumklorid');
const cs2 = reactionBy('kolefnistvisulfid');
const cs2Kc = cs2.constant!.value;
const cs2Celsius = cs2.constant!.temperatureC!;
const vatnsgas = reactionBy('vatnsgas');

/** What a step is worked on: an equation, its expression, the sums under it. */
function Example({ heading, children }: { heading?: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border-2 border-warm-200 bg-warm-50 p-4 sm:p-5 phone:p-3">
      {heading && <p className="mb-2 text-sm font-semibold text-warm-800">{heading}</p>}
      {children}
    </div>
  );
}

function Equation({ reaction }: { reaction: Reaction }) {
  return (
    <p className="mb-2 font-mono text-warm-800">
      <EquationText equation={equationOf(reaction)} />
    </p>
  );
}

function Expression({ children }: { children: ReactNode }) {
  return <p className="font-mono font-semibold text-kvenno-orange-700">{children}</p>;
}

interface Props {
  onComplete: () => void;
  onBack: () => void;
}

const STEPS = [
  'Stuðlarnir verða veldisvísar',
  'Föst efni og hreinir vökvar detta út',
  'Kc og Kp: styrkur eða þrýstingur',
  'Q er sama stæðan, utan jafnvægis',
  'Þrjár aðgerðir á jöfnu',
  'ICE-tafla: hvar endar blandan?',
] as const;

export function SkiljaScreen({ onComplete, onBack }: Props) {
  const [step, setStep] = useKept('SkiljaScreen.step', 0);
  const stepsRef = useRef<HTMLOListElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const onwardRef = useRef<HTMLButtonElement>(null);
  const shownStep = useRef(step);
  const labelId = useId();

  // "Áfram" sits at the foot of a step taller than a phone screen, so the next
  // step would otherwise open with its first paragraphs scrolled away. Focus
  // moves to the new step, a group named by its label in the strip, since the
  // button just pressed may be gone. On a phone the step is brought in down to
  // its button where both fit, or from its first line where they do not
  // (design §3 Reading).
  useLayoutEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    focusTarget(sectionRef.current);
    revealSpan(onwardRef.current, [stepsRef.current, sectionRef.current]);
  }, [step]);
  // A desktop window keeps what the game's own helper did there: the strip
  // back under the header if it had scrolled above it.
  useRevealTopOnDesktop(stepsRef, step);
  // A double tap on "Áfram" must not press the next one, or "Byrja".
  const armed = useArmedAfter(400, step);

  const last = step + 1 >= STEPS.length;

  return (
    <div className="mx-auto max-w-3xl">
      <SectionBar
        title="1. Stæðan fyrir K"
        onBack={onBack}
        position={{ current: step + 1, total: STEPS.length }}
      />
      <div className="rounded-lg bg-white p-4 shadow-md sm:p-6 md:p-8 phone:p-3">
        {/* Below `md` only the current step is named and the rest are numbers:
            six full labels wrap to six rows on a phone and push every
            step's content a third of the way down the screen, and to three
            rows on a phone held sideways, where the screen is 360 px tall. */}
        <ol ref={stepsRef} className="mb-6 flex flex-wrap gap-2 text-xs phone:mb-3">
          {STEPS.map((label, i) => (
            <li
              key={label}
              id={i === step ? labelId : undefined}
              className={`rounded-full border px-3 py-1 ${
                i === step
                  ? CHIP.open
                  : i < step
                    ? CHIP.other
                    : 'border-warm-200 bg-warm-100 text-warm-600'
              }`}
            >
              {i + 1}.<span className={i === step ? undefined : 'hidden md:inline'}> {label}</span>
            </li>
          ))}
        </ol>

        <section
          key={step}
          ref={sectionRef}
          role="group"
          aria-labelledby={labelId}
          className="space-y-4 text-warm-700 phone:space-y-3"
        >
          {step === 0 && (
            <>
              <p>
                Jafnvægisfastinn er eitt brot. Styrkir myndefnanna eru í teljaranum og styrkir
                hvarfefnanna í nefnaranum og{' '}
                <strong>stuðullinn úr stilltu jöfnunni verður veldisvísir</strong>.
              </p>
              <Example>
                <Equation reaction={so2} />
                <Expression>{kcExpression(so2)}</Expression>
              </Example>
              <p>
                Stuðullinn 2 við SO₃ og SO₂ margfaldar ekki styrkinn heldur setur hann í annað
                veldi. Ef [SO₃] tvöfaldast fjórfaldast því teljarinn. Stuðullinn við O₂ er 1 og þá
                er enginn veldisvísir skrifaður.
              </p>
              <p>
                Litla c-ið í Kc segir að stæðan sé skrifuð með styrkjum. Oft er því sleppt og aðeins
                skrifað K.
              </p>
            </>
          )}

          {step === 1 && (
            <>
              <p>
                Fast efni og hreinn vökvi fara <strong>ekki</strong> í stæðuna. Styrkur þeirra er
                eiginleiki efnisins sjálfs og breytist ekki þegar hvarfið gengur: stór klumpur af
                kóbalti er jafnþéttur og lítill klumpur.
              </p>
              <p className="text-sm">
                Hamurinn stendur í sviga á eftir efninu: (s) er fast efni, (l) hreinn vökvi, (g) gas
                og (aq) efni uppleyst í vatni.
              </p>
              <Example>
                <Equation reaction={kobolt} />
                <Expression>{kcExpression(kobolt)}</Expression>
                <p className="mt-2 text-sm">
                  {omittedFromK(kobolt)
                    .map((s) => s.formula)
                    .join(' og ')}{' '}
                  eru föst efni og detta út. Eftir standa gösin tvö.
                </p>
              </Example>
              <Example>
                <Equation reaction={ammoniumklorid} />
                <Expression>{kcExpression(ammoniumklorid)}</Expression>
                <p className="mt-2 text-sm">
                  Eina hvarfefnið er fast. Þá er enginn nefnari og K er margfeldi styrks
                  myndefnanna.
                </p>
              </Example>
            </>
          )}

          {step === 2 && (
            <>
              <p>
                Fyrir gashvörf má skrifa fastann með styrkjum (Kc) eða með hlutþrýstingi (Kp), það
                er þrýstingi hverrar gastegundar í blöndunni. Báðir fastarnir lýsa sama jafnvæginu,
                en tölurnar eru oftast ólíkar, því styrkurinn er í M en þrýstingurinn í atm.
                Fastarnir eru sjálfir skrifaðir án einingar. Sambandið á milli þeirra leiðir af
                kjörgaslögmálinu.
              </p>
              <Example>
                <Expression>
                  Kp = Kc · (R·T)<sup>Δn</sup>
                </Expression>
                <p className="mt-2 text-sm">
                  Δn er <strong>mól af gasi</strong> í myndefnum mínus mól af gasi í hvarfefnum.
                  Aðeins gas er talið með. R er{' '}
                  <Unbroken text={`{${formatDecimal(R_GAS)} L·atm/(mól·K)}`} /> og T er hitastigið í
                  kelvin.
                </p>
              </Example>
              <Example>
                <Equation reaction={cs2} />
                <p className="font-mono text-sm">{kpExpression(cs2)}</p>
                <div className="mt-2 space-y-1 font-mono text-sm">
                  <p>
                    <Unbroken text={`{Kc = ${writtenK(cs2Kc)}} {við ${cs2Celsius} °C}`} />
                  </p>
                  <p>{deltaNLine(cs2)}</p>
                  <p>{kelvinLine(cs2Celsius)}</p>
                  <p className="font-semibold text-kvenno-orange-700">
                    <Unbroken text={kpLine(cs2, cs2Kc, cs2Celsius)} />
                  </p>
                </div>
              </Example>
              <InfoBox heading="Þegar Δn er núll">
                Þá er (R·T)⁰ = 1, svo Kp og Kc eru sama talan. Það gerist þegar jafnmörg mól af gasi
                eru beggja vegna, til dæmis í vatnsgashvarfinu.
              </InfoBox>
            </>
          )}

          {step === 3 && (
            <>
              <p>
                <strong>Hvarfstuðullinn</strong> Q er sama stæðan og K, með sömu efnum og sömu
                veldisvísum. Munurinn er hvenær hún er reiknuð: K á við blöndu í jafnvægi, Q á við
                hvaða blöndu sem er.
              </p>
              <Example>
                <Equation reaction={vatnsgas} />
                <p className="font-mono">{kcExpression(vatnsgas).replace('Kc', 'Q')}</p>
              </Example>
              <div className="grid gap-3 md:grid-cols-3">
                <InfoBox heading="Q < K">
                  Of lítið er af myndefnum. Hvarfið gengur áfram, til hægri, þar til Q hefur hækkað
                  upp í K.
                </InfoBox>
                <InfoBox heading="Q > K">
                  Of mikið er af myndefnum. Hvarfið gengur afturábak, til vinstri, þar til Q hefur
                  lækkað niður í K.
                </InfoBox>
                <InfoBox heading="Q = K">
                  Jafnvægi. Hvarfið gengur enn í báðar áttir, en jafnhratt, svo styrkirnir breytast
                  ekki.
                </InfoBox>
              </div>
              <p>
                Ef efni er bætt út í blöndu í jafnvægi breytist Q en ekki K. Hvarfið gengur þá þar
                til Q er aftur orðið jafnt K. Um það er viðfangsefnið Hliðrun jafnvægis.
              </p>
            </>
          )}

          {step === 4 && (
            <>
              <p>
                Stundum er K ekki þekkt fyrir jöfnuna sem þú ert með, en þekkt fyrir aðrar jöfnur
                með sömu efnum. Þá má búa jöfnuna til úr hinum og reikna K um leið. Það kallast{' '}
                <strong>tengd jafnvægi</strong>. Aðgerðirnar eru þrjár.
              </p>

              <Example heading="Byrjum á þessari jöfnu">
                <Equation reaction={so2} />
                <p className="font-mono text-sm">
                  <Unbroken
                    text={`{K = ${writtenK(so2K)}} {við ${so2.constant!.temperatureC} °C}`}
                  />
                </p>
              </Example>

              <Example heading="1. Jöfnunni er snúið við: nýja K er 1 deilt með því gamla">
                <Equation reaction={reverseReaction(so2)} />
                <p className="font-mono text-sm font-semibold text-kvenno-orange-700">
                  <Unbroken text={`{K = 1 / ${writtenK(so2K)}} {= ${written(1 / so2K, 3)}}`} />
                </p>
              </Example>

              <Example heading="2. Allir stuðlar eru margfaldaðir með 2: K fer í annað veldi">
                <Equation reaction={scaleReaction(so2, 2)} />
                <p className="font-mono text-sm font-semibold text-kvenno-orange-700">
                  <Unbroken text={`{K = ${writtenK(so2K)}²} {= ${written(so2K ** 2, 3)}}`} />
                </p>
                <p className="mt-2 text-sm">Með 3 fer K í þriðja veldi og svo framvegis.</p>
              </Example>

              <Example heading="3. Tvær jöfnur eru lagðar saman: K þeirra margfaldast">
                <div className="font-mono text-sm">
                  <p>
                    <Unbroken text="{A ⇌ B} {með K₁}" />
                  </p>
                  <p>
                    <Unbroken text="{B ⇌ C} {með K₂}" />
                  </p>
                  <p className="font-semibold text-kvenno-orange-700">
                    <Unbroken text="{A ⇌ C} {með K = K₁ · K₂}" />
                  </p>
                </div>
                <p className="mt-2 text-sm">
                  B stendur beggja vegna og styttist út. Það gera öll efni sem standa beggja vegna,
                  líka föst efni.
                </p>
              </Example>

              <InfoBox heading="Hvers vegna?">
                K er brot. Þegar hliðum jöfnunnar er víxlað snýst brotið við. Þegar stuðlarnir eru
                margfaldaðir með 2 fer hver liður í annað veldi. Þegar jöfnur eru lagðar saman
                margfaldast brotin og það sem stendur beggja vegna styttist út.
              </InfoBox>

              <InfoBox kind="watch">
                Öll K verða að eiga við sama hitastig. K breytist með hitastigi, svo ekki má
                margfalda saman K við ólíkt hitastig.
              </InfoBox>
            </>
          )}

          {step === 5 && (
            <>
              <p>
                Þegar K og styrkirnir í upphafi eru þekkt má reikna hvar blandan endar. Það er sett
                upp í <strong>ICE-töflu</strong>. Nafnið er úr ensku: <i lang="en">initial</i>,{' '}
                <i lang="en">change</i> og <i lang="en">equilibrium</i>, það er upphaf, breyting og
                jafnvægi.
              </p>
              <Example>
                <Equation reaction={TABLE_REACTION} />
                <p className="font-mono text-sm">
                  <Unbroken
                    text={`{K = ${writtenK(TABLE_K)}} {við ${TABLE_REACTION.constant!.temperatureC} °C}`}
                  />
                </p>
                <table className="mt-2 w-full border-collapse text-[13px] min-[360px]:text-sm">
                  <thead>
                    <tr className="border-b-2 border-warm-300 text-left">
                      <th className="py-1">Efni</th>
                      <th className="py-1 pl-2 text-right">Upphaf (M)</th>
                      <th className="py-1 pl-2 text-right">Breyting</th>
                      <th className="py-1 pl-2 text-right">Jafnvægi (M)</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono">
                    {TABLE_ROWS.map((row) => (
                      <tr key={row.formula} className="border-b border-warm-200">
                        <td className="py-1">{row.formula}</td>
                        <td className="py-1 pl-2 text-right">{row.initial}</td>
                        <td className="py-1 pl-2 text-right">{row.change}</td>
                        <td className="whitespace-nowrap py-1 pl-2 text-right">
                          {row.equilibrium}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-2 text-sm">
                  Ekkert myndefni er í upphafi, svo hvarfið gengur áfram og x er styrkurinn sem
                  hvarfast. Stuðlarnir segja hve mörg x fylgja hverju efni. Hér eru þeir allir 1, en
                  við stuðulinn 2 væri breytingin 2x.
                </p>
              </Example>

              <Example heading="Síðasti dálkurinn fer inn í stæðuna">
                <div className="space-y-1 font-mono text-sm">
                  {TABLE_LINES.map((line) => (
                    <p key={line}>
                      <Unbroken text={line} />
                    </p>
                  ))}
                </div>
                <p className="mt-2 text-sm">
                  Hér mátti taka kvaðratrót beggja vegna. Við jafnvægi eru því{' '}
                  <Unbroken text={`{${TABLE_END.left}} af CO og H₂O og {${TABLE_END.formed}}`} /> af
                  CO₂ og H₂.
                </p>
              </Example>

              <Example heading="Má sleppa x í nefnaranum?">
                <p className="text-sm">
                  Þegar K er mjög lítið hvarfast aðeins örlítið og þá breytir nánast engu hvort x er
                  dregið frá. Dæmi með <Unbroken text={`{${SMALL_START_WRITTEN}}`} /> af hvoru
                  hvarfefni:
                </p>
                <div className="mt-2">
                  <Equation reaction={SMALL_REACTION} />
                </div>
                <div className="space-y-1 font-mono text-sm">
                  {SMALL_LINES.map((line) => (
                    <p key={line}>
                      <Unbroken text={line} />
                    </p>
                  ))}
                </div>
                <p className="mt-2 text-sm">
                  Breytingin er aðeins <Unbroken text={`{${SMALL_PERCENT} %}`} /> af
                  upphafsstyrknum, svo nálgunin á við.
                </p>
              </Example>

              <InfoBox kind="remember">
                <Unbroken text="{5 % reglan:}" /> sleppa má x ef breytingin er minni en{' '}
                <Unbroken text="{5 %}" /> af upphafsstyrknum. Annars þarf að leysa jöfnuna
                nákvæmlega, oftast annars stigs jöfnu. Í fyrra dæminu hvarfast{' '}
                <Unbroken text={`{${TABLE_END.percent} %}`} />, svo þar má ekki sleppa x.
              </InfoBox>
            </>
          )}
        </section>

        {/* Separate keyed buttons, so the one that replaces "Áfram" on the last
            step is a new element, not the same one relabelled. */}
        {last ? (
          <button
            key="finish"
            ref={onwardRef}
            type="button"
            onClick={armed(onComplete)}
            className="game-btn mt-6 w-full rounded-xl bg-kvenno-orange-600 px-4 py-3 font-bold text-white hover:bg-kvenno-orange-700 phone:mt-4"
          >
            Byrja
          </button>
        ) : (
          <button
            key="next"
            ref={onwardRef}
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
