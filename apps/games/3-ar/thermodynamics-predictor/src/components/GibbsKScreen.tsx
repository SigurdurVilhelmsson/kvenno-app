import { useId, useLayoutEffect, useRef } from 'react';

import {
  EntryAlert,
  FeedbackPanel,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  ScientificInput,
  SectionBar,
  usePracticeRun,
  VerdictDetail,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  DECIMAL_INPUT_PROPS,
  focusTarget,
  printDecimal,
  formatScientific,
  gradeScientific,
  parseStudentNumber,
  revealSpan,
  useIsWide,
  useScreenTop,
  type InvalidReason,
  isEnterPress,
} from '@shared/utils';

import { GIBBS_K_PROBLEMS, problemDeltaG, type GibbsKProblem } from '../data/gibbs-k';
import { GIBBS_K_TITLE } from '../levels';
import { formatRounded } from '../utils/format';
import {
  K_TOLERANCE,
  R_J,
  deltaGFromK,
  deltaGSlip,
  isGibbsDeltaGCorrect,
  kFromDeltaG,
  kJPerDecade,
  kSlip,
  type GibbsSlip,
} from '../utils/gibbs-k';
import { toggleSign } from '../utils/sign';

/**
 * ΔG° og K: ΔG° = −RT ln K, taught, explored and then practised.
 *
 * The rest of the game stops at the sign of ΔG°. This screen says how large K is: the sign
 * decides whether K is above or below 1, and the size of ΔG° decides by how many powers of ten
 * (every 5,7 kJ/mól at 298 K is one). The book teaches it in m68819, "Frjáls orka og jafnvægi".
 *
 * It opens on a teaching page, the explanation and a slider to try, which ends in `Byrja`.
 * The seven problems are then the shared practice loop (`docs/game-ux-standard.md`): a first
 * wrong verdict names the mistake or the method and never the answer, `Reyna aftur` keeps
 * what was typed, a second wrong try prints the answer with its working, and a right second
 * try counts. The section ends in the shared result.
 *
 * The grey link `Skýring og sleði` goes back to the teaching page in the middle of a round.
 * The round is kept while it is read: it changes nothing in the count.
 */

