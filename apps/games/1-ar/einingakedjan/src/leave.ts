/**
 * pH Títrun's menu, the one place that links to the titration set. The set's
 * way back leads there and not to this game's menu, which does not show the
 * set and which a third-year student never came from (Siggi, 2026-12-24,
 * `docs/REVIEW-QUEUE.md` C41).
 */
export const TITRATION_GAME_HREF = '/efnafraedi/3-ar/games/ph-titration.html';

/**
 * Leaves the game for another page of the site. It stands in a module of its
 * own so that a test can put a stand-in in its place: jsdom does not navigate.
 */
export function leaveFor(href: string): void {
  window.location.assign(href);
}
