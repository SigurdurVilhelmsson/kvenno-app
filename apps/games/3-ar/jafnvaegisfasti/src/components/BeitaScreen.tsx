import { useRef } from 'react';

import {
  ActionButton,
  EquationText,
  PracticeActions,
  ResultScreen,
  SectionBar,
  Unbroken,
  useRunRecord,
  NEW_NUMBERS_NOTE,
  useVersions,
  versionAt,
} from '@shared/components';
import { APPROXIMATION_THRESHOLD, activeReactants, equationOf } from '@shared/engine/equilibrium';
import { useKept } from '@shared/hooks';
import {
  formatDecimal,
  formatScientific,
  gradeScientific,
  isPhone,
  useArmedAfter,
  useArmedSince,
  useCommitReveal,
  useItemStart,
  useScreenTop,
  type GradeOutcome,
  type InvalidReason,
} from '@shared/utils';

import { BEITA_PROBLEMS, BEITA_ROUNDS } from '../data/problems';
import {
  atEquilibrium,
  equationInX,
  given,
  written,
  writtenEntry,
  writtenK,
} from '../engine/written';
import { Detail, EntryAlert, OptionList, useColumns, useRetryFocus, Verdict } from './practice';
import { ScientificInput } from './ScientificInput';

/**
 * Part 3 — the ICE table, filled in one column at a time.
 *
 * **The table is built before the answer is asked for, and nothing is shown
 * before it is earned.** The shape is `1-ar/reynsluformulur`'s part 2: the
 * step table the old game printed as a scaffold, inverted into a live one the
 * student fills. Printing a worked ICE table above an input is the answer leak
 * that phase was written to remove.
 *
 * **One item, three steps, each checked with Athuga** (`docs/game-ux-standard.md`):
 * the direction, then x, then the five per cent rule.
 *
 * - The direction and the rule are questions with two answers, so neither has
 *   a second try: a second try at one of two is no try. The verdict says which
 *   it was and why, and the next step opens under it.
 * - x has one second try. Where the rule follows, x must stand before it opens,
 *   so a wrong x has "Reyna aftur" and no way on, and a second wrong one prints
 *   x. Where no rule follows, x is the item's last step and takes the practice
 *   loop's row.
 * - The item counts when every step was right: the direction, x before it was
 *   printed, and the rule where it is asked.
 *
 * Only the step just checked shows a verdict panel. An earlier step's outcome
 * stays on screen as a plain line, so a screen never carries a green panel and
 * a red one at once.
 *
 * The five per cent check is graded as a judgement, not as arithmetic. Half
 * the shipped problems fail it, which is the point: a student who has only met
 * problems where the shortcut works has learnt that the shortcut always works.
 *
 * **The concentration and the pressure problems run through this one screen,
 * and that is deliberate.** Nothing about the method changes when the units
 * do; a separate screen for ICE in atm would teach it as a second technique.
 * So the screen reads its unit and its constant's symbol off the problem and
 * says `M` or `atm` accordingly — and where the problem has a manometer, adds
 * the one thing pressures really do bring with them: a total that moves with
 * the extent, or, where Δn = 0, conspicuously does not.
 *
 * **On a phone** (the vertical-scroll pass, design §4 and P10) each step opens
 * with what it needs on screen: the verdict on the direction and the table
 * with the field for x; x with the five per cent question; the last verdict
 * with Næsta. Focus follows every step, so it never falls to `<body>` when the
 * pressed button goes. In landscape, and on a laptop, the problem and its
 * table sit beside the step, and the verdict on the direction opens the
 * step's column; in one column it stands over the table (`useColumns`). A
 * narrower desktop window keeps the scrolling the game's own helper did
 * (`utils/desktopReveal.ts`).
 */

