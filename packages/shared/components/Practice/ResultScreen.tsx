import type { ReactNode } from 'react';

import { useArmedAfter } from '../../utils/armed';
import { ExtraMark } from '../GameMenu/ExtraMark';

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

/** `6 af 8 rétt`, or `Lokið`: the same string the menu card shows. */
export function resultLabel(correct?: number, total?: number): string {
  return correct === undefined || total === undefined ? 'Lokið' : `${correct} af ${total} rétt`;
}

/**
 * How every section ends (`docs/game-ux-standard.md`): its name, `N af M rétt`,
 * the way back to the menu and a way to run it again. The caller records the
 * result when it shows this screen; there is no button to "finish" a section.
 * Where items beyond the course follow, a box under the two buttons opens them.
 */
export function ResultScreen({
  title,
  correct,
  total,
  onMenu,
  onAgain,
  children,
  onExtras,
}: ResultScreenProps) {
  // Opens where Næsta was, so a double tap on "Sjá niðurstöður" must not leave it.
  const armed = useArmedAfter(400);
  return (
    <div className="max-w-md mx-auto bg-white rounded-xl shadow-lg p-6 sm:p-8 text-center space-y-5 phone:p-4 phone:space-y-4">
      <h1 className="text-2xl font-bold text-warm-800 phone:text-xl">{title}</h1>
      <p className="text-xl font-semibold text-warm-800" data-result>
        {resultLabel(correct, total)}
      </p>
      {children && <div className="text-sm text-warm-700">{children}</div>}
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
