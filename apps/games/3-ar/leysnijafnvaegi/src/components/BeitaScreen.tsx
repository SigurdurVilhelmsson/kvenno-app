import { useEffect, useRef } from 'react';

import {
  ExtraMark,
  FeedbackPanel,
  NEW_NUMBERS_NOTE,
  OptionList,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  useRunWithExtras,
  useVersions,
  VerdictDetail,
  versionAt,
  type PracticeRun,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { formatDecimal, revealSpan, useScreenTop } from '@shared/utils';

import {
  FRACTIONAL_PROBLEMS,
  MIXING_ROUNDS,
  type FractionalProblem,
  type MixingProblem,
} from '../data/problems';
import { saltBy } from '../data/salts';
import { formatScientific, kspExpression } from '../engine/ksp';
import { Sci } from './Sci';

/**
 * Part 3 — will it precipitate, and which one first?
 *
 * **The dilution is the student's to do.** Mixing 50 mL with 50 mL halves both
 * concentrations before Q can be computed, and mixing 25 mL with 75 mL does not
 * halve either of them. The old game pre-computed that step on all six of its
 * items and left a binary button (`ORPHANED_GAMES_ASSESSMENT.md:470`), which
 * removed the one part of the task students actually get wrong. Here the
 * diluted concentrations appear only once the answer is out.
 *
 * **`Hlutfelling` is Ítarefni** (Siggi's ruling, 2026-12-23: the order of
 * precipitation with the Mohr titration goes beyond the course). So the phase
 * counts its six mixing problems, `N af 6 rétt`, and the two orders follow the
 * result, marked and never counted (`useRunWithExtras`). Their point is the Mohr
 * titration: the salt with the *larger* Ksp precipitates first. A student who
 * has learned "lower Ksp comes down first" gets that one wrong, which is the
 * intention — the old game only ever posed it on pairs where the shortcut
 * happened to work.
 *
 * The loop is the shared one (`docs/game-ux-standard.md`). A tap picks, and
 * `Athuga` checks. **An item with two possible answers has one try**: yes or
 * no, and an order of two salts. The other answer is the right one, so a second
 * try would hand it over; the answer and the working come with the verdict
 * instead, and a wrong one is not counted. The order of three salts has six
 * possible answers and so a second try: its first verdict says how to work the
 * order out and does not give it.
 */

interface Props {
  /** Called with the count of the mixing problems as the result screen opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

type Item =
  { kind: 'mixing'; problem: MixingProblem } | { kind: 'fractional'; problem: FractionalProblem };

/** The problems the phase counts, in each round: will it precipitate? */
const TAUGHT: Item[][] = MIXING_ROUNDS.map((problems) =>
  problems.map((problem) => ({ kind: 'mixing' as const, problem }))
);
/** The Ítarefni problems, opened from the result and never counted: which comes down first? */
const EXTRAS: Item[] = FRACTIONAL_PROBLEMS.map((problem) => ({
  kind: 'fractional' as const,
  problem,
}));

// Each answer is centred on the label itself. The shared option sets its own text to the
// left, and a centring class handed to it through `optionClassName` loses to that one in
// the stylesheet, so the words would sit at the left edge of the button.
const YES = (
  <span className="block text-center">
    Já, <span className="whitespace-nowrap">Q &gt; Ksp</span>
  </span>
);
const NO = (
  <span className="block text-center">
    Nei, <span className="whitespace-nowrap">Q &lt; Ksp</span>
  </span>
);
/** The two answers to a mixing item, as the shared option list takes them. */
const YES_NO = [
  { id: 'true', label: YES },
  { id: 'false', label: NO },
];

/** How to work an order out, for a first wrong try at one. It does not give the order. */
const orderMethod = (ion: string) =>
  `Reiknaðu fyrir hvert efni hvaða styrk af ${ion} þarf til að Q nái Ksp. Það efni sem þarf minnstan styrk fellur út fyrst.`;

export function BeitaScreen({ onComplete, onBack }: Props) {
  const parts = useRunWithExtras(TAUGHT[0].length, EXTRAS.length);
  // `Æfa aftur` poses other mixtures; the Ítarefni problems stay as they are.
  const { round, renew } = useVersions('blöndun', parts.run.answered && !parts.inExtras);
  const { showResult, correctCount, total } = parts;

  // The result opens at its top with its heading focused, and so do a new round and the
  // Ítarefni problems.
  useScreenTop(parts.screenKey, { anyWidth: true });

  // The count is the mixing problems' and is reported once they are done. The Ítarefni
  // problems come back to the same result and change nothing.
  const taughtDone = showResult || parts.inExtras;
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (taughtDone) report.current(correctCount, total);
  }, [taughtDone, correctCount, total]);

  if (showResult) {
    return (
      <ResultScreen
        title="3. Botnfall þegar lausnum er blandað"
        correct={correctCount}
        total={total}
        onMenu={onBack}
        onAgain={() => {
          if (parts.restart().fresh) renew();
        }}
        onExtras={parts.extraCount > 0 ? parts.openExtras : undefined}
      >
        <p className="mt-4 text-sm text-warm-700">{NEW_NUMBERS_NOTE}</p>
      </ResultScreen>
    );
  }

  return (
    <BeitaRun
      key={parts.screenKey}
      run={parts.run}
      items={parts.inExtras ? EXTRAS : versionAt(TAUGHT, round)}
      onBack={onBack}
    />
  );
}

