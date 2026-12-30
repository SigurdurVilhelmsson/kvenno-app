import { useEffect, useId, useRef } from 'react';

import {
  FeedbackPanel,
  HintButton,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  WrittenNumberRow,
  usePracticeRun,
} from '@shared/components';
import { useKept, useKeptMemo } from '@shared/hooks';
import {
  DECIMAL_INPUT_PROPS,
  formatDecimal,
  formatScientific,
  shuffleArray,
  useArmedSince,
  useIsWide,
  useRevealAfterCommit,
  useScreenTop,
  type ScientificEntry,
  isEnterPress,
} from '@shared/utils';

import { level3Challenges, type Level3Challenge } from '../data/challenges';
import { applyFactorPath, isAnswerCorrect, parseStudentNumber } from '../utils/grading';
import { buildLevel3Run } from '../utils/level3Run';
import { countSigFigs, readWritten, roundToSigFigs } from '../utils/sigfigs';
import { WRITTEN_NUMBER_HELP, WRITTEN_NUMBER_UNREADABLE } from './Level0SigFigs';

const TITLE = '3. Lengri dæmi og villuleit';

const ORANGE =
  'w-full rounded-xl bg-kvenno-orange-600 px-3 py-3 font-bold text-white transition-colors hover:bg-kvenno-orange-700';

/**
 * Significant figures as the answer is written, by the game's own rules.
 *
 * `utils/sigfigs.ts`, the engine Markverðir stafir teaches from. Level 3 used to count with
 * a second counter that knew only the full stop, so the comma a student is
 * taught to type counted as a digit: `0,125` was four figures, and a correct
 * answer to a three-figure item was marked down for its precision. `null` when
 * the answer is not a written number at all — nothing to count, and nothing to
 * say about it.
 */
function writtenFigures(answer: string): number | null {
  try {
    return countSigFigs(answer);
  } catch {
    return null;
  }
}

/**
 * A given value as the prompt writes it.
 *
 * The data stores numbers, and a number cannot hold a trailing zero or a
 * comma: L3-4 gives `50,0 mL` and `2,50 g/mL`, and the card beside it printed
 * `50` and `2.5` — a full stop where the course writes a comma, and fewer
 * significant figures than the item then asks the student to give. Where the
 * prompt states the value, print it the way the prompt does.
 */
function asGiven(value: number, prompt: string): string {
  for (const [written] of prompt.matchAll(/\d+(?:,\d+)?/g)) {
    if (parseStudentNumber(written) === value) return written;
  }
  return formatDecimal(value);
}

/**
 * A conversion factor as a student reads it. Factor strings stay in the
 * `1 míla / 1.609 km` form the tests multiply out, so the comma goes in here.
 */
const withDecimalComma = (factor: string) => factor.replace(/(\d)\.(\d)/g, '$1,$2');

/** Print a computed value as a student reads it: decimal comma, no float noise. */
const printNumber = (value: number) => formatDecimal(Number(value.toPrecision(12)));

/** `3 markverðum stöfum`, in the dative that `með` takes. */
const withFigures = (count: number) =>
  count === 1 ? '1 markverðum staf' : `${count} markverðum stöfum`;

/** The number an item with a typed answer is graded against; `null` on a reverse item. */
function expectedOf(problem: Level3Challenge): number | null {
  switch (problem.type) {
    case 'reverse':
      return null;
    case 'error_analysis':
      return problem.correctAnswer;
    case 'efficiency':
      return problem.targetAnswer;
    default:
      return problem.expectedAnswer;
  }
}

/** The answer as it is printed once it may be: the value in the form the item asks for, and its unit. */
function printedAnswer(problem: Level3Challenge): string {
  switch (problem.type) {
    case 'reverse':
      return problem.options
        .filter((o) => o.correct)
        .map((o) => withDecimalComma(o.text))
        .join(' eða ');
    case 'error_analysis':
      return `${printNumber(problem.correctAnswer)} ${problem.correctUnit}`;
    case 'efficiency':
      return `${printNumber(problem.targetAnswer)} ${problem.targetUnit}`;
    case 'synthesis':
      return `${
        problem.significantFigures
          ? roundToSigFigs(problem.expectedAnswer, problem.significantFigures)
          : printNumber(problem.expectedAnswer)
      } ${problem.targetUnit}`;
    case 'derivation':
      return `${
        problem.scientificNotation
          ? formatScientific(problem.expectedAnswer, 3)
          : printNumber(problem.expectedAnswer)
      } ${problem.targetUnit}`;
    case 'real_world':
      return printNumber(problem.expectedAnswer);
  }
}

/**
 * What is special about an item, on the kinds that ask for more than a number. The other kinds
 * carried chips too (`Samsetning`, `Afleiðing`), which told a student nothing.
 */
