import { useEffect, useMemo, useRef } from 'react';

import {
  ActionButton,
  FeedbackPanel,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  useRunRecord,
} from '@shared/components';
import { useKept, useKeptMemo } from '@shared/hooks';
import { shuffleArray, useArmedAfter, useIsWide, useScreenTop } from '@shared/utils';

import { SCENARIOS, type Scenario } from '../data/problems';
import { renderEquation, type Reaction, type Term } from '../engine/precipitation';
import { Leysnireglur } from './Leysnireglur';

/**
 * Part 3 — the whole prediction, start to finish, on a scenario the student has
 * not been walked through.
 *
 * Three steps in order: does anything precipitate, what is it, and what is the
 * nettójónajafna. Each must be right before the next opens, so the answer to
 * one cannot be read off the scaffolding of the next, and a student who slips
 * on the first still does the other two.
 *
 * **The net ionic equation is built by selecting ions, never typed**, and that
 * is a deliberate repair of a specific defect rather than a style choice.
 * `ORPHANED_GAMES_ASSESSMENT.md:326` measured the old game's free-text grader:
 * it compared the raw string against a Unicode-subscript answer, so **six of
 * its eight precipitates were unanswerable from an Icelandic keyboard** — and
 * the placeholder told the student to type `BaSO₄(s)`. Worse, `Level3.tsx:81`
 * set `isCorrect = true` on any submission at all, so the accuracy readout was
 * fiction. Selecting from a tray of the ions actually present is answerable on
 * any keyboard and is graded against a derived answer, not a stored string.
 *
 * The same shape as `1-ar/nafnakerfid`'s name builder, which is this repo's
 * precedent for the identical problem: an input a student cannot physically
 * produce is not an assessment.
 *
 * One practice run (`docs/game-ux-standard.md`), ending in `N af M rétt`:
 *
 *   - The first two steps have two options each, so a wrong one is told why
 *     and tried again (`Reyna aftur`, no `Næsta`): the step after it shows the
 *     answer anyway. A second try at two options is no evidence, so a scenario
 *     counts only when both were right at the first try.
 *   - The equation is the practice loop proper: a wrong first try is told what
 *     kind of slip it is and gets `Reyna aftur` and `Næsta`, a right second try
 *     counts, and a second wrong try prints the equation.
 *   - Where nothing precipitates the first step is the last, and its answer
 *     ends the scenario either way.
 *
 * Levels are not gated, so part 3 can be opened first. It therefore opens on a
 * short teaching page (teach before test): the three questions of a scenario, in
 * the words the scenario asks them in, each with the way to its answer. The
 * book's rules stand closed under every scenario (`Leysnireglur.tsx`).
 */