interface BeitaRunProps {
  /** The run of the part being played: the counted problems, or the Ítarefni ones. */
  run: PracticeRun;
  items: Item[];
  onBack: () => void;
}

function BeitaRun({ run, items, onBack }: BeitaRunProps) {
  // The answer to a mixing item: precipitates or not.
  const [guess, setGuess] = useKept<boolean | null>('BeitaRun.guess', null);
  // The answer to an order: the formulas, in the order they were tapped.
  const [ranking, setRanking] = useKept<string[]>('BeitaRun.ranking', []);
  const [retries, setRetries] = useKept('BeitaRun.retries', 0);
  const rootRef = useRef<HTMLDivElement>(null);
  const controlRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);

  // The phase opens at the top of its page. On a small phone that can leave
  // Athuga a few pixels under the screen, so the first problem is then moved by
  // the least that shows it whole (after the screen has been put at its top).
  useEffect(() => {
    const prompt = rootRef.current?.querySelector('[data-item-start]') ?? null;
    revealSpan(checkRef.current, [prompt]);
  }, []);

  const item = items[run.index];
  // Two possible answers: the other one is the right one, so there is one try.
  const oneTry = item.kind === 'mixing' || item.problem.candidates.length === 2;
  // The answer is out: right, printed after a second wrong try, or the one try used.
  const final = run.answered && (run.isRight || run.showAnswer || oneTry);
  const canCheck =
    item.kind === 'mixing' ? guess !== null : ranking.length === item.problem.candidates.length;

  const check = () => {
    if (run.answered || !canCheck) return;
    if (item.kind === 'mixing') {
      run.check(guess === item.problem.precipitates);
      return;
    }
    run.check(ranking.every((formula, i) => formula === item.problem.order[i].formula));
  };

  // What was tapped stays, so the student changes it.
  const retry = () => {
    run.retry();
    setRetries((n) => n + 1);
  };

  // On the last item this ends the part: the result opens, or comes back.
  const next = () => {
    run.next();
    setGuess(null);
    setRanking([]);
  };

  const toggleRank = (formula: string) => {
    setRanking(
      ranking.includes(formula) ? ranking.filter((f) => f !== formula) : [...ranking, formula]
    );
  };

  // The panel prints `Rétt!` or `Rangt`; this is the reason under it.
  const answerText =
    item.kind === 'mixing'
      ? item.problem.precipitates
        ? 'Já, Q > Ksp'
        : 'Nei, Q < Ksp'
      : item.problem.order.map((o) => o.formula).join(', ');
  const reason = run.isRight
    ? ''
    : final
      ? `Rétt svar: ${answerText}.`
      : item.kind === 'fractional'
        ? orderMethod(item.problem.sharedIonName)
        : '';

  return (
    <div ref={rootRef} className="mx-auto max-w-5xl">
      <SectionBar
        title="3. Botnfall þegar lausnum er blandað"
        onBack={onBack}
        position={{ current: run.index + 1, total: run.total }}
      />

      <div className="rounded-lg bg-white p-4 shadow-md sm:p-6 phone:p-3">
        <PracticeFrame
          itemKey={String(run.index)}
          answered={run.answered}
          retries={retries}
          retryFocus={() => controlRef.current?.querySelector('button') ?? null}
          prompt={
            item.kind === 'mixing' ? (
              <MixingPrompt problem={item.problem} />
            ) : (
              <FractionalPrompt problem={item.problem} />
            )
          }
          control={
            item.kind === 'mixing' ? (
              <div className="space-y-3 phone:space-y-2">
                {/* A reminder for the sum, beside the answer and not in the
                    problem: it goes when the working comes. */}
                {!run.answered && (
                  <p className="rounded bg-warm-50 p-2 text-xs text-warm-600">
                    Mundu að þynna fyrst. Heildarrúmmálið er{' '}
                    {formatDecimal(
                      (item.problem.cation.volume + item.problem.anion.volume) * 1000,
                      0
                    )}{' '}
                    mL.
                  </p>
                )}
                {/* Each relation is held whole, so a narrow option breaks after
                    "Já," or "Nei," and never between Q and Ksp. */}
                <OptionList
                  groupRef={controlRef}
                  label="Myndast botnfall?"
                  options={YES_NO}
                  selected={guess === null ? null : String(guess)}
                  onSelect={(id) => setGuess(id === 'true')}
                  disabled={run.answered}
                  className="grid-cols-2 gap-3"
                  optionClassName="game-btn"
                />
              </div>
            ) : (
              <div
                ref={controlRef}
                role="group"
                aria-label="Röðin sem efnin falla út í"
                className="flex flex-wrap gap-2"
              >
                {item.problem.candidates.map((c) => {
                  const position = ranking.indexOf(c.formula);
                  return (
                    <button
                      key={c.formula}
                      type="button"
                      aria-pressed={position >= 0}
                      disabled={run.answered}
                      onClick={() => toggleRank(c.formula)}
                      className={`game-btn min-h-11 rounded-lg border-2 px-4 py-3 font-mono transition-colors disabled:cursor-not-allowed ${
                        position >= 0
                          ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                          : 'border-warm-200 bg-white text-warm-700 hover:border-warm-400'
                      }`}
                    >
                      {position >= 0 && <span className="mr-2 font-bold">{position + 1}.</span>}
                      {c.formula}
                    </button>
                  );
                })}
              </div>
            )
          }
          verdict={
            run.answered ? (
              <div className="space-y-2">
                <FeedbackPanel
                  key={`${run.index}-${run.attempts}`}
                  feedback={{ isCorrect: run.isRight, explanation: reason }}
                  config={{ showExplanation: true }}
                />
                {final &&
                  (item.kind === 'mixing' ? (
                    <MixingWorking problem={item.problem} />
                  ) : (
                    <FractionalWorking problem={item.problem} />
                  ))}
              </div>
            ) : null
          }
          actions={
            <PracticeActions
              run={oneTry ? { ...run, canRetry: false } : run}
              onCheck={check}
              onRetry={retry}
              onNext={next}
              canCheck={canCheck}
              checkRef={checkRef}
            />
          }
        />
      </div>
    </div>
  );
}

