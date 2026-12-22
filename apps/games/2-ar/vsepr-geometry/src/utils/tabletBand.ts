import { isPhone } from '@shared/utils';

/**
 * Below Tailwind's `md` (48rem) this game's panels stack into one column, and
 * its old scroll helper worked at every width below md — a small tablet held
 * upright as well as a phone: each new screen, question and molecule started
 * at the top, and a revealed panel was brought into view.
 *
 * The shared helpers in `@shared/utils` scroll on a phone only (`PHONE_QUERY`).
 * Between the two — at least 640 px wide and taller than 500 px, but narrower
 * than md — this is true, and Stig 1's explore page still brings the picked
 * shape's description into view there, as it did. Every other move in the
 * game (a new screen, a new question, a verdict) now happens at any width,
 * when what opened is off the screen.
 */
export function tabletBelowMd(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(max-width: 47.99rem)').matches &&
    !isPhone()
  );
}
