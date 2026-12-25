/**
 * Gasblöndur og efnahvörf: Dalton's law, mole fractions, gas collected over water and volumes
 * in reactions, the book's ch. 9 module m68752. A teaching page with an ungraded Kanna comes
 * first and ends in `Byrja`; then eight problems on the shared practice loop
 * (docs/game-ux-standard.md): a wrong first try says what went wrong and offers `Reyna
 * aftur`, a second wrong try prints the answer with its worked solution, and the section
 * ends in the shared result screen, `N af M rétt`, with no running score.
 */

import { useEffect, useLayoutEffect, useRef, useState } from 'react';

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

interface Props {
  rootRef?: (el: HTMLDivElement | null) => void;
  onBack: () => void;
  /** Called once per round of the eight problems, as its result opens. */
  onComplete: (correct: number, total: number) => void;
}

const TITLE = 'Gasblöndur og efnahvörf';

/** The Kanna bar's full scale, atm: 1,2 mól in 10,0 L at 25 °C is 2,93 atm. */
const BAR_MAX_ATM = 3;

/** The slip a wrong answer matches, if any. */
export function matchSlip(value: number, slips: readonly BlondurSlip[]): BlondurSlip | null {
  return slips.find((s) => within(value, s.value)) ?? null;
}

function Kanna() {
  const [moles, setMoles] = useState<number[]>(() => KANNA.gases.map((g) => g.start));
  const T = kelvin(KANNA.celsius);
  const fractions = moleFractions(moles);
  const partial = moles.map((n) => pressureOf(n, KANNA.volume, T));
  const total = partial.reduce((a, b) => a + b, 0);
  return (
    <section
      aria-labelledby="blondur-kanna"
      className="space-y-3 rounded-xl border border-indigo-200 bg-gradient-to-br from-blue-50 to-purple-50 p-4 phone:p-3"
    >
      <h2 id="blondur-kanna" className="text-lg font-bold text-indigo-800">
        Kannaðu: þrjár lofttegundir í {formatDecimal(KANNA.volume, 1)} L við {KANNA.celsius} °C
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
        <caption className="sr-only">Mólbrot og hlutþrýstingur hverrar lofttegundar</caption>
        <thead>
          <tr className="text-indigo-800">
            <th scope="col" className="py-1 pr-2">
              Lofttegund
            </th>
            <th scope="col" className="py-1 pr-2">
              Mólbrot X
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
          <tr className="border-t border-indigo-200 font-semibold">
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
        Bættu argoni við og sjáðu: hlutþrýstingur niturs og súrefnis breytist ekki, en mólbrot
        þeirra minnkar, því heildin vex. Hver lofttegund þrýstir eins og hún væri ein í flöskunni.
      </p>
    </section>
  );
}

export function BlondurScreen({ rootRef, onBack, onComplete }: Props) {
  const [phase, setPhase] = useState<'skilja' | 'aefa'>('skilja');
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

  const [typed, setTyped] = useState('');
  const [slip, setSlip] = useState<BlondurSlip | null>(null);
  const [invalid, setInvalid] = useState<string | null>(null);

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
  const [retries, setRetries] = useState(0);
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
            Í blöndu þrýstir hver lofttegund fyrir sig. Í hvarfi fylgja mólin stuðlunum, og rúmmálin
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
            <section
              aria-labelledby="blondur-dalton"
              className="space-y-2 rounded-xl bg-blue-50 p-4 phone:p-3"
            >
              <h2 id="blondur-dalton" className="text-lg font-bold text-blue-800">
                Lögmál Daltons
              </h2>
              <p className="text-sm text-blue-900">
                Í gasblöndu þrýstir hver lofttegund eins og hún væri ein í ílátinu, ef þær hvarfast
                ekki hver við aðra. Þrýstingur einnar lofttegundar í blöndu heitir{' '}
                <strong>hlutþrýstingur</strong> hennar, og heildarþrýstingurinn er summa þeirra:
              </p>
              <p className="text-center font-mono text-blue-900">
                P(heild) = P<sub>A</sub> + P<sub>B</sub> + P<sub>C</sub> + …
              </p>
              <p className="text-sm text-blue-900">
                Hlutur hverrar lofttegundar ræðst af <strong>mólbroti</strong> hennar, mólum hennar
                deilt með mólum allrar blöndunnar:
              </p>
              <p className="text-center font-mono text-blue-900">
                X<sub>A</sub> = n<sub>A</sub> / n(heild) <span className="mx-2">og</span> P
                <sub>A</sub> = X<sub>A</sub> · P(heild)
              </p>
            </section>

            <section
              aria-labelledby="blondur-vatn"
              className="space-y-2 rounded-xl bg-cyan-50 p-4 phone:p-3"
            >
              <h2 id="blondur-vatn" className="text-lg font-bold text-cyan-800">
                Gasi safnað yfir vatni
              </h2>
              <p className="text-sm text-cyan-900">
                Gasi sem hvarfast ekki við vatn er oft safnað í flösku á hvolfi í vatnsbaði. Vatn
                gufar upp, svo flaskan geymir líka vatnsgufu, og þegar vatnsborðið er jafnað er
                heildarþrýstingurinn loftþrýstingurinn. Gasið eitt hefur því þrýstinginn
              </p>
              <p className="text-center font-mono text-cyan-900">P(gas) = P(heild) − P(H₂O)</p>
              <p className="text-sm text-cyan-900">
                P(H₂O) er gufunarþrýstingur vatns, sem fer aðeins eftir hitastiginu: 17,5 torr við
                20 °C, 23,8 torr við 25 °C og 31,8 torr við 30 °C.
              </p>
            </section>

            <section
              aria-labelledby="blondur-hlutfoll"
              className="space-y-2 rounded-xl bg-amber-50 p-4 phone:p-3"
            >
              <h2 id="blondur-hlutfoll" className="text-lg font-bold text-amber-800">
                Lofttegundir í efnahvörfum
              </h2>
              <ul className="list-disc space-y-1 pl-5 text-sm text-amber-900">
                <li>
                  Við sama hitastig og þrýsting er jafn fjöldi sameinda í jöfnu rúmmáli (Avogadro).
                  Rúmmál lofttegunda í hvarfi fylgja því stuðlunum: í N₂ + 3 H₂ → 2 NH₃ hvarfast 1 L
                  af nitri við 3 L af vetni og 2 L af ammoníaki myndast.
                </li>
                <li>
                  Annars fer leiðin um mólin: frá grömmum í mól, mólhlutfallið úr jöfnunni, og frá
                  mólum í rúmmál með PV = nRT.
                </li>
                <li>T í kelvinum og P í atm, svo einingarnar passi við R = 0,08206.</li>
              </ul>
            </section>

            <Kanna />

            <div className="flex">
              <ActionButton onClick={() => setPhase('aefa')}>Byrja</ActionButton>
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
    <div className="space-y-2 rounded-lg border border-warm-200 bg-warm-50 p-3 text-warm-800">
      <h3 className="text-sm font-bold">Lausn:</h3>
      <ol className="list-decimal space-y-1 pl-5 text-sm">
        {problem.steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <p className="text-xs text-warm-600">Heimild: {problem.source}.</p>
    </div>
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
