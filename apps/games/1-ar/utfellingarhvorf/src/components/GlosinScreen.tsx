import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import {
  LabAction,
  LabBench,
  PracticeActions,
  ResultScreen,
  SectionBar,
  Verdict,
  VerdictDetail,
  usePracticeRun,
  useRetryFocus,
} from '@shared/components';
import {
  revealSpan,
  useIsWide,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import {
  arrangement,
  givesSolid,
  GLASS_LETTERS,
  judge,
  PUZZLES,
  solidsByReagent,
  testsThatAlwaysSuffice,
  type Naming,
} from '../data/glosin';
import { SOLUBILITY_RULES } from '../data/ions';

/**
 * Hvað er í glösunum? The last application of the solubility rules.
 *
 * The glasses have lost their labels. The student pours a labelled solution
 * into a sample from a glass, sees whether a solid forms, and says what each
 * glass holds. Nothing on the screen names a solid or a rule until the answer
 * is out: a test shows a cloudy glass or a clear one, as a real one would.
 *
 * A bench in the terms of `docs/game-ux-standard.md`. The table is the
 * apparatus and the record at once, since what a test gave stays in its cell,
 * and the name of each glass is chosen at the end of its row, beside the
 * evidence it is read from. Pouring is the sky-blue `LabAction`; `Athuga` marks
 * the names, with two tries, and the bench stays live between them.
 *
 * Once the answer is out the table is the answer: every cell shows what its
 * test gives, poured or not, and each row ends in what the glass held. The
 * verdict then needs few words, which is what lets it share a laptop's screen
 * with the table.
 */

export const GLOSIN_TITLE = 'Hvað er í glösunum?';

interface Props {
  /** How many runs this browser has finished: it settles which glass holds what. */
  round: number;
  /** Called once per run, as the result opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

type Cell = [glass: number, reagent: number];

/**
 * A row of the table: full touch size under a finger, a little lower under a
 * mouse, which is what lets four glasses and their verdict share a laptop's
 * screen.
 */
const ROW = 'min-h-10 pointer-coarse:min-h-11';

const untested = (puzzleIndex: number): boolean[][] =>
  PUZZLES[puzzleIndex].unknowns.map(() => PUZZLES[puzzleIndex].reagents.map(() => false));
const unnamed = (puzzleIndex: number): Naming => PUZZLES[puzzleIndex].unknowns.map(() => null);

const list = (parts: string[]): string =>
  parts.length < 2
    ? parts.join('')
    : `${parts.slice(0, -1).join(', ')} og ${parts[parts.length - 1]}`;

/** The small glass in a cell: the same three looks as the beakers of Kanna. */
function Tube({ tone, small }: { tone: 'clear' | 'solid' | 'untested'; small?: boolean }) {
  const liquid =
    tone === 'solid' ? 'bg-amber-200' : tone === 'clear' ? 'bg-sky-100' : 'bg-warm-100';
  return (
    <span
      aria-hidden="true"
      className={`relative block shrink-0 overflow-hidden rounded-b-md border-2 border-t-0 border-warm-400 ${
        small ? 'h-4 w-3' : 'mx-auto h-7 w-5'
      }`}
    >
      <span className={`absolute inset-x-0 bottom-0 ${small ? 'h-3' : 'h-5'} ${liquid}`} />
      {tone === 'solid' && (
        <span className={`absolute inset-x-0 bottom-0 bg-amber-600/80 ${small ? 'h-1' : 'h-2'}`} />
      )}
    </span>
  );
}

export function GlosinScreen({ round, onComplete, onBack }: Props) {
  const run = usePracticeRun(PUZZLES.length);
  const wide = useIsWide();
  const { index, answered, done, correctCount, total } = run;
  const puzzle = PUZZLES[index];

  // The glasses of a run stay as they were when it began: the count the menu
  // keeps goes up as the result opens, and the result's "again" starts from it.
  const [runRound, setRunRound] = useState(round);
  const held = useMemo(() => arrangement(index, runRound), [index, runRound]);

  const [tested, setTested] = useState(() => untested(0));
  const [picked, setPicked] = useState<Cell | null>(null);
  const [last, setLast] = useState<Cell | null>(null);
  const [named, setNamed] = useState<Naming>(() => unnamed(0));
  // A solution named for two glasses is asked about here, and no try is used.
  const [asking, setAsking] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);

  const start = (puzzleIndex: number) => {
    setTested(untested(puzzleIndex));
    setPicked(null);
    setLast(null);
    setNamed(unnamed(puzzleIndex));
    setAsking(null);
    setCorrect(0);
  };

  const cardRef = useItemTop<HTMLDivElement>(index, { gap: 0 });
  useScreenTop(done ? 'done' : 'play');
  const promptRef = useRef<HTMLParagraphElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  useRevealAfterCommit(answered, () => ({
    bottom: nextRef.current,
    tops: [promptRef.current, tableRef.current, feedbackRef.current],
    focus: feedbackRef.current,
  }));
  // "Reyna aftur" takes the verdict away; focus goes back to the table.
  const [retries, setRetries] = useState(0);
  useRetryFocus(retries, () => ({
    bottom: checkRef.current,
    tops: [promptRef.current, tableRef.current],
    focus: tableRef.current,
  }));
  // The line that asks again must not push Athuga under the screen.
  useLayoutEffect(() => {
    if (asking === null) return;
    revealSpan(checkRef.current, [promptRef.current, tableRef.current]);
  }, [asking]);

  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  if (done) {
    return (
      <ResultScreen
        title={GLOSIN_TITLE}
        correct={correctCount}
        total={total}
        onMenu={onBack}
        onAgain={() => {
          setRunRound(round);
          start(0);
          run.restart();
        }}
      />
    );
  }

  const letter = (glass: number) => GLASS_LETTERS[glass];
  const solidAt = ([glass, r]: Cell) => givesSolid(puzzle, held[glass], r);
  const where = ([glass, r]: Cell) =>
    `${puzzle.reagents[r].formula} í sýni úr glasi ${letter(glass)}`;
  const isPicked = (glass: number, r: number) =>
    picked !== null && picked[0] === glass && picked[1] === r;
  const tests = tested.flat().filter(Boolean).length;

  const pour = () => {
    if (picked === null || answered) return;
    const [glass, r] = picked;
    setTested(tested.map((row, g) => row.map((was, c) => was || (g === glass && c === r))));
    setLast(picked);
    setPicked(null);
  };

  const name = (glass: number, solution: number | null) => {
    setNamed(named.map((was, g) => (g === glass ? solution : was)));
    setAsking(null);
  };

  const canCheck = named.every((solution) => solution !== null);
  const check = () => {
    if (answered || !canCheck) return;
    const result = judge(held, named);
    if (result.kind === 'twice') {
      setAsking(result.solution);
      return;
    }
    setAsking(null);
    setCorrect(result.correct);
    run.check(result.right);
  };
  const retry = () => {
    run.retry();
    setRetries((n) => n + 1);
  };
  const next = () => {
    if (!run.isLast) start(index + 1);
    run.next();
  };

  const status = picked
    ? `Valið: ${where(picked)}.`
    : last
      ? `${where(last)}: ${
          solidAt(last) ? 'botnfall myndast' : 'ekkert botnfall, lausnin er áfram tær'
        }.`
      : 'Veldu reit í töflunni, glas og merkta lausn, og helltu saman.';

  const glasses = held.length;
  // The names are marked and no try is left to use: the table shows the answer.
  const settled = answered && (run.isRight || run.showAnswer);
  // One short paragraph: on a phone the table, the pouring and Athuga share the screen with it.
  const task = (
    <p ref={promptRef}>
      <strong className="font-semibold">
        Í glösunum eru {list(puzzle.unknowns.map((solution) => solution.formula))}, ein lausn í
        hverju.
      </strong>{' '}
      Finndu hvað er í hverju glasi, í sem fæstum prófunum.
    </p>
  );

  const apparatus = (
    <div
      ref={tableRef}
      role="group"
      tabIndex={-1}
      aria-label="Glösin og prófanirnar"
      className="outline-none"
      data-glosin-table
    >
      <table className="w-full table-fixed border-separate border-spacing-1 phone:border-spacing-0.5">
        <caption className="sr-only">
          Glösin í röðum og merktu lausnirnar í dálkum. Aftast velur þú hvað er í glasinu.
        </caption>
        <colgroup>
          <col className="w-12 phone:w-6" />
          {puzzle.reagents.map((reagent) => (
            <col key={reagent.formula} />
          ))}
          <col className="w-36 phone:w-[6.75rem]" />
        </colgroup>
        <thead>
          <tr>
            <th scope="col" className="text-left text-xs font-semibold text-warm-600">
              {/* One letter wide on a phone: the word would break there. */}
              <span className="phone:sr-only">Glas</span>
            </th>
            {puzzle.reagents.map((reagent) => (
              <th
                key={reagent.formula}
                scope="col"
                className="whitespace-nowrap px-0 pb-1 font-mono text-sm font-semibold text-warm-800 phone:text-[13px]"
              >
                {reagent.formula}
              </th>
            ))}
            <th scope="col" className="text-xs font-semibold text-warm-600">
              Í glasinu er
            </th>
          </tr>
        </thead>
        <tbody>
          {held.map((_, glass) => (
            <tr key={glass}>
              <th scope="row" className="text-left text-lg font-bold text-warm-800">
                <span className="sr-only">Glas </span>
                {letter(glass)}
              </th>
              {puzzle.reagents.map((reagent, r) => {
                const cell = `Glas ${letter(glass)}, ${reagent.formula}`;
                if (tested[glass][r] || settled) {
                  const solid = solidAt([glass, r]);
                  return (
                    <td key={reagent.formula}>
                      <span
                        role="img"
                        aria-label={`${cell}: ${solid ? 'botnfall' : 'tær lausn'}`}
                        data-glosin-cell={solid ? 'botnfall' : 'taert'}
                        data-glosin-poured={tested[glass][r] ? '' : undefined}
                        className={`flex ${ROW} items-center justify-center rounded-lg border-2 ${
                          tested[glass][r] ? '' : 'border-dashed'
                        } ${solid ? 'border-amber-300 bg-amber-50' : 'border-sky-200 bg-sky-50'}`}
                      >
                        <Tube tone={solid ? 'solid' : 'clear'} />
                      </span>
                    </td>
                  );
                }
                return (
                  <td key={reagent.formula}>
                    <button
                      type="button"
                      aria-pressed={isPicked(glass, r)}
                      aria-label={`${cell}: óprófað`}
                      data-glosin-cell="oprofad"
                      disabled={answered}
                      onClick={() => setPicked(isPicked(glass, r) ? null : [glass, r])}
                      className={`game-btn flex ${ROW} w-full items-center justify-center rounded-lg border-2 border-dashed disabled:cursor-not-allowed disabled:opacity-60 ${
                        isPicked(glass, r)
                          ? 'border-solid border-kvenno-orange bg-orange-50'
                          : 'border-warm-300 bg-white hover:bg-warm-50'
                      }`}
                    >
                      <Tube tone="untested" />
                    </button>
                  </td>
                );
              })}
              <td>
                {settled ? (
                  <span
                    data-glosin-held
                    className={`flex ${ROW} flex-col items-center justify-center rounded-lg bg-warm-50 px-1 text-center leading-tight`}
                  >
                    <span className="font-mono text-sm font-semibold text-warm-900">
                      {puzzle.unknowns[held[glass]].formula}
                    </span>
                    {named[glass] !== held[glass] && named[glass] !== null && (
                      <span className="text-[11px] text-warm-600">
                        ekki{' '}
                        <span className="font-mono">{puzzle.unknowns[named[glass]].formula}</span>
                      </span>
                    )}
                  </span>
                ) : (
                  <select
                    aria-label={`Lausnin í glasi ${letter(glass)}`}
                    value={named[glass] ?? ''}
                    onChange={(event) =>
                      name(glass, event.target.value === '' ? null : Number(event.target.value))
                    }
                    disabled={answered}
                    className={`${ROW} w-full min-w-0 rounded-lg border-2 border-warm-300 bg-white px-1 py-1.5 font-mono text-sm text-warm-900 disabled:bg-warm-50 disabled:text-warm-700`}
                  >
                    <option value="">Veldu</option>
                    {puzzle.unknowns.map((solution, u) => (
                      <option key={solution.formula} value={u}>
                        {solution.formula}
                      </option>
                    ))}
                  </select>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1 text-xs text-warm-600">
        <span className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <Tube tone="clear" small /> tær lausn
          </span>
          <span className="flex items-center gap-1">
            <Tube tone="solid" small /> botnfall
          </span>
          {settled && tested.some((row) => row.includes(false)) && (
            <span className="flex items-center gap-1" data-glosin-unpoured>
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 rounded border-2 border-dashed border-warm-400"
              />{' '}
              ekki prófað
            </span>
          )}
        </span>
        <span data-glosin-tests>Prófanir: {tests}</span>
      </div>
    </div>
  );

  const used =
    tests === 0
      ? 'Þú merktir glösin án þess að prófa.'
      : `Þú notaðir ${tests} ${tests === 1 ? 'prófun' : 'prófanir'}.`;

  // What the table now shows, in words: the solid each labelled solution gives,
  // and after a right answer how few tests would have done.
  const detail = settled && (
    <VerdictDetail>
      <ul className="space-y-0.5" data-glosin-solids>
        {solidsByReagent(puzzle).map((row) => (
          <li key={row.reagent}>
            Botnfall með <span className="font-mono">{row.reagent}</span>:{' '}
            <span className="font-mono">{list(row.solids)}</span>.
          </li>
        ))}
      </ul>
      {run.isRight && (
        <p className="mt-2" data-glosin-enough>
          {used} {testsThatAlwaysSuffice(puzzle)} vel valdar prófanir duga alltaf, hvernig sem
          lausnirnar lenda í glösunum.
        </p>
      )}
    </VerdictDetail>
  );

  // Nothing is left to pour once the table shows the answer, so the pouring
  // leaves the bench. On a laptop its place beside the table is taken by the
  // detail, so the verdict under the table stays short enough for the screen;
  // on a phone the detail follows the verdict.
  const controls = settled ? (
    wide && detail
  ) : (
    <>
      <LabAction
        onClick={pour}
        aria-disabled={picked === null || answered}
        className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
      >
        Helltu saman
      </LabAction>
      <p role="status" className="min-h-10 text-sm text-warm-700" data-glosin-status>
        {status}
      </p>
      {asking !== null && !answered && (
        <div
          role="alert"
          className="rounded-lg border-2 border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 phone:p-2.5"
        >
          {puzzle.unknowns[asking].formula} er valið fyrir tvö glös. Hver lausn er aðeins í einu
          glasi.
        </div>
      )}
    </>
  );

  // The panel prints `Rétt!` or `Rangt` itself; this is the reason under it. A
  // first wrong try hears how many glasses are right, never which.
  const counted =
    correct === 0
      ? 'Ekkert glas er rétt merkt.'
      : `${correct} af ${glasses} glösum ${correct === 1 ? 'er' : 'eru'} rétt merkt.`;
  const reason = run.isRight
    ? 'Öll glösin eru rétt merkt.'
    : run.showAnswer
      ? 'Taflan sýnir nú hvað var í hverju glasi og hvar botnfall myndast.'
      : `${counted} Berðu prófanirnar saman við leysnireglurnar. Þú mátt prófa meira.`;

  const feedback = answered && (
    <Verdict groupRef={feedbackRef} right={run.isRight} reason={reason}>
      {!wide && detail}
    </Verdict>
  );

  const actions = (
    <PracticeActions
      run={run}
      onCheck={check}
      onRetry={retry}
      onNext={next}
      canCheck={canCheck}
      checkRef={checkRef}
      nextRef={nextRef}
    />
  );

  // The book's table, to read the tests against: closed until it is wanted.
  const rules = (
    <details className="rounded-lg border border-warm-200 bg-white p-4 phone:p-3">
      <summary className="cursor-pointer font-semibold text-warm-800 pointer-coarse:-my-2.5 pointer-coarse:py-2.5">
        Leysnireglurnar
      </summary>
      <ul className="mt-3 space-y-2 text-sm text-warm-700">
        {SOLUBILITY_RULES.map((rule) => (
          <li key={rule.id} className="border-l-4 border-warm-200 pl-3">
            <span className={rule.soluble ? 'text-sky-800' : 'text-amber-800'}>{rule.text}</span>{' '}
            <span className="text-warm-500">{rule.exceptionText}</span>
          </li>
        ))}
      </ul>
    </details>
  );

  // Rendered inside the game's <main>, with no game header over it: no page frame here.
  return (
    <div className="mx-auto max-w-4xl">
      <SectionBar title={GLOSIN_TITLE} onBack={onBack} position={{ current: index + 1, total }} />
      <div ref={cardRef}>
        <LabBench
          task={task}
          apparatus={apparatus}
          apparatusLabel="Glösin"
          controls={controls}
          feedback={feedback}
          actions={actions}
          record={rules}
        />
      </div>
    </div>
  );
}