function MixingPrompt({ problem }: { problem: MixingProblem }) {
  return (
    <div className="rounded-xl border-2 border-warm-200 bg-warm-50 p-4 sm:p-5 phone:p-3">
      <p className="mb-3 text-warm-800 phone:mb-2">
        Þessum lausnum er blandað saman. Fellur <span className="font-mono">{problem.formula}</span>{' '}
        út?
      </p>
      <ul className="space-y-1 font-mono text-sm text-warm-700">
        <li>
          {formatDecimal(problem.cation.volume * 1000, 0)} mL af{' '}
          <Sci value={problem.cation.concentration} unit="M" /> {problem.cation.source}
        </li>
        <li>
          {formatDecimal(problem.anion.volume * 1000, 0)} mL af{' '}
          <Sci value={problem.anion.concentration} unit="M" /> {problem.anion.source}
        </li>
      </ul>
      <p className="mt-3 font-mono text-sm text-warm-600 phone:mt-2">
        {kspExpression(saltBy(problem.formula))} = <Sci value={problem.ksp} />
      </p>
      <p className="mt-1 text-sm text-warm-600">
        Hvarfstuðullinn Q er reiknaður eins og Ksp, en úr styrk jónanna eftir blöndun.
      </p>
    </div>
  );
}

/** One line of working, which a phone breaks before an equals sign and nowhere else. */
function WorkingLine({ parts }: { parts: string[] }) {
  return (
    <p className="font-mono">
      {parts.map((part, i) => (
        <span key={i}>
          {i > 0 && ' '}
          <span className="whitespace-nowrap">{i > 0 ? `= ${part}` : part}</span>
        </span>
      ))}
    </p>
  );
}

