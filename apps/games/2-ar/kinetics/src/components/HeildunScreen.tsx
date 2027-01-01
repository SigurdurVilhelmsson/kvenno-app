/**
 * Two practices on one screen: `Arrheniusarjafnan`, the two-point Arrhenius equation (book ch. 12,
 * m68793), and `Heildað hraðalögmál`, the integrated rate laws and half-lives (m68791). They were
 * one until 2026-12-30, when Siggi ruled the second beyond the course (`Ítarefni`); the card on the
 * menu carries the mark. A teaching page comes first, with an ungraded Kanna on half-life in the
 * second, then the items from the book's examples on the shared practice loop (a second try after
 * a wrong answer, then the answer), ending `N af M rétt` with no running score. Every key is
 * worked out by `engine/rate-laws.ts`. A first wrong answer names the slip behind it where it
 * can be told, and the formula otherwise; the working is shown with the last verdict.
 */

import { useEffect, useId, useRef } from 'react';

import {
  ActionButton,
  FeedbackPanel,
  InfoBox,
  OptionList,
  PracticeActions,
  ResultScreen,
  SectionBar,
  Segments,
  usePracticeRun,
  ScrollBox,
} from '@shared/components';
import { useKept } from '@shared/hooks';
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

import {
  ARRHENIUS_ITEMS,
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
import { keepFormulasWhole } from '../utils/keep-formulas-whole';
import {
  ConcentrationTimeGraph,
  GRAPH,
  ORDER_COLOR,
  ORDERS,
  halvings,
} from './ConcentrationTimeGraph';

/** Each section's name, on its menu card, its bar and its result. */
export const ARRHENIUS_TITLE = 'Arrheniusarjafnan';
export const HEILDUN_TITLE = 'Heildað hraðalögmál';

/** What differs between the two sections. The teaching pages stand in the screen itself. */
const PARTS = {
  arrhenius: {
    title: ARRHENIUS_TITLE,
    items: ARRHENIUS_ITEMS,
    source: '„Árekstrakenningin“',
    closing: 'Arrheniusarjafnan segir hvernig hitastig breytir k.',
  },
  heildun: {
    title: HEILDUN_TITLE,
    items: HEILDUN_ITEMS,
    source: '„Heilduð hraðalögmál“',
    closing: 'Heildaða hraðalögmálið segir hve mikið er eftir þegar tíminn t er liðinn.',
  },
} as const satisfies Record<
  string,
  { title: string; items: readonly HeildunItem[]; source: string; closing: string }
>;

interface Props {
  part: keyof typeof PARTS;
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
      if (near(key * 1000)) return 'Þetta er Ea í J/mól. Deildu með 1000 til að fá kJ/mól.';
      if (near(key / Math.LN10)) return 'Þú notaðir log, en jafnan notar náttúrlega logrann ln.';
      if (near(-key))
        return 'Formerkið er öfugt: k₂ á að fylgja T₂ og hærra hitastig gefur stærra k.';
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
        `t = −ln ${formatDecimal(item.left)} / (${sci(item.k)} s⁻¹) = ${sig3(numericAnswer(item))} s.`,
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
        `k = 0,693 / (${sci(item.tHalf)} s) = ${sci(numericAnswer(item) * item.scale)} s⁻¹.`,
      ];
    case 'eftir':
      return [
        'Fyrsta stigs: [A]/[A]₀ = e^(−kt).',
        `t = 0,75 klst. = ${formatDecimal(item.t)} s, svo kt = ${sci(item.k)} s⁻¹ × ${formatDecimal(item.t)} s = ${formatDecimal(Number((item.k * item.t).toPrecision(5)))}.`,
        `[A]/[A]₀ = e^(−${formatDecimal(Number((item.k * item.t).toPrecision(5)))}) = ${sig3(numericAnswer(item) / 100)}, sem er ${sig3(numericAnswer(item))} %.`,
      ];
    case 'virkjun':
      return [
        'Tveggja punkta form Arrheniusarjöfnunnar: ln(k₂/k₁) = (Ea/R)(1/T₁ − 1/T₂).',
        `Ea = ${formatDecimal(R)} J/(mól·K) × ln[(${sci(item.k2)})/(${sci(item.k1)})] / (1/${item.T1} K − 1/${item.T2} K) = ${sig3(1000 * numericAnswer(item))} J/mól = ${sig3(numericAnswer(item))} kJ/mól.`,
      ];
    case 'graf':
      return [
        'Núllta stigs: [A] á móti t er bein lína. Fyrsta stigs: ln[A] á móti t. Annars stigs: 1/[A] á móti t.',
        'Hallatala beinu línunnar er −k fyrir núllta og fyrsta stig og k fyrir annað stig.',
      ];
    case 'tvofalt':
      return [
        'Fyrsta stigs: t½ = ln 2/k. Upphafsstyrkurinn kemur hvergi fyrir, svo helmingunartíminn er sá sami hver sem upphafsstyrkurinn er.',
        'Í núllta stigs hvarfi tvöfaldast t½ = [A]₀/(2k) með [A]₀ og í annars stigs hvarfi helmingast t½ = 1/(k[A]₀).',
      ];
  }
}

