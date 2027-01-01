import { useEffect, useRef } from 'react';

import {
  ActionButton,
  FeedbackPanel,
  HintButton,
  InfoBox,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
  ScrollBox,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  formatDecimal,
  parseStudentNumber,
  useArmedSince,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
  isEnterPress,
} from '@shared/utils';

import {
  RATE_CONSTANT_UNITS,
  challenges,
  rateConstantMatches,
  rateConstantOf,
  rateConstantUnitOf,
  unitForOrder,
} from '../data/level2-questions';
import { formatSignificant } from '../utils/format';
import { keepFormulasWhole } from '../utils/keep-formulas-whole';

/** The section's name, on its menu card, its bar and its result. */
export const LEVEL2_TITLE = '2. Hraðalögmál';

interface Level2Props {
  /** Called once, when the result opens, with the run's count. A hint never changes it. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

const PAGE = 'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8';

/** "a", "a og b", "a, b og c". */
const listed = (parts: string[]) =>
  parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} og ${parts.at(-1)}`;

const sentence = (text: string) => (/[.!?]$/.test(text.trim()) ? text.trim() : `${text.trim()}.`);

/**
 * What each order does to the rate, for a concentration doubled and tripled: the items do both,
 * and the five sentences this replaces spoke of doubling alone.
 */
function OrderTable() {
  const cell = 'border border-warm-200 px-2 py-1 text-center';
  return (
    <table className="mt-3 w-full border-collapse bg-white text-sm text-warm-800">
      <caption className="pb-1 text-left text-sm text-warm-700">Hvað verður um hraðann?</caption>
      <thead>
        <tr className="bg-warm-100">
          <th scope="col" className={`${cell} text-left`}>
            Styrkurinn
          </th>
          {[0, 1, 2].map((order) => (
            <th key={order} scope="col" className={cell}>
              {order}. stig
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {[
          { times: 2, word: 'tvöfaldast' },
          { times: 3, word: 'þrefaldast' },
        ].map(({ times, word }) => (
          <tr key={word}>
            <th scope="row" className={`${cell} text-left font-semibold`}>
              {word}
            </th>
            {[0, 1, 2].map((order) => (
              <td key={order} className={cell}>
                {order === 0 ? 'óbreyttur' : `× ${times ** order}`}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function Level2({ onComplete, onBack }: Level2Props) {
  const [showIntro, setShowIntro] = useKept('Level2.showIntro', true);
  // One item at a time, one second try, then the answer (docs/game-ux-standard.md).
  const run = usePracticeRun(challenges.length);
  const { index, answered, done, correctCount, total } = run;
  const [orderA, setOrderA] = useKept<number | null>('Level2.orderA', null);
  const [orderB, setOrderB] = useKept<number | null>('Level2.orderB', null);
  const [kAnswer, setKAnswer] = useKept('Level2.kAnswer', '');
  const [unit, setUnit] = useKept<string | null>('Level2.unit', null);
  const [showHint, setShowHint] = useKept('Level2.showHint', false);
  const [retrying, setRetrying] = useKept('Level2.retrying', false);
  const [round, setRound] = useKept('Level2.round', 0);

  const challenge = challenges[index];

  const hasSecondReactant = challenge.data.some((d) => d.concentrationB > 0);
  const nameA = challenge.substances[0];
  const nameB = challenge.substances[1] ?? 'B';
  const answerComplete =
    orderA !== null &&
    (!hasSecondReactant || orderB !== null) &&
    unit !== null &&
    (!challenge.asksForRateConstant || kAnswer.trim() !== '');
  const aCorrect = orderA === challenge.correctOrderA;
  const bCorrect =
    orderB === challenge.correctOrderB || (challenge.correctOrderB === 0 && orderB === null);
  const kCorrect =
    !challenge.asksForRateConstant || rateConstantMatches(challenge, parseStudentNumber(kAnswer));
  const rightUnit = rateConstantUnitOf(challenge);
  const unitCorrect = unit === rightUnit;
  // The unit that goes with the orders the student picked, right or wrong.
  const unitFits = unit === unitForOrder((orderA ?? 0) + (orderB ?? 0));
  // The right values are printed after a right answer or a second wrong one, never after the
  // first wrong try: that verdict says which part to look at again.
  const final = answered && (run.isRight || run.showAnswer);

  // A screen swap (teaching page, practice, result, a new run) starts at the top with the
  // section's name focused; each new puzzle brings the card's top back and focuses its title.
  useScreenTop(showIntro ? 'intro' : done ? 'done' : `play-${round}`, { anyWidth: true });
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true });
  const ordersRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // After Athuga: the student's orders through Næsta if they fit, else the verdict at the top,
  // and focus on the verdict, not on Næsta, so a second Enter lands on nothing (design P3).
  // At any width, so a laptop shows the verdict and the action row together.
  useRevealAfterCommit(
    answered,
    () => ({
      bottom: nextRef.current,
      tops: [ordersRef.current, resultRef.current],
      focus: resultRef.current,
    }),
    { anyWidth: true }
  );
  // Opening the hint replaces its button with the hint: bring the hint through Athuga into view
  // on a phone, and move focus to the hint, not <body> (design §3, hints).
  const hintRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  useRevealAfterCommit(showHint, () => ({
    bottom: checkRef.current,
    tops: [hintRef.current],
    focus: hintRef.current,
  }));
  // "Reyna aftur" takes the verdict away: focus returns to the orders, not to <body>.
  useRevealAfterCommit(
    retrying && !answered,
    () => ({
      bottom: checkRef.current,
      tops: [ordersRef.current],
      focus: ordersRef.current,
    }),
    { anyWidth: true }
  );

  // The result is recorded when its screen opens: there is no button to "finish" a level.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  const clearItem = () => {
    setOrderA(null);
    setOrderB(null);
    setKAnswer('');
    setUnit(null);
    setShowHint(false);
    setRetrying(false);
  };
  // The row under the verdict is a second <PracticeActions>, so its guard against a double
  // press does not reach the Athuga that comes back above it, nor Enter in the field. The
  // answer stays for the second try, so the screen drops a check within 400 ms of
  // "Reyna aftur" itself: it would spend the second try on the answer just marked wrong.
  const afterRetry = useArmedSince();
  const handleCheck = afterRetry.guard(() => {
    if (answerComplete) run.check(aCorrect && bCorrect && kCorrect && unitCorrect);
  });
  // The answer stays as the student left it: a second try starts from the attempt.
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

  /** The reason under the verdict. The first wrong one names the part to look at again. */
  const reason = (): string => {
    if (final) return challenge.explanation;
    const parts = [
      aCorrect ? null : `stigið með tilliti til ${nameA}`,
      !hasSecondReactant || bCorrect ? null : `stigið með tilliti til ${nameB}`,
      kCorrect ? null : 'hraðafastann k',
      unitCorrect || unitFits ? null : 'eininguna á k',
    ].filter((part): part is string => part !== null);
    if (aCorrect && bCorrect && kCorrect)
      return 'Stigin eru rétt en ekki einingin á k. Deildu í M/s með M, einu sinni fyrir hvert stig.';
    // A unit that fits the student's own orders is wrong only because they are.
    const follows = !unitCorrect && unitFits ? ' Einingin á k breytist með stigunum.' : '';
    return `Skoðaðu aftur ${listed(parts)}. ${sentence(challenge.hint)}${follows}`;
  };

  // --- Teaching page ---
  if (showIntro) {
    return (
      <div className={PAGE}>
        <div className="max-w-lg mx-auto">
          <SectionBar title={LEVEL2_TITLE} onBack={onBack} />
          <div className="bg-white rounded-2xl shadow-lg p-6 phone:p-4 space-y-4 mb-4 phone:mb-3 animate-slide-in">
            <h2 className="text-xl font-bold text-warm-800">
              Hvernig finnum við stig efnahvarfsins?
            </h2>

            <p className="text-warm-700">
              Í hraðalögmálinu,{' '}
              <span className="whitespace-nowrap font-mono">hraði = k[A]ᵐ[B]ⁿ</span>, segja
              veldisvísarnir m og n hve mikil áhrif styrkur hvors efnis hefur á hraðann. Þeir heita
              stig efnahvarfsins og þau þarf að mæla.
            </p>
            <p className="text-warm-700">
              Hvarfið er látið ganga nokkrum sinnum með mismunandi styrk. Í hvert sinn er{' '}
              <strong>upphafshraðinn</strong> mældur, það er hraðinn meðan styrkurinn er enn sá sem
              stendur í töflunni.
            </p>

            <InfoBox heading="Aðferðin" level={3}>
              <ol className="list-decimal space-y-1 pl-5">
                <li>Finndu tvær tilraunir þar sem styrkur aðeins annars efnisins breytist.</li>
                <li>Athugaðu hve margfaldur styrkurinn verður og hve margfaldur hraðinn verður.</li>
                <li>Lestu stigið úr töflunni.</li>
              </ol>
              <OrderTable />
            </InfoBox>

            <InfoBox heading="Dæmi" level={3}>
              <p>
                Í tilraun 1 er [A] = 0,1 M og hraðinn 2,0 M/s. Í tilraun 2 er [A] = 0,2 M og hraðinn
                8,0 M/s.
              </p>
              <p className="mt-1">
                Styrkurinn tvöfaldast og hraðinn fjórfaldast. 2² = 4, svo hvarfið er 2. stigs með
                tilliti til A.
              </p>
            </InfoBox>

            <InfoBox heading="Einingin á k" level={3}>
              <p>
                Einingin á k fer eftir heildarstiginu, það er summu stiganna. Í dæminu er hvarfið 2.
                stigs, svo k = hraði/[A]². Einingin er þá:
              </p>
              <p className="mt-1 whitespace-nowrap text-center font-mono">
                (M/s)/M² = 1/(M·s) = M⁻¹s⁻¹
              </p>
            </InfoBox>
          </div>
          <div className="flex">
            <ActionButton onClick={() => setShowIntro(false)}>Byrja</ActionButton>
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
            title={LEVEL2_TITLE}
            correct={correctCount}
            total={total}
            onMenu={onBack}
            onAgain={handleAgain}
          />
        </div>
      </div>
    );
  }

  /** One row of order buttons. The mark says right or wrong; the value waits for `final`. */
  const orderRow = (
    name: string,
    value: number | null,
    setValue: (order: number) => void,
    isRight: boolean,
    correctOrder: number
  ) => (
    <div
      data-order-row={name}
      className="flex flex-wrap items-center gap-x-3 gap-y-2 sm:flex-nowrap sm:gap-4 phone:flex-wrap"
    >
      <span className="font-mono font-bold whitespace-nowrap min-w-24 sm:w-32">
        Stig í [{name}]:
      </span>
      <div className="flex gap-2" role="group" aria-label={`Stig í [${name}]`}>
        {[0, 1, 2].map((order) => (
          <button
            key={order}
            type="button"
            onClick={() => !answered && setValue(order)}
            aria-pressed={value === order}
            disabled={answered}
            className={`w-12 h-12 rounded-full border-2 font-bold transition-all ${
              value === order
                ? 'border-kvenno-orange-600 bg-kvenno-orange-600 text-white'
                : 'border-warm-300 hover:border-orange-400 hover:bg-orange-50'
            } ${answered ? 'cursor-not-allowed' : ''}`}
          >
            {order}
          </button>
        ))}
      </div>
      {answered && (
        <span
          className={`whitespace-nowrap font-bold ${isRight ? 'text-green-700' : 'text-red-600'}`}
        >
          {isRight ? '✓' : final ? `✗ (rétt: ${correctOrder})` : '✗'}
        </span>
      )}
    </div>
  );

  return (
    <div className={PAGE}>
      <div className="max-w-3xl lg:max-w-5xl mx-auto">
        <SectionBar title={LEVEL2_TITLE} onBack={onBack} position={{ current: index + 1, total }} />

        {/* Main content */}
        {/* A laptop, and a phone on its side: the equation and data | the orders, the check and
            the verdict, so the table stays beside the answer it is read for. The two wrappers
            are display: contents everywhere else. */}
        <div
          ref={cardRef}
          className="bg-white rounded-2xl shadow-2xl p-4 sm:p-6 md:p-8 lg:p-6 phone:p-3 phone-land:grid phone-land:grid-cols-2 phone-land:gap-4 phone-land:items-start lg:grid lg:grid-cols-2 lg:gap-6 lg:items-start"
        >
          <div className="contents phone-land:block lg:block">
            <h2
              data-item-start
              className="text-2xl font-bold text-warm-800 mb-2 phone:text-xl phone:mb-1"
            >
              {challenge.title}
            </h2>
            <p className="text-warm-600 mb-4 phone:text-sm phone:mb-2">{challenge.description}</p>

            {/* Chemical equation */}
            <div className="bg-blue-50 p-4 rounded-xl mb-6 lg:mb-4 phone:px-3 phone:py-2 phone:mb-3">
              <div className="text-center font-mono text-xl phone:text-lg">
                {challenge.equation}
              </div>
            </div>

            {/* Experimental data table */}
            <ScrollBox label="Mælingar" className="mb-6 lg:mb-0 phone:mb-3">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-warm-100 text-xs sm:text-sm">
                    <th className="px-1.5 py-2 sm:p-3 phone:py-1 text-left">Tilraun</th>
                    <th className="px-1.5 py-2 sm:p-3 phone:py-1 text-center whitespace-nowrap">
                      [{nameA}] (M)
                    </th>
                    {hasSecondReactant && (
                      <th className="px-1.5 py-2 sm:p-3 phone:py-1 text-center whitespace-nowrap">
                        [{nameB}] (M)
                      </th>
                    )}
                    <th className="px-1.5 py-2 sm:p-3 phone:py-1 text-center">
                      Upphafshraði (M/s)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {challenge.data.map((row, idx) => (
                    <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-warm-50'}>
                      <td className="px-1.5 py-2 sm:p-3 phone:py-1 font-bold">{row.experiment}</td>
                      <td className="px-1.5 py-2 sm:p-3 phone:py-1 text-center font-mono">
                        {formatDecimal(row.concentrationA, 2)}
                      </td>
                      {hasSecondReactant && (
                        <td className="px-1.5 py-2 sm:p-3 phone:py-1 text-center font-mono">
                          {formatDecimal(row.concentrationB, 2)}
                        </td>
                      )}
                      <td className="px-1.5 py-2 sm:p-3 phone:py-1 text-center font-mono">
                        {formatDecimal(row.initialRate, 4)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollBox>
          </div>

          <div className="contents phone-land:block lg:block">
            {/* Order selection */}
            <div
              ref={ordersRef}
              tabIndex={-1}
              role="group"
              aria-labelledby="kinetics-l2-orders"
              className="bg-warm-50 p-3 sm:p-4 rounded-xl mb-6 lg:mb-4 phone:mb-3 outline-none"
            >
              <h3 id="kinetics-l2-orders" className="font-bold text-warm-700 mb-4 phone:sr-only">
                Veldu stigin og einingu k:
              </h3>

              <div className="space-y-4 phone:space-y-2">
                {orderRow(nameA, orderA, setOrderA, aCorrect, challenge.correctOrderA)}
                {hasSecondReactant &&
                  orderRow(nameB, orderB, setOrderB, bCorrect, challenge.correctOrderB)}
              </div>

              {/* Rate law preview */}
              {(orderA !== null || orderB !== null) && (
                <div className="mt-4 p-3 bg-white rounded-lg border border-warm-200 phone:mt-2 phone:py-1.5">
                  <div className="font-mono text-center text-lg">
                    hraði = k[{nameA}]<sup>{orderA ?? '?'}</sup>
                    {hasSecondReactant && (
                      <>
                        [{nameB}]<sup>{orderB ?? '?'}</sup>
                      </>
                    )}
                  </div>
                </div>
              )}

              {challenge.asksForRateConstant && (
                <div className="mt-4 phone:mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <label htmlFor="kinetics-l2-k" className="font-mono font-bold whitespace-nowrap">
                    k =
                  </label>
                  <input
                    id="kinetics-l2-k"
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    value={kAnswer}
                    disabled={answered}
                    onChange={(e) => setKAnswer(e.target.value)}
                    onKeyDown={(e) => {
                      if (isEnterPress(e) && answerComplete && !answered) {
                        e.preventDefault();
                        handleCheck();
                      }
                    }}
                    className="w-28 px-3 py-2 border-2 border-warm-300 rounded-lg font-mono focus:border-kvenno-orange focus:outline-none"
                  />
                  <span className="font-mono text-sm">{unit}</span>
                  {answered && (
                    <span className={`font-bold ${kCorrect ? 'text-green-700' : 'text-red-600'}`}>
                      {kCorrect
                        ? '✓'
                        : final
                          ? `✗ (rétt: ${formatSignificant(rateConstantOf(challenge))})`
                          : '✗'}
                    </span>
                  )}
                </div>
              )}

              {/* The unit follows from the orders, so it is asked with them (2026-12-30). */}
              <div className="mt-4 phone:mt-2" data-unit-row>
                <span className="font-mono font-bold">Eining k:</span>
                {answered && (
                  <span
                    className={`ml-2 whitespace-nowrap font-bold ${unitCorrect ? 'text-green-700' : 'text-red-600'}`}
                  >
                    {unitCorrect ? '✓' : final ? `✗ (rétt: ${rightUnit})` : '✗'}
                  </span>
                )}
                <div
                  className="mt-1 grid grid-cols-4 gap-1.5"
                  role="group"
                  aria-label="Eining hraðafastans k"
                >
                  {RATE_CONSTANT_UNITS.map((each) => (
                    <button
                      key={each}
                      type="button"
                      onClick={() => !answered && setUnit(each)}
                      aria-pressed={unit === each}
                      disabled={answered}
                      className={`min-h-11 whitespace-nowrap rounded-lg border-2 px-1 font-mono text-sm font-bold transition-all ${
                        unit === each
                          ? 'border-kvenno-orange-600 bg-kvenno-orange-600 text-white'
                          : 'border-warm-300 bg-white hover:border-orange-400 hover:bg-orange-50'
                      } ${answered ? 'cursor-not-allowed' : ''}`}
                    >
                      {each}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {showHint && !answered && (
              <div
                ref={hintRef}
                className="bg-yellow-50 border border-yellow-200 p-4 rounded-xl mb-4 phone:p-3 phone:mb-3"
              >
                <span className="font-bold text-yellow-800">Vísbending: </span>
                <span className="text-yellow-900">{keepFormulasWhole(challenge.hint)}</span>
              </div>
            )}

            {/* Athuga and Næsta are separate elements, never one button relabelled: the row
                after a check mounts with the verdict, and ignores a press for 400 ms. */}
            {!answered && (
              <PracticeActions
                run={run}
                onCheck={handleCheck}
                onRetry={handleRetry}
                onNext={handleNext}
                canCheck={answerComplete}
                checkRef={checkRef}
                secondary={!showHint ? <HintButton onClick={() => setShowHint(true)} /> : undefined}
              />
            )}

            {/* The verdict: the region focus moves to after Athuga (P3). The panel prints
                `Rétt!` or `Rangt` itself. */}
            {answered && (
              <div
                ref={resultRef}
                tabIndex={-1}
                role="group"
                aria-label="Niðurstaða"
                className="mb-4 phone:mb-3"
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
                {final && (
                  <div className="mt-3 rounded-lg border border-warm-200 bg-warm-50 p-3 font-mono text-sm text-warm-800 phone:mt-2 phone:p-2">
                    <strong>Hraðalögmál:</strong> hraði = k[{nameA}]
                    <sup>{challenge.correctOrderA}</sup>
                    {hasSecondReactant && (
                      <>
                        [{nameB}]<sup>{challenge.correctOrderB}</sup>
                      </>
                    )}
                    <br />
                    <strong>Hraðafasti:</strong> k = {formatSignificant(rateConstantOf(challenge))}{' '}
                    {rightUnit}
                  </div>
                )}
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
        </div>

        {/* Method reminder */}
        <div className="mt-6 bg-white rounded-xl p-4 shadow-sm">
          <h3 className="font-bold text-warm-700 mb-2">Aðferð til að finna stig efnahvarfsins:</h3>
          <p className="text-sm text-warm-600">
            Finndu tvær tilraunir þar sem aðeins einn styrkur breytist. Berðu saman hve margfaldur
            styrkurinn verður og hve margfaldur hraðinn verður.
          </p>
          <OrderTable />
        </div>
      </div>
    </div>
  );
}
