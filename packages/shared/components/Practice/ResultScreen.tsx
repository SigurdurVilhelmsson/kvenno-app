import type { ReactNode } from 'react';

import { useArmedAfter } from '../../utils/armed';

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
}

/** `6 af 8 rétt`, or `Lokið`: the same string the menu card shows. */
export function resultLabel(correct?: number, total?: number): string {
  return correct === undefined || total === undefined ? 'Lokið' : `${correct} af ${total} rétt`;
}

/**
 * How every section ends (`docs/game-ux-standard.md`): its name, `N af M rétt`,
 * the way back to the menu and a way to run it again. The caller records the
 * result when it shows this screen; there is no button to "finish" a section.
 */
export function ResultScreen({
  title,
  correct,
  total,
  onMenu,
  onAgain,
  children,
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
          className="w-full bg-kvenno-orange hover:bg-kvenno-orange-600 text-white font-bold py-3 px-3 rounded-xl transition-colors"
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
    </div>
  );
}