const TYPE_LABELS: Partial<Record<Level3Challenge['type'], string>> = {
  reverse: 'Hvaða stuðlar?',
  error_analysis: 'Finndu villuna',
  efficiency: 'Stysta leiðin',
};

const TYPE_HINTS: Record<Level3Challenge['type'], string> = {
  reverse: 'Byrjaðu á upphafsgildinu og spyrðu þig: Hvaða stuðlar myndu breyta því í lokagildið?',
  error_analysis:
    'Athugaðu hvort stuðullinn sé snúinn rétt: einingin sem á að hverfa þarf að vera í nefnara.',
  efficiency: 'Leitaðu að beinum stuðlum í stað þess að fara í gegnum mörg millistig.',
  synthesis:
    'Byrjaðu á að margfalda rúmmál með eðlismassa til að fá massa og breyttu síðan einingunum.',
  real_world: 'Umbreyttu öllum gildum í sömu einingar áður en þú reiknar fjölda skammta.',
  derivation:
    'Skrifaðu mjög stórar eða litlar tölur á staðalformi, eins og 3,00 × 10⁸: tölustafina í fyrri reitinn og veldisvísinn í þann seinni.',
};

/**
 * Under the explanation box. The box is offered, not required (Siggi,
 * 2026-12-24); VSEPR-rúmfræði's part 2 says the same of its own.
 */
export const EXPLANATION_NOTE =
  'Þú mátt sleppa þessu. Enginn metur textann, en á eftir sérðu lausnina til samanburðar.';
/** The intro's last card: what a hint costs, and what the box is for. */
export const INTRO_HELP =
  'Þú getur alltaf beðið um vísbendingu án þess að það hafi áhrif á niðurstöðuna. Þú mátt líka skrifa stutta útskýringu við hvert dæmi til að æfa þig í að orða aðferðina. Enginn metur hana og á eftir sérðu lausnina til samanburðar.';

// What a first wrong try is told. None of these gives the answer.
/** A typed number that is the right digits at the wrong power of ten. */
const WRONG_SIZE =
  'Tölustafirnir eru réttir en talan er ekki af réttri stærð. Athugaðu hvort hver stuðull snýr rétt.';
/** A typed number that is wrong some other way. */
const CHECK_UNITS =
  'Farðu aftur yfir útreikninginn: hvaða einingar styttast út og hvaða eining verður eftir?';
const WHOLE_NUMBER = 'Hér á svarið að vera heil tala.';
// An efficiency item is two answers, a path and a number, and says which one missed.
const SHORTEST = 'Leiðin er sú stysta.';
const RECOMPUTE = 'Reiknaðu lokagildið aftur.';
const VALUE_RIGHT_PATH_LONG = 'Gildið er rétt, en önnur leið notar færri stuðla.';
const COUNT_FACTORS = 'Teldu stuðlana í hverri leið.';
const PATH_LONG_VALUE_WRONG = 'Önnur leið notar færri stuðla og lokagildið er ekki rétt.';
const COUNT_AND_RECOMPUTE = 'Teldu stuðlana og reiknaðu aftur.';

/** Is `typed` the right digits a whole power of ten away from `expected`? */
function wrongPowerOfTen(typed: number, expected: number): boolean {
  if (!Number.isFinite(typed) || typed === 0 || expected === 0) return false;
  if (Math.sign(typed) !== Math.sign(expected)) return false;
  const shift = Math.log10(typed / expected);
  const whole = Math.round(shift);
  return whole !== 0 && isAnswerCorrect(typed, expected * 10 ** whole);
}

