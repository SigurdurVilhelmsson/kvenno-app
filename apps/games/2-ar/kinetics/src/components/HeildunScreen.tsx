/**
 * Heildað hraðalögmál og Arrhenius: using the integrated rate laws, half-lives and the two-point
 * Arrhenius equation (book ch. 12, m68791 and m68793). Skilja and an ungraded Kanna come first,
 * then Æfa: ten items from the book's examples on the shared practice loop (a second try after
 * a wrong answer, then the answer), ending `N af M rétt` with no running score. Every key is
 * worked out by `engine/rate-laws.ts`. A first wrong answer names the slip behind it where it
 * can be told, and the formula otherwise; the working is shown with the last verdict.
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
} from '@shared/utils';

import { OptionList } from './OptionList';
import {
  HEILDUN_ITEMS,
  PLOTS,
  SCALES,
  type HeildunItem,
  type NumericItem,
  type PlotItem,
  type ScaleItem,
} from '../data/heildun';
import {
  R,
  activationEnergy,
  concentrationAt,
  halfLife,
  kFromHalfLife,
  timeToLeave,
  type Order,
} from '../engine/rate-laws';

/** The section's name, on its menu card, its bar and its result. */
export const HEILDUN_TITLE = 'Heildað hraðalögmál og Arrhenius';

interface Props {
  onBack: () => void;
  /** Called once, when the result opens, with the run's count. */
  onComplete: (correct: number, total: number) => void;
}

/** Three significant figures, with a decimal comma. */
export const sig3 = (x: number) => formatDecimal(Number(x.toPrecision(3)));

const isNumeric = (item: HeildunItem): item is NumericItem =>
  item.kind !== 'graf' && item.kind !== 'tvofalt';

/** The key of a numeric item, in the unit it is typed in. */
export function numericAnswer(item: NumericItem): number {
  switch (item.kind) {
    case 'timi':
      return timeToLeave(item.left, item.k);
    case 'styrkur':
      return concentrationAt(item.t, item.A0, item.k, item.order);
    case 'helmingun':
      return halfLife(item.A0, item.k, item.order);
    case 'hradafasti':
      return kFromHalfLife(item.tHalf) / item.scale;
    case 'eftir':
      return 100 * concentrationAt(item.t, 1, item.k, 1);
    case 'virkjun':
      return activationEnergy(item.k1, item.T1, item.k2, item.T2) / 1000;
  }
}

/** The key of any item: a number, or the text of the right option. */
export function answerOf(item: HeildunItem): number | string {
  if (isNumeric(item)) return numericAnswer(item);
  if (item.kind === 'graf') return PLOTS[item.order];
  const ratio = halfLife(2, 1, item.order) / halfLife(1, 1, item.order);
  return ratio === 1 ? SCALES[0] : ratio === 2 ? SCALES[1] : SCALES[2];
}

export const optionsOf = (item: HeildunItem): readonly string[] =>
  item.kind === 'graf' ? [PLOTS[0], PLOTS[1], PLOTS[2]] : item.kind === 'tvofalt' ? SCALES : [];

const ORDER_WORD = ['núllta', 'fyrsta', 'annars'] as const;

/** The order an option of a choice item is the right answer for. */
export function orderOfOption(item: PlotItem | ScaleItem, value: string): Order {
  if (item.kind === 'graf') return value === PLOTS[0] ? 0 : value === PLOTS[1] ? 1 : 2;
  return value === SCALES[0] ? 1 : value === SCALES[1] ? 0 : 2;
}

/** What is wrong with a wrong option: it is true of another order. It does not name the key. */
export function choiceSlip(item: PlotItem | ScaleItem, value: string): string {
  return `Þetta á við um ${ORDER_WORD[orderOfOption(item, value)]} stigs hvarf, en hvarfið hér er ${ORDER_WORD[item.order]} stigs.`;
}

/** The key as the student would write it, with its unit. */
export function answerText(item: HeildunItem): string {
  return isNumeric(item) ? `${sig3(numericAnswer(item))} ${item.unit}` : String(answerOf(item));
}

/** 3 % for an activation energy, so the book's two-figure answer is right; 1 % otherwise. */
export const toleranceOf = (item: NumericItem) => (item.kind === 'virkjun' ? 0.03 : 0.01);

export function closeTo(value: number, key: number, tolerance: number): boolean {
  return Number.isFinite(value) && Math.abs(value - key) <= Math.abs(key) * tolerance;
}