interface Props {
  /** Called as the result screen opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

type WrongOutcome = Exclude<GradeOutcome, 'rett' | 'ogilt'>;
type Way = 'afram' | 'afturabak';
type Rule = 'ja' | 'nei';
type Step = 'way' | 'extent' | 'rule' | 'done';

const WAY_QUESTION = 'Í hvora áttina gengur hvarfið?';
const WAYS: { id: Way; label: string }[] = [
  { id: 'afram', label: 'Áfram (til hægri)' },
  { id: 'afturabak', label: 'Afturábak (til vinstri)' },
];

const RULE_QUESTION = 'Mátti sleppa x í nefnaranum?';
const RULES: { id: Rule; label: string }[] = [
  { id: 'ja', label: 'Já, nálgunin dugar' },
  { id: 'nei', label: 'Nei, það verður að leysa jöfnuna nákvæmlega' },
];

const EXTENT_WRONG: Record<WrongOutcome, string> = {
  veldisvisir:
    'Tölustafirnir stemma en veldisvísirinn ekki. Athugaðu formerkið á honum og hvar komman stendur.',
  tolustafir:
    'Veldisvísirinn stemmir en talan ekki. Farðu aftur yfir stæðuna: fóru allir stuðlar í veldisvísi?',
  baedi:
    'Hvorki talan né veldisvísirinn stemmir enn. Farðu aftur yfir stæðuna: er síðasti dálkur töflunnar rétt settur inn?',
};

const EXTENT_EMPTY = 'Fylltu í báða reitina: tölu og veldisvísi, t.d. 2,6 og −2.';

/**
 * The problem and its table beside the step being worked: on a phone held
 * sideways, and on a laptop, where the table, the verdict and Næsta are then
 * on screen together. One column anywhere else.
 */
const BESIDE =
  'phone-land:grid phone-land:grid-cols-2 phone-land:items-start phone-land:gap-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-8';

/** An amount at equilibrium: four decimals, so a column adds up, and a power of ten below them. */
const decimals = (value: number) =>
  Math.abs(value) < 1e-3 ? formatScientific(value, 3) : formatDecimal(value, 4);

export function BeitaScreen({ onComplete, onBack }: Props) {
  // The count once the last problem is done; the result screen shows it.
  const [result, setResult] = useKept<number | null>('BeitaScreen.result', null);
  // "Æfa aftur" starts from the first problem.
  const [round, setRound] = useKept('BeitaScreen.round', 0);
  // The result opens at its top, and so does a new round.
  useScreenTop(result !== null ? 'done' : `play-${round}`, { anyWidth: true });

  if (result !== null) {
    return (
      <ResultScreen
        title="3. Reikna með ICE-töflu"
        correct={result}
        total={BEITA_PROBLEMS.length}
        onMenu={onBack}
        onAgain={() => {
          setResult(null);
          setRound((n) => n + 1);
        }}
      >
        <p className="mt-4 text-sm text-warm-700">{NEW_NUMBERS_NOTE}</p>
      </ResultScreen>
    );
  }

  return (
    <Problems
      key={round}
      onBack={onBack}
      onDone={(correct) => {
        onComplete(correct, BEITA_PROBLEMS.length);
        setResult(correct);
      }}
    />
  );
}

function Problems({ onBack, onDone }: { onBack: () => void; onDone: (correct: number) => void }) {
  const notes = useRunRecord(BEITA_PROBLEMS.length);
  const [index, setIndex] = useKept('Problems.index', notes.start);
  // The direction chosen, graded against Q (mobile-pass decision 96 (a)).
  const [way, setWay] = useKept<Way | null>('Problems.way', null);
  const [wayChecked, setWayChecked] = useKept('Problems.wayChecked', false);
  const [mantissa, setMantissa] = useKept('Problems.mantissa', '');
  const [exponent, setExponent] = useKept('Problems.exponent', '');
  // The verdict on x that is on screen, and how often x was tried.
  const [extent, setExtent] = useKept<GradeOutcome | null>('Problems.extent', null);
  const [extentTries, setExtentTries] = useKept('Problems.extentTries', 0);
  // An empty or unreadable check is not a try.
  const [invalid, setInvalid] = useKept<InvalidReason | null>('Problems.invalid', null);
  const [rule, setRule] = useKept<Rule | null>('Problems.rule', null);
  const [ruleChecked, setRuleChecked] = useKept('Problems.ruleChecked', false);
  // Counts every check, so a repeat check that fails the same way still brings
  // its message into view.
  const [commits, setCommits] = useKept('Problems.commits', 0);
  const [retries, setRetries] = useKept('Problems.retries', 0);
  const problemRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const wayRef = useRef<HTMLDivElement>(null);
  const inputRowRef = useRef<HTMLDivElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const extentRef = useRef<HTMLDivElement>(null);
  const retryRef = useRef<HTMLDivElement>(null);
  const ruleCheckRef = useRef<HTMLButtonElement>(null);
  const ruleRef = useRef<HTMLDivElement>(null);
  const liveRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // One column, or the problem and its table beside the step.
  const { land, beside } = useColumns();

  const { round } = useVersions(
    'beita',
    Object.keys(notes.record.items).length > 0,
    notes.repeating
  );
  const problem = versionAt(BEITA_ROUNDS, round)[index];
  const { result, unit, constantSymbol, totals } = problem;
  const k = problem.reaction.constant!.value;
  const last = notes.following(index) === null;
  /** How the problem went, once its last step is in; a wrong step before that says `missed`. */
  const note = (right: boolean) =>
    notes.note(index, { right, tried: notes.record.items[index] !== undefined });
  // A problem that runs backwards (Q > K) is written as the book writes one: x is
  // how far it runs, a positive number, and the signs in the change column turn
  // round. The engine's extent is signed, so x is its size (decision 96 (b)).
  const backwards = result.direction === 'afturabak';
  const x = Math.abs(result.extent);
  const sign = (side: 'hvarfefni' | 'myndefni') =>
    (side === 'myndefni') !== backwards ? '+' : '−';

  // Nothing on the left of K (NH₄Cl(s) ⇌ NH₃ + HCl): there is no denominator to drop x from, so
  // the five per cent question has no answer and is skipped, with the reason given instead
  // (mobile-pass decision 97 (a), ruled 2026-10-23).
  const noDenominator = activeReactants(problem.reaction).length === 0;
  // A problem that runs backwards starts with every species present, which is not the case
  // the shortcut is taught for (products at zero, so x leaves only the denominator), and the
  // engine gives no approximate x for it. Until 2026-11-14 the question was asked anyway and
  // the verdict measured the change against the reactants, which a backward run forms:
  // "Stærsta breytingin er 1846,06 % af upphafsstyrknum". It is skipped, with the reason.
  const skipRule = noDenominator || backwards;

  /** Dative singular definite, for "less than 5 % of the starting ___". */
  const startingAmount = unit === 'M' ? 'upphafsstyrknum' : 'upphafsþrýstingnum';

  const wayRight = way === result.direction;
  const extentRight = extent === 'rett';
  const extentPrinted = extent !== null && !extentRight && extentTries >= 2;
  const extentDone = extentRight || extentPrinted;
  const ruleRight = (rule === 'ja') === result.approximationSafe;
  const step: Step = !wayChecked
    ? 'way'
    : !extentDone
      ? 'extent'
      : !skipRule && !ruleChecked
        ? 'rule'
        : 'done';

  // Næsta: the new problem from its start, focused.
  const itemRef = useItemStart<HTMLDivElement>(index);
  // What stands above a step, most context first. Beside the step, the problem
  // and its table are not above it, and a span measured from them would cut the
  // top of the step's own column off.
  const above = (): (Element | null)[] => (beside ? [] : [problemRef.current, tableRef.current]);
  useCommitReveal(commits, () => {
    const field = inputRowRef.current?.querySelector('input') ?? null;
    if (step === 'extent' && extent === null && invalid) {
      // Nothing to grade: the message under the fields, and focus stays in them.
      return {
        bottom: checkRef.current,
        tops: [inputRowRef.current, alertRef.current],
        focus: null,
        desktop: liveRef.current,
      };
    }
    if (step === 'extent' && extent === null) {
      // The direction is checked: its verdict and the table with the field for
      // x. In one column the verdict stands over the table, under the problem.
      // A right direction on a phone goes straight to the field (design P10);
      // a wrong one, and a desktop window, to the verdict, so the reason is
      // read and no field lights up with a focus ring. A desktop window does
      // not scroll here, as it did not before.
      return {
        bottom: checkRef.current,
        tops: [beside ? null : problemRef.current, wayRef.current],
        focus: wayRight && isPhone() && field ? field : wayRef.current,
        desktop: null,
      };
    }
    if (step === 'extent') {
      // A wrong x with a second try open.
      return {
        bottom: skipRule ? nextRef.current : retryRef.current,
        tops: [inputRowRef.current, extentRef.current],
        focus: extentRef.current,
        desktop: liveRef.current,
      };
    }
    if (step === 'rule') {
      // x is right, or printed: it and the five per cent question.
      return {
        bottom: ruleCheckRef.current,
        tops: [...above(), extentRef.current],
        focus: extentRef.current,
        desktop: liveRef.current,
      };
    }
    // The item's last verdict, with Næsta.
    const verdict = ruleChecked ? ruleRef.current : extentRef.current;
    return {
      bottom: nextRef.current,
      tops: [...above(), verdict],
      focus: verdict,
      desktop: liveRef.current,
    };
  });
  useRetryFocus(retries, () => ({
    bottom: checkRef.current,
    tops: [beside ? null : tableRef.current, inputRowRef.current],
    focus: inputRowRef.current?.querySelector('input') ?? null,
  }));
  // A double tap on x's Athuga must not press the "Reyna aftur" it brings in
  // under the finger. The next step's own Athuga needs no guard: it checks
  // nothing until a field is filled or an answer chosen.
  const armed = useArmedAfter(400, `${index}:${commits}`);
  // Nor one on "Reyna aftur" the Athuga that comes back in its place: what was
  // typed is kept, so it would spend the second try. Enter in the fields goes
  // through the same guard.
  const afterRetry = useArmedSince(400);

  const reset = () => {
    setWay(null);
    setWayChecked(false);
    setMantissa('');
    setExponent('');
    setExtent(null);
    setExtentTries(0);
    setInvalid(null);
    setRule(null);
    setRuleChecked(false);
  };

  const checkWay = () => {
    if (wayChecked || way === null) return;
    setWayChecked(true);
    if (!wayRight) note(false);
    setCommits((n) => n + 1);
  };

  const checkExtent = () => {
    if (step !== 'extent' || extent !== null) return;
    const graded = gradeScientific({ mantissa, exponent }, x, 0.03);
    setCommits((n) => n + 1);
    if (graded.outcome === 'ogilt') {
      setInvalid(graded.reason ?? 'tomt');
      return;
    }
    setInvalid(null);
    setExtent(graded.outcome);
    setExtentTries((n) => n + 1);
    // Where no five per cent question follows, x closes the item.
    if (graded.outcome !== 'rett') note(false);
    else if (skipRule) note(wayRight);
  };

  // What was typed stays, so the student corrects it.
  const retryExtent = () => {
    afterRetry.mark();
    setExtent(null);
    setRetries((n) => n + 1);
  };

  const checkRule = () => {
    if (step !== 'rule' || rule === null) return;
    setRuleChecked(true);
    note(wayRight && extentRight && ruleRight);
    setCommits((n) => n + 1);
  };

  const next = () => {
    const to = notes.following(index);
    if (to === null) {
      onDone(notes.correctCount);
      return;
    }
    setIndex(to);
    reset();
  };

  // Why the reaction runs the way it does. Under the direction's verdict, and
  // as a plain line once x has been tried.
  const wayReason = `Q = ${written(result.initialQuotient, 3)} og ${constantSymbol} = ${writtenK(k)}. Q er ${
    backwards ? 'stærra' : 'minna'
  } en ${constantSymbol}, svo hvarfið gengur ${
    backwards ? 'afturábak' : 'áfram'
  }. Breytingarnar í töflunni fylgja stuðlunum.`;
  // The direction's verdict is the newest until x is checked. After that the
  // same sentence stays as a plain line, so the screen shows one verdict.
  const wayIsNewest = step === 'extent' && extent === null && extentTries === 0;
  const wayNote =
    step !== 'extent' ? null : wayIsNewest ? (
      <Verdict groupRef={wayRef} right={wayRight} reason={wayReason} className="mb-4 phone:mb-2" />
    ) : (
      <div className="mb-4 phone:mb-2">
        <Detail>
          <p>{wayReason}</p>
        </Detail>
      </div>
    );

  const ruleReason = `Stærsta breytingin er ${written(result.relativeChange * 100, 2)} % af ${startingAmount}, sem er ${
    result.approximationSafe ? 'undir' : 'yfir'
  } ${Math.round(APPROXIMATION_THRESHOLD * 100)} %. ${
    result.approximationSafe
      ? 'Nálgunin gefur því nánast sama svar.'
      : 'Nálgunin gefur því rangt svar hér.'
  }`;

  // The manometer. Δn ≠ 0 and the reading moves with the extent; Δn = 0 and it
  // sits still however far the reaction runs, which is a result and not a
  // broken instrument.
  const manometer = totals !== null && (
    <div className="mb-4 rounded-lg border border-warm-300 bg-warm-50 p-4 text-sm text-warm-800 phone:mb-3 phone:p-3">
      {totals.equilibrium === null ? (
        <p>
          Jafnmörg mól af gasi eru hvorum megin, svo heildarþrýstingurinn er{' '}
          <Unbroken text={`{${written(totals.initial, 3)} atm}`} /> allan tímann. Hér sýnir
          þrýstimælir því ekki hvort hvarfið gengur.
        </p>
      ) : (
        <p>
          Heildarþrýstingurinn fer úr <Unbroken text={`{${written(totals.initial, 3)} atm}`} /> í{' '}
          <Unbroken text={`{${written(totals.equilibrium, 3)} atm}`} />. Breytingin er{' '}
          <Unbroken text="{Δn · x}" />, svo x má líka lesa af þrýstimæli.
        </p>
      )}
    </div>
  );

  // What is printed once the problem is done: the equation the table gave, the two values of x
  // where the five per cent question was asked, why it was not where it was skipped, and where
  // the numbers came from.
  const closing = (
    <Detail>
      <div className="mb-1 space-y-1 font-mono">
        <p>
          <Unbroken text={equationInX(problem.reaction, problem.initial, k, backwards)} />
        </p>
        {!skipRule && result.approximateExtent !== null && (
          <p>
            <Unbroken
              text={`{Nálgun: x ≈ ${written(result.approximateExtent, 3)}} · {Nákvæmt: x = ${written(x, 3)}}`}
            />
          </p>
        )}
      </div>
      {skipRule && (
        <p className="mb-1">
          {noDenominator
            ? 'Hér er enginn nefnari, svo engu þarf að sleppa: x er kvaðratrótin af Kp.'
            : 'Hér eru öll efnin til staðar í upphafi og hvarfið gengur afturábak. Þá á nálgunin ekki við.'}
        </p>
      )}
      <p>{problem.context}</p>
    </Detail>
  );

  const xLine = (
    <p className="font-mono">
      <span className="whitespace-nowrap">x = {writtenEntry(x, 3)}</span>
    </p>
  );

  return (
    <div className="mx-auto max-w-3xl lg:max-w-5xl">
      <SectionBar
        title="3. Reikna með ICE-töflu"
        onBack={onBack}
        position={{ current: index + 1, total: BEITA_PROBLEMS.length }}
      />
      <div className="rounded-lg bg-white p-4 shadow-md sm:p-6 md:p-8 phone:p-3">
        <div className={BESIDE}>
          <div>
            <div ref={itemRef}>
              <div
                ref={problemRef}
                data-item-start
                className="mb-6 rounded-xl border-2 border-warm-200 bg-warm-50 p-4 sm:p-5 phone:mb-2 phone:px-3 phone:py-2"
              >
                <p className="mb-2 font-mono text-lg text-warm-800 phone:mb-1">
                  <EquationText equation={equationOf(problem.reaction)} />
                </p>
                <p className="mb-1 font-mono text-sm text-warm-700">{problem.expression}</p>
                <p className="font-mono text-sm text-warm-700">
                  <span className="whitespace-nowrap">
                    {constantSymbol} = {writtenK(k)}
                  </span>
                </p>
                {totals !== null && (
                  <p className="mt-2 text-sm text-warm-600">
                    Heildarþrýstingur í upphafi:{' '}
                    <span className="font-mono">{written(totals.initial, 3)} atm</span>
                  </p>
                )}
              </div>
            </div>

            {/* In one column the verdict on the direction stands here, over the
                table whose signs it explains, so the table sits right above the
                field x is typed in: with a keyboard up, both are on screen.
                Beside the step it opens the step's own column instead. */}
            {!beside && wayNote}

            {/* The table. The change and equilibrium columns stay blank until the
                direction is checked, and show x until x is right or printed.
                On a phone the cells get space between them and do not wrap, so
                `0,5 − 2x` never splits across two lines; the scroll wrapper is a
                safety net that only shows if a row is ever wider than the screen.
                On a phone the headings are 13 px and the rows short: the last
                step has to fit a 360 by 640 screen with the problem above it.
                The headings may still wrap before their unit: held to one line,
                they pushed the table wider than a 320–375 px screen. */}
            <div ref={tableRef} className="mb-6 overflow-x-auto phone:mb-2">
              <table className="w-full border-collapse text-[13px] min-[360px]:text-sm">
                <thead className="phone:text-[13px]">
                  <tr className="border-b-2 border-warm-300 text-left text-warm-700">
                    <th className="py-2 phone:py-1">Efni</th>
                    <th className="py-2 phone:py-1 pl-2 text-right sm:pl-0">Upphaf ({unit})</th>
                    <th className="py-2 phone:py-1 pl-2 text-right sm:pl-0">Breyting</th>
                    <th className="py-2 phone:py-1 pl-2 text-right sm:pl-0">Jafnvægi ({unit})</th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {result.rows.map((row) => (
                    <tr key={`${row.formula}-${row.side}`} className="border-b border-warm-200">
                      <td className="whitespace-nowrap py-2 phone:py-1 text-warm-800">
                        {row.formula}
                      </td>
                      <td className="whitespace-nowrap py-2 phone:py-1 pl-2 text-right text-warm-800 sm:pl-0">
                        {given(row.initial)}
                      </td>
                      <td className="whitespace-nowrap py-2 phone:py-1 pl-2 text-right text-warm-600 sm:pl-0">
                        {step === 'way'
                          ? '—'
                          : `${sign(row.side)}${row.coefficient === 1 ? '' : row.coefficient}x`}
                      </td>
                      <td className="whitespace-nowrap py-2 phone:py-1 pl-2 text-right text-warm-800 sm:pl-0">
                        {step === 'way'
                          ? '—'
                          : step === 'extent'
                            ? atEquilibrium(row.initial, row.coefficient, sign(row.side))
                            : decimals(row.equilibrium)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            {step === 'way' && (
              <div>
                <p className="mb-3 text-warm-700 phone:mb-2 phone:text-sm">
                  Í hvora áttina gengur hvarfið? Reiknaðu Q úr{' '}
                  {unit === 'M' ? 'upphafsstyrkjunum' : 'upphafsþrýstingunum'} og berðu það saman
                  við {constantSymbol}.
                </p>
                <OptionList
                  label={WAY_QUESTION}
                  options={WAYS}
                  value={way}
                  onChange={setWay}
                  className="mb-4 phone:mb-3"
                />
                <div className="flex">
                  <ActionButton key="check-way" onClick={checkWay} disabled={way === null}>
                    Athuga
                  </ActionButton>
                </div>
              </div>
            )}

            {step === 'extent' && (
              <div>
                {beside && wayNote}
                <p className="mb-3 text-warm-700 phone:mb-2 phone:text-sm">
                  Settu síðasta dálkinn inn í stæðuna og finndu x ({problem.unit}).
                  {problem.cubic && ' Jafnan er þriðja stigs: láttu reiknivél leysa hana.'}
                </p>
                <div ref={inputRowRef}>
                  <ScientificInput
                    prefix="x ="
                    mantissa={mantissa}
                    exponent={exponent}
                    onMantissaChange={setMantissa}
                    onExponentChange={setExponent}
                    mantissaPlaceholder="2,6"
                    exponentPlaceholder="−2"
                    className="mb-4 phone:mb-3"
                    disabled={extent !== null}
                    onSubmit={afterRetry.guard(checkExtent)}
                  />
                </div>
                <div ref={liveRef}>
                  {extent === null && invalid && (
                    <EntryAlert alertRef={alertRef} reason={invalid} empty={EXTENT_EMPTY} />
                  )}
                  {extent !== null && (
                    <Verdict
                      groupRef={extentRef}
                      right={false}
                      reason={EXTENT_WRONG[extent as WrongOutcome]}
                      className="mb-4 phone:mb-3"
                    />
                  )}
                  {skipRule ? (
                    // No rule follows: x is the item's last step.
                    <PracticeActions
                      run={{
                        answered: extent !== null,
                        canRetry: extent !== null,
                        isLast: last,
                        armKey: `${index}:${extent}:${extentTries}`,
                      }}
                      onCheck={checkExtent}
                      onRetry={retryExtent}
                      onNext={next}
                      checkRef={checkRef}
                      nextRef={nextRef}
                    />
                  ) : (
                    // The rule follows, and x must stand before it opens.
                    <div ref={retryRef} className="flex gap-3 phone:gap-2">
                      {extent === null ? (
                        <ActionButton
                          key="check-extent"
                          buttonRef={checkRef}
                          onClick={afterRetry.guard(checkExtent)}
                        >
                          Athuga
                        </ActionButton>
                      ) : (
                        <ActionButton key="retry-extent" kind="help" onClick={armed(retryExtent)}>
                          Reyna aftur
                        </ActionButton>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {step === 'rule' && (
              <div ref={liveRef}>
                <Verdict
                  groupRef={extentRef}
                  right={extentRight}
                  reason={extentRight ? '' : `Rétt svar: x = ${writtenEntry(x, 3)}.`}
                  className="mb-4 phone:mb-3"
                >
                  {extentRight && <Detail>{xLine}</Detail>}
                </Verdict>
                {manometer}
                <p className="mb-3 text-warm-700 phone:mb-2 phone:text-sm">
                  Mátti sleppa x í nefnaranum? Það má ef breytingin er minni en{' '}
                  <span className="whitespace-nowrap">
                    {Math.round(APPROXIMATION_THRESHOLD * 100)} %
                  </span>{' '}
                  af {startingAmount}.
                </p>
                <OptionList
                  label={RULE_QUESTION}
                  options={RULES}
                  value={rule}
                  onChange={setRule}
                  className="mb-4 phone:mb-3"
                />
                <div className="flex">
                  <ActionButton
                    key="check-rule"
                    buttonRef={ruleCheckRef}
                    onClick={checkRule}
                    disabled={rule === null}
                  >
                    Athuga
                  </ActionButton>
                </div>
              </div>
            )}

            {step === 'done' && (
              <div ref={liveRef}>
                {ruleChecked ? (
                  <>
                    {!land && (
                      <div className="mb-4 phone:mb-3">
                        <Detail>{xLine}</Detail>
                      </div>
                    )}
                    {!land && manometer}
                    <Verdict
                      groupRef={ruleRef}
                      right={ruleRight}
                      reason={ruleReason}
                      className="mb-4 phone:mb-3"
                    >
                      {!land && closing}
                    </Verdict>
                  </>
                ) : (
                  <>
                    <Verdict
                      groupRef={extentRef}
                      right={extentRight}
                      reason={extentRight ? '' : `Rétt svar: x = ${writtenEntry(x, 3)}.`}
                      className="mb-4 phone:mb-3"
                    >
                      {extentRight && <Detail>{xLine}</Detail>}
                    </Verdict>
                    {!land && manometer}
                    {!land && <div className="mb-4 phone:mb-3">{closing}</div>}
                  </>
                )}
                <PracticeActions
                  run={{
                    answered: true,
                    canRetry: false,
                    isLast: last,
                    armKey: `${index}:done:${commits}`,
                  }}
                  onCheck={() => {}}
                  onRetry={() => {}}
                  onNext={next}
                  nextRef={nextRef}
                />
                {/* A phone on its side is 340 px tall: the verdict and Næsta
                    fill it, and what the numbers were is read below them. */}
                {land && (
                  <div className="mt-3 space-y-3">
                    {ruleChecked && <Detail>{xLine}</Detail>}
                    {manometer}
                    {closing}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