interface Props {
  /** Called once per run, as the result opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

type Step = 'predict' | 'identify' | 'build';

const TITLE = '3. Nettójónajafnan';

/** A run is every scenario, in a fixed teaching order: easy, then the traps. */
const RUN = [...SCENARIOS].sort((a, b) => {
  const order = { ledd: 0, mid: 1, thung: 2 } as const;
  return order[a.difficulty] - order[b.difficulty];
});

const QUESTION: Record<Step, string> = {
  predict: 'Myndast botnfall?',
  identify: 'Hvort efnið fellur út?',
  build: 'Hver er nettójónajafnan?',
};

/**
 * The largest coefficient a stepper reaches. At a limit its button is `aria-disabled`, not
 * `disabled`: a button that disables itself under a finger drops the focus.
 */
const MOST = 6;

const PREDICT_OPTIONS = [
  { id: 'ja', label: 'Já, botnfall myndast' },
  { id: 'nei', label: 'Nei, ekkert botnfall myndast' },
];

const ORANGE =
  'w-full rounded-xl bg-kvenno-orange-600 px-3 py-3 text-lg font-bold text-white transition-colors hover:bg-kvenno-orange-700';
const CHOSEN = 'border-kvenno-orange bg-orange-50 text-warm-900';
const UNCHOSEN = 'border-warm-200 bg-white text-warm-700 hover:bg-warm-50';

/** The precipitate, as the verdicts name it. */
const precipitateOf = (reaction: Reaction) =>
  reaction.precipitates.map((p) => p.formula).join(' og ');

/** Why the precipitate is insoluble: the row of the table, with its exceptions. */
function insolubleBecause(reaction: Reaction): string {
  const { rule } = reaction.verdicts.find((v) => !v.verdict.soluble)!.verdict;
  return `${precipitateOf(reaction)} er torleyst. ${rule.text} ${rule.exceptionText}`;
}

/** Why nothing happens: both products dissolve. */
const nothingBecause = (reaction: Reaction) =>
  `Nýju efnin tvö, ${reaction.products.map((p) => p.formula).join(' og ')}, eru bæði auðleyst, svo jónirnar fjórar eru allar meðjónir og engin nettójónajafna er til.`;

/** The sentence of a glass where nothing happens may say no more than the verdict: both dissolve. */
const repeatsVerdict = ({ context, reaction }: Scenario) =>
  !reaction.formsPrecipitate && reaction.products.every((p) => context.includes(p.formula));

/**
 * What kind of slip a wrong equation is, without giving the equation: a
 * meðjón put in, an ion of the precipitate left out, or the right ions in the
 * wrong numbers. The precipitate is named, since the step before settled it.
 */
export function equationSlip(reaction: Reaction, picks: Record<string, number>): string {
  const expected = new Map(reaction.net.left.map((t) => [t.species, t.coefficient]));
  const chosen = Object.entries(picks).filter(([, n]) => n > 0);
  if (chosen.some(([species]) => !expected.has(species))) {
    return 'Þú valdir meðjón. Jón sem er eins fyrir og eftir hvarfið á ekki heima í nettójónajöfnunni.';
  }
  if (chosen.length < expected.size) {
    return `Það vantar jón. Botnfallið ${precipitateOf(reaction)} er úr katjón og anjón og báðar þurfa að vera í jöfnunni.`;
  }
  return `Jónirnar eru réttar en stuðlarnir ekki. Formúla botnfallsins, ${precipitateOf(reaction)}, segir hve margar jónir af hvorri gerð þarf.`;
}

export function BeitaScreen({ onComplete, onBack }: Props) {
  const [showIntro, setShowIntro] = useKept('BeitaScreen.showIntro', true);
  const [index, setIndex] = useKept('BeitaScreen.index', 0);
  const [step, setStep] = useKept<Step>('BeitaScreen.step', 'predict');
  /** The option picked in one of the first two steps. */
  const [choice, setChoice] = useKept<string | null>('BeitaScreen.choice', null);
  const [picks, setPicks] = useKept<Record<string, number>>('BeitaScreen.picks', {});
  /** One of the first two steps was answered wrong: why. */
  const [gate, setGate] = useKept<string | null>('BeitaScreen.gate', null);
  /** Nothing precipitates, and the first step has been answered: right or wrong. */
  const [endedAtPredict, setEndedAtPredict] = useKept<boolean | null>(
    'BeitaScreen.endedAtPredict',
    null
  );
  const [buildAnswered, setBuildAnswered] = useKept('BeitaScreen.buildAnswered', false);
  const [buildRight, setBuildRight] = useKept('BeitaScreen.buildRight', false);
  const [buildTries, setBuildTries] = useKept('BeitaScreen.buildTries', 0);
  /** One of the first two steps took more than one try. */
  const [slipped, setSlipped] = useKept('BeitaScreen.slipped', false);
  const [retries, setRetries] = useKept('BeitaScreen.retries', 0);
  // Shown only when the run ends: no running tally (mobile-pass decision 1 (b)).
  const notes = useRunRecord(RUN.length, {
    question: (i) => RUN[i].reaction.reactants.map((r) => `${r.formula}(aq)`).join(' + '),
  });
  const { correctCount: solved } = notes;
  const [done, setDone] = useKept('BeitaScreen.done', false);

  const scenario = RUN[index];
  const { reaction } = scenario;
  const total = RUN.length;

  /** The four ions in the beaker — the tray the student builds from. */
  const tray = useMemo(
    () =>
      [
        reaction.reactants[0].cation,
        reaction.reactants[0].anion,
        reaction.reactants[1].cation,
        reaction.reactants[1].anion,
      ].map((i) => i.formula),
    [reaction]
  );

  // Every precipitating scenario is written with the precipitating cation in
  // the first bottle, so in data order the answer to "Hvort efnið fellur út?"
  // was always the left-hand button. Shuffle once per scenario; grading
  // compares formulas, so nothing else depends on the order.
  const productOptions = useKeptMemo(
    'BeitaScreen.productOptions',
    () => shuffleArray(reaction.products),
    [reaction]
  );

  const wide = useIsWide();
  useScreenTop(showIntro ? 'intro' : done ? 'done' : 'play', { anyWidth: true });

  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(solved, total);
  }, [done, solved, total]);

  const controlRef = useRef<HTMLDivElement>(null);

  const answeredFinal = endedAtPredict !== null || buildAnswered;
  const canRetryBuild = buildAnswered && !buildRight && buildTries === 1;
  const ended = endedAtPredict !== null || (buildAnswered && !canRetryBuild);
  const isRight = endedAtPredict === true || (buildAnswered && buildRight);
  const isLast = notes.following(index) === null;

  // A step's options and steppers, and its `Athuga`, take no press within
  // 400 ms of appearing where the last step's button was, and `Reyna aftur`
  // none within 400 ms of taking `Athuga`'s place: a double tap answers one
  // thing, not two.
  const armKey = `${index}:${step}:${retries}:${gate !== null}:${answeredFinal}:${buildTries}`;
  const armed = useArmedAfter(400, armKey);

  const startItem = (nextIndex: number) => {
    setIndex(nextIndex);
    setStep('predict');
    setChoice(null);
    setPicks({});
    setGate(null);
    setEndedAtPredict(null);
    setBuildAnswered(false);
    setBuildRight(false);
    setBuildTries(0);
    setSlipped(false);
  };

  const checkStep = () => {
    if (choice === null) return;
    if (step === 'predict') {
      const said = choice === 'ja';
      if (said !== reaction.formsPrecipitate) {
        if (reaction.formsPrecipitate) {
          setGate('Það myndast botnfall hér: annað efnanna sem jónirnar geta myndað er torleyst.');
          setSlipped(true);
        } else {
          setEndedAtPredict(false);
          notes.note(index, { right: false });
        }
        return;
      }
      if (!reaction.formsPrecipitate) {
        setEndedAtPredict(true);
        notes.note(index, { right: true });
        return;
      }
      setStep('identify');
      setChoice(null);
      return;
    }
    if (reaction.precipitates.some((p) => p.formula === choice)) {
      setStep('build');
      return;
    }
    const picked = reaction.verdicts.find((v) => v.salt.formula === choice)!;
    setGate(`${choice} er auðleyst. ${picked.verdict.rule.text}`);
    setSlipped(true);
  };

  const retryStep = () => {
    setGate(null);
    setChoice(null);
    setRetries((n) => n + 1);
  };

  const checkBuild = () => {
    const expected = reaction.net.left;
    const chosen = Object.entries(picks).filter(([, n]) => n > 0);
    const right =
      chosen.length === expected.length &&
      expected.every((t) => picks[t.species] === t.coefficient);
    setBuildAnswered(true);
    setBuildRight(right);
    setBuildTries((n) => n + 1);
    // Right before the equation was printed, with both steps before it right
    // at the first try.
    notes.note(index, { right: right && !slipped, tried: buildTries > 0 });
  };

  const retryBuild = () => {
    setBuildAnswered(false);
    setRetries((n) => n + 1);
  };

  const next = () => {
    const to = notes.following(index);
    if (to === null) setDone(true);
    else startItem(to);
  };

  const bump = (species: string, delta: number) =>
    setPicks({ ...picks, [species]: Math.max(0, Math.min(MOST, (picks[species] ?? 0) + delta)) });

  if (showIntro) {
    return (
      <div className="mx-auto max-w-lg">
        <SectionBar title={TITLE} onBack={onBack} />
        <div className="mb-4 rounded-xl bg-white p-4 shadow-md sm:p-6 phone:mb-3 phone:p-3">
          <h2 className="mb-2 text-lg font-bold text-warm-800">Spáðu fyrir um hvarfið</h2>
          <p className="text-sm text-warm-700">
            Í hverju dæmi er tveimur lausnum hellt saman og þú svarar allt að þremur spurningum.
          </p>
          <ol className="mt-3 space-y-3 text-sm text-warm-700 phone:space-y-2">
            <li>
              <strong className="block text-warm-800">1. {QUESTION.predict}</strong>
              Skoðaðu jónirnar fjórar og paraðu þær á hinn veginn. Botnfall myndast ef annað nýja
              efnið er torleyst samkvæmt leysnireglunum.
            </li>
            <li>
              <strong className="block text-warm-800">2. {QUESTION.identify}</strong>
              Torleysta efnið er botnfallið.
            </li>
            <li>
              <strong className="block text-warm-800">3. {QUESTION.build}</strong>
              Hún sýnir aðeins jónirnar sem mynda botnfallið. Hinar eru meðjónir: þær eru eins
              beggja vegna örvarinnar og styttast út.
            </li>
          </ol>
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
        correct={solved}
        total={total}
        onMenu={onBack}
        onAgain={() => {
          startItem(notes.restart().index);
          setDone(false);
        }}
      />
    );
  }

  // What the steps behind this one settled. The lines stay until the scenario
  // changes, so nothing above the control moves when `Athuga` is pressed. On a
  // laptop the prompt is set a little closer, so the longest verdict under it
  // (the equation printed, the rule with its exceptions and the story) ends
  // above the foot of a 1366 by 768 screen.
  const settled = [
    step !== 'predict' ? 'Botnfall myndast.' : null,
    step === 'build' ? `${precipitateOf(reaction)} fellur út.` : null,
  ].filter((line): line is string => line !== null);

  const prompt = (
    <>
      <div
        className={`rounded-lg border-2 border-warm-200 bg-warm-50 text-center phone:p-3 ${wide ? 'p-4' : 'p-5'}`}
      >
        <p className="font-mono text-xl text-warm-900 phone:text-lg">
          {reaction.reactants[0].formula}(aq) + {reaction.reactants[1].formula}(aq)
        </p>
        {/* The tray under the last question lists the same four ions, so a
            phone, where that step is the tallest, leaves this line out there. */}
        <p
          className={`mt-2 text-sm text-warm-600 phone:mt-1 ${step === 'build' ? 'phone:hidden' : ''}`}
        >
          Jónir í glasinu: <span className="font-mono">{tray.join(', ')}</span>
        </p>
      </div>
      {settled.length > 0 && (
        <ul
          className={`space-y-0.5 text-sm font-semibold text-green-700 phone:mt-2 phone:flex phone:flex-wrap phone:gap-x-3 phone:space-y-0 ${wide ? 'mt-2' : 'mt-3'}`}
        >
          {settled.map((line) => (
            <li key={line}>✓ {line}</li>
          ))}
        </ul>
      )}
      <p className={`font-semibold text-warm-800 phone:mt-2 ${wide ? 'mt-2' : 'mt-3'}`}>
        {QUESTION[step]}
      </p>
    </>
  );

  const options =
    step === 'predict'
      ? PREDICT_OPTIONS
      : productOptions.map((p) => ({ id: p.formula, label: p.formula }));

  const control =
    step === 'build' ? (
      <div ref={controlRef} tabIndex={-1} className="outline-none">
        <p className="mb-4 text-sm text-warm-600 phone:mb-2">
          Settu réttan stuðul á jónirnar sem mynda botnfallið. Hafðu meðjónirnar á núlli.
        </p>

        {/* On a phone two ions to a row, so the four rows are two; on a
            portrait phone each stepper goes under its ion to fit. */}
        <div className="mb-4 space-y-2 phone:mb-2 phone:grid phone:grid-cols-2 phone:gap-2 phone:space-y-0">
          {tray.map((species) => (
            <div
              key={species}
              className="flex items-center justify-between gap-2 rounded-lg border-2 border-warm-200 bg-white px-2 py-2 sm:px-3 max-sm:min-w-0 max-sm:flex-col max-sm:gap-1 max-sm:px-1 max-sm:py-1.5"
            >
              <span className="min-w-0 font-mono text-lg text-warm-800">{species}(aq)</span>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  aria-label={`Fækka ${species}`}
                  disabled={buildAnswered}
                  aria-disabled={!picks[species]}
                  onClick={armed(() => bump(species, -1))}
                  className="game-btn h-8 w-8 rounded border border-warm-300 text-warm-700 hover:bg-warm-100 disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 pointer-coarse:h-11 pointer-coarse:w-11"
                >
                  −
                </button>
                <span className="w-6 text-center font-mono text-lg">{picks[species] ?? 0}</span>
                <button
                  type="button"
                  aria-label={`Fjölga ${species}`}
                  disabled={buildAnswered}
                  aria-disabled={picks[species] === MOST}
                  onClick={armed(() => bump(species, 1))}
                  className="game-btn h-8 w-8 rounded border border-warm-300 text-warm-700 hover:bg-warm-100 disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 pointer-coarse:h-11 pointer-coarse:w-11"
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-lg bg-warm-50 p-3 font-mono text-sm text-warm-800 phone:p-2">
          {preview(picks)} → {precipitateOf(reaction)}(s)
        </div>
      </div>
    ) : (
      <div
        ref={controlRef}
        role="radiogroup"
        tabIndex={-1}
        aria-label={QUESTION[step]}
        className="flex gap-2 outline-none sm:gap-3"
      >
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={choice === option.id}
            disabled={gate !== null || ended}
            onClick={armed(() => setChoice(option.id))}
            className={`game-btn flex-1 rounded-lg border-2 px-2 py-3 font-semibold disabled:cursor-not-allowed sm:px-4 pointer-coarse:min-h-11 ${
              step === 'identify' ? 'font-mono text-lg' : ''
            } ${choice === option.id ? CHOSEN : UNCHOSEN}`}
          >
            {option.label}
          </button>
        ))}
      </div>
    );

  // The panel prints the verdict itself, `Rétt!` or `Rangt`; this is the reason
  // under it. A step that is tried again, and a first wrong equation, are told
  // what is wrong and never the answer.
  // It is worked out only once there is a verdict to show: a scenario with no
  // precipitate has no insoluble product to give a reason for.
  const explanation = (): string => {
    if (gate) return gate;
    if (endedAtPredict !== null) {
      return `${endedAtPredict ? '' : 'Ekkert botnfall myndast hér. '}${nothingBecause(reaction)}`;
    }
    if (buildRight) return insolubleBecause(reaction);
    if (canRetryBuild) return equationSlip(reaction, picks);
    return `Rétt jafna: ${renderEquation(reaction.net)}. ${insolubleBecause(reaction)}`;
  };

  const verdict =
    gate !== null || answeredFinal ? (
      <div className="space-y-2">
        <FeedbackPanel
          key={armKey}
          feedback={{ isCorrect: gate === null && isRight, explanation: explanation() }}
          config={{ showExplanation: true }}
        />
        {ended && (reaction.formsPrecipitate || !repeatsVerdict(scenario)) && (
          <div
            className={`space-y-1 rounded-lg border border-warm-200 bg-warm-50 text-sm text-warm-700 phone:p-2 ${wide ? 'p-2' : 'p-3'}`}
          >
            {buildRight && (
              <p className="font-mono text-warm-900">{renderEquation(reaction.net)}</p>
            )}
            {reaction.formsPrecipitate && (
              <p>Meðjónir: {reaction.spectators.map((s) => s.formula).join(', ')}</p>
            )}
            {!repeatsVerdict(scenario) && <p>{scenario.context}</p>}
          </div>
        )}
      </div>
    ) : null;

  const actions =
    step === 'build' || endedAtPredict !== null ? (
      <PracticeActions
        run={{ answered: answeredFinal, canRetry: canRetryBuild, isLast, armKey }}
        onCheck={armed(checkBuild)}
        onRetry={retryBuild}
        onNext={next}
        canCheck={Object.values(picks).some((n) => n > 0)}
      />
    ) : (
      // A step that must be right before the next opens: a wrong answer is
      // tried again, and there is no `Næsta`.
      <div className="flex gap-3 phone:gap-2">
        {gate !== null ? (
          <ActionButton key="retry" kind="help" onClick={armed(retryStep)}>
            Reyna aftur
          </ActionButton>
        ) : (
          <ActionButton key="check" onClick={armed(checkStep)} disabled={choice === null}>
            Athuga
          </ActionButton>
        )}
      </div>
    );

  return (
    <div className={`mx-auto ${wide ? 'max-w-5xl' : 'max-w-3xl'}`}>
      <SectionBar title={TITLE} onBack={onBack} position={{ current: index + 1, total }} />

      <div className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
        <PracticeFrame
          itemKey={`${index}:${step}`}
          answered={gate !== null || answeredFinal}
          retries={retries}
          retryFocus={() => controlRef.current}
          prompt={prompt}
          control={control}
          verdict={verdict}
          actions={actions}
        />
      </div>
      <Leysnireglur className="mt-4 phone:mt-3" />
    </div>
  );
}

/** What the student has built so far, rendered the way the answer will be. */
function preview(picks: Record<string, number>): string {
  const terms: Term[] = Object.entries(picks)
    .filter(([, n]) => n > 0)
    .map(([species, coefficient]) => ({ species, coefficient, state: 'aq' as const }));
  if (terms.length === 0) return '…';
  return terms
    .map((t) => `${t.coefficient === 1 ? '' : t.coefficient}${t.species}(aq)`)
    .join(' + ');
}
