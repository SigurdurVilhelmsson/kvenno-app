import { useEffect, useId, useLayoutEffect, useMemo, useRef } from 'react';

import {
  EntryAlert,
  FeedbackPanel,
  NEW_NUMBERS_NOTE,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  Unbroken,
  usePracticeRun,
  useVersions,
  VerdictDetail,
  versionAt,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { focusTarget, revealSpan, useScreenTop, type InvalidReason } from '@shared/utils';

import { SOLUBILITY_ROUNDS } from '../data/problems';
import { saltBy } from '../data/salts';
import {
  dissolutionEquation,
  formatScientific,
  gradeAnswer,
  kspExpression,
  molarSolubility,
  solubilitySlip,
  type GradeOutcome,
  type Salt,
  type SolubilitySlip,
} from '../engine/ksp';
import { Sci } from './Sci';
import { ScientificInput } from './ScientificInput';

/**
 * Part 2 — compute the molar solubility from Ksp, and the reverse.
 *
 * The loop is the shared one (`docs/game-ux-standard.md`): `Athuga`, a verdict
 * that says what is wrong without giving the answer, `Reyna aftur` with what
 * was typed still in the fields, and the answer printed after a second wrong
 * try. A right second try counts, and the phase ends in the shared result.
 *
 * **The answer is entered as a mantissa and a power of ten, in two fields.**
 * Every answer here is between 10⁻⁵ and 10⁻¹⁷, so a single decimal box is not
 * usable by anyone, and a single free-text box is what broke the old game:
 * `Level2.tsx:48` did `.replace(/10/g, 'e')`, which made the format the game
 * itself advertised grade as its mantissa, the plain-decimal form grade as 0,
 * and an Icelandic comma grade as 1.
 *
 * Two fields also let the verdict say which half is wrong: "right digits,
 * wrong power of ten" is a different mistake from "wrong digits", and a merged
 * box could only say "wrong". It is **not** what forgetting the 4 in 4s³ looks
 * like, nor taking a square root for a cube root: both change the digits, so on
 * this pool they grade as `tolustafir` or `baedi` and never as `veldisvisir`.
 * The `veldisvisir` message used to name those two causes, which was false
 * every time it was shown; a test now holds it to naming only what it can see.
 *
 * Both fields use `DECIMAL_INPUT_PROPS` (in `ScientificInput`, which also
 * carries the `±` key an iPhone's decimal keypad lacks). The exponent is an
 * integer, but it is a signed one rather than a count of things, so the numeric
 * input type would put a spinner and a mobile keypad with no minus sign in
 * front of the student.
 *
 * That last sentence is phrased to avoid writing the numeric type literally.
 * `decimal-input.test.ts` greps source text and cannot tell a use from a
 * mention, so naming it here fails the very test the sentence is explaining.
 */

interface Props {
  /** Called with the count as the result screen opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

const ORDER = { ledd: 0, mid: 1, thung: 2 } as const;
/** The problems of each round, easiest first. */
const RUNS = SOLUBILITY_ROUNDS.map((problems) =>
  [...problems].sort((a, b) => ORDER[a.difficulty] - ORDER[b.difficulty])
);

/**
 * The example shown in the empty fields and in the fill-in-both message.
 *
 * It must not be an answer. It used to be 1,34 and −5, which is AgCl's molar
 * solubility, 1,34 × 10⁻⁵ M — and AgCl is the first problem the phase serves,
 * so the answer to it sat in the field before the student typed anything. A
 * test holds this example against every problem's answer.
 */
const EXAMPLE = { mantissa: '2,5', exponent: '−7' } as const;

const EMPTY = `Fylltu í báða reitina: tölu og veldisvísi, t.d. ${EXAMPLE.mantissa} og ${EXAMPLE.exponent}.`;

/**
 * What a wrong answer's two fields show, under the panel's own `Rangt`. Each
 * names what is off and none gives the number.
 */
const WRONG: Record<Exclude<GradeOutcome, 'rett' | 'ogilt'>, string> = {
  veldisvisir: 'Tölustafirnir eru réttir en veldisvísirinn ekki.',
  tolustafir: 'Veldisvísirinn er réttur en tölustafirnir ekki.',
  baedi: 'Hvorki tölustafirnir né veldisvísirinn stemma.',
};

/**
 * What a wrong molar solubility of a 1:2 or 2:1 salt shows the student did:
 * `tolustafir` and `baedi` only say the numbers do not match, and these two
 * mistakes are the ones the topic is known for (mobile-pass decision 120 (b)).
 * Each names the root to take, which is the method and not the answer.
 */
const SLIP: Record<SolubilitySlip, string> = {
  kvadratrot:
    'Þetta er √Ksp, kvaðratrótin, sem á aðeins við þegar hlutfallið er 1:1. Hér er Ksp = 4s³, svo s = ∛(Ksp / 4).',
  'gleymdi-fjarkanum':
    'Þetta er ∛Ksp: fjarkinn í Ksp = 4s³ gleymdist. Deildu fyrst með 4, s = ∛(Ksp / 4).',
};

export function AefaScreen({ onComplete, onBack }: Props) {
  const [result, setResult] = useKept<number | null>('AefaScreen.result', null);
  const [round, setRound] = useKept('AefaScreen.round', 0);
  const total = RUNS[0].length;

  // The result opens at its top with its heading focused, and so does a new round.
  useScreenTop(result !== null ? 'done' : `play-${round}`, { anyWidth: true });

  if (result !== null) {
    return (
      <ResultScreen
        title="2. Reikna mólarleysni og Ksp"
        correct={result}
        total={total}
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
    <AefaRun
      key={round}
      onBack={onBack}
      onDone={(correct) => {
        setResult(correct);
        onComplete(correct, total);
      }}
    />
  );
}

function AefaRun({ onBack, onDone }: { onBack: () => void; onDone: (correct: number) => void }) {
  const run = usePracticeRun(RUNS[0].length);
  // Another round has other salts, or the same ones from the other end.
  const { round } = useVersions('mólarleysni', run.answered, run.repeating);
  const problems = versionAt(RUNS, round);
  const [mantissa, setMantissa] = useKept('AefaRun.mantissa', '');
  const [exponent, setExponent] = useKept('AefaRun.exponent', '');
  // What the two fields showed on the last wrong check.
  const [wrong, setWrong] = useKept<keyof typeof WRONG | null>('AefaRun.wrong', null);
  const [slip, setSlip] = useKept<SolubilitySlip | null>('AefaRun.slip', null);
  // An empty or unreadable entry is not a try: the fields stay open and the
  // answer stays hidden, so the student can do what the message asks.
  const [invalid, setInvalid] = useKept<InvalidReason | null>('AefaRun.invalid', null);
  // Counts every check that could not be read, so a second one that fails the
  // same way still brings its message into view.
  const [refusals, setRefusals] = useKept('AefaRun.refusals', 0);
  const [retries, setRetries] = useKept('AefaRun.retries', 0);
  const answerLabelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const answerRef = useRef<HTMLDivElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);

  // The phase opens at the top of its page. On a small phone that can leave
  // Athuga a few pixels under the screen, so the first problem is then moved by
  // the least that shows it whole (after the screen has been put at its top).
  useEffect(() => {
    const prompt = rootRef.current?.querySelector('[data-item-start]') ?? null;
    revealSpan(checkRef.current, [prompt]);
  }, []);

  // The message about an entry that cannot be read opens between the fields
  // and Athuga: a phone keeps both on screen, and focus stays where it was.
  const shownRefusals = useRef(refusals);
  useLayoutEffect(() => {
    if (shownRefusals.current === refusals) return;
    shownRefusals.current = refusals;
    revealSpan(checkRef.current, [answerRef.current, alertRef.current]);
    if (document.activeElement === checkRef.current || document.activeElement === document.body) {
      focusTarget(answerRef.current?.querySelector('input') ?? null);
    }
  }, [refusals]);

  const problem = problems[run.index];
  const salt = useMemo(() => saltBy(problem.formula), [problem.formula]);
  const pure = molarSolubility(salt);
  // The pool's names are capitalised because Kanna shows them as labels; here
  // one sits mid-sentence, where an Icelandic common noun is lower case.
  // Only the first letter moves, so a Roman numeral such as (II) keeps its case.
  const inSentence = salt.name.charAt(0).toLocaleLowerCase('is') + salt.name.slice(1);
  const asksForSolubility = problem.direction === 'kspToS';
  // The answer is out: right, or printed after a second wrong try.
  const final = run.answered && (run.isRight || run.showAnswer);

  const check = () => {
    if (run.answered) return;
    const graded = gradeAnswer({ mantissa, exponent }, problem.answer);
    if (graded.outcome === 'ogilt') {
      setInvalid(graded.reason ?? 'tomt');
      setRefusals((n) => n + 1);
      return;
    }
    setInvalid(null);
    const right = graded.outcome === 'rett';
    setWrong(graded.outcome === 'rett' ? null : graded.outcome);
    setSlip(!right && asksForSolubility ? solubilitySlip(salt, graded.value) : null);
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
    setWrong(null);
    setSlip(null);
    setInvalid(null);
  };

  const answerText = `${formatScientific(problem.answer)}${asksForSolubility ? ' M' : ''}`;
  // The panel prints `Rétt!` or `Rangt`; this is the reason under it. A first
  // wrong try is told which root it took, where it is one of the two the topic
  // is known for, and otherwise which of the two fields is off.
  const said = slip ? SLIP[slip] : wrong ? WRONG[wrong] : '';
  const reason = run.isRight ? '' : run.showAnswer ? `${said} Rétt svar: {${answerText}}.` : said;

  return (
    <div ref={rootRef} className="mx-auto max-w-5xl">
      <SectionBar
        title="2. Reikna mólarleysni og Ksp"
        onBack={onBack}
        position={{ current: run.index + 1, total: run.total }}
      />

      <div className="rounded-lg bg-white p-4 shadow-md sm:p-6 phone:p-3">
        <PracticeFrame
          itemKey={String(run.index)}
          answered={run.answered}
          retries={retries}
          retryFocus={() => answerRef.current?.querySelector('input') ?? null}
          prompt={
            <div className="rounded-xl border-2 border-warm-200 bg-warm-50 p-4 sm:p-5 phone:p-3">
              <p className="mb-3 text-warm-800 phone:mb-2">
                {asksForSolubility ? (
                  <>
                    Hver er mólarleysni{' '}
                    <span className="font-mono font-semibold">{salt.formula}</span> ({inSentence}) í
                    hreinu vatni við <span className="whitespace-nowrap">25 °C</span>?
                  </>
                ) : (
                  <>
                    Mólarleysni <span className="font-mono font-semibold">{salt.formula}</span> (
                    {inSentence}) mælist <Sci value={pure} figures={3} unit="M" /> við{' '}
                    <span className="whitespace-nowrap">25 °C</span>. Hvert er Ksp?
                  </>
                )}
              </p>
              <dl className="space-y-1 font-mono text-sm text-warm-700">
                <div>{dissolutionEquation(salt)}</div>
                <div>{kspExpression(salt)}</div>
                {asksForSolubility && (
                  <div>
                    Ksp = <Sci value={salt.ksp} />
                  </div>
                )}
              </dl>
            </div>
          }
          control={
            <>
              {/* The two fields are named Tala and Veldisvísir; the group carries
                  the heading, unit included, so it is read out with them. */}
              <div ref={answerRef} role="group" aria-labelledby={answerLabelId}>
                <p
                  id={answerLabelId}
                  className="mb-2 block text-sm font-semibold text-warm-700 phone:mb-1"
                >
                  Svar {asksForSolubility ? '(M)' : ''}
                </p>
                <ScientificInput
                  mantissa={mantissa}
                  exponent={exponent}
                  onMantissaChange={setMantissa}
                  onExponentChange={setExponent}
                  mantissaPlaceholder={EXAMPLE.mantissa}
                  exponentPlaceholder={EXAMPLE.exponent}
                  disabled={run.answered}
                  onSubmit={() => checkRef.current?.click()}
                />
                <p className="mt-2 text-xs text-warm-500 phone:mt-1">
                  Fyrst talan með tveimur markverðum stöfum, svo veldisvísirinn. Bæði komma og
                  punktur virka.
                </p>
              </div>
              {!run.answered && invalid && (
                <div className="mt-3 phone:mt-2">
                  <EntryAlert alertRef={alertRef} reason={invalid} empty={EMPTY} />
                </div>
              )}
            </>
          }
          verdict={
            run.answered ? (
              <div className="space-y-2">
                <FeedbackPanel
                  key={`${run.index}-${run.attempts}`}
                  feedback={{ isCorrect: run.isRight, explanation: reason }}
                  explanationView={<Unbroken text={reason} />}
                  config={{ showExplanation: true }}
                />
                {/* The way to the answer, once it is out. */}
                {final && <Working salt={salt} pure={pure} toSolubility={asksForSolubility} />}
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

/**
 * How the answer is reached, for this salt's ratio and with this problem's numbers. Each line
 * follows from the one above it, and the last one is the answer as printed.
 */
function Working({
  salt,
  pure,
  toSolubility,
}: {
  salt: Salt;
  pure: number;
  toSolubility: boolean;
}) {
  const oneToOne = salt.x === 1 && salt.y === 1;
  const ions = `${salt.x > 1 ? `(${salt.x}s)²` : 's'} · ${salt.y > 1 ? `(${salt.y}s)²` : 's'}`;
  const inS = oneToOne ? 's²' : '4s³';
  const ksp = formatScientific(salt.ksp);
  const s = formatScientific(pure, 3);
  const lines = toSolubility
    ? [
        `Ksp = ${ions} = ${inS}`,
        oneToOne ? 's = √Ksp' : 's = ∛(Ksp / 4)',
        `s = ${oneToOne ? `√(${ksp})` : `∛(${ksp} / 4)`} = ${formatScientific(pure)} M`,
      ]
    : [
        `Ksp = ${ions} = ${inS}`,
        `Ksp = ${oneToOne ? `(${s})²` : `4 · (${s})³`} = ${formatScientific(salt.ksp)}`,
      ];
  return (
    <VerdictDetail>
      <h3 className="font-semibold">Útreikningur</h3>
      <p>
        {oneToOne
          ? 'Hlutfall jónanna er 1:1, svo styrkur beggja er s.'
          : `Hlutfall jónanna er ${salt.x}:${salt.y}, svo styrkur ${
              salt.x > 1 ? salt.cation : salt.anion
            } er 2s. Kvaðratrótin á ekki við hér.`}
      </p>
      {lines.map((line) => (
        <p key={line} className="font-mono">
          {/* Broken only before an equals sign, never inside a number. */}
          {line.split(' = ').map((part, i) => (
            <span key={i}>
              {i > 0 && ' '}
              <span className="whitespace-nowrap">{i > 0 ? `= ${part}` : part}</span>
            </span>
          ))}
        </p>
      ))}
    </VerdictDetail>
  );
}
