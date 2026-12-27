import { useCallback, useState, type ReactNode } from 'react';

export interface MenuProgressProps {
  /** What is done, e.g. `2 af 3 stigum lokið`. Shown after "Framvinda:". */
  children: ReactNode;
  /** Wipes the game's saved progress. Asked for twice, so one stray tap cannot. */
  onReset: () => void;
  className?: string;
}

/**
 * The way to start over, the last thing on a menu. It asks before it clears. Some games cleared
 * on one press, four opened the browser's own dialog, and seven offered no way.
 *
 * Alone it is the link a Year 1 menu ends on, where each card says its own result. In
 * `MenuProgress` it stands at the end of the progress line.
 */
export function MenuReset({ onReset }: Pick<MenuProgressProps, 'onReset'>) {
  const [confirming, setConfirming] = useState(false);
  // The confirm step replaces the button that had focus, so focus moves to its
  // safe choice rather than falling to <body>.
  const focusOnMount = useCallback((el: HTMLButtonElement | null) => el?.focus(), []);
  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="text-sm text-warm-500 hover:text-red-500 transition-colors pointer-coarse:py-3 pointer-coarse:-my-3"
      >
        Endurstilla
      </button>
    );
  }
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="text-warm-700">Eyða framvindu?</span>
      <button
        type="button"
        onClick={() => {
          onReset();
          setConfirming(false);
        }}
        className="font-semibold text-red-600 hover:text-red-700 pointer-coarse:py-3 pointer-coarse:-my-3"
      >
        Já, endurstilla
      </button>
      <button
        type="button"
        ref={focusOnMount}
        onClick={() => setConfirming(false)}
        className="text-warm-600 hover:text-warm-800 pointer-coarse:py-3 pointer-coarse:-my-3"
      >
        Hætta við
      </button>
    </div>
  );
}

/**
 * The progress line under a game's menu cards, as pH Títrun draws it, with its
 * two-step Endurstilla (`MenuReset`). Every Year 2 and Year 3 game uses it.
 */
export function MenuProgress({ children, onReset, className = 'mt-8' }: MenuProgressProps) {
  return (
    <div
      className={`${className} bg-warm-50 p-4 phone:p-3 rounded-xl flex flex-wrap justify-between items-center gap-3`}
    >
      <div className="text-warm-700">
        <span className="font-semibold">Framvinda:</span> {children}
      </div>
      <MenuReset onReset={onReset} />
    </div>
  );
}