interface Props {
  /** Called with the count as the result screen opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

/** K as the two fields take it, beside its plain form where that is how it is printed. */
function asTyped(k: number): string {
  const plain = formatK(k);
  const power = formatScientific(k, 2);
  return plain === power ? power : `${plain} (${power})`;
}

/** The ΔG° slider's range and start, kJ/mól. */
const SLIDER = { min: -60, max: 60, start: -10 } as const;
/** Kanna's temperature: the one the book's table of ΔG° and K assumes. */
const EXPLORE_T = 298;
/** The log bar's ends, powers of ten. ±60 kJ/mól at 298 K is about ±10,5. */
const BAR_DECADES = 10;

/** K as a student would write it: plain between 0,01 and 1000, else scientific. */
export function formatK(k: number): string {
  if (k >= 0.01 && k < 1000) {
    const rounded = Number(k.toPrecision(2));
    const decimals = Math.max(0, 1 - Math.floor(Math.log10(rounded)));
    return printDecimal(rounded, decimals);
  }
  return formatScientific(k, 2);
}

type Composition = 'myndefni' | 'hvarfefni' | 'svipad';

function composition(deltaG: number): Composition {
  if (deltaG === 0) return 'svipad';
  return deltaG < 0 ? 'myndefni' : 'hvarfefni';
}

const COMPOSITION_TEXT: Record<Composition, string> = {
  myndefni: 'K > 1: meira af myndefnum við jafnvægi',
  hvarfefni: 'K < 1: meira af hvarfefnum við jafnvægi',
  svipad: 'K = 1: svipað magn af hvarfefnum og myndefnum',
};

const SLIP_TEXT: Record<GibbsSlip, string> = {
  formerki:
    'Formerkið snerist við: þú fékkst 1/K í stað K eða −ΔG° í stað ΔG°. Í ΔG° = −RT ln K er mínus og neikvætt ΔG° gefur K > 1.',
  kilojoule:
    'ΔG° var ekki breytt í J/mól. R er 8,314 J/(mól·K), svo ΔG° í kJ/mól þarf að margfalda með 1000 fyrst.',
  log10:
    'Þú notaðir log (tugalogrann) í stað ln. Í jöfnunni er náttúrlegi logrinn: notaðu ln og eˣ.',
};

/**
 * The way into the sum, for a wrong answer that is none of the mistakes above. It names the
 * steps and holds no number.
 */
const METHOD: Record<GibbsKProblem['kind'], string> = {
  'K-fra-G': 'Breyttu ΔG° í J/mól, reiknaðu −ΔG°/RT og hefðu svo e í það veldi.',
  'K-fra-HS':
    'Reiknaðu fyrst ΔG° = ΔH° − TΔS°. Breyttu því svo í J/mól, reiknaðu −ΔG°/RT og hefðu e í það veldi.',
  'G-fra-K': 'Reiknaðu ln K og margfaldaðu með −RT. Þá fæst ΔG° í J/mól: deildu með 1000.',
};

/** The digits are right and the power of ten is not. */
const POWER_OFF =
  'Tölustafirnir eru réttir en veldisvísirinn ekki. Farðu yfir hvernig þú last tíuveldið af reiknivélinni.';

/**
 * The empty fields' example of K, 4,5 × 10⁻³, which is no problem's answer. It was 3,2 × 10⁻¹,
 * and that is the first problem's Kp (`examples-are-no-answers.test.ts`).
 */
export const K_EXAMPLE = { mantissa: '4,5', exponent: '−3' } as const;
export const G_EXAMPLE = '5,5';

/** Asked again, with no try used, when an entry cannot be read as a number. */
const EMPTY_K = `Fylltu í báða reitina, tölu og veldisvísi, t.d. ${K_EXAMPLE.mantissa} og ${K_EXAMPLE.exponent}.`;
const UNREADABLE_G = 'Skrifaðu ΔG° sem tölu í kJ/mól, t.d. 5,5 eða −5,5.';

/** What a problem asks for, in one sentence. */
function question(p: GibbsKProblem): string {
  return p.kind === 'G-fra-K'
    ? `Reiknaðu ΔG° við ${p.temp} K.`
    : `Reiknaðu ${p.symbol} við ${p.temp} K.`;
}

function asksForK(p: GibbsKProblem): boolean {
  return p.kind !== 'G-fra-K';
}

/** The answer: K for the first two kinds, ΔG° (kJ/mól) for the third. */
export function answerOf(p: GibbsKProblem): number {
  if (p.kind === 'G-fra-K') return deltaGFromK(p.k, p.temp);
  return kFromDeltaG(problemDeltaG(p)!, p.temp);
}

/** RT in J/mól, as the worked solution prints it. */
const rt = (temp: number) => R_J * temp;

function Solution({ p }: { p: GibbsKProblem }) {
  const RT = rt(p.temp);
  if (p.kind === 'G-fra-K') {
    const answer = deltaGFromK(p.k, p.temp);
    return (
      <ol className="list-decimal space-y-1 pl-5 text-sm">
        <li>
          ln {p.symbol} = ln {formatK(p.k)} = {printDecimal(Math.log(p.k), 3)}
        </li>
        <li>
          RT = 8,314 × {p.temp} = {printDecimal(RT, 0)} J/mól
        </li>
        <li>
          ΔG° = −RT ln {p.symbol} = −{printDecimal(RT, 0)} × ({printDecimal(Math.log(p.k), 3)}) ={' '}
          {printDecimal(answer * 1000, 0)} J/mól ={' '}
          <strong className="whitespace-nowrap">{formatRounded(answer, 1)} kJ/mól</strong>
        </li>
      </ol>
    );
  }
  const deltaG = problemDeltaG(p)!;
  const exponent = (-deltaG * 1000) / RT;
  return (
    <ol className="list-decimal space-y-1 pl-5 text-sm">
      {p.kind === 'K-fra-HS' && (
        <li>
          ΔG° = ΔH° − TΔS° = {printDecimal(p.deltaH)} − {p.temp} × (
          {printDecimal(p.deltaS / 1000, 3)}) ={' '}
          {/* Whole, not rounded: the next line starts from it. */}
          <span className="whitespace-nowrap">
            {printDecimal(Number(deltaG.toPrecision(8)))} kJ/mól
          </span>
        </li>
      )}
      <li>
        −ΔG°/RT = −({printDecimal(deltaG * 1000, 0)} J/mól) / (8,314 × {p.temp} J/mól) ={' '}
        {printDecimal(exponent, 2)}
      </li>
      <li>
        {p.symbol} = e<sup>{printDecimal(exponent, 2)}</sup> ={' '}
        <strong className="whitespace-nowrap">{formatK(kFromDeltaG(deltaG, p.temp))}</strong>
      </li>
    </ol>
  );
}

export function GibbsKScreen({ onComplete, onBack }: Props) {
  // The teaching page first, then the problems. A round under way is kept while the teaching
  // page is read again: it stays mounted, out of sight.
  const [page, setPage] = useKept<'skilja' | 'aefa'>('GibbsKScreen.page', 'skilja');
  const [started, setStarted] = useKept('GibbsKScreen.started', false);
  const [result, setResult] = useKept<number | null>('GibbsKScreen.result', null);
  const [round, setRound] = useKept('GibbsKScreen.round', 0);
  const total = GIBBS_K_PROBLEMS.length;

  // Each of the three opens at its top with its heading focused.
  useScreenTop(result !== null ? 'done' : `${page}-${round}`, { anyWidth: true });

  if (result !== null) {
    return (
      <div className="mx-auto max-w-3xl">
        <ResultScreen
          title={GIBBS_K_TITLE}
          correct={result}
          total={total}
          onMenu={onBack}
          onAgain={() => {
            setResult(null);
            setRound((n) => n + 1);
          }}
        >
          <p className="text-warm-700">
            Formerki ΔG° segir í hvora áttina hvarf gengur og stærð þess segir hversu langt.
          </p>
        </ResultScreen>
      </div>
    );
  }

  return (
    <>
      {page === 'skilja' && (
        <Teach
          resuming={started}
          onStart={() => {
            setStarted(true);
            setPage('aefa');
          }}
          onBack={onBack}
        />
      )}
      {started && (
        <div hidden={page !== 'aefa'}>
          <Run
            key={round}
            onTeach={() => setPage('skilja')}
            onBack={onBack}
            onDone={(correct) => {
              setResult(correct);
              onComplete(correct, total);
            }}
          />
        </div>
      )}
    </>
  );
}

/** Skilja and Kanna: the explanation, and a slider that shows K for a ΔG°. Not graded. */
function Teach({
  resuming,
  onStart,
  onBack,
}: {
  /** A round is under way, so the button goes on with it. */
  resuming: boolean;
  onStart: () => void;
  onBack: () => void;
}) {
  const wide = useIsWide();
  const [slider, setSlider] = useKept<number>('Teach.slider', SLIDER.start);
  const exploreK = kFromDeltaG(slider, EXPLORE_T);
  const decade = kJPerDecade(EXPLORE_T);
  const logK = Math.log10(exploreK);
  const barPos =
    (Math.max(-BAR_DECADES, Math.min(BAR_DECADES, logK)) + BAR_DECADES) / (2 * BAR_DECADES);

  const start = (
    <button
      type="button"
      onClick={onStart}
      className="game-btn w-full rounded-xl bg-kvenno-orange-600 px-4 py-3 font-bold text-white hover:bg-kvenno-orange-700"
    >
      {resuming ? 'Áfram' : 'Byrja'}
    </button>
  );

  return (
    <div className="mx-auto max-w-5xl">
      <SectionBar title={GIBBS_K_TITLE} onBack={onBack} />

      <div className="space-y-4 rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:space-y-3 phone:p-3">
        <div className={wide ? 'grid grid-cols-2 items-start gap-6' : 'space-y-4 phone:space-y-3'}>
          {/* Skilja */}
          <section
            aria-labelledby="gibbsk-skilja"
            className="space-y-3 rounded-xl border border-warm-200 bg-warm-50 p-4 phone:p-3"
          >
            <h2 id="gibbsk-skilja" className="text-lg font-bold text-warm-900">
              Frá formerki til stærðar
            </h2>
            <p className="text-sm text-warm-800">
              Formerki ΔG° segir hvort hvarf er sjálfgengt við staðalaðstæður. Jafnvægisfastinn K
              segir hversu langt það gengur. Við jafnvægi er ΔG = 0 og hvarfstuðullinn Q = K og þá
              tengir þessi jafna þetta tvennt:
            </p>
            <p className="text-center font-mono text-lg text-warm-800">
              ΔG° = −RT ln K <span className="mx-2 text-warm-500">⇔</span> K = e<sup>−ΔG°/RT</sup>
            </p>
            <ul className="list-disc space-y-1 pl-5 text-sm text-warm-800">
              <li>
                Hringurinn í ΔG° merkir staðalaðstæður: gas við 1 bar og leyst efni í 1 M. ΔG án
                hringsins á við blönduna eins og hún er hverju sinni.
              </li>
              <li>
                R = 8,314 J/(mól·K), svo ΔG° þarf að vera í <strong>J/mól</strong>: margfaldaðu
                kJ/mól með 1000.
              </li>
              <li>T er í kelvinum.</li>
              <li>
                Fyrir lofttegundir er K reiknað út frá þrýstingi (Kp), fyrir lausnir út frá styrk.
                Ksp og Ka eru líka jafnvægisfastar.
              </li>
              <li>
                Hér eru ΔH° og ΔS° talin óháð hitastigi, eins og alls staðar í þessu viðfangsefni.
                Það er nálgun, en góð.
              </li>
            </ul>
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Samband ΔG° og K</caption>
              <thead>
                <tr className="text-warm-900">
                  <th scope="col" className="py-1 pr-2">
                    ΔG°
                  </th>
                  <th scope="col" className="py-1 pr-2">
                    K
                  </th>
                  <th scope="col" className="py-1">
                    Við jafnvægi
                  </th>
                </tr>
              </thead>
              <tbody className="text-warm-800">
                <tr>
                  <td className="whitespace-nowrap py-1 pr-2">&lt; 0</td>
                  <td className="whitespace-nowrap py-1 pr-2">&gt; 1</td>
                  <td className="py-1">Meira af myndefnum</td>
                </tr>
                <tr>
                  <td className="whitespace-nowrap py-1 pr-2">= 0</td>
                  <td className="whitespace-nowrap py-1 pr-2">= 1</td>
                  <td className="py-1">Svipað magn af hvarfefnum og myndefnum</td>
                </tr>
                <tr>
                  <td className="whitespace-nowrap py-1 pr-2">&gt; 0</td>
                  <td className="whitespace-nowrap py-1 pr-2">&lt; 1</td>
                  <td className="py-1">Meira af hvarfefnum</td>
                </tr>
              </tbody>
            </table>
          </section>

          {/* Kanna. On a laptop the way on stands under it, where the shorter column has
              room, so the button is on screen with the page at its top. */}
          <div className="space-y-4">
            <section
              aria-labelledby="gibbsk-kanna"
              className="space-y-3 rounded-xl border border-warm-200 bg-white p-4 phone:p-3"
            >
              <h2 id="gibbsk-kanna" className="text-lg font-bold text-warm-800">
                Kannaðu: ΔG° og K við {EXPLORE_T} K
              </h2>
              <label htmlFor="thermo-gibbsk-dg" className="block font-semibold">
                ΔG° = {formatRounded(slider, 0)} kJ/mól
              </label>
              <input
                id="thermo-gibbsk-dg"
                type="range"
                min={SLIDER.min}
                max={SLIDER.max}
                step={1}
                value={slider}
                onChange={(e) => setSlider(parseInt(e.target.value, 10))}
                className="w-full"
                aria-valuetext={`${formatRounded(slider, 0)} kílójúl á mól`}
              />
              <div className="flex justify-between text-xs text-warm-600">
                <span>{printDecimal(SLIDER.min)} kJ/mól</span>
                <span>+{SLIDER.max} kJ/mól</span>
              </div>
              <div
                aria-live="polite"
                className="rounded-lg border-2 border-warm-300 bg-warm-50 p-3"
              >
                <div className="text-xl font-bold text-warm-900" data-gibbsk-k>
                  K = {formatK(exploreK)}
                </div>
                <div className="text-sm text-warm-800">{COMPOSITION_TEXT[composition(slider)]}</div>
              </div>
              {/* K on a log axis: the marker moves one tenth of the bar per power of ten. The two
                  ends are the game's pair for a direction, amber towards the reactants and teal
                  towards the products, not the red and green of a verdict. */}
              <div aria-hidden="true">
                <div className="relative h-4 rounded-full bg-gradient-to-r from-amber-200 via-warm-100 to-teal-200">
                  <div className="absolute inset-y-0 left-1/2 w-px bg-warm-500" />
                  <div
                    className="absolute top-1/2 h-6 w-2 -translate-x-1/2 -translate-y-1/2 rounded bg-indigo-700"
                    style={{ left: `${barPos * 100}%` }}
                  />
                </div>
                <div className="mt-1 flex justify-between text-xs text-warm-600">
                  <span>10⁻¹⁰</span>
                  <span>K = 1</span>
                  <span>10¹⁰</span>
                </div>
              </div>
              <p className="text-sm text-warm-700">
                K breytist ekki línulega með ΔG°: við {EXPLORE_T} K tífaldast K fyrir hver{' '}
                <strong className="whitespace-nowrap">{printDecimal(decade, 1)} kJ/mól</strong> sem
                ΔG° lækkar (RT ln 10). Hvarf með ΔG° = −60 kJ/mól hefur K yfir 10¹⁰.
              </p>
            </section>
            {wide && start}
          </div>
        </div>

        {!wide && start}
      </div>
    </div>
  );
}

/** One round of the seven problems. */
function Run({
  onTeach,
  onBack,
  onDone,
}: {
  onTeach: () => void;
  onBack: () => void;
  onDone: (correct: number) => void;
}) {
  const run = usePracticeRun(GIBBS_K_PROBLEMS.length);
  const [mantissa, setMantissa] = useKept('Run.mantissa', '');
  const [exponent, setExponent] = useKept('Run.exponent', '');
  const [typedG, setTypedG] = useKept('Run.typedG', '');
  const [slip, setSlip] = useKept<GibbsSlip | null>('Run.slip', null);
  const [powerOff, setPowerOff] = useKept('Run.powerOff', false);
  // An entry that cannot be read is not a try: the fields stay open and the answer hidden.
  const [invalid, setInvalid] = useKept<InvalidReason | null>('Run.invalid', null);
  const [refusals, setRefusals] = useKept('Run.refusals', 0);
  const [retries, setRetries] = useKept('Run.retries', 0);
  const answerLabelId = useId();
  const answerRef = useRef<HTMLDivElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);

