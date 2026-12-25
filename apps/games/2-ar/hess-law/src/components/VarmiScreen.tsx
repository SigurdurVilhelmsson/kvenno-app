/**
 * Varmamælingar og tengjaorka: q = m·c·ΔT, calorimeters and bond energies, from the book's
 * ch. 5 (m68724, m68726) and ch. 7 (m68741). A teaching page with an ungraded Kanna comes
 * first, then ten problems on the shared practice loop (`docs/game-ux-standard.md`): answer,
 * `Athuga`, one second try, then the answer, ending `N af M rétt`. A first wrong try names the
 * slip behind the number where the problem knows it, and the relation to go back to where it
 * does not; the last verdict shows the worked solution.
 */

import { useEffect, useRef, useState } from 'react';

import {
  ActionButton,
  FeedbackPanel,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import {
  DECIMAL_INPUT_PROPS,
  formatDecimal,
  parseStudentNumber,
  useArmedSince,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
  isEnterPress,
} from '@shared/utils';

import { KANNA_METALS, VARMI_PROBLEMS, type VarmiSlip } from '../data/varmi';
import { BOND_ENERGY, SPECIFIC_HEAT, finalTemperature, heat, within } from '../engine/varmi';
import { varmiMethod } from '../utils/slips';

/** The section's name, on its menu card, its bar and its result. */
export const VARMI_TITLE = 'Varmamælingar og tengjaorka';

interface Props {
  /**
   * Called once, when the result opens: how many of the problems were answered right, out
   * of how many. A right second try counts.
   */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

/** The slip a wrong answer matches, if any. */
export function matchSlip(value: number, slips: readonly VarmiSlip[]): VarmiSlip | null {
  return slips.find((s) => within(value, s.value)) ?? null;
}

const WATER_G = 200;
const WATER_T = 20;
const METAL_T = 100;

function Kanna() {
  const [metal, setMetal] = useState<(typeof KANNA_METALS)[number]['id']>('al');
  const [mass, setMass] = useState(100);
  const c = SPECIFIC_HEAT[metal];
  const tf = finalTemperature([
    { massG: mass, c, t: METAL_T },
    { massG: WATER_G, c: SPECIFIC_HEAT.vatn, t: WATER_T },
  ]);
  const q = heat(WATER_G, SPECIFIC_HEAT.vatn, tf - WATER_T);
  const pos = ((tf - WATER_T) / (METAL_T - WATER_T)) * 100;
  return (
    <section
      aria-labelledby="varmi-kanna"
      className="space-y-3 rounded-xl border border-teal-200 bg-gradient-to-br from-teal-50 to-cyan-50 p-4 phone:p-3"
    >
      <h2 id="varmi-kanna" className="text-lg font-bold text-teal-800">
        Kannaðu: heitur málmur í {WATER_G} g af vatni
      </h2>
      <p className="text-sm text-teal-900">
        Málmurinn er hitaður í sjóðandi vatni, {METAL_T} °C, og settur í vatn við {WATER_T} °C.
      </p>
      <fieldset>
        <legend className="mb-1 text-sm font-semibold text-teal-900">Málmur</legend>
        <div className="flex flex-wrap gap-2">
          {KANNA_METALS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMetal(m.id)}
              aria-pressed={m.id === metal}
              className={`rounded-lg border-2 px-3 py-1.5 text-sm pointer-coarse:min-h-11 ${
                m.id === metal
                  ? 'border-teal-700 bg-teal-700 text-white'
                  : 'border-teal-300 bg-white text-teal-900 hover:bg-teal-100'
              }`}
            >
              {m.name}
            </button>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="varmi-massi" className="block text-sm font-semibold text-teal-900">
          Massi málmsins: {mass} g
        </label>
        <input
          id="varmi-massi"
          type="range"
          min={20}
          max={400}
          step={10}
          value={mass}
          onChange={(e) => setMass(Number(e.target.value))}
          aria-valuetext={`${mass} g`}
          className="w-full"
        />
      </div>
      <div aria-hidden="true">
        <div className="relative h-4 rounded-full bg-gradient-to-r from-sky-200 to-red-300">
          <div
            className="absolute top-[-4px] h-6 w-1.5 -translate-x-1/2 rounded bg-warm-900"
            style={{ left: `${pos}%` }}
          />
        </div>
        <div className="mt-1 flex justify-between text-xs text-warm-600">
          <span>{WATER_T} °C</span>
          <span>{METAL_T} °C</span>
        </div>
      </div>
      <p aria-live="polite" className="text-sm text-warm-900">
        Lokahitastig: <strong>{formatDecimal(tf, 1)} °C</strong>. Vatnið tók til sín{' '}
        {formatDecimal(q / 1000, 2)} kJ, og málmurinn gaf jafnmikið frá sér. Eðlisvarmi:{' '}
        {formatDecimal(c, 3)} J/(g·°C).
      </p>
      <p className="text-sm text-warm-700">
        Berðu saman ál og blý með sama massa: ál hefur næstum sjöfaldan eðlisvarma blýs og hitar
        vatnið miklu meira, þótt báðir málmarnir séu jafnheitir í upphafi.
      </p>
    </section>
  );
}

export function VarmiScreen({ onComplete, onBack }: Props) {
  // Taught before it is asked; the Skýring link under the problems leads back here.
  const [phase, setPhase] = useState<'skilja' | 'aefa'>('skilja');
  // One problem at a time, one second try, then the answer (docs/game-ux-standard.md).
  const run = usePracticeRun(VARMI_PROBLEMS.length);
  const { index, answered, done, correctCount, total } = run;
  const [typed, setTyped] = useState('');
  // Said in place of a verdict where the text typed is not a number: no try is used.
  const [invalid, setInvalid] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [round, setRound] = useState(0);

  const problem = VARMI_PROBLEMS[Math.min(index, VARMI_PROBLEMS.length - 1)];
  const value = parseStudentNumber(typed.replace(/^\+/, '').replace(/^−/, '-'));

  // A screen swap (the teaching page, the problems, the result, a new run) starts at the top
  // with the section's name focused. Each new problem brings the card's top back and focuses
  // its name.
  useScreenTop(phase === 'skilja' ? 'skilja' : done ? 'done' : `aefa-${round}`, {
    anyWidth: true,
  });
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true });
  const questionRef = useRef<HTMLDivElement>(null);
  const answerRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const verdictRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // After Athuga: the question through Næsta if it fits, else the answer, else the verdict
  // at the top, and focus on the verdict, not on Næsta (design P3).
  useRevealAfterCommit(
    answered,
    () => ({
      bottom: nextRef.current,
      tops: [questionRef.current, answerRef.current, verdictRef.current],
      focus: verdictRef.current,
    }),
    { anyWidth: true }
  );
  // "Reyna aftur" takes the verdict away: focus returns to the field, which still holds what
  // was typed.
  useRevealAfterCommit(
    retrying && !answered,
    () => ({
      bottom: checkRef.current,
      tops: [questionRef.current],
      focus: fieldRef.current,
    }),
    { anyWidth: true }
  );

  // The result is recorded when its screen opens: there is no button to "finish" the practice.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  // The row under the verdict is a second <PracticeActions>, so its guard against a double
  // press does not reach the Athuga that comes back above it, nor Enter in the field, where
  // focus goes after "Reyna aftur". What was typed stays for the second try, so the screen
  // drops a check within 400 ms of "Reyna aftur" itself: it would spend that try unchanged.
  const afterRetry = useArmedSince();
  const handleCheck = afterRetry.guard(() => {
    if (answered || typed.trim() === '') return;
    // Text that is not a number is asked for again, not marked wrong.
    if (!Number.isFinite(value)) {
      setInvalid(`Skrifaðu svarið sem tölu í ${problem.unit}, t.d. −2,5.`);
      return;
    }
    setInvalid(null);
    run.check(within(value, problem.answer));
  });
  const clearItem = () => {
    setTyped('');
    setInvalid(null);
    setRetrying(false);
  };
  const handleRetry = () => {
    afterRetry.mark();
    run.retry();
    setRetrying(true);
  };
  const handleNext = () => {
    clearItem();
    run.next();
  };
  const handleAgain = () => {
    clearItem();
    setRound((n) => n + 1);
    run.restart();
  };

  /** The reason under the verdict. The first wrong one says what is wrong, not the answer. */
  const reason = (): string => {
    const worked = [
      ...problem.steps.map((step, i) => `${i + 1}. ${step}`),
      `Heimild: ${problem.source}.`,
    ].join('\n');
    if (run.isRight) return worked;
    const slip = matchSlip(value, problem.slips)?.text ?? null;
    if (!run.showAnswer) return slip ?? varmiMethod(problem.topic);
    return [`Rétt svar: ${problem.answerText} ${problem.unit}`, slip, worked]
      .filter(Boolean)
      .join('\n');
  };

  // --- Teaching page ---
  if (phase === 'skilja') {
    return (
      <div className={PAGE}>
        <div className="mx-auto max-w-3xl">
          <SectionBar title={VARMI_TITLE} onBack={onBack} />
          <div className="mb-4 space-y-5 rounded-xl bg-white p-4 shadow-lg sm:p-6 md:p-8 phone:mb-3 phone:space-y-3 phone:p-3">
            <section
              aria-labelledby="varmi-mcdt"
              className="space-y-2 rounded-xl bg-blue-50 p-4 phone:p-3"
            >
              <h2 id="varmi-mcdt" className="text-lg font-bold text-blue-800">
                Varmi og eðlisvarmi
              </h2>
              <p className="text-sm text-blue-900">
                <strong>Eðlisvarmi</strong> efnis, c, er varminn sem þarf til að hita 1 g af því um
                1 °C. Vatn hefur háan eðlisvarma, {formatDecimal(SPECIFIC_HEAT.vatn, 3)} J/(g·°C);
                flestir málmar innan við 1 J/(g·°C). Varminn sem efni tekur til sín eða gefur frá
                sér er
              </p>
              <p className="text-center font-mono text-blue-900">q = m · c · ΔT</p>
              <p className="text-sm text-blue-900">
                með ΔT = T(lok) − T(upphaf). Hitni efnið er q jákvætt, kólni það er q neikvætt.
                Massi sinnum eðlisvarmi, m·c, er <strong>varmarýmd</strong> hlutarins.
              </p>
            </section>

            <section
              aria-labelledby="varmi-maelir"
              className="space-y-2 rounded-xl bg-cyan-50 p-4 phone:p-3"
            >
              <h2 id="varmi-maelir" className="text-lg font-bold text-cyan-800">
                Varmamælir
              </h2>
              <p className="text-sm text-cyan-900">
                Í varmamæli fer enginn varmi út í umhverfið. Varminn sem hvarfið gefur frá sér tekur
                lausnin til sín, svo
              </p>
              <p className="text-center font-mono text-cyan-900">q(hvarf) = −q(lausn)</p>
              <p className="text-sm text-cyan-900">
                Hitni lausnin er hvarfið útvermið og q(hvarf) neikvætt. Í kaffibollavarmamæli er
                lausnin talin eins og vatn, 1,0 g/mL og {formatDecimal(SPECIFIC_HEAT.vatn, 3)}{' '}
                J/(g·°C). Í sprengivarmamæli hitnar sprengjan líka og varmarýmd hennar bætist við.
              </p>
            </section>

            <Kanna />

            <section
              aria-labelledby="varmi-tengi"
              className="space-y-2 rounded-xl bg-amber-50 p-4 phone:p-3"
            >
              <h2 id="varmi-tengi" className="text-lg font-bold text-amber-800">
                Tengjaorka
              </h2>
              <p className="text-sm text-amber-900">
                <strong>Tengjaorka</strong>, D, er orkan sem þarf til að rjúfa eitt mól af tilteknu
                tengi í gasfasa, alltaf jákvæð tala. Að rjúfa tengi kostar orku, að mynda tengi
                losar hana, svo vermibreyting hvarfs er um það bil
              </p>
              <p className="text-center font-mono text-amber-900">
                ΔH ≈ Σ D(rofin tengi) − Σ D(mynduð tengi)
              </p>
              <p className="text-sm text-amber-900">
                Gildin eru meðaltöl úr mörgum sameindum, svo þetta er mat. Til dæmis H₂ + Cl₂ →
                2HCl: rofin eru H–H ({BOND_ENERGY['H–H']}) og Cl–Cl ({BOND_ENERGY['Cl–Cl']}), mynduð
                tvö H–Cl ({BOND_ENERGY['H–Cl']}), svo ΔH ≈ {BOND_ENERGY['H–H']} +{' '}
                {BOND_ENERGY['Cl–Cl']} − 2 × {BOND_ENERGY['H–Cl']} = −185 kJ. Myndunarvermi
                bókarinnar gefur −184,6 kJ.
              </p>
            </section>
          </div>
          <div className="flex">
            <ActionButton onClick={() => setPhase('aefa')}>Byrja</ActionButton>
          </div>
        </div>
      </div>
    );
  }

  // --- Result ---
  if (done) {
    return (
      <div className={`${PAGE} flex items-center justify-center`}>
        <div className="w-full">
          <ResultScreen
            title={VARMI_TITLE}
            correct={correctCount}
            total={total}
            onMenu={onBack}
            onAgain={handleAgain}
          >
            Varmamælir mælir q með q = m·c·ΔT, og tengjaorka metur ΔH út frá tengjunum sem rofna og
            myndast. Myndunarvermi gefur nákvæmara gildi.
          </ResultScreen>
        </div>
      </div>
    );
  }

  // --- Practice ---
  return (
    <div className={PAGE}>
      <div className="mx-auto max-w-3xl">
        <SectionBar title={VARMI_TITLE} onBack={onBack} position={{ current: index + 1, total }} />
        <div ref={cardRef} className="space-y-3 rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3">
          <div ref={questionRef} className="space-y-2">
            <h2 data-item-start className="text-lg font-bold text-warm-800">
              {problem.name}
            </h2>
            <p className="text-sm text-warm-700">{problem.setting}</p>
            <ul className="space-y-0.5 font-mono text-sm text-warm-900">
              {problem.given.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <p className="font-semibold text-warm-900">{problem.question}</p>
          </div>

          {/* What was typed stays in the field for the second try. */}
          <div ref={answerRef} className="flex items-center gap-2">
            <input
              ref={fieldRef}
              {...DECIMAL_INPUT_PROPS}
              autoComplete="off"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (!isEnterPress(e)) return;
                e.preventDefault();
                handleCheck();
              }}
              enterKeyHint="done"
              disabled={answered}
              aria-label={`Svar í ${problem.unit}`}
              className="w-36 min-w-0 rounded-lg border-2 border-warm-300 px-3 py-2 text-center font-mono text-lg focus:border-kvenno-orange focus:outline-none disabled:bg-warm-100"
            />
            <span className="font-mono text-warm-700">{problem.unit}</span>
          </div>

          {!answered && invalid && (
            <p role="alert" className="text-sm font-semibold text-amber-800">
              {invalid}
            </p>
          )}

          {/* Athuga and Næsta are separate elements, never one button relabelled: the row
              after a check mounts with the verdict, and ignores a press for 400 ms. */}
          {!answered && (
            <PracticeActions
              run={run}
              onCheck={handleCheck}
              onRetry={handleRetry}
              onNext={handleNext}
              canCheck={typed.trim() !== ''}
              checkRef={checkRef}
            />
          )}

          {/* The verdict: the region focus moves to after Athuga (P3). The panel prints
              `Rétt!` or `Rangt` itself. */}
          {answered && (
            <div
              ref={verdictRef}
              role="group"
              tabIndex={-1}
              aria-label="Niðurstaða"
              className="focus:outline-none"
            >
              <FeedbackPanel
                feedback={{ isCorrect: run.isRight, explanation: reason() }}
                config={{
                  showExplanation: true,
                  showMisconceptions: false,
                  showRelatedConcepts: false,
                  showNextSteps: false,
                }}
              />
            </div>
          )}

          {answered && (
            <PracticeActions
              run={run}
              onCheck={handleCheck}
              onRetry={handleRetry}
              onNext={handleNext}
              nextRef={nextRef}
            />
          )}

          <div className="text-center">
            <button
              type="button"
              onClick={() => setPhase('skilja')}
              className="text-sm text-teal-700 underline pointer-coarse:-my-3 pointer-coarse:py-3"
            >
              Skýring
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
