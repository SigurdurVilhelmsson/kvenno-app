import { useEffect, type ReactNode } from 'react';

import { useKept } from '../../hooks/useKept';
import { useArmedAfter } from '../../utils/armed';
import { registerResult } from '../../utils/keptRun';
import { saveResult } from '../../utils/results';
import { ExtraMark } from '../GameMenu/ExtraMark';
import {
  askRepeat,
  firstTries,
  lastRecord,
  leaveRecord,
  missedPlaces,
  secondTries,
  type RunRecord,
} from './runRecord';

export interface ResultScreenProps {
  /** The section's name, as its `SectionBar` showed it. */
  title: ReactNode;
  /** Left out where the section cannot end wrong: the screen then says `Lokið`. */
  correct?: number;
  total?: number;
  onMenu: () => void;
  /** Runs the section again. Left out where a second run would be the same screen. */
  onAgain?: () => void;
  /** A sentence under the result, where the game has something to say. */
  children?: ReactNode;
  /**
   * False for a section whose missed questions cannot be asked by themselves, as in an experiment,
   * where they are about what the student has just measured. They are still listed.
   */
  repeats?: boolean;
  /**
   * Items beyond the course that follow the counted ones (`useRunWithExtras`). The result
   * above counts none of them; this opens them, and a student may leave without.
   */
  onExtras?: () => void;
}

/**
 * The count a menu keeps for a section: the best run, among runs over the same items. Where
 * the number of counted items has changed since the saved run (a level's Ítarefni items left
 * its count on 2026-12-23), the new run replaces it, so a saved `7 af 8` never turns into
 * `7 af 6`.
 */
export function bestCorrect(
  savedCorrect: number | undefined,
  savedTotal: number | undefined,
  correct: number,
  total: number
): number {
  return savedTotal === total ? Math.max(savedCorrect ?? 0, correct) : correct;
}

/** What the result says of the items that follow it, in every game that has some. */
export const EXTRAS_NOTE =
  'Ítarefnið sem fylgir fer út fyrir námsefni áfangans og telst ekki með í niðurstöðunni.';
/** The one way into them. */
export const EXTRAS_OPEN = 'Opna ítarefni';

/** `5 í fyrstu tilraun, 1 í annarri`, under a result that is not all or nothing. */
export function triesLabel(record: RunRecord): string {
  const [first, second] = [firstTries(record), secondTries(record)];
  if (first + second === 0) return '';
  if (first === record.total) return 'Allt rétt í fyrstu tilraun';
  if (second === 0) return `${first} í fyrstu tilraun, ekkert í annarri`;
  return `${first} í fyrstu tilraun, ${second} í annarri`;
}

/** What a practice of the missed questions came to. It never changes the result above it. */
export function repeatLabel({ asked, right }: { asked: number; right: number }): string {
  return `Þú æfðir aftur það sem gekk ekki upp: ${right} af ${asked} rétt.`;
}

/** Stands over the questions a run missed. */
export const MISSED_HEADING = 'Þetta gekk ekki upp';
/** Beside a question the student got right after a hint had given the answer. */
export const TOLD_NOTE = 'svarið var komið fram';
export const REPEAT_NOTE = 'Niðurstaðan breytist ekki við að æfa þetta aftur.';
export const REPEAT_OPEN = 'Æfa bara þetta';

/** `6 af 8 rétt`, or `Lokið`: the same string the menu card shows. */
export function resultLabel(correct?: number, total?: number): string {
  return correct === undefined || total === undefined ? 'Lokið' : `${correct} af ${total} rétt`;
}

/**
 * How every section ends (`docs/game-ux-standard.md`): its name, `N af M rétt`,
 * the way back to the menu and a way to run it again. The caller records the
 * result when it shows this screen; there is no button to "finish" a section.
 * Under the count it says how many were right on the first try, and lists the questions that
 * were missed, with a way to practise those alone (Siggi, 2026-12-30). A right second try counts
 * as it always has. Where items beyond the course follow, a box under the two buttons opens them.
 */