/** What each order does to the curve, in the student's words. */
const CURVE_SAYS: Record<Order, string> = {
  0: 'Styrkurinn lækkar jafnt og þétt, því að hraðinn er alltaf sá sami.',
  1: 'Hraðinn lækkar í réttu hlutfalli við styrkinn, svo ferillinn verður æ flatari.',
  2: 'Hraðinn lækkar enn hraðar en styrkurinn, svo síðustu leifarnar eru lengi að klárast.',
};

const UNIT_OF_K: Record<Order, string> = { 0: 'M/s', 1: 's⁻¹', 2: 'L/(mól·s)' };

/** One quantity on a slider, with its value beside its name. */
function KannaSlider({
  label,
  shown,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string;
  shown: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-warm-800">
        {label}: <span className="whitespace-nowrap">{shown}</span>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-valuetext={shown}
        className="w-full accent-kvenno-orange-600 pointer-coarse:h-11"
      />
    </div>
  );
}

/**
 * The half-life at the three orders, with the curves beside the sliders. The graph stood under
 * part 2's puzzles until 2026-12-26 (Siggi: "Move it"), where nothing had said what a half-life is.
 */
function Kanna() {
  const [order, setOrder] = useKept<Order>('Kanna.order', 1);
  const [a0, setA0] = useKept('Kanna.a0', 1);
  const [k, setK] = useKept('Kanna.k', 0.1);
  const M = (c: number) => `${formatDecimal(c, 3)} M`;
  const [half, quarter] = halvings(a0, k, order);
  return (
    <section
      aria-labelledby="heildun-kanna"
      className="space-y-3 rounded-lg border border-warm-200 p-4 phone:p-3"
    >
      <div>
        <h2 id="heildun-kanna" className="text-lg font-bold text-warm-800">
          Kannaðu sjálf/ur: helmingunartíminn
        </h2>
        <p className="text-sm text-warm-700">
          Ferlarnir þrír hafa sama upphafsstyrk og sömu tölu fyrir k, en hver sitt stig. Veldu stig
          og dragðu svo sleðana. Við hvaða stig breytist helmingunartíminn ekki þótt
          upphafsstyrkurinn breytist?
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 phone:gap-3">
        <div className="space-y-3">
          <Segments<Order>
            label="Stig hvarfsins"
            options={ORDERS.map((value) => ({ value, text: `${value}. stig` }))}
            value={order}
            onChoose={setOrder}
            stacked
          />
          <KannaSlider
            label="Upphafsstyrkur, [A]₀"
            shown={`${formatDecimal(a0, 1)} M`}
            min={0.5}
            max={2}
            step={0.5}
            value={a0}
            onChange={setA0}
          />
          <KannaSlider
            label="Hraðafasti, k"
            shown={`${formatDecimal(k, 2)} ${UNIT_OF_K[order]}`}
            min={0.05}
            max={0.2}
            step={0.05}
            value={k}
            onChange={setK}
          />
          <div aria-live="polite" data-half-lives className="space-y-1 text-sm text-warm-800">
            <p>
              Úr {M(a0)} í {M(a0 / 2)}: <strong>{sig3(half.t)} s</strong>
            </p>
            <p>
              Úr {M(a0 / 2)} í {M(a0 / 4)}: <strong>{sig3(quarter.t - half.t)} s</strong>
            </p>
            <p className="text-warm-700">{CURVE_SAYS[order]}</p>
          </div>
        </div>
        <div>
          <ConcentrationTimeGraph A0={a0} k={k} order={order} />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-warm-700">
            {ORDERS.map((own) => (
              <li
                key={own}
                className={`flex items-center gap-1.5 whitespace-nowrap ${own === order ? 'font-semibold text-warm-900' : ''}`}
              >
                <span
                  aria-hidden="true"
                  className="inline-block h-[3px] w-5 rounded"
                  style={{ backgroundColor: ORDER_COLOR[own] }}
                />
                {own}. stig
              </li>
            ))}
          </ul>
          <p className="mt-1 text-sm text-warm-700">
            Punktarnir á feita ferlinum sýna hvenær helmingur og fjórðungur er eftir.
            {quarter.t > GRAPH.maxT && ' Hér lendir seinni punkturinn utan við grafið.'}
          </p>
        </div>
      </div>
      <InfoBox kind="remember">
        Helmingunartími 1. stigs hvarfs er alltaf sá sami, hver sem styrkurinn er. Þess vegna er
        hægt að nota hann um geislavirkar samsætur, sem sundrast eftir 1. stigs hraðalögmáli.
      </InfoBox>
    </section>
  );
}

