import { useRef } from 'react';

import {
  ActionButton,
  FeedbackPanel,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  useRunRecord,
  useVersions,
  versionAt,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  DECIMAL_INPUT_PROPS,
  formatDecimal,
  parseStudentNumber,
  useArmedAfter,
  useArmedSince,
  useIsWide,
  useScreenTop,
  isEnterPress,
} from '@shared/utils';

import { AEFA_ITEMS, AEFA_ROUNDS, PERCENT_TABLES } from './aefaItems';
import { OTHER_COMPOUNDS_NOTE } from './beitaItems';
import { MolarMasses } from './MolarMasses';

/**
 * Part 2 — the student fills a table, one column at a time, compound by compound:
 * the three of prósentusamsetning first (the book's order, `ch03/m68702`), then
 * the reynsluformúlur. One practice run on the platform's one interface
 * (`docs/game-ux-standard.md`), ending in `N af M rétt`.
 *
 * This is the shape `ORPHANED_GAMES_ASSESSMENT.md:544` asked for: the old
 * game's step table "inverted into a live table the student fills column by
 * column", which "makes per-step diagnosis possible". Nothing is shown before
 * it is earned. A column opens only once the one before it is right, so a
 * wrong mole count cannot silently poison the ratio, and the verdict can say
 * which column went wrong.
 *
 * Each column is a step committed with `Athuga`:
 *
 *   - A column that is not the last must be right before the next opens, so a
 *     wrong one has `Reyna aftur` and no `Næsta`. A right one opens the next
 *     column at once, with a line saying so.
 *   - The last column ends the item as every practice item ends: `Rétt!` or
 *     `Rangt`, a second try, then the answer and `Næsta`.
 *   - A wrong column is answered in two tiers (decisions item 46, option b):
 *     the first wrong try marks which cells are wrong and gives the column's
 *     hint, and only a second wrong try prints `rétt: x` beside them. A typed
 *     number cannot be found by trying, so a column that must be right prints
 *     its values too; the compound then no longer counts.
 *
 * A compound counts when no column had its values printed. No timer.
 */

