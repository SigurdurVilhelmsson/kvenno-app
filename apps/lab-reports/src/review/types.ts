/**
 * What the server sends back for one report (`POST /api/lab-reports/assess`).
 *
 * A student's answer holds each criterion's status, passage and sentence. A teacher's holds the
 * same and, beside it, the rows of the marking sheet with a suggested level and the lab's
 * reference. Which of the two came is said by the server (`view`), never decided here.
 */

export type Status = 'met' | 'partly' | 'missing';

/** `unmarked`: the tool gave no verdict that could be relied on, so the criterion is the reader's. */
export type Verdict = Status | 'unmarked';

export interface CriterionResult {
  id: string;
  text: string;
  note?: string;
  /** The rule of the report standard that one of a lab's own entries stands under. */
  rule?: { id: string; text: string; note?: string };
  judgedBy: 'tool' | 'teacher';
  /** Null for a criterion the teacher judges, which the tool does not read for. */
  status: Verdict | null;
  /** The passage of the report the verdict rests on. */
  quote?: string;
  comment?: string;
  /** The verdict the same criterion got in the earlier draft, where one was sent along. */
  draft?: Status;
  /** In a teacher's answer only. */
  feedbackOnly?: boolean;
  /** In a teacher's answer only. */
  teacher?: {
    claimed?: Status;
    quoteNotFound?: string;
    withheldComment?: string;
    reference?: string[];
  };
}

export interface MarkLevel {
  title: string;
  points: number;
  threshold?: number;
}

/** In a teacher's answer only: one row of the marking sheet, with the level the counts suggest. */
export interface RowSuggestion {
  id: string;
  title: string;
  levels: MarkLevel[];
  suggested: number | null;
  atMost?: number;
  reason?: 'no-draft';
  criteria: string[];
  counted: { met: number; partly: number; missing: number; unmarked: number };
  metInDraft?: number;
}

export interface ResultChapter {
  id: string;
  title: string;
  criteria: CriterionResult[];
}

export interface Assessment {
  lab: { id: string; title: string; number: number; course: string };
  handIn: { id: string; title: string };
  /** The earlier drafts that were read beside the report, by hand-in id. */
  drafts: string[];
  chapters: ResultChapter[];
  /** In a teacher's answer only. */
  rows?: RowSuggestion[];
  /** In a teacher's answer only. */
  reference?: string[];
}

export type View = 'student' | 'teacher';

/** The lines the server sends while a report is read, one JSON object to a line. */
export type StreamLine =
  | { type: 'queued'; ahead: number }
  | { type: 'started'; pages: number }
  | { type: 'waiting' }
  | { type: 'result'; view: View; assessment: Assessment }
  | { type: 'error'; status: number; error: string };

/** Where a review stands, for the page to show. */
export type Progress =
  { stage: 'sending' } | { stage: 'queued'; ahead: number } | { stage: 'reading'; pages: number };

/** The part of a teacher's answer a student would have been sent. */
export function asStudentSees(assessment: Assessment): Assessment {
  return {
    lab: assessment.lab,
    handIn: assessment.handIn,
    drafts: assessment.drafts,
    chapters: assessment.chapters.map((chapter) => ({
      id: chapter.id,
      title: chapter.title,
      criteria: chapter.criteria.map(
        ({ teacher: _teacher, feedbackOnly: _feedbackOnly, ...open }) => open
      ),
    })),
  };
}