/** The slip behind a wrong number, where it can be told. */
export function numberSlip(item: NumericItem, value: number): string | null {
  const key = numericAnswer(item);
  const near = (x: number) => closeTo(value, x, toleranceOf(item));
  switch (item.kind) {
    case 'timi':
      return near(timeToLeave(1 - item.left, item.k))
        ? `Eftir eru ${formatDecimal(100 * item.left)} %, ekki ${formatDecimal(100 - 100 * item.left)} %: ln([A]/[A]₀) = ln ${formatDecimal(item.left)}.`
        : null;
    case 'styrkur':
      return near(concentrationAt(item.t, item.A0, item.k, 1))
        ? 'Þetta er fyrsta stigs jafnan. Hvarfið er annars stigs: 1/[A] = 1/[A]₀ + kt.'
        : null;
    case 'helmingun':
      return near(halfLife(item.A0, item.k, 1))
        ? 'Þetta er helmingunartími fyrsta stigs, ln 2/k. Hvarfið er annars stigs: t½ = 1/(k[A]₀).'
        : null;
    case 'hradafasti':
      return null;
    case 'eftir':
      return near(100 - key) ? 'Þetta er hlutinn sem hefur hvarfast, ekki sá sem er eftir.' : null;
    case 'virkjun':
      if (near(key * 1000)) return 'Þetta er Ea í J/mól. Deildu með 1000 fyrir kJ/mól.';
      if (near(key / Math.LN10))
        return 'Þú notaðir log, en jafnan notar náttúrlega lógaritmann ln.';
      if (near(-key))
        return 'Formerkið snýst við: k₂ á að fylgja T₂, og hærra hitastig gefur stærra k.';
      return null;
  }
}

const sci = (x: number) => {
  const exp = Math.floor(Math.log10(Math.abs(x)));
  if (exp >= -2 && exp <= 3) return sig3(x);
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const e = String(Math.abs(exp))
    .split('')
    .map((d) => SUP[Number(d)])
    .join('');
  return `${sig3(x / 10 ** exp)} × 10${exp < 0 ? '⁻' : ''}${e}`;
};

/** The working shown after an answer. */
export function working(item: HeildunItem): string[] {
  switch (item.kind) {
    case 'timi':
      return [
        'Fyrsta stigs: ln([A]/[A]₀) = −kt, svo t = −ln([A]/[A]₀)/k.',
        `t = −ln ${formatDecimal(item.left)} / ${sci(item.k)} s⁻¹ = ${sig3(numericAnswer(item))} s.`,
      ];
    case 'styrkur':
      return [
        'Annars stigs: 1/[A] = 1/[A]₀ + kt.',
        `1/[A] = 1/${formatDecimal(item.A0, 3)} + ${sci(item.k)} × ${formatDecimal(item.t, 1)} = ${sig3(1 / numericAnswer(item))} L/mól, svo [A] = ${sig3(numericAnswer(item))} M.`,
      ];
    case 'helmingun':
      return [
        'Annars stigs: t½ = 1/(k[A]₀). Helmingunartíminn fer eftir upphafsstyrknum.',
        `t½ = 1/(${sci(item.k)} × ${formatDecimal(item.A0, 3)}) = ${sig3(numericAnswer(item))} mín.`,
      ];
    case 'hradafasti':
      return [
        'Fyrsta stigs: t½ = ln 2/k, svo k = ln 2/t½.',
        `k = 0,693 / ${sci(item.tHalf)} s = ${sci(numericAnswer(item) * item.scale)} s⁻¹.`,
      ];
    case 'eftir':
      return [
        'Fyrsta stigs: [A]/[A]₀ = e^(−kt).',
        `t = 0,75 klst. = ${formatDecimal(item.t)} s, svo [A]/[A]₀ = e^(−${sci(item.k)} × ${formatDecimal(item.t)}) = ${sig3(numericAnswer(item) / 100)}, um ${sig3(numericAnswer(item))} %.`,
      ];
    case 'virkjun':
      return [
        'Tveggja punkta form Arrheniusarjöfnunnar: ln(k₂/k₁) = (Ea/R)(1/T₁ − 1/T₂).',
        `Ea = ${formatDecimal(R)} J/(mól·K) × ln(${sci(item.k2)}/${sci(item.k1)}) / (1/${item.T1} − 1/${item.T2}) = ${sig3(numericAnswer(item))} kJ/mól.`,
      ];
    case 'graf':
      return [
        'Núllta stigs: [A] á móti t er bein lína. Fyrsta stigs: ln[A] á móti t. Annars stigs: 1/[A] á móti t.',
        'Hallatala beinu línunnar er −k fyrir núllta og fyrsta stig og k fyrir annað stig.',
      ];
    case 'tvofalt':
      return [
        'Fyrsta stigs: t½ = ln 2/k. Upphafsstyrkurinn kemur hvergi fyrir, svo helmingunartíminn er sá sami hver sem hann er.',
        'Núllta stigs tvöfaldast t½ = [A]₀/(2k) með [A]₀, og annars stigs helmingast t½ = 1/(k[A]₀).',
      ];
  }
}