  // The message about an entry that cannot be read opens between the fields and Athuga: a
  // phone keeps both on screen, and focus goes back to the fields.
  const shownRefusals = useRef(refusals);
  useLayoutEffect(() => {
    if (shownRefusals.current === refusals) return;
    shownRefusals.current = refusals;
    revealSpan(checkRef.current, [answerRef.current, alertRef.current]);
    focusTarget(answerRef.current?.querySelector('input') ?? null);
  }, [refusals]);

  const problem = GIBBS_K_PROBLEMS[run.index];
  const forK = asksForK(problem);
  const answer = answerOf(problem);
  /** The answer is out: right, or printed after a second wrong try. */
  const final = run.answered && (run.isRight || run.showAnswer);

  const refuse = (reason: InvalidReason) => {
    setInvalid(reason);
    setRefusals((n) => n + 1);
  };

  const check = () => {
    if (run.answered) return;
    if (problem.kind !== 'G-fra-K') {
      const graded = gradeScientific({ mantissa, exponent }, answer, K_TOLERANCE);
      if (graded.outcome === 'ogilt') {
        refuse(graded.reason ?? 'tomt');
        return;
      }
      setInvalid(null);
      const right = graded.outcome === 'rett';
      setPowerOff(graded.outcome === 'veldisvisir');
      setSlip(right ? null : kSlip(graded.value, problemDeltaG(problem)!, problem.temp));
      run.check(right);
      return;
    }
    const value = parseStudentNumber(typedG);
    if (!Number.isFinite(value)) {
      refuse(typedG.trim() === '' ? 'tomt' : 'olaesilegt');
      return;
    }
    setInvalid(null);
    const right = isGibbsDeltaGCorrect(typedG, answer);
    setPowerOff(false);
    setSlip(right ? null : deltaGSlip(value, problem.k, problem.temp));
    run.check(right);
  };