export function ResultScreen({
  title,
  correct,
  total,
  onMenu,
  onAgain,
  repeats = true,
  children,
  onExtras,
}: ResultScreenProps) {
  // Opens where Næsta was, so a double tap on "Sjá niðurstöður" must not leave it.
  const armed = useArmedAfter(400);
  // A finished run left with the browser's Back button is not taken up again.
  useEffect(registerResult, []);
  const [kept] = useKept('ResultScreen.record', lastRecord);
  useEffect(() => () => leaveRecord(null), []);
  // Only a record of this very run: its questions and its count are the ones shown here.
  const record =
    kept && kept.total === total && firstTries(kept) + secondTries(kept) === correct ? kept : null;
  const first = record ? firstTries(record) : undefined;
  useEffect(() => {
    // For the page that shows a browser's results together. Once, as the result opens.
    if (typeof title === 'string')
      saveResult(window.location.pathname, title, { correct, total, first });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const missed = record ? missedPlaces(record) : [];
  const tries = record ? triesLabel(record) : '';
  return (
    <div className="max-w-md mx-auto bg-white rounded-xl shadow-lg p-6 sm:p-8 text-center space-y-5 phone:p-4 phone:space-y-4">
      <h1 className="text-2xl font-bold text-warm-800 phone:text-xl">{title}</h1>
      <p className="text-xl font-semibold text-warm-800" data-result>
        {resultLabel(correct, total)}
      </p>
      {tries && (
        <p className="text-sm text-warm-700" data-result-tries>
          {tries}
        </p>
      )}
      {record?.repeated && (
        <p className="text-sm text-warm-700" data-result-repeated>
          {repeatLabel(record.repeated)}
        </p>
      )}
      {children && <div className="text-sm text-warm-700">{children}</div>}
      {record && missed.length > 0 && (
        <div
          data-result-missed
          className="rounded-xl border border-warm-300 p-4 text-left space-y-3 phone:p-3"
        >
          <h2 className="font-bold text-warm-800">{MISSED_HEADING}</h2>
          <ol className="space-y-2 text-sm text-warm-700">
            {missed.map((place) => (
              <li key={place} className="flex gap-2">
                <span className="shrink-0 font-semibold">{place + 1}</span>{' '}
                <span className="min-w-0">
                  {record.items[place].question}
                  {record.items[place].how === 'told' && ` (${TOLD_NOTE})`}
                </span>
              </li>
            ))}
          </ol>
          {onAgain && repeats && (
            <>
              <button
                type="button"
                onClick={armed(() => {
                  askRepeat(record);
                  onAgain();
                })}
                className="w-full border border-warm-400 bg-white hover:bg-warm-100 text-warm-800 font-bold py-3 px-3 rounded-xl transition-colors"
              >
                {REPEAT_OPEN}
              </button>
              <p className="text-xs text-warm-600">{REPEAT_NOTE}</p>
            </>
          )}
        </div>
      )}
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={armed(onMenu)}
          className="w-full bg-kvenno-orange-600 hover:bg-kvenno-orange-700 text-white font-bold py-3 px-3 rounded-xl transition-colors"
        >
          Til baka í valmynd
        </button>
        {onAgain && (
          <button
            type="button"
            onClick={armed(onAgain)}
            className="w-full bg-warm-200 hover:bg-warm-300 text-warm-800 font-bold py-3 px-3 rounded-xl transition-colors"
          >
            Æfa aftur
          </button>
        )}
      </div>
      {onExtras && (
        <div
          data-result-extras
          className="rounded-xl border border-warm-300 p-4 text-left space-y-3 phone:p-3"
        >
          <p className="text-sm text-warm-700">
            <ExtraMark className="mr-2 align-middle" />
            {EXTRAS_NOTE}
          </p>
          <button
            type="button"
            onClick={armed(onExtras)}
            className="w-full border border-warm-400 bg-white hover:bg-warm-100 text-warm-800 font-bold py-3 px-3 rounded-xl transition-colors"
          >
            {EXTRAS_OPEN}
          </button>
        </div>
      )}
    </div>
  );
}