function Kanna() {
  const [order, setOrder] = useState<Order>(1);
  const [a0, setA0] = useState(1);
  const k = order === 0 ? 0.05 : 0.1;
  const tHalf = halfLife(a0, k, order);
  const unitK = order === 0 ? 'M/s' : order === 1 ? 's⁻¹' : 'L/(mól·s)';
  return (
    <section
      aria-labelledby="heildun-kanna"
      className="space-y-3 rounded-xl border border-teal-200 bg-gradient-to-br from-teal-50 to-cyan-50 p-4 phone:p-3"
    >
      <h2 id="heildun-kanna" className="text-lg font-bold text-teal-800">
        Kannaðu: helmingunartími og upphafsstyrkur
      </h2>
      <fieldset>
        <legend className="mb-1 text-sm font-semibold text-teal-900">Stig hvarfsins</legend>
        <div className="flex flex-wrap gap-2">
          {([0, 1, 2] as const).map((o) => (
            <button
              key={o}
              type="button"
              onClick={() => setOrder(o)}
              aria-pressed={o === order}
              className={`rounded-lg border-2 px-3 py-1.5 text-sm pointer-coarse:min-h-11 ${
                o === order
                  ? 'border-teal-700 bg-teal-700 text-white'
                  : 'border-teal-300 bg-white text-teal-900 hover:bg-teal-100'
              }`}
            >
              {['Núllta stigs', 'Fyrsta stigs', 'Annars stigs'][o]}
            </button>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="heildun-a0" className="block text-sm font-semibold text-teal-900">
          Upphafsstyrkur [A]₀: {formatDecimal(a0, 2)} M
        </label>
        <input
          id="heildun-a0"
          type="range"
          min={0.25}
          max={2}
          step={0.25}
          value={a0}
          onChange={(e) => setA0(Number(e.target.value))}
          aria-valuetext={`${formatDecimal(a0, 2)} M`}
          className="w-full"
        />
      </div>
      <p aria-live="polite" className="text-sm text-warm-900">
        k = {formatDecimal(k, 2)} {unitK}. Helmingunartími: <strong>{sig3(tHalf)} s</strong>. Næsti
        helmingur tekur {sig3(halfLife(a0 / 2, k, order))} s.
      </p>
      <p className="text-sm text-warm-700">
        Færðu upphafsstyrkinn við hvert stig. Aðeins við fyrsta stig stendur helmingunartíminn í
        stað; þess vegna er hann notaður um geislavirkar samsætur.
      </p>
    </section>
  );
}

const PAGE = 'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8';

export function HeildunScreen({ onBack, onComplete }: Props) {
  const [phase, setPhase] = useState<'skilja' | 'aefa'>('skilja');
  // One item at a time, one second try, then the answer (docs/game-ux-standard.md).
  const run = usePracticeRun(HEILDUN_ITEMS.length);
  const { index, answered, done, correctCount, total } = run;
  const [typed, setTyped] = useState('');
  const [chosen, setChosen] = useState<string | null>(null);
  const [slip, setSlip] = useState<string | null>(null);
  const [invalid, setInvalid] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [round, setRound] = useState(0);
  const item = HEILDUN_ITEMS[index];
  // The answer and its working are printed after a right answer or a second wrong one.
  const final = answered && (run.isRight || run.showAnswer);

  // A screen swap (teaching page, practice, result, a new run) starts at the top with the
  // section's name focused; each new question brings the card's top back and focuses it.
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
  // After Athuga: the question through Næsta if it fits, else the answer, else the verdict at
  // the top; focus on the verdict, not on Næsta. At any width, so a laptop shows the verdict
  // and the action row together.
  useRevealAfterCommit(
    answered,
    () => ({
      bottom: nextRef.current,
      tops: [questionRef.current, answerRef.current, verdictRef.current],
      focus: verdictRef.current,
    }),
    { anyWidth: true }
  );
  // "Reyna aftur" takes the verdict away: focus returns to the answer, not to <body>.
  useRevealAfterCommit(
    retrying && !answered,
    () => ({
      bottom: checkRef.current,
      tops: [questionRef.current],
      focus: fieldRef.current ?? answerRef.current,
    }),
    { anyWidth: true }
  );

  // The result is recorded when its screen opens: there is no button to "finish" the practice.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  const options = optionsOf(item).map((value, i) => ({
    id: String.fromCharCode(97 + i),
    text: value,
    correct: value === answerOf(item),
    explanation: isNumeric(item) ? '' : choiceSlip(item, value),
  }));
  const picked = options.find((option) => option.id === chosen) ?? null;

  // The row under the verdict is a second <PracticeActions>, so its guard against a double
  // press does not reach the Athuga that comes back above it, nor Enter in the field, where
  // focus goes after "Reyna aftur". A typed answer stays for the second try, so the screen
  // drops a check within 400 ms of "Reyna aftur" itself: it would spend that try unchanged.
  const afterRetry = useArmedSince();
  const handleCheck = afterRetry.guard(() => {
    if (answered) return;
    if (!isNumeric(item)) {
      if (picked) run.check(picked.correct);
      return;
    }
    const value = parseStudentNumber(typed);
    if (!Number.isFinite(value)) {
      setInvalid(`Skrifaðu svarið sem tölu í ${item.unit}, t.d. 12,5.`);
      return;
    }
    setInvalid(null);
    setSlip(numberSlip(item, value));
    run.check(closeTo(value, numericAnswer(item), toleranceOf(item)));
  });
  const clearItem = () => {
    setTyped('');
    setChosen(null);
    setSlip(null);
    setInvalid(null);
    setRetrying(false);
  };
  // A typed answer stays for the second try, to be corrected; a choice is cleared.
  const handleRetry = () => {
    afterRetry.mark();
    run.retry();
    setChosen(null);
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
    const worked = working(item).join('\n');
    if (run.isRight) return worked;
    const wrong = isNumeric(item) ? slip : picked ? picked.explanation : null;
    if (!run.showAnswer) return wrong ?? working(item)[0];
    return [`Rétt svar: ${answerText(item)}.`, wrong, worked].filter(Boolean).join('\n');
  };

  // --- Teaching page ---
  if (phase === 'skilja') {
    return (
      <div className={PAGE}>
        <div className="mx-auto max-w-3xl">
          <SectionBar title={HEILDUN_TITLE} onBack={onBack} />
          <div className="mb-4 space-y-5 rounded-xl bg-white p-4 shadow-lg sm:p-6 md:p-8 phone:mb-3 phone:space-y-3 phone:p-3">
            <section
              aria-labelledby="heildun-log"
              className="space-y-2 rounded-xl bg-blue-50 p-4 phone:p-3"
            >
              <h2 id="heildun-log" className="text-lg font-bold text-blue-800">
                Heildaða hraðalögmálið
              </h2>
              <p className="text-sm text-blue-900">
                Hraðalögmálið segir hve hratt [A] breytist. Heildaða hraðalögmálið segir hver [A] er
                eftir tímann t, og hvert stig hefur sitt:
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-blue-900">
                  <thead>
                    <tr>
                      <th className="pr-3 font-semibold">Stig</th>
                      <th className="pr-3 font-semibold">Heildað hraðalögmál</th>
                      <th className="pr-3 font-semibold">Bein lína</th>
                      <th className="font-semibold">t½</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono">
                    <tr>
                      <td className="pr-3 font-sans">0</td>
                      <td className="pr-3">[A] = [A]₀ − kt</td>
                      <td className="pr-3">{PLOTS[0]}</td>
                      <td>[A]₀/(2k)</td>
                    </tr>
                    <tr>
                      <td className="pr-3 font-sans">1</td>
                      <td className="pr-3">ln[A] = ln[A]₀ − kt</td>
                      <td className="pr-3">{PLOTS[1]}</td>
                      <td>ln 2/k</td>
                    </tr>
                    <tr>
                      <td className="pr-3 font-sans">2</td>
                      <td className="pr-3">1/[A] = 1/[A]₀ + kt</td>
                      <td className="pr-3">{PLOTS[2]}</td>
                      <td>1/(k[A]₀)</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="text-sm text-blue-900">
                Stig hvarfs má lesa af mæligögnum: það grafið sem er bein lína segir stigið, og
                hallatala þess gefur k.
              </p>
            </section>

            <Kanna />

            <section
              aria-labelledby="heildun-arrhenius"
              className="space-y-2 rounded-xl bg-amber-50 p-4 phone:p-3"
            >
              <h2 id="heildun-arrhenius" className="text-lg font-bold text-amber-800">
                Arrheniusarjafnan
              </h2>
              <p className="text-sm text-amber-900">
                Hraðafastinn vex með hitastigi: k = A·e^(−Ea/RT), þar sem Ea er virkjunarorkan, R ={' '}
                {formatDecimal(R)} J/(mól·K) og T í kelvin. Með k mælt við tvö hitastig má finna Ea
                án A:
              </p>
              <p className="text-center font-mono text-amber-900">
                ln(k₂/k₁) = (Ea/R)·(1/T₁ − 1/T₂)
              </p>
              <p className="text-sm text-amber-900">
                Ea kemur í J/mól; deildu með 1000 fyrir kJ/mól. Hitastigið verður að vera í kelvin.
              </p>
            </section>

            <p className="text-xs text-warm-600">
              Heimild: Efnafræði 2e, kafli 12, „Heilduð hraðalögmál“ og „Árekstrakenningin“.
              Tölurnar í æfingunum eru úr sýnidæmum og æfingum bókarinnar.
            </p>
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
            title={HEILDUN_TITLE}
            correct={correctCount}
            total={total}
            onMenu={onBack}
            onAgain={handleAgain}
          >
            Heildaða hraðalögmálið segir hvað er eftir eftir tímann t, og Arrheniusarjafnan hvernig
            hitastig breytir k.
          </ResultScreen>
        </div>
      </div>
    );
  }

  return (
    <div className={PAGE}>
      <div className="mx-auto max-w-3xl">
        <SectionBar
          title={HEILDUN_TITLE}
          onBack={onBack}
          position={{ current: index + 1, total }}
        />
        <div ref={cardRef} className="space-y-3 rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3">
          <div ref={questionRef} className="space-y-2">
            <p className="text-sm text-warm-700">{item.setting}</p>
            <h2 data-item-start className="text-lg font-bold text-warm-800">
              {item.question}
            </h2>
          </div>

          {isNumeric(item) ? (
            <div ref={answerRef} className="flex flex-wrap items-center gap-2">
              <input
                ref={fieldRef}
                {...DECIMAL_INPUT_PROPS}
                autoComplete="off"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter') return;
                  e.preventDefault();
                  handleCheck();
                }}
                enterKeyHint="done"
                disabled={answered}
                aria-label={`Svar í ${item.unit}`}
                className="w-36 min-w-0 rounded-lg border-2 border-warm-300 px-3 py-2 text-center font-mono text-lg focus:border-kvenno-orange focus:outline-none disabled:bg-warm-100"
              />
              <span className="font-mono text-warm-700">{item.unit}</span>
            </div>
          ) : (
            <OptionList
              groupRef={answerRef}
              options={options}
              selected={chosen}
              onSelect={setChosen}
              disabled={answered}
              label={item.question}
              className="grid gap-2"
            />
          )}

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
              canCheck={isNumeric(item) ? typed.trim() !== '' : picked !== null}
              checkRef={checkRef}
            />
          )}

          {/* The verdict: the region focus moves to after Athuga. The panel prints `Rétt!` or
              `Rangt` itself. */}
          {answered && (
            <div ref={verdictRef} role="group" tabIndex={-1} aria-label="Niðurstaða">
              <FeedbackPanel
                feedback={{ isCorrect: run.isRight, explanation: reason() }}
                config={{
                  showExplanation: true,
                  showMisconceptions: false,
                  showRelatedConcepts: false,
                  showNextSteps: false,
                }}
              />
              {final && <p className="mt-2 text-xs text-warm-600">Heimild: {item.source}.</p>}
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
        </div>

        {/* The way back to the teaching page; the run keeps its place. */}
        <div className="mt-3 text-center">
          <button
            type="button"
            onClick={() => setPhase('skilja')}
            className="text-sm text-warm-600 underline hover:text-warm-800 pointer-coarse:-my-3 pointer-coarse:py-3"
          >
            Skýring
          </button>
        </div>
      </div>
    </div>
  );
}