  // What was typed stays, so the student corrects it.
  const retry = () => {
    run.retry();
    setRetries((n) => n + 1);
  };

  const next = () => {
    if (run.isLast) {
      onDone(run.correctCount);
      return;
    }
    run.next();
    setMantissa('');
    setExponent('');
    setTypedG('');
    setSlip(null);
    setPowerOff(false);
    setInvalid(null);
  };

  // The panel prints `Rétt!` or `Rangt`; this is the reason under it. A first wrong try is
  // told the mistake it made, where it is one of those the topic is known for, and otherwise
  // the method.
  const said = slip ? SLIP_TEXT[slip] : powerOff ? POWER_OFF : METHOD[problem.kind];
  const answerText = forK
    ? `${problem.symbol} = ${asTyped(answer)}`
    : `ΔG° = ${formatRounded(answer, 1)} kJ/mól`;
  const reason = run.isRight ? '' : run.showAnswer ? `${said} Rétt svar: ${answerText}.` : said;

  return (
    <div className="mx-auto max-w-5xl">
      <SectionBar
        title={GIBBS_K_TITLE}
        onBack={onBack}
        position={{ current: run.index + 1, total: run.total }}
      />

      <div className="rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 phone:mb-2">
          <p className="font-mono text-sm text-warm-700">ΔG° = −RT ln K, R = 8,314 J/(mól·K)</p>
          <button
            type="button"
            onClick={onTeach}
            className="text-sm text-warm-600 underline hover:text-warm-800 pointer-coarse:-my-3 pointer-coarse:py-3"
          >
            Skýring og sleði
          </button>
        </div>

        <PracticeFrame
          itemKey={String(run.index)}
          answered={run.answered}
          retries={retries}
          retryFocus={() => answerRef.current?.querySelector('input') ?? null}
          prompt={
            <div className="space-y-2 rounded-xl border-2 border-warm-200 bg-warm-50 p-4 phone:space-y-1.5 phone:p-3">
              <h2 id="thermo-gibbsk-problem" className="text-lg font-bold text-warm-800">
                {problem.name}
              </h2>
              <p className="font-mono text-lg text-warm-900 phone:text-base">{problem.reaction}</p>
              <ul className="space-y-0.5 text-sm text-warm-800" data-gibbsk-given>
                {problem.kind === 'K-fra-G' && (
                  <li>
                    ΔG° = {formatRounded(problem.deltaG, 1)} kJ/mól ({problem.source})
                  </li>
                )}
                {problem.kind === 'K-fra-HS' && (
                  <>
                    <li>ΔH° = {printDecimal(problem.deltaH)} kJ/mól</li>
                    <li>ΔS° = {printDecimal(problem.deltaS)} J/(mól·K)</li>
                  </>
                )}
                {problem.kind === 'G-fra-K' && (
                  <li>
                    {problem.symbol} = {formatK(problem.k)} við {problem.temp} K ({problem.source})
                  </li>
                )}
                <li>T = {problem.temp} K</li>
              </ul>
              <p className="text-sm text-warm-600">{problem.note}</p>
              <p className="font-semibold text-warm-900">{question(problem)}</p>
            </div>
          }
          control={
            <>
              <div ref={answerRef} role="group" aria-labelledby={answerLabelId}>
                <p id={answerLabelId} className="mb-1 text-sm font-semibold text-warm-700">
                  {forK ? `Svar: ${problem.symbol}` : 'Svar: ΔG° (kJ/mól)'}
                </p>
                {forK ? (
                  <ScientificInput
                    mantissa={mantissa}
                    exponent={exponent}
                    onMantissaChange={setMantissa}
                    onExponentChange={setExponent}
                    mantissaPlaceholder={K_EXAMPLE.mantissa}
                    exponentPlaceholder={K_EXAMPLE.exponent}
                    disabled={run.answered}
                    onSubmit={() => checkRef.current?.click()}
                  />
                ) : (
                  <div className="flex items-center gap-2">
                    <input
                      {...DECIMAL_INPUT_PROPS}
                      autoComplete="off"
                      id="thermo-gibbsk-answer"
                      value={typedG}
                      onChange={(e) => setTypedG(e.target.value)}
                      onKeyDown={(e) => {
                        if (!isEnterPress(e)) return;
                        e.preventDefault();
                        checkRef.current?.click();
                      }}
                      enterKeyHint="done"
                      disabled={run.answered}
                      placeholder={G_EXAMPLE}
                      aria-label="ΔG° í kJ/mól"
                      className="w-32 min-w-0 rounded-lg border-2 border-warm-300 px-3 py-2 text-center font-mono text-lg disabled:bg-warm-100"
                    />
                    <span className="font-mono text-warm-700">kJ/mól</span>
                    <button
                      type="button"
                      onClick={() => setTypedG(toggleSign(typedG))}
                      disabled={run.answered}
                      aria-label="Skipta um formerki"
                      className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-warm-300 bg-white font-mono text-lg text-warm-700 disabled:opacity-60 pointer-coarse:inline-flex"
                    >
                      ±
                    </button>
                  </div>
                )}
              </div>
              {!run.answered && invalid && (
                <div className="mt-3 phone:mt-2">
                  <EntryAlert
                    alertRef={alertRef}
                    reason={invalid}
                    empty={forK ? EMPTY_K : UNREADABLE_G}
                    unreadable={forK ? undefined : UNREADABLE_G}
                  />
                </div>
              )}
            </>
          }
          verdict={
            run.answered ? (
              <div id="thermo-gibbsk-feedback" className="space-y-2">
                <FeedbackPanel
                  key={`${run.index}-${run.attempts}`}
                  feedback={{ isCorrect: run.isRight, explanation: reason }}
                  config={{ showExplanation: true }}
                />
                {/* The working, once the answer is out. */}
                {final && (
                  <VerdictDetail>
                    <Solution p={problem} />
                  </VerdictDetail>
                )}
              </div>
            ) : null
          }
          actions={
            <PracticeActions
              run={run}
              onCheck={check}
              onRetry={retry}
              onNext={next}
              checkRef={checkRef}
            />
          }
        />
      </div>
    </div>
  );
}
