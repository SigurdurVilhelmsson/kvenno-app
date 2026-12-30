/**
 * Gasblöndur og efnahvörf: Dalton's law, mole fractions, gas collected over water and volumes
 * in reactions, the book's ch. 9 module m68752. A teaching page with an ungraded Kanna comes
 * first and ends in `Byrja`; then eight problems on the shared practice loop
 * (docs/game-ux-standard.md): a wrong first try says what went wrong and offers `Reyna
 * aftur`, a second wrong try prints the answer with its worked solution, and the section
 * ends in the shared result screen, `N af M rétt`, with no running score.
 */

import { useEffect, useLayoutEffect, useRef } from 'react';

import {
  ActionButton,
  EquationText,
  FeedbackPanel,
  InfoBox,
  PracticeActions,
  ResultScreen,
  SectionBar,
  Unbroken,
  VerdictDetail,
  usePracticeRun,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  DECIMAL_INPUT_PROPS,
  focusTarget,
  formatDecimal,
  parseStudentNumber,
  revealSpan,
  useArmedSince,
  useIsWide,
  useItemTop,
  useScreenTop,
  isEnterPress,
} from '@shared/utils';

import { BLONDUR_PROBLEMS, KANNA, shownAnswer, type BlondurSlip } from '../data/blondur';
import { kelvin, moleFractions, pressureOf, within } from '../engine/blondur';
import { OverWater } from './OverWater';

interface Props {
  rootRef?: (el: HTMLDivElement | null) => void;
  onBack: () => void;
  /** Called once per round of the eight problems, as its result opens. */
  onComplete: (correct: number, total: number) => void;
}

const TITLE = '4. Gasblöndur og efnahvörf';

/** The mix's bar, its full scale, atm: 1,2 mól in 10,0 L at 25 °C is 2,93 atm. */
const BAR_MAX_ATM = 3;

/** The slip a wrong answer matches, if any. */
export function matchSlip(value: number, slips: readonly BlondurSlip[]): BlondurSlip | null {
  return slips.find((s) => within(value, s.value)) ?? null;
}

/** Three gases the student mixes, and what each of them does to the pressure. */
function Mix() {
  const [moles, setMoles] = useKept<number[]>('Mix.moles', () => KANNA.gases.map((g) => g.start));
  const T = kelvin(KANNA.celsius);
  const fractions = moleFractions(moles);
  const partial = moles.map((n) => pressureOf(n, KANNA.volume, T));
  const total = partial.reduce((a, b) => a + b, 0);
  return (
    <section
      aria-labelledby="blondur-kanna"
      className="space-y-3 rounded-lg border-2 border-warm-300 bg-white p-4 phone:p-3"
    >
      <h2 id="blondur-kanna" className="text-base font-bold text-warm-800">
        Blandaðu sjálf/ur: þrjár lofttegundir í {formatDecimal(KANNA.volume, 1)} L flösku við{' '}
        {KANNA.celsius} °C
      </h2>
      {KANNA.gases.map((g, i) => (
        <div key={g.formula}>
          <label htmlFor={`gas-blondur-${i}`} className="block text-sm font-semibold">
            {g.name}, {g.formula}: {formatDecimal(moles[i], 2)} mól
          </label>
          <input
            id={`gas-blondur-${i}`}
            type="range"
            min={0}
            max={KANNA.maxMoles}
            step={KANNA.step}
            value={moles[i]}
            onChange={(e) => {
              const n = parseFloat(e.target.value);
              setMoles((m) => m.map((x, j) => (j === i ? n : x)));
            }}
            aria-valuetext={`${formatDecimal(moles[i], 2)} mól`}
            className="w-full"
            style={{ accentColor: g.colour }}
          />
        </div>
      ))}
      {/* The partial pressures stacked: the bar's length is the total, by Dalton's law. */}
      <div aria-hidden="true">
        <p className="mb-1 text-sm font-semibold text-warm-800">Heildarþrýstingurinn í flöskunni</p>
        <div className="flex h-6 overflow-hidden rounded-full bg-warm-100">
          {partial.map((p, i) => (
            <div
              key={KANNA.gases[i].formula}
              style={{
                width: `${(p / BAR_MAX_ATM) * 100}%`,
                backgroundColor: KANNA.gases[i].colour,
              }}
            />
          ))}
        </div>
        <div className="mt-1 flex justify-between text-xs text-warm-600">
          <span>0 atm</span>
          <span>{BAR_MAX_ATM} atm</span>
        </div>
      </div>
      <table className="w-full text-left text-sm" aria-live="polite">
        <caption className="sr-only">Mólhlutfall og hlutþrýstingur hverrar lofttegundar</caption>
        <thead>
          <tr className="text-warm-700">
            <th scope="col" className="py-1 pr-2">
              Lofttegund
            </th>
            <th scope="col" className="py-1 pr-2">
              Mólhlutfall X
            </th>
            <th scope="col" className="py-1">
              Hlutþrýstingur
            </th>
          </tr>
        </thead>
        <tbody className="text-warm-900">
          {KANNA.gases.map((g, i) => (
            <tr key={g.formula}>
              <th scope="row" className="py-1 pr-2 font-normal">
                <span
                  className="mr-1.5 inline-block h-3 w-3 rounded-full align-middle"
                  style={{ backgroundColor: g.colour }}
                  aria-hidden="true"
                />
                {g.formula}
              </th>
              <td className="py-1 pr-2">{formatDecimal(fractions[i], 2)}</td>
              <td className="py-1">{formatDecimal(partial[i], 2)} atm</td>
            </tr>
          ))}
          <tr className="border-t border-warm-300 font-semibold">
            <th scope="row" className="py-1 pr-2">
              Samtals
            </th>
            <td className="py-1 pr-2">{total > 0 ? '1,00' : '0'}</td>
            <td className="py-1" data-blondur-total>
              {formatDecimal(total, 2)} atm
            </td>
          </tr>
        </tbody>
      </table>
      <p className="text-sm text-warm-700">
        Bættu argoni við og sjáðu: hlutþrýstingur niturs og súrefnis breytist ekki, en mólhlutfall
        þeirra minnkar, því heildin vex. Hver lofttegund þrýstir eins og hún væri ein í flöskunni.
      </p>
      <p className="text-xs text-warm-600">
        Tölurnar í töflunni eru námundaðar, svo summa þeirra getur vikið frá heildinni í síðasta
        staf.
      </p>
    </section>
  );
}