/** `27 000`: a count to two figures, with a space between the thousands. */
const rounded = (n: number) =>
  n < 10 ? formatDecimal(n, 1) : String(Number(n.toPrecision(2))).replace(/\B(?=(\d{3})+$)/g, ' ');

/** Q against Ksp in words. Under a factor of two the number would say less than the words. */
function comparison(ratio: number): string {
  const factor = ratio > 1 ? ratio : 1 / ratio;
  const way = ratio > 1 ? 'stærra' : 'minna';
  return factor < 2
    ? `Q er lítið eitt ${way} en Ksp.`
    : `Q er um ${rounded(factor)} sinnum ${way} en Ksp.`;
}

/** The dilution, Q against Ksp, and what the problem is there to show. */
function MixingWorking({ problem }: { problem: MixingProblem }) {
  const salt = saltBy(problem.formula);
  const mL = (volume: number) => `${formatDecimal(volume * 1000, 0)} mL`;
  const total = mL(problem.cation.volume + problem.anion.volume);
  const diluted = [
    { ion: salt.cation, from: problem.cation, to: problem.diluted.cation, power: salt.x },
    { ion: salt.anion, from: problem.anion, to: problem.diluted.anion, power: salt.y },
  ];
  const inQ = diluted
    .map(({ to, power }) => (power === 1 ? formatScientific(to) : `(${formatScientific(to)})²`))
    .join(' × ');
  return (
    <VerdictDetail>
      <h3 className="font-semibold">Útreikningur</h3>
      {diluted.map(({ ion, from, to }) => (
        <WorkingLine
          key={ion}
          parts={[
            `[${ion}]`,
            `${formatScientific(from.concentration)} M × ${mL(from.volume)} / ${total}`,
            `${formatScientific(to)} M`,
          ]}
        />
      ))}
      <WorkingLine
        parts={['Q', kspExpression(salt).split(' = ')[1], inQ, formatScientific(problem.q)]}
      />
      <p className="mt-1">
        {comparison(problem.ratio)}{' '}
        <strong>{problem.precipitates ? 'Botnfall myndast.' : 'Ekkert botnfall myndast.'}</strong>
      </p>
      <p className="mt-1">{problem.context}</p>
    </VerdictDetail>
  );
}

