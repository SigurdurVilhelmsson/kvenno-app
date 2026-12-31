/**
 * Leystu á blaði: tasks solved on paper, then compared with a model answer (Siggi approved the
 * sample in Hvarfhraði on 2026-12-31: three tasks a game). The class's tests ask for working,
 * drawings and reasons, which the other sections cannot mark. Nothing here is graded or counted:
 * the student ticks what is on the paper.
 *
 * A game's tasks are data in its `bladaverkefni.ts`, with numbers of its own and answers worked
 * out from them in code. Never take a task or a number from a class test, which is confidential.
 */

/** The section's name, on its menu card, its bar and its result. */
export const PAPER_TITLE = 'Leystu á blaði';

export interface PaperTask {
  id: string;
  heading: string;
  /** The task, a paragraph each. */
  task: readonly string[];
  /** What is asked for, lettered, where it is more than one thing. */
  parts?: readonly string[];
  /** The model answer, a line each. `{…}` keeps an expression on one line. */
  solution: readonly string[];
  /** What the paper should show. Each stands on its own, so it can also be listed as missing. */
  checks: readonly { id: string; text: string }[];
}