const PAGE = 'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8';

export function HeildunScreen({ part, onBack, onComplete }: Props) {
  const { title, items, source, closing } = PARTS[part];
  const [phase, setPhase] = useKept<'skilja' | 'aefa'>('HeildunScreen.phase', 'skilja');
  // Opened again from `Skýring`, the page leads back to a problem already begun.
  const [begun, setBegun] = useKept('HeildunScreen.begun', false);
  // One item at a time, one second try, then the answer (docs/game-ux-standard.md).
  const run = usePracticeRun(items.length);
  const { index, answered, done, correctCount, total } = run;
  const [typed, setTyped] = useKept('HeildunScreen.typed', '');
  const [chosen, setChosen] = useKept<string | null>('HeildunScreen.chosen', null);
  const [slip, setSlip] = useKept<string | null>('HeildunScreen.slip', null);
  const [invalid, setInvalid] = useKept<string | null>('HeildunScreen.invalid', null);
  const [retrying, setRetrying] = useKept('HeildunScreen.retrying', false);
  const [round, setRound] = useKept('HeildunScreen.round', 0);
  const item: HeildunItem = items[index];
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
          <SectionBar title={title} onBack={onBack} />
          <div className="mb-4 space-y-5 rounded-xl bg-white p-4 shadow-lg sm:p-6 md:p-8 phone:mb-3 phone:space-y-3 phone:p-3">
            {part === 'heildun' && (
              <>
                <section aria-labelledby="heildun-log" className="space-y-3 text-warm-700">
                  <h2 id="heildun-log" className="text-lg font-bold text-warm-800">
                    Heildað hraðalögmál
                  </h2>
                  <p>
                    Hraðalögmálið segir hve hratt styrkurinn breytist. <strong>Heildaða</strong>{' '}
                    hraðalögmálið segir hve mikið er eftir af hvarfefninu á hverjum tíma.
                  </p>
                  <InfoBox heading="Táknin" level={3}>
                    <ul className="space-y-1">
                      <li>[A]₀ er styrkur hvarfefnisins A í upphafi.</li>
                      <li>[A] er styrkur þess eftir tímann t.</li>
                      <li>k er hraðafastinn.</li>
                      <li>t½ er helmingunartíminn, tíminn þar til helmingur efnisins er eftir.</li>
                      <li>ln er náttúrlegur logri, hnappurinn ln á reiknivélinni.</li>
                    </ul>
                  </InfoBox>
                  <ScrollBox label="Stig, heildað hraðalögmál og helmingunartími">
                    <table className="w-full border-collapse text-left text-sm text-warm-800">
                      <thead>
                        <tr className="bg-warm-100">
                          {[
                            'Stig',
                            'Heildað hraðalögmál',
                            'Bein lína á móti t',
                            'Helmingunartími, t½',
                          ].map((name) => (
                            <th
                              key={name}
                              scope="col"
                              className="border border-warm-200 px-2 py-1 font-semibold"
                            >
                              {name}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {(
                          [
                            [0, '[A] = [A]₀ − kt', '[A]₀/(2k)'],
                            [1, 'ln[A] = ln[A]₀ − kt', 'ln 2/k'],
                            [2, '1/[A] = 1/[A]₀ + kt', '1/(k[A]₀)'],
                          ] as const
                        ).map(([order, law, half]) => (
                          <tr key={order}>
                            <th
                              scope="row"
                              className="border border-warm-200 px-2 py-1 font-semibold"
                            >
                              {order}.
                            </th>
                            <td className="border border-warm-200 px-2 py-1 font-mono">{law}</td>
                            <td className="border border-warm-200 px-2 py-1 font-mono">
                              {PLOTS[order].replace(' á móti t', '')}
                            </td>
                            <td className="border border-warm-200 px-2 py-1 font-mono">{half}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </ScrollBox>
                  <p>
                    Stigið má því finna með því að teikna gröfin þrjú af mælingunum: aðeins eitt
                    þeirra verður bein lína. Hallatala hennar er −k við 0. og 1. stig en k við 2.
                    stig.
                  </p>
                  <InfoBox kind="watch">
                    Eining k við 2. stig er ýmist skrifuð L/(mól·s) eða M⁻¹s⁻¹. Þetta er sama
                    einingin, því að M er mól/L.
                  </InfoBox>
                </section>

                <Kanna />
              </>
            )}

            {part === 'arrhenius' && (
              <section aria-labelledby="heildun-arrhenius" className="space-y-3 text-warm-700">
                <h2 id="heildun-arrhenius" className="text-lg font-bold text-warm-800">
                  Arrheniusarjafnan
                </h2>
                <p>Hraðafastinn k stækkar þegar hitastigið hækkar:</p>
                <p className="text-center font-mono text-warm-900">
                  {keepFormulasWhole('k = A · e^(−Ea/RT)')}
                </p>
                <InfoBox heading="Táknin" level={3}>
                  <ul className="space-y-1">
                    <li>
                      A er <strong>tíðnistuðull</strong> hvarfsins, fasti sem segir hve oft
                      eindirnar rekast saman með réttri afstöðu. Hann er ekki efnið A.
                    </li>
                    <li>Ea er virkjunarorkan.</li>
                    <li>R = {formatDecimal(R)} J/(mól·K) er gasfastinn.</li>
                    <li>T er hitastigið í kelvin.</li>
                  </ul>
                </InfoBox>
                <p>
                  Ef k er mælt við tvö hitastig, T₁ og T₂, styttist A út og Ea er eina óþekkta
                  stærðin:
                </p>
                <p className="text-center font-mono text-warm-900">
                  ln(k₂/k₁) = (Ea/R)·(1/T₁ − 1/T₂)
                </p>
                <InfoBox kind="watch">
                  Jafnan gefur Ea í J/mól. Deildu með 1000 til að fá kJ/mól.
                </InfoBox>
              </section>
            )}

            <p className="text-xs text-warm-600">
              Heimild: Efnafræði 2e, kafli 12, {source}. Tölurnar í æfingunum eru úr sýnidæmum og
              æfingum bókarinnar.
            </p>
          </div>
          <div className="flex">
            <ActionButton
              onClick={() => {
                setBegun(true);
                setPhase('aefa');
              }}
            >
              {begun ? 'Áfram' : 'Byrja'}
            </ActionButton>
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
            title={title}
            correct={correctCount}
            total={total}
            onMenu={onBack}
            onAgain={handleAgain}
          >
            {closing}
          </ResultScreen>
        </div>
      </div>
    );
  }

  return (
    <div className={PAGE}>
      <div className="mx-auto max-w-3xl">
        <SectionBar title={title} onBack={onBack} position={{ current: index + 1, total }} />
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
                  if (!isEnterPress(e)) return;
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
              options={options.map(({ id, text }) => ({ id, label: text }))}
              selected={chosen}
              onSelect={setChosen}
              disabled={answered}
              label={item.question}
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
                feedback={{ isCorrect: run.isRight, explanation: keepFormulasWhole(reason()) }}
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