export function BlondurScreen({ rootRef, onBack, onComplete }: Props) {
  const [phase, setPhase] = useKept<'skilja' | 'aefa'>('BlondurScreen.phase', 'skilja');
  // The teaching page is also a look-up from a problem: then its button leads back, not to a start.
  const [begun, setBegun] = useKept('BlondurScreen.begun', false);
  const begin = () => {
    setBegun(true);
    setPhase('aefa');
  };
  const run = usePracticeRun(BLONDUR_PROBLEMS.length);
  const problem = BLONDUR_PROBLEMS[Math.min(run.index, BLONDUR_PROBLEMS.length - 1)];
  const wide = useIsWide();

  const boxRef = useRef<HTMLDivElement>(null);
  const startRef = useRef<HTMLHeadingElement>(null);
  // Each page of the section opens at its top: the problem's own heading takes focus in the
  // practice, the section's name on the teaching page and on the result.
  useScreenTop(run.done ? 'done' : phase, {
    anyWidth: true,
    focus: phase === 'aefa' && !run.done ? startRef : undefined,
  });
  // The card that opened the screen has gone with the menu, so the section's name takes focus.
  useLayoutEffect(() => {
    focusTarget(boxRef.current?.querySelector<HTMLElement>('h1'));
  }, []);

  const [typed, setTyped] = useKept('BlondurScreen.typed', '');
  const [slip, setSlip] = useKept<BlondurSlip | null>('BlondurScreen.slip', null);
  const [invalid, setInvalid] = useKept<string | null>('BlondurScreen.invalid', null);

  const cardRef = useItemTop<HTMLDivElement>(run.index);
  const questionRef = useRef<HTMLDivElement>(null);
  const answerRef = useRef<HTMLDivElement>(null);
  const verdictRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  // After Athuga focus moves to the verdict, never to Næsta, which is brought on screen
  // with as much above it as fits: the problem, else the field, else the verdict.
  useLayoutEffect(() => {
    if (!run.answered) return;
    focusTarget(verdictRef.current);
    revealSpan(nextRef.current, [questionRef.current, answerRef.current, verdictRef.current], {
      anyWidth: true,
    });
  }, [run.answered, run.attempts]);

  // "Reyna aftur" takes the verdict away: focus returns to the problem's heading, not to
  // <body> and not to the field, so a phone does not open its keyboard unasked.
  const [retries, setRetries] = useKept('BlondurScreen.retries', 0);
  const shownRetries = useRef(retries);
  useLayoutEffect(() => {
    if (shownRetries.current === retries) return;
    shownRetries.current = retries;
    revealSpan(checkRef.current, [questionRef.current, answerRef.current]);
    focusTarget(startRef.current);
  }, [retries]);

  // The result is recorded when its screen opens.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (run.done) report.current(run.correctCount, run.total);
  }, [run.done, run.correctCount, run.total]);

  const check = () => {
    if (run.answered) return;
    const value = parseStudentNumber(typed);
    if (!Number.isFinite(value)) {
      setInvalid(`Skrifaðu svarið sem tölu í ${problem.unit}, t.d. 1,25.`);
      return;
    }
    setInvalid(null);
    const right = within(value, problem.answer);
    setSlip(right ? null : matchSlip(value, problem.slips));
    run.check(right);
  };
  const clear = () => {
    setTyped('');
    setSlip(null);
    setInvalid(null);
  };
  // The second try keeps what was typed, so a slip is mended rather than typed again.
  // The field gets focus back with that answer in it, so the second Enter of a double
  // press must not check it again: Enter is dropped for 400 ms after `Reyna aftur`.
  const afterRetry = useArmedSince(400);
  const retry = () => {
    afterRetry.mark();
    run.retry();
    setRetries((n) => n + 1);
  };
  const next = () => {
    clear();
    run.next();
  };
  const again = () => {
    clear();
    run.restart();
  };

  const page = 'min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100';

  // --- Result ---
  if (run.done) {
    return (
      <div ref={rootRef} className={`${page} flex items-center justify-center px-3 py-4`}>
        <div ref={boxRef} className="w-full">
          <ResultScreen
            title={TITLE}
            correct={run.correctCount}
            total={run.total}
            onMenu={onBack}
            onAgain={again}
          >
            Í blöndu þrýstir hver lofttegund fyrir sig. Í hvarfi fylgja mólin stuðlunum og rúmmálin
            líka ef þau eru mæld við sama hitastig og þrýsting.
          </ResultScreen>
        </div>
      </div>
    );
  }

  // --- Teaching page ---
  if (phase === 'skilja') {
    return (
      <div ref={rootRef} className={page}>
        <main ref={boxRef} className="mx-auto max-w-3xl px-3 py-4 sm:px-4 sm:py-6 phone:py-2">
          <SectionBar title={TITLE} onBack={onBack} />
          <div className="space-y-5 rounded-xl bg-white p-4 shadow-lg sm:p-6 md:p-8 phone:space-y-3 phone:p-3">
            <InfoBox heading="Lögmál Daltons" level={2}>
              <div className="space-y-2">
                <p>
                  Í gasblöndu þrýstir hver lofttegund eins og hún væri ein í ílátinu, ef þær
                  hvarfast ekki hver við aðra. Þrýstingur einnar lofttegundar í blöndu heitir{' '}
                  <strong>hlutþrýstingur</strong> hennar. Heildarþrýstingurinn í blöndu af A, B og C
                  er summa hlutþrýstinganna:
                </p>
                <p className="text-center font-mono">P(heild) = P(A) + P(B) + P(C)</p>
                <p>
                  <strong>Mólhlutfall</strong> lofttegundar, X, er mólfjöldi hennar deilt með
                  mólfjölda allrar blöndunnar. Það segir hve stór hluti heildarþrýstingsins er
                  hennar:
                </p>
                <p className="text-center font-mono">
                  <span className="whitespace-nowrap">X(A) = n(A) / n(heild)</span>
                  <span className="mx-2 font-sans">og</span>
                  <span className="whitespace-nowrap">P(A) = X(A) · P(heild)</span>
                </p>
              </div>
            </InfoBox>

            <Mix />

            <InfoBox heading="Gasi safnað yfir vatni" level={2}>
              <div className="grid items-center gap-3 sm:grid-cols-2">
                <OverWater />
                <div className="space-y-2">
                  <p>
                    Gasi sem hvarfast ekki við vatn er oft safnað í flösku á hvolfi í vatnsbaði.
                    Vatn gufar upp, svo í flöskunni er líka vatnsgufa. Þegar vatnið stendur jafnhátt
                    inni í flöskunni og utan hennar er heildarþrýstingurinn í henni jafn
                    loftþrýstingnum.
                  </p>
                  <p>Hlutþrýstingur gassins er það sem eftir er þegar vatnsgufan er dregin frá:</p>
                  <p className="text-center font-mono">P(gas) = P(heild) − P(H₂O)</p>
                </div>
              </div>
              <p className="mt-2">
                P(H₂O) er gufunarþrýstingur vatns. Hann fer aðeins eftir hitastiginu:{' '}
                <Unbroken text="{17,5 torr} við {20 °C}, {23,8 torr} við {25 °C} og {31,8 torr} við {30 °C}." />{' '}
                Torr er eining fyrir þrýsting: <Unbroken text="{1 atm = 760 torr}." />
              </p>
            </InfoBox>

            <InfoBox heading="Lofttegundir í efnahvörfum" level={2}>
              <ul className="list-disc space-y-1 pl-5">
                <li>
                  Við sama hitastig og þrýsting er jafn fjöldi sameinda í jöfnu rúmmáli (lögmál
                  Avogadros). Rúmmál lofttegunda í hvarfi fylgja því stuðlunum. Í hvarfinu{' '}
                  <EquationText equation="N₂(g) + 3H₂(g) → 2NH₃(g)" /> hvarfast{' '}
                  <Unbroken text="{1 L} af N₂ við {3 L} af H₂ og {2 L} af NH₃ myndast. (g) merkir lofttegund." />
                </li>
                <li>
                  Ef massi er gefinn, eða hitastig eða þrýstingur er ekki sá sami, fer leiðin um
                  mólin: úr grömmum í mól, hlutfall stuðlanna í jöfnunni og svo úr mólum í rúmmál
                  með PV = nRT.
                </li>
              </ul>
            </InfoBox>

            <InfoBox kind="remember" level={2}>
              Í PV = nRT er T í kelvinum og P í atm, svo einingarnar passi við{' '}
              <Unbroken text="{R = 0,08206 L·atm/(mól·K)}." />
            </InfoBox>

            <div className="flex">
              <ActionButton onClick={begin}>{begun ? 'Áfram' : 'Byrja'}</ActionButton>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // The answer is printed once it is right or the second try was wrong too.
  const answerShown = run.answered && (run.isRight || run.showAnswer);
  const reason = run.isRight
    ? ''
    : run.showAnswer
      ? `Rétt svar er ${shownAnswer(problem)} ${problem.unit}.`
      : slip
        ? ''
        : 'Farðu aftur yfir gefnu stærðirnar, einingarnar og hvað er spurt um.';

  const actions = (
    <PracticeActions
      run={run}
      onCheck={check}
      onRetry={retry}
      onNext={next}
      checkRef={checkRef}
      nextRef={nextRef}
    />
  );

  const solution = answerShown && (
    <VerdictDetail>
      <h3 className="mb-1 font-bold">Útreikningur</h3>
      <ol className="list-decimal space-y-1 pl-5">
        {problem.steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <p className="mt-2 text-xs">Heimild: {problem.source}.</p>
    </VerdictDetail>
  );

  // --- Practice ---
  return (
    <div ref={rootRef} className={page}>
      <main ref={boxRef} className="mx-auto max-w-3xl px-3 py-4 sm:px-4 sm:py-6 phone:py-2">
        <SectionBar
          title={TITLE}
          onBack={onBack}
          position={{ current: run.index + 1, total: run.total }}
        />
        <div ref={cardRef} className="space-y-3 rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3">
          <div ref={questionRef} className="space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <h2
                ref={startRef}
                id="gas-blondur-problem"
                data-item-start
                tabIndex={-1}
                className="text-lg font-bold text-warm-800"
              >
                {problem.name}
              </h2>
              <button
                type="button"
                onClick={() => setPhase('skilja')}
                className="text-sm text-indigo-700 underline pointer-coarse:-my-3 pointer-coarse:py-3"
              >
                Skýring og blanda
              </button>
            </div>
            <p className="text-sm text-warm-700">{problem.setting}</p>
            <ul className="space-y-0.5 font-mono text-sm text-warm-900" data-blondur-given>
              {problem.given.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <p className="font-semibold text-warm-900">{problem.question}</p>
          </div>

          <div ref={answerRef} className="flex items-center gap-2">
            <input
              {...DECIMAL_INPUT_PROPS}
              autoComplete="off"
              id="gas-blondur-answer"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (!isEnterPress(e)) return;
                e.preventDefault();
                afterRetry.guard(check)();
              }}
              enterKeyHint="done"
              disabled={run.answered}
              aria-label={`Svar í ${problem.unit}`}
              className="w-36 min-w-0 rounded-lg border-2 border-warm-300 px-3 py-2 text-center font-mono text-lg disabled:bg-warm-100"
            />
            <span className="font-mono text-warm-700">{problem.unit}</span>
          </div>

          {!run.answered ? (
            <>
              {invalid && (
                <p role="alert" className="text-sm font-semibold text-amber-800">
                  {invalid}
                </p>
              )}
              {actions}
            </>
          ) : (
            <div className="space-y-3">
              {/* The region focus moves to after Athuga. */}
              <div
                ref={verdictRef}
                id="gas-blondur-feedback"
                role="group"
                tabIndex={-1}
                aria-label="Niðurstaða"
                className="space-y-3 outline-none"
              >
                <FeedbackPanel
                  feedback={{
                    isCorrect: run.isRight,
                    // The panel prints `Rétt!` or `Rangt` itself; this is the reason under it.
                    explanation: reason,
                    // What went wrong, where the answer matches a known slip.
                    misconception: slip?.text,
                  }}
                  config={{ showExplanation: true }}
                />
                {/* Below a laptop's width the worked solution is read before Næsta; on a
                    laptop Næsta stays near the field, with the solution under it. */}
                {!wide && solution}
              </div>
              {actions}
              {wide && solution}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