interface Level3Props {
  /** The run is over: how many of its challenges were answered right. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
  onCorrectAnswer?: () => void;
  onIncorrectAnswer?: () => void;
}

/** A neutral block under the verdict: part of the worked solution. */
function Solution({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 phone:p-3">
      <p className="mb-2 text-sm font-bold text-blue-900">{title}</p>
      {children}
    </div>
  );
}

/**
 * Part 3 — Lengri dæmi og villuleit: a run of twelve challenges drawn from the pool, of six
 * kinds. One practice loop on the shared parts (`docs/game-ux-standard.md`): a
 * wrong first try says what the answer shows and keeps the answer back; a right
 * second try counts; a second wrong try prints the answer, and the worked
 * solution opens under the verdict once the answer is known. A challenge counts
 * as right when what it asks for is right: the route on a reverse item, the
 * number elsewhere, and on an efficiency item the shortest path with it.
 *
 * The written explanation is offered, not asked for (Siggi, 2026-12-24): the
 * box may be left empty, `Athuga` needs only the answer, and Enter in the
 * answer checks, as in every other typed level. Nothing reads the words and
 * they change no count; the worked solution under the last verdict is what a
 * student holds them against, and every kind of item has one.
 */
export function Level3({ onComplete, onBack, onCorrectAnswer, onIncorrectAnswer }: Level3Props) {
  const [showIntro, setShowIntro] = useKept('Level3.showIntro', true);
  // A run drawn from the pool, not the whole pool: see `buildLevel3Run`. A new
  // one is drawn for each run.
  const [items, setItems] = useKept('Level3.items', () => buildLevel3Run(level3Challenges));
  const run = usePracticeRun(items.length);
  const { index, answered, done, correctCount, total } = run;
  const wide = useIsWide();

  const [userAnswer, setUserAnswer] = useKept('Level3.userAnswer', '');
  // The scientific-notation item's two fields, and whether what they hold could
  // not be read — which sends the answer back for editing rather than grading it.
  const [sciEntry, setSciEntry] = useKept<ScientificEntry>('Level3.sciEntry', {
    mantissa: '',
    exponent: '',
  });
  const [unreadable, setUnreadable] = useKept('Level3.unreadable', false);
  /** The route (reverse) or the path (efficiency) picked, as its place in the order shown. */
  const [choice, setChoice] = useKept<number | null>('Level3.choice', null);
  const [explanation, setExplanation] = useKept('Level3.explanation', '');
  const [hintOpen, setHintOpen] = useKept('Level3.hintOpen', false);
  const [retries, setRetries] = useKept('Level3.retries', 0);

  // The intro, the practice and the result each replace the screen: it opens
  // at its heading. A new challenge is brought up by the frame below.
  useScreenTop(showIntro ? 'intro' : done ? 'done' : 'play', { anyWidth: true });

  // The run is recorded as its result screen opens; there is no button to finish.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  const itemRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);

  // The hint button goes when it is pressed: focus moves to the hint, and a phone keeps the
  // hint and `Athuga` on screen. Keyed on the hint alone, so a new try does not run it again.
  useRevealAfterCommit(hintOpen, () => ({
    bottom: checkRef.current,
    tops: [hintRef.current],
    focus: hintRef.current,
  }));
  // `Reyna aftur` hands focus back to the answer with the number still in it:
  // a second Enter within 400 ms would check the same answer and spend the
  // second try, as a second tap on the button would but for its own guard.
  const afterRetry = useArmedSince(400);

  const problem = items[index];

  // The choices in the order they are shown. The data lists a correct route
  // first on both reverse items and the efficient path first on four of five
  // efficiency items, so "pick the top one" beat reading them. Shuffled once
  // per problem; everything that reads a selection reads it from these arrays,
  // never from the data's order (the kinetics lesson in `docs/README.md`).
  const options = useKeptMemo(
    'Level3.options',
    () => (problem?.type === 'reverse' ? shuffleArray(problem.options) : []),
    [problem]
  );
  const paths = useKeptMemo(
    'Level3.paths',
    () => (problem?.type === 'efficiency' ? shuffleArray(problem.possiblePaths) : []),
    [problem]
  );

  const answerId = useId();
  const explanationId = useId();
  const choiceLabelId = useId();

  /** A new challenge, or a new run, starts with nothing chosen and nothing typed. */
  const clearItem = () => {
    setUserAnswer('');
    setSciEntry({ mantissa: '', exponent: '' });
    setUnreadable(false);
    setChoice(null);
    setExplanation('');
    setHintOpen(false);
    setRetries(0);
  };

  if (showIntro) {
    return (
      <div className="mx-auto max-w-3xl">
        <SectionBar title={TITLE} onBack={onBack} />
        <div className="mb-4 space-y-4 rounded-xl bg-white p-4 shadow-md sm:p-6 phone:mb-3 phone:space-y-3 phone:p-3">
          <h2 className="text-center text-xl font-bold text-warm-800 sm:text-2xl">
            Einingagreining í raunveruleikanum
          </h2>

          <div className="rounded-xl bg-blue-50 p-4 sm:p-5 phone:p-3">
            <h3 className="mb-2 font-bold text-blue-900">Af hverju þessi hluti?</h3>
            <p className="text-warm-700">
              Þú hefur lært <strong>hvernig</strong> einingar styttast út og hvernig keðja úr
              umreiknistuðlum virkar. Nú skaltu nota þessa þekkingu til að leysa raunveruleg
              verkefni þar sem villur geta skipt máli.
            </p>
          </div>

          <div className="grid gap-3">
            <div className="flex items-start gap-3 rounded-lg bg-warm-50 p-4 phone:p-3">
              <span className="mt-0.5 text-xl" aria-hidden="true">
                🔀
              </span>
              <div>
                <p className="font-semibold text-warm-800">Hvaða stuðlar?</p>
                <p className="text-sm text-warm-600">
                  Þú sérð upphafið og útkomuna og velur stuðlana sem liggja á milli.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-lg bg-warm-50 p-4 phone:p-3">
              <span className="mt-0.5 text-xl" aria-hidden="true">
                ✏️
              </span>
              <div>
                <p className="font-semibold text-warm-800">Finndu villuna</p>
                <p className="text-sm text-warm-600">
                  Þú sérð útreikning með villu og reiknar rétt. Kannski snýr stuðull öfugt eða það
                  vantar skref.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-lg bg-warm-50 p-4 phone:p-3">
              <span className="mt-0.5 text-xl" aria-hidden="true">
                ⚡
              </span>
              <div>
                <p className="font-semibold text-warm-800">Stysta leiðin</p>
                <p className="text-sm text-warm-600">
                  Veldu leiðina með fæstum stuðlum. Allar réttar leiðir gefa sama svar, en í styttri
                  leið er færra sem getur farið úrskeiðis.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-lg bg-warm-50 p-4 phone:p-3">
              <span className="mt-0.5 text-xl" aria-hidden="true">
                🏠
              </span>
              <div>
                <p className="font-semibold text-warm-800">Dæmi úr daglegu lífi og tilraunum</p>
                <p className="text-sm text-warm-600">
                  Hér eru eðlismassi, hraði og skammtastærð líka notuð sem stuðlar.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-yellow-50 p-4 sm:p-5 phone:p-3">
            <h3 className="mb-2 font-bold text-yellow-900">Vísbendingar alltaf í boði</h3>
            <p className="text-sm text-yellow-900">{INTRO_HELP}</p>
          </div>
        </div>
        <button type="button" onClick={() => setShowIntro(false)} className={ORANGE}>
          Byrja
        </button>
      </div>
    );
  }

  if (done) {
    return (
      <ResultScreen
        title={TITLE}
        correct={correctCount}
        total={total}
        onMenu={onBack}
        onAgain={() => {
          clearItem();
          if (run.restart().fresh) setItems(buildLevel3Run(level3Challenges));
        }}
      />
    );
  }

  if (!problem) return null;

  // Only an item that asks for scientific notation takes it in two fields.
  const wantsScientific = problem.type === 'derivation' && problem.scientificNotation;
  const expected = expectedOf(problem);
  /** The unit beside the answer field, on every item whose number has one. */
  const answerUnit =
    problem.type === 'error_analysis'
      ? problem.correctUnit
      : 'targetUnit' in problem
        ? problem.targetUnit
        : null;

  /** What the student typed, as a number; `null` where it cannot be read as one. */
  const typedNumber = (): number | null =>
    // The scientific-notation item reads its two fields strictly:
    // `parseStudentNumber` would read `1,08 × 10⁹` as 1,08 and mark a correct
    // answer wrong.
    wantsScientific ? (readWritten(sciEntry)?.value ?? null) : parseStudentNumber(userAnswer);

  /** Is the number right, by what this kind of item asks of it? */
  const numberRight = (typed: number | null): boolean => {
    if (typed === null || expected === null) return false;
    // `parseInt` truncated a decimal answer and could not read an Icelandic
    // decimal comma, so an item whose answer is 24,5 was ungradeable and
    // `requireInteger` decided nothing. Read the number the way the rest of
    // the game does, then let the flag decide what counts.
    if (problem.type === 'real_world' && problem.requireInteger) {
      return Number.isInteger(typed) && typed === expected;
    }
    return isAnswerCorrect(typed, expected);
  };

  /** Is the route or the path picked a right one? `null` where the item has no choice. */
  const choiceRight = (): boolean | null => {
    if (problem.type === 'reverse') return choice !== null && options[choice].correct;
    if (problem.type === 'efficiency') return choice !== null && paths[choice].efficient;
    return null;
  };

  // A wrong route leaves a second try something to find only while another
  // wrong one remains: with one wrong route of three, whatever is picked next
  // is right, so the answer is given at once.
  const oneTry = problem.type === 'reverse' && problem.options.filter((o) => !o.correct).length < 2;
  const known = run.isRight || run.showAnswer || (answered && oneTry);

  // What each type grades, and so what it needs before it can be checked. A
  // reverse item is graded on the route chosen, an efficiency item on the path
  // and the number; neither could be sent without its choice before, and a
  // reverse item demanded a typed number it never read.
  const answerGiven =
    problem.type === 'reverse'
      ? choice !== null
      : problem.type === 'efficiency'
        ? choice !== null && userAnswer.trim() !== ''
        : wantsScientific
          ? sciEntry.mantissa.trim() !== ''
          : userAnswer.trim() !== '';
  // The explanation is not part of it: the box may be left empty.
  const canCheck = answerGiven;

  const handleCheck = () => {
    if (answered || !canCheck) return;
    let right: boolean;
    if (problem.type === 'reverse') {
      right = choiceRight() === true;
    } else {
      // An unreadable entry is sent back rather than graded, and spends no try.
      const typed = typedNumber();
      if (typed === null) {
        setUnreadable(true);
        return;
      }
      right = numberRight(typed) && choiceRight() !== false;
    }
    if (right) onCorrectAnswer?.();
    else onIncorrectAnswer?.();
    run.check(right);
  };

  /** What a wrong route on a reverse item makes of the start value. */
  const routeSlip = (): string => {
    if (problem.type !== 'reverse' || choice === null) return '';
    const reached = applyFactorPath(problem.setup.startValue, options[choice].factors);
    return `Með þeirri leið verður talan ${printNumber(reached)}, en nemandinn endaði með ${problem.setup.end}.`;
  };

  /** What a wrong typed number shows, without the answer in it. */
  const numberSlip = (): string => {
    const typed = typedNumber();
    if (typed !== null && expected !== null) {
      if (
        problem.type === 'real_world' &&
        problem.requireInteger &&
        !Number.isInteger(typed) &&
        Math.round(typed) === expected
      ) {
        return WHOLE_NUMBER;
      }
      if (wrongPowerOfTen(typed, expected)) return WRONG_SIZE;
    }
    return CHECK_UNITS;
  };

  /**
   * The reason under the verdict. A first wrong try is told what the answer
   * shows and no more; the answer is in it only once it may be.
   */
  const reason = (): string => {
    const answer = printedAnswer(problem);
    if (problem.type === 'reverse') {
      return run.isRight
        ? `Einingarnar styttast út og ${problem.setup.start} verða ${problem.setup.end}.`
        : `${routeSlip()} Rétt svar: ${answer}.`;
    }
    if (problem.type === 'efficiency') {
      const path = choiceRight();
      const number = numberRight(typedNumber());
      if (run.isRight) return `${SHORTEST} Svarið er ${answer}.`;
      if (path && !number) return `${SHORTEST} ${known ? `Rétt svar: ${answer}.` : RECOMPUTE}`;
      if (!path && number) {
        return known ? VALUE_RIGHT_PATH_LONG : `${VALUE_RIGHT_PATH_LONG} ${COUNT_FACTORS}`;
      }
      return `${PATH_LONG_VALUE_WRONG} ${known ? `Rétt svar: ${answer}.` : COUNT_AND_RECOMPUTE}`;
    }
    if (run.isRight) return `Svarið er ${answer}.`;
    return known ? `Rétt svar: ${answer}.` : numberSlip();
  };

  // Significant figures, where the item asks for a count: a note on how the
  // answer is written, beside the verdict and never part of it.
  const figures =
    answered && problem.type === 'synthesis' && problem.significantFigures
      ? writtenFigures(userAnswer)
      : null;

  const chip = TYPE_LABELS[problem.type] && (
    <span className="inline-flex items-center gap-2 rounded-lg bg-warm-100 px-3 py-1 text-sm font-bold text-warm-700 phone:px-2 phone:py-0.5 phone:text-xs">
      {TYPE_LABELS[problem.type]}
    </span>
  );

  const given = (label: string, value: string) => (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 rounded-lg bg-white p-3 sm:block phone:block phone:px-2 phone:py-1.5">
      <p className="text-xs text-warm-500">{label}</p>
      <p className="font-bold text-warm-900">{value}</p>
    </div>
  );

  // The factor steps of the worked solution. A reverse item has no
  // `correctMethod` of its own: its method is the route that works, the one
  // picked where that was right, so a student who left the explanation empty
  // or wrote one has the same thing to hold it against as on the other kinds.
  const method: string[] | null =
    'correctMethod' in problem && problem.correctMethod
      ? problem.correctMethod
      : problem.type === 'reverse'
        ? ((choice !== null && options[choice].correct
            ? options[choice]
            : options.find((o) => o.correct)
          )?.factors ?? null)
        : null;

  // The worked solution: opens under the verdict once the answer is known.
  const solution = known ? (
    <div className="mt-4 space-y-4 phone:mt-3 phone:space-y-3" data-solution>
      {/* Which path was the efficient one, and why. The buttons do not say, so
          this has to. */}
      {problem.type === 'efficiency' && (
        <Solution title="Leiðirnar bornar saman:">
          <div className="space-y-2">
            {paths.map((path, idx) => (
              <div
                key={idx}
                className="flex flex-wrap items-center gap-2 rounded-lg border border-blue-200 bg-white px-3 py-2"
              >
                <span className="text-sm font-semibold text-warm-700">Leið {idx + 1}</span>
                <span className="rounded-full bg-warm-100 px-3 py-1 text-sm font-semibold text-warm-700">
                  {path.stepCount} {path.stepCount === 1 ? 'stuðull' : 'stuðlar'}
                </span>
                {path.efficient && (
                  <span className="text-sm font-semibold text-blue-900">Stysta leiðin</span>
                )}
                {choice === idx && (
                  <span className="ml-auto text-sm font-semibold text-warm-700">valið þitt</span>
                )}
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm text-warm-700">
            Allar leiðirnar gefa sama svar en þær nota mismarga umreiknistuðla. Stysta leiðin notar
            fæsta.
          </p>
        </Solution>
      )}

      {problem.type === 'error_analysis' && problem.errorExplanation && (
        <Solution title="Útskýring á villunni:">
          <p className="text-warm-700">{problem.errorExplanation}</p>
        </Solution>
      )}

      {/* The worked solution for a real-world item. Authored on every one of
          them since the level shipped, and rendered nowhere until October — so
          a student who got one wrong was shown no way to get it right. */}
      {problem.type === 'real_world' && problem.explanation && (
        <Solution title="Svona er þetta reiknað:">
          <p className="text-warm-700">{problem.explanation}</p>
        </Solution>
      )}

      {method && (
        <Solution title="Stuðlarnir sem þarf:">
          <div className="space-y-2">
            {method.map((step, idx) => (
              <div key={idx} className="flex items-center gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-warm-700 text-xs font-bold text-white">
                  {idx + 1}
                </span>
                <span className="flex-1 rounded-lg border border-blue-200 bg-white px-3 py-2 font-mono">
                  × {withDecimalComma(step)}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-warm-700">
            <span className="font-bold">Mundu:</span> Einingin sem á að hverfa fer í nefnara en
            einingin sem á að verða eftir fer í teljara. Margfaldaðu gildið með öllum stuðlum.
          </p>
        </Solution>
      )}

      {'requiredSteps' in problem && problem.requiredSteps && (
        <Solution title="Nauðsynleg skref:">
          <div className="space-y-2">
            {problem.requiredSteps.map((step, idx) => (
              <div key={idx} className="flex items-center gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-warm-700 text-xs font-bold text-white">
                  {idx + 1}
                </span>
                <span className="flex-1 rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm">
                  {step}
                </span>
              </div>
            ))}
          </div>
        </Solution>
      )}
    </div>
  ) : null;

  // The routes of a reverse item, and the paths of an efficiency item. B17: the
  // paths used to print the answer on themselves — a green step-count badge and
  // a literal efficiency label on every shortest path, while the prompt asks the
  // student to find exactly that. The steps are all there to be read and
  // counted; which path was efficient is settled under the verdict.
  const chooser =
    problem.type === 'reverse' || problem.type === 'efficiency' ? (
      <div>
        <p id={choiceLabelId} className="mb-2 font-bold text-warm-800">
          {problem.type === 'reverse' ? 'Veldu rétta leið:' : 'Veldu stystu leiðina:'}
        </p>
        <div
          role="radiogroup"
          aria-labelledby={choiceLabelId}
          tabIndex={-1}
          className={`focus:outline-none phone:space-y-2 ${wide ? 'space-y-2' : 'space-y-3'}`}
        >
          {problem.type === 'reverse' &&
            options.map((option, idx) => (
              <button
                key={idx}
                type="button"
                role="radio"
                aria-checked={choice === idx}
                disabled={answered}
                onClick={() => setChoice(idx)}
                className={`w-full rounded-xl border-2 p-4 text-left transition-colors disabled:cursor-not-allowed phone:p-3 ${
                  choice === idx
                    ? 'border-kvenno-orange bg-orange-50'
                    : 'border-warm-200 hover:border-warm-300'
                }`}
              >
                <span className="font-medium">{withDecimalComma(option.text)}</span>
              </button>
            ))}
          {/* Efficiency problem paths: the steps to read and count, and nothing
                        on a path that says whether it is the short one (B17). */}
          {problem.type === 'efficiency' &&
            paths.map((path, idx) => (
              <button
                key={idx}
                type="button"
                role="radio"
                aria-checked={choice === idx}
                disabled={answered}
                onClick={() => setChoice(idx)}
                className={`w-full rounded-xl border-2 text-left transition-colors disabled:cursor-not-allowed phone:p-3 ${
                  wide ? 'p-3' : 'p-4'
                } ${
                  choice === idx
                    ? 'border-kvenno-orange bg-orange-50'
                    : 'border-warm-200 hover:border-warm-300'
                }`}
              >
                <span
                  className={`block text-sm font-semibold text-warm-600 ${wide ? 'mb-1' : 'mb-2'}`}
                >
                  Leið {idx + 1}
                </span>
                {/* On a laptop a path's steps stand in a row, so three
                              paths fit under the question. */}
                <span className={wide ? 'flex flex-wrap gap-2' : 'block space-y-2'}>
                  {path.steps.map((step, sidx) => (
                    <span
                      key={sidx}
                      className="block rounded-lg border border-warm-100 bg-white px-3 py-2 font-mono text-sm"
                    >
                      {withDecimalComma(step)}
                    </span>
                  ))}
                </span>
              </button>
            ))}
        </div>
      </div>
    ) : null;
  // An efficiency item has paths to choose from, a number to type and an
  // explanation to write. On a laptop the paths stand on the left under the
  // question, so the item fits a 1366 by 768 screen; on a phone they come
  // first in the control, which is the same order down the page.
  const chooserUnderQuestion = wide && problem.type === 'efficiency';

  return (
    <div className={`mx-auto ${wide ? 'max-w-5xl' : 'max-w-2xl'}`}>
      <SectionBar title={TITLE} onBack={onBack} position={{ current: index + 1, total }} />

      <div ref={itemRef} className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
        <PracticeFrame
          itemKey={`${index}`}
          answered={answered}
          retries={retries}
          retryFocus={() =>
            // The first thing to change: the choice where it was cleared, else
            // the number.
            itemRef.current?.querySelector<HTMLElement>(
              choice === null ? '[role="radiogroup"], input' : 'input'
            ) ?? null
          }
          prompt={
            <div className="space-y-4 phone:space-y-3">
              {chip && <div>{chip}</div>}
              <h2 className="text-lg font-bold text-warm-800 sm:text-xl">{problem.prompt}</h2>

              {/* What the item gives, as the prompt writes it. */}
              {problem.type === 'synthesis' && problem.density && (
                <div className="rounded-xl bg-warm-50 p-4 phone:p-3">
                  <p className="mb-3 text-sm font-bold text-warm-800 phone:mb-2">
                    Gefnar upplýsingar:
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3 phone:grid-cols-2">
                    {given(
                      problem.startLabel ?? 'Rúmmál',
                      `${asGiven(problem.startValue, problem.prompt)} ${problem.startUnit}`
                    )}
                    {problem.densityUnit &&
                      given(
                        problem.factorLabel ?? 'Eðlismassi',
                        `${asGiven(problem.density, problem.prompt)} ${problem.densityUnit}`
                      )}
                    {given('Markeining', problem.targetUnit)}
                    {problem.significantFigures &&
                      given('Markverðir stafir', `${problem.significantFigures}`)}
                  </div>
                </div>
              )}

              {problem.type === 'real_world' && (problem.startValue || problem.portionSize) && (
                <div className="rounded-xl bg-warm-50 p-4 phone:p-3">
                  <p className="mb-3 text-sm font-bold text-warm-800 phone:mb-2">
                    Gefnar upplýsingar:
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3 phone:grid-cols-2">
                    {problem.startValue &&
                      problem.startUnit &&
                      given(
                        problem.startLabel ?? 'Heildarmagn',
                        `${asGiven(problem.startValue, problem.prompt)} ${problem.startUnit}`
                      )}
                    {problem.portionSize &&
                      problem.portionUnit &&
                      given(
                        problem.portionLabel ?? 'Skammtastærð',
                        `${asGiven(problem.portionSize, problem.prompt)} ${problem.portionUnit}`
                      )}
                  </div>
                </div>
              )}

              {/* Someone else's work, with the mistake in it. Not a verdict on
                  the student, so it is not red. */}
              {problem.type === 'error_analysis' && problem.incorrectWork && (
                <div className="rounded-xl bg-warm-50 p-4 phone:p-3">
                  <p className="mb-2 text-sm font-bold text-warm-800">
                    Útreikningurinn með villunni:
                  </p>
                  <p className="rounded-lg border-2 border-warm-300 bg-white p-3 font-mono text-base text-warm-900 sm:text-lg">
                    {problem.incorrectWork}
                  </p>
                </div>
              )}

              {chooserUnderQuestion && chooser}

              {hintOpen && (
                <div
                  ref={hintRef}
                  role="group"
                  aria-label="Vísbending"
                  tabIndex={-1}
                  className="rounded-xl border-2 border-yellow-300 bg-yellow-50 p-4 text-yellow-900 phone:p-3"
                >
                  {/* An item may override the type hint: the derivation hint talks
                      about scientific notation, which is no help on a derivation
                      about minutes. */}
                  <span className="font-semibold">Vísbending:</span>{' '}
                  {problem.hint || TYPE_HINTS[problem.type]}
                </div>
              )}
            </div>
          }
          control={
            <div className="space-y-4 phone:space-y-3">
              {!chooserUnderQuestion && chooser}

              {/* Answer input */}
              {/* A reverse item is answered by the route it chooses above, so it
                  has no number to type. */}
              {problem.type !== 'reverse' && (
                <div className="rounded-xl bg-warm-50 p-3 sm:p-4 phone:p-2">
                  <label
                    htmlFor={wantsScientific ? undefined : answerId}
                    className="mb-2 block font-bold text-warm-800 phone:mb-1"
                  >
                    {problem.type === 'error_analysis' ? 'Hvert er rétta svarið?' : 'Svarið þitt:'}
                  </label>
                  <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap sm:gap-3">
                    {wantsScientific ? (
                      // Markverðir stafir's row: the digits, × 10 and a power of ten, each
                      // on the decimal keypad, with a sign button for a phone.
                      <WrittenNumberRow
                        onEnter={afterRetry.guard(handleCheck)}
                        enterKeyHint="done"
                        entry={sciEntry}
                        disabled={answered}
                        onChange={(patch) => {
                          setSciEntry((current) => ({ ...current, ...patch }));
                          setUnreadable(false);
                        }}
                        digitsLabel="Svarið þitt"
                        fieldClassName="rounded-xl border-2 border-warm-300 py-3 font-mono text-lg outline-hidden focus:border-kvenno-orange focus:ring-2 focus:ring-orange-200"
                      />
                    ) : (
                      <input
                        {...DECIMAL_INPUT_PROPS}
                        id={answerId}
                        autoComplete="off"
                        value={userAnswer}
                        readOnly={answered}
                        onChange={(e) => setUserAnswer(e.target.value)}
                        onKeyDown={(e) => {
                          if (!isEnterPress(e)) return;
                          e.preventDefault();
                          afterRetry.guard(handleCheck)();
                        }}
                        enterKeyHint="done"
                        placeholder="Sláðu inn svar"
                        className="min-w-0 flex-1 rounded-xl border-2 border-warm-300 p-3 font-mono text-lg outline-hidden transition-all focus:border-kvenno-orange focus:ring-2 focus:ring-orange-200"
                      />
                    )}
                    {answerUnit && (
                      <div className="shrink-0 whitespace-nowrap rounded-xl bg-warm-200 px-3 py-2 text-base font-bold text-warm-900 sm:px-4 sm:text-lg">
                        {answerUnit}
                      </div>
                    )}
                  </div>
                  {wantsScientific && (
                    <p className="mt-2 text-xs text-warm-600">{WRITTEN_NUMBER_HELP}</p>
                  )}
                  {unreadable && (
                    <p role="status" className="mt-2 text-sm text-yellow-900">
                      {WRITTEN_NUMBER_UNREADABLE}
                    </p>
                  )}
                </div>
              )}

              {/* The explanation: offered, and read by nobody but the student. */}
              <div className="rounded-xl bg-warm-50 p-3 sm:p-4 phone:p-2">
                <label
                  htmlFor={explanationId}
                  className="mb-2 block font-bold text-warm-800 phone:mb-1"
                >
                  Útskýring (hvernig leystir þú þetta?):
                </label>
                <textarea
                  id={explanationId}
                  aria-describedby={`${explanationId}-note`}
                  value={explanation}
                  readOnly={answered}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="T.d. „Fyrst breytti ég X í Y með stuðlinum Z …“"
                  className="h-24 w-full resize-none rounded-xl border-2 border-warm-300 p-3 outline-hidden transition-all focus:border-kvenno-orange focus:ring-2 focus:ring-orange-200 phone:h-20"
                />
                {/* This said "… fyrir betri einkunn", and nothing reads the words.
                    A grade the level does not give is a phantom, like the hint
                    penalty it used to advertise. Now it says the box may be
                    left empty, and what the words are for. */}
                <p id={`${explanationId}-note`} className="mt-1 text-xs text-warm-600">
                  {EXPLANATION_NOTE}
                </p>
              </div>
            </div>
          }
          verdict={
            answered ? (
              <>
                <FeedbackPanel
                  key={`${index}-${run.attempts}`}
                  feedback={{ isCorrect: run.isRight, explanation: reason() }}
                  config={{ showExplanation: true }}
                />
                {/* How the answer is written, beside the verdict and never part
                    of it: the count of figures changes no count of answers. */}
                {figures !== null && problem.type === 'synthesis' && (
                  <p
                    className="mt-3 rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900"
                    data-figures
                  >
                    {figures === problem.significantFigures
                      ? `Svarið er skrifað með ${withFigures(figures)}, eins og það á að vera.`
                      : `Svarið er skrifað með ${withFigures(figures)} en á að hafa ${problem.significantFigures}.`}
                  </p>
                )}
                {wide && solution}
              </>
            ) : null
          }
          actions={
            <PracticeActions
              run={oneTry ? { ...run, canRetry: false } : run}
              onCheck={handleCheck}
              onRetry={() => {
                afterRetry.mark();
                // A wrong choice is cleared, so the same one cannot be sent
                // again; a typed number stays, to be corrected.
                if (choiceRight() === false) setChoice(null);
                run.retry();
                setRetries((n) => n + 1);
              }}
              onNext={() => {
                clearItem();
                run.next();
              }}
              canCheck={canCheck}
              checkRef={checkRef}
              secondary={hintOpen ? null : <HintButton onClick={() => setHintOpen(true)} />}
            />
          }
        />
        {/* On a phone the worked solution follows Næsta, so the verdict and the
            button show together; on a laptop it is under the verdict, beside
            the controls. */}
        {!wide && solution}
      </div>
    </div>
  );
}
