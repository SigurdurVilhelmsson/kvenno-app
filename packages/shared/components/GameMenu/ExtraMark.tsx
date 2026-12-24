/**
 * The one word for material that goes beyond the course a game is taught in. A section
 * marked with it stays in the game; the mark tells a student that the course does not ask
 * for it (Siggi, 2026-12-23). A marked card counts as any other. Marked items inside a
 * counted section follow its result and are not in its count (`useRunWithExtras`).
 *
 * The word stands here and nowhere else, so a ruling on it is a one-line change.
 */
export const EXTRA_LABEL = 'Ítarefni';

export interface ExtraMarkProps {
  className?: string;
  /**
   * The mark stands straight after the words of a heading or a line. A comma is then read
   * before it, so a screen reader says `Mohr-títrun, Ítarefni` and not the two run together
   * as one word. Nothing more is drawn.
   */
  afterWords?: boolean;
}

/**
 * The chip that carries {@link EXTRA_LABEL}: on a menu card through `MenuCard`'s
 * `extra`, and beside the heading of an item inside a section where only some items
 * go beyond the course. Neutral, so it is not read as a result (green) or a verdict.
 */
export function ExtraMark({ className = '', afterWords = false }: ExtraMarkProps) {
  const chip = (
    <span
      data-extra-mark
      className={`inline-flex items-center rounded-full border border-warm-400 bg-white px-2 py-0.5 text-xs font-semibold text-warm-700 whitespace-nowrap ${className}`}
    >
      {EXTRA_LABEL}
    </span>
  );
  if (!afterWords) return chip;
  return (
    <>
      <span className="sr-only">, </span>
      {chip}
    </>
  );
}