interface Props {
  /** Called once per run, as the result opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

const TITLE = '2. Reikna reynsluformúlu';

function close(got: number, want: number, tolerance: number): boolean {
  if (!Number.isFinite(got)) return false;
  return Math.abs(got - want) <= Math.abs(want) * tolerance;
}

export function AefaScreen({ onComplete, onBack }: Props) {
  const total = AEFA_ITEMS.length;
  const [index, setIndex] = useKept('AefaScreen.index', 0);
  const [columnIndex, setColumnIndex] = useKept('AefaScreen.columnIndex', 0);
  const [entries, setEntries] = useKept<Record<string, string>>('AefaScreen.entries', {});
  // The last check of the column on screen: the fields that were wrong.
  const [wrong, setWrong] = useKept<string[] | null>('AefaScreen.wrong', null);
  // Of those, the ones not changed since. They keep their mark after
  // `Reyna aftur`, so the student still sees which field to change.
  const [flagged, setFlagged] = useKept<string[]>('AefaScreen.flagged', []);
  const [answered, setAnswered] = useKept('AefaScreen.answered', false);
  // Wrong tries on the column on screen; the right values show from the second.
  const [wrongTries, setWrongTries] = useKept('AefaScreen.wrongTries', 0);
  // A column of this compound has had its values printed.
  const [printed, setPrinted] = useKept('AefaScreen.printed', false);
  // The column just passed, named in the line that opens the next one. The
  // line stays while that column is on screen: taking it away at Athuga would
  // move the fields under the student's finger.
  const [passed, setPassed] = useKept<string | null>('AefaScreen.passed', null);
  const [retries, setRetries] = useKept('AefaScreen.retries', 0);
  const { round, renew } = useVersions('aefa', answered);
  const items = versionAt(AEFA_ROUNDS, round);
  const notes = useRunRecord(total, { question: (i) => items[i].name });
  const { correctCount } = notes;
  const [done, setDone] = useKept('AefaScreen.done', false);

  const wide = useIsWide();
  useScreenTop(done ? 'done' : 'play', { anyWidth: true });

  // `Reyna aftur` hands focus back to the field with the answer still in it:
  // a second Enter within 400 ms would check the same answer and spend the
  // second try, as a second tap on the button would but for its own guard.
  const afterRetry = useArmedSince(400);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const item = items[index];
  const column = item.columns[columnIndex];
  const lastColumn = columnIndex + 1 === item.columns.length;
  const showValues = wrongTries >= 2;
  const isRight = answered && wrong?.length === 0;
  const filled = item.rows.every((el) => (entries[el] ?? '').trim() !== '');

  // A double tap on Athuga must not press what takes its place, and one on
  // `Reyna aftur` must not check the same wrong numbers a second time.
  const armKey = `${index}:${columnIndex}:${answered}:${wrongTries}:${retries}`;
  const armed = useArmedAfter(400, armKey);

  const openColumn = (next: number) => {
    setColumnIndex(next);
    setEntries({});
    setWrong(null);
    setFlagged([]);
    setAnswered(false);
    setWrongTries(0);
  };

  const submit = () => {
    if (!filled || answered) return;
    const missed = item.rows.filter(
      (el) => !close(parseStudentNumber(entries[el] ?? ''), column.expected(el), item.tolerance)
    );
    if (missed.length === 0 && !lastColumn) {
      // The next column shows these values beside its own fields, so a right
      // column needs no verdict of its own: the next one opens.
      setPassed(column.label);
      openColumn(columnIndex + 1);
      return;
    }
    setWrong(missed);
    setFlagged(missed);
    setAnswered(true);
    if (missed.length === 0) {
      const tried = notes.record.items[index] !== undefined;
      notes.note(index, { right: true, told: printed, tried });
      return;
    }
    notes.note(index, { right: false });
    setWrongTries(wrongTries + 1);
    if (wrongTries + 1 >= 2) setPrinted(true);
  };

  const retry = () => {
    afterRetry.mark();
    setAnswered(false);
    setRetries((n) => n + 1);
  };

  const openItem = (next: number) => {
    setIndex(next);
    setPrinted(false);
    setPassed(null);
    openColumn(0);
  };

  const next = () => {
    const to = notes.following(index);
    if (to === null) {
      // The result is recorded as its screen opens.
      onComplete(correctCount, total);
      setDone(true);
      return;
    }
    openItem(to);
  };

  const again = () => {
    setDone(false);
    const start = notes.restart();
    if (start.fresh) renew();
    openItem(start.index);
  };

  // Enter in a field moves on to the next one, and in the last one checks the
  // column, as Athuga does. The next field is focused as Tab focuses it,
  // brought into view if it has to be: with a phone's keyboard open, the third
  // field of a three-element compound can sit under the keyboard.
  const onEnter = (i: number) => {
    const nextRow = item.rows[i + 1];
    if (nextRow) inputRefs.current[nextRow]?.focus();
    else afterRetry.guard(submit)();
  };

  if (done) {
    return (
      <ResultScreen
        title={TITLE}
        correct={correctCount}
        total={total}
        onMenu={onBack}
        onAgain={again}
      >
        <p className="mt-4 text-sm text-warm-700">{OTHER_COMPOUNDS_NOTE}</p>
      </ResultScreen>
    );
  }

  const prompt = (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
        <p className="text-sm text-warm-500 phone:text-xs">
          {item.partName} · dálkur {columnIndex + 1} af {item.columns.length}: {column.label}
        </p>
        {column.decimals > 0 && (
          <p id="aefa-tolerance" className="text-xs text-warm-600">
            Vikmörk: ±{item.tolerance * 100} %
          </p>
        )}
      </div>
      <p className="mt-1 text-warm-800">
        <strong>{item.name}</strong>
        {item.part === 'percent' ? ', ' : ': '}
        {item.lead}
        {item.given.map((part, i) => (
          <span key={part}>
            {i > 0 && ', '}
            <span className={item.part === 'percent' ? 'font-mono' : 'whitespace-nowrap'}>
              {part}
            </span>
          </span>
        ))}
      </p>
      {passed && (
        <p className="mt-2 text-sm font-semibold text-green-700">Dálkurinn {passed} er réttur.</p>
      )}
      <p id="aefa-prompt" className="mt-2 text-sm text-warm-700">
        {column.prompt}
      </p>
      {column.needsMasses && <MolarMasses elements={item.rows} />}
    </>
  );

  // A row fits a 360 px phone; where the mark does not fit beside the field
  // it drops under it rather than squeezing it.
  const givenWidth = item.part === 'percent' ? 'w-24' : 'w-16';
  const control = (
    <div role="group" aria-labelledby="aefa-prompt" className="space-y-2">
      <div
        className="flex items-end gap-x-2 text-xs font-semibold text-warm-600 sm:gap-x-3 phone:mb-0.5"
        data-column-heads
      >
        <span className="w-8 sm:w-10" />
        <span className={`${givenWidth} whitespace-nowrap text-right`}>{column.givenLabel}</span>
        <span className="w-24 whitespace-nowrap text-right sm:w-28 phone-land:w-24">
          {column.label}
        </span>
      </div>
      {item.rows.map((el, i) => {
        const missed = wrong?.includes(el) ?? false;
        const marked = answered ? missed : flagged.includes(el);
        return (
          <div key={el} className="flex flex-wrap items-center gap-x-2 gap-y-1 sm:gap-x-3">
            <span className="w-8 font-mono font-semibold text-warm-800 sm:w-10">{el}</span>
            {column.given && (
              <span className={`${givenWidth} text-right font-mono text-sm text-warm-500`}>
                {column.given(el)}
              </span>
            )}
            <input
              {...DECIMAL_INPUT_PROPS}
              ref={(node) => {
                inputRefs.current[el] = node;
              }}
              value={entries[el] ?? ''}
              onChange={(e) => {
                setEntries({ ...entries, [el]: e.target.value });
                setFlagged(flagged.filter((x) => x !== el));
              }}
              onKeyDown={(e) => {
                if (!isEnterPress(e)) return;
                e.preventDefault();
                onEnter(i);
              }}
              enterKeyHint={i + 1 < item.rows.length ? 'next' : 'done'}
              disabled={answered}
              autoComplete="off"
              aria-label={`${column.label} fyrir ${el}`}
              aria-describedby={column.decimals > 0 ? 'aefa-tolerance' : undefined}
              className={`w-24 rounded-lg border-2 px-3 py-2 text-right font-mono sm:w-28 phone-land:w-24 ${
                marked
                  ? 'border-red-400 bg-red-50'
                  : answered
                    ? 'border-green-400 bg-green-50'
                    : 'border-warm-300'
              }`}
            />
            {column.unit && <span className="text-sm text-warm-500">{column.unit}</span>}
            {(answered || marked || (showValues && missed)) && (
              <span className="whitespace-nowrap text-sm text-warm-500">
                {!missed ? (
                  '✓'
                ) : showValues ? (
                  `rétt: ${formatDecimal(column.expected(el), column.decimals)}`
                ) : (
                  <>
                    <span aria-hidden="true">✗</span>
                    <span className="sr-only">rangt</span>
                  </>
                )}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );

  const explanation = isRight
    ? item.solved
    : [
        showValues
          ? lastColumn
            ? 'Rétt gildi eru sýnd við hvern rangan reit.'
            : 'Rétt gildi eru sýnd við hvern rangan reit. Skrifaðu þau til að opna næsta dálk.'
          : wrong?.length === 1
            ? 'Reiturinn sem er merktur ✗ er rangur. Lagaðu hann og athugaðu aftur.'
            : 'Reitirnir sem eru merktir ✗ eru rangir. Lagaðu þá og athugaðu aftur.',
        column.hint,
        // The last column has no next one to show its values: the answer is said here.
        lastColumn && showValues ? item.solved : null,
      ]
        .filter(Boolean)
        .join('\n');

  const verdict = answered ? (
    <FeedbackPanel
      key={`${index}-${columnIndex}-${wrongTries}`}
      feedback={{ isCorrect: isRight, explanation }}
      config={{ showExplanation: true }}
    />
  ) : null;

  const actions = lastColumn ? (
    <PracticeActions
      run={{
        answered,
        canRetry: answered && !isRight && !showValues,
        isLast: notes.following(index) === null,
        armKey,
      }}
      onCheck={armed(submit)}
      onRetry={retry}
      onNext={next}
      canCheck={filled}
    />
  ) : (
    // This column must be right before the next opens, so it has no Næsta: a
    // wrong one is tried again.
    <div className="flex gap-3 phone:gap-2">
      {answered ? (
        <ActionButton key="retry" kind="help" onClick={armed(retry)}>
          Reyna aftur
        </ActionButton>
      ) : (
        <ActionButton key="check" onClick={armed(submit)} disabled={!filled}>
          Athuga
        </ActionButton>
      )}
    </div>
  );

  return (
    <div className={`mx-auto ${wide ? 'max-w-5xl' : 'max-w-3xl'}`}>
      <SectionBar title={TITLE} onBack={onBack} position={{ current: index + 1, total }} />

      <div className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
        {item.part === 'percent' && (
          <p className="mb-3 text-sm text-warm-600 phone:mb-2">
            Fyrst er farið öfuga leið, frá formúlu að prósentum.{' '}
            <button
              type="button"
              onClick={() => openItem(PERCENT_TABLES.length)}
              className="whitespace-nowrap text-kvenno-orange-700 underline pointer-coarse:-my-3 pointer-coarse:py-3"
            >
              Beint í reynsluformúluna
            </button>
          </p>
        )}

        <PracticeFrame
          itemKey={`${index}-${columnIndex}`}
          answered={answered}
          retries={retries}
          retryFocus={() => inputRefs.current[flagged[0] ?? item.rows[0]] ?? null}
          prompt={prompt}
          control={control}
          verdict={verdict}
          actions={actions}
        />
      </div>
    </div>
  );
}