/** The ion a salt brings to the solution, as opposed to the one that is added. */
const otherIon = (problem: FractionalProblem, formula: string) => {
  const salt = saltBy(formula);
  return problem.sharedIon === 'cation' ? salt.anion : salt.cation;
};

/** `0,0050`: a concentration to two figures, as a plain decimal. */
const twoFigures = (c: number) => formatDecimal(c, 1 - Math.floor(Math.log10(c)));

function FractionalPrompt({ problem }: { problem: FractionalProblem }) {
  return (
    <div className="rounded-xl border-2 border-warm-200 bg-warm-50 p-4 sm:p-5 phone:p-3">
      {/* The problem's kind, with the mark: it goes beyond the course. */}
      <h2 className="mb-2 font-semibold text-warm-800 phone:mb-1">
        Hlutfelling
        <ExtraMark afterWords className="ml-2 align-middle" />
      </h2>
      <p className="mb-2 text-warm-800">
        Í lausninni eru{' '}
        {problem.candidates.map((c, i) => (
          <span key={c.formula}>
            <span className="whitespace-nowrap">
              {otherIon(problem, c.formula)} ({twoFigures(c.otherIonConcentration)} M)
            </span>
            {i < problem.candidates.length - 2
              ? ', '
              : i === problem.candidates.length - 2
                ? ' og '
                : '.'}
          </span>
        ))}{' '}
        {problem.sharedIonName} er bætt hægt út í, svo söltin falla út eitt af öðru. Það heitir
        hlutfelling.
      </p>
      <p className="mb-3 text-warm-800 phone:mb-2">
        Hvert fellur út fyrst? Ýttu á söltin í réttri röð.
      </p>
      <ul className="space-y-1 font-mono text-sm text-warm-700">
        {problem.candidates.map((c) => (
          <li key={c.formula}>
            {c.formula} · Ksp = <Sci value={saltBy(c.formula).ksp} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * `[Ag⁺] = √(Ksp / [CrO₄²⁻]) = … M`. The other ion stands alone in every salt asked about, and the
 * one that is added is in the second power where the salt holds two of it.
 */
function thresholdParts(
  problem: FractionalProblem,
  { formula, threshold }: FractionalProblem['order'][number]
): string[] {
  const salt = saltBy(formula);
  const other = problem.candidates.find((c) => c.formula === formula)!.otherIonConcentration;
  const root = (problem.sharedIon === 'cation' ? salt.x : salt.y) === 2;
  const held = (text: string) => (root ? `√(${text})` : text);
  return [
    `[${problem.sharedIonName}]`,
    held(`Ksp / [${otherIon(problem, formula)}]`),
    held(`${formatScientific(salt.ksp)} / ${twoFigures(other)}`),
    `${formatScientific(threshold)} M`,
  ];
}

/** What each salt needs of the shared ion, in the order they come down. */
function FractionalWorking({ problem }: { problem: FractionalProblem }) {
  return (
    <VerdictDetail>
      <h3 className="font-semibold">Útreikningur</h3>
      <p>Styrkur {problem.sharedIonName} sem þarf til að Q nái Ksp:</p>
      <ol className="my-1 space-y-1">
        {problem.order.map((o, i) => (
          <li key={o.formula}>
            <span className="font-mono">
              {i + 1}. {o.formula}
            </span>
            <WorkingLine parts={thresholdParts(problem, o)} />
          </li>
        ))}
      </ol>
      {problem.defeatsKspOrdering && (
        <p className="mb-1">
          {problem.order[problem.order.length - 1].formula} fellur út síðast þótt það hafi lægst
          Ksp. Ksp er aðeins hægt að bera beint saman þegar hlutfall jónanna er það sama í söltunum.
        </p>
      )}
      <p>{problem.context}</p>
    </VerdictDetail>
  );
}
