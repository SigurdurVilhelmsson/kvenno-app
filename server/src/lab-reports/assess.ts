/**
 * One report read against its criteria: the request built, the reply checked, the levels counted.
 *
 * The result has two forms. The teacher's holds everything. The student's is cut from it by
 * `forStudent`, and holds no level, no point and nothing from the reference.
 */

import {
  HAND_INS,
  MARK_ROWS,
  type Criterion,
  type HandIn,
  type Lab,
} from '../lib/lab-reports-data.js';
import type { ReportDocument, ReportPage } from './documents.js';
import { ownText, secretsOf } from './guard.js';
import type { Ask } from './model.js';
import { restoreComment, restoreQuote, type Person } from './names.js';
import { plan } from './prompt.js';
import { searchable } from './quotes.js';
import { readReply, type Judged } from './reply.js';
import { suggestRows, type RowSuggestion, type Status, type Verdict } from './suggest.js';

export interface CriterionResult {
  id: string;
  text: string;
  note?: string;
  /** The rule of the report standard that one of a lab's own entries stands under. */
  rule?: { id: string; text: string; note?: string };
  judgedBy: Criterion['judgedBy'];
  /** Judged for the student's sake alone; no row of the marking sheet counts it. */
  feedbackOnly: boolean;
  /** Null for a criterion the teacher judges, which the tool does not read for. */
  status: Verdict | null;
  quote?: string;
  comment?: string;
  /** The verdict in the earlier draft, where one was read beside the report. */
  draft?: Status;
  /** Never sent to a student. */
  teacher?: Judged['teacher'] & { reference?: string[] };
}

export interface Assessment {
  lab: { id: string; title: string; number: number; course: string };
  handIn: { id: string; title: string };
  /** The drafts read beside the report, by hand-in id. */
  drafts: string[];
  chapters: { id: string; title: string; criteria: CriterionResult[] }[];
  /** Never sent to a student: a suggested level for each row set at this hand-in. */
  rows: RowSuggestion[];
  /** Never sent to a student: what the lab's sheet gives the teacher and the model to judge by. */
  reference: string[];
}

export type StudentAssessment = Omit<Assessment, 'rows' | 'reference' | 'chapters'> & {
  chapters: {
    id: string;
    title: string;
    criteria: Omit<CriterionResult, 'teacher' | 'feedbackOnly'>[];
  }[];
};

export interface AssessInput {
  lab: Lab;
  handIn: HandIn;
  /** The hand-in itself, with labels where names stood. */
  report: Pick<ReportDocument, 'pages' | 'text' | 'places'>;
  /** Earlier drafts to read beside it, by hand-in id. */
  drafts: Map<string, { pages: ReportPage[] }>;
  /** Whose names were hidden, to put them back in the answer. */
  people: Person[];
}

/** One verdict with the names back in it, as whoever handed in the report wrote them. */
function named(entry: Judged, input: AssessInput): Judged {
  const quote = (text: string) => restoreQuote(text, input.report.places);
  const comment = (text: string) => restoreComment(text, input.people);
  const back: Judged = { ...entry };
  if (entry.quote) back.quote = quote(entry.quote);
  if (entry.comment) back.comment = comment(entry.comment);
  if (entry.teacher) {
    back.teacher = { ...entry.teacher };
    if (entry.teacher.quoteNotFound)
      back.teacher.quoteNotFound = quote(entry.teacher.quoteNotFound);
    if (entry.teacher.withheldComment) {
      back.teacher.withheldComment = comment(entry.teacher.withheldComment);
    }
  }
  return back;
}

export async function assess(
  input: AssessInput,
  ask: Ask,
  signal: AbortSignal
): Promise<Assessment> {
  const { lab, handIn, report } = input;
  const request = plan(lab, handIn, HAND_INS, [...input.drafts.keys()]);

  const reply = await ask(
    {
      system: request.system,
      documents: [
        ...request.drafts.map((draft) => ({
          title: draft.title,
          pages: input.drafts.get(draft.id)!.pages,
        })),
        { title: handIn.title, pages: report.pages },
      ],
      instruction: request.instruction,
      schema: request.schema,
    },
    signal
  );

  // The check for each quote runs on the text the model read. Names go back in after it.
  const judged = readReply(
    reply,
    request,
    searchable(report.text),
    secretsOf(lab),
    ownText(report.text)
  ).map((entry) => named(entry, input));
  const byId = new Map(judged.map((entry) => [entry.id, entry]));

  const verdicts = new Map<string, Verdict>(judged.map((entry) => [entry.id, entry.status]));
  const draftVerdicts = new Map<string, Map<string, Status>>();
  for (const draft of request.drafts) draftVerdicts.set(draft.id, new Map());
  for (const { criterion, draftOf } of request.asked) {
    const verdict = byId.get(criterion.id)?.draft;
    if (draftOf !== undefined && verdict) draftVerdicts.get(draftOf)!.set(criterion.id, verdict);
  }

  const chapters = lab.chapters
    .filter((chapter) => handIn.chapters.includes(chapter.id))
    .map((chapter) => ({
      id: chapter.id,
      title: chapter.title,
      criteria: chapter.items.map((criterion): CriterionResult => {
        const result: CriterionResult = {
          id: criterion.id,
          text: criterion.text,
          judgedBy: criterion.judgedBy,
          feedbackOnly: criterion.feedbackOnly,
          status: null,
        };
        if (criterion.note) result.note = criterion.note;
        if (criterion.rule) result.rule = criterion.rule;
        const found = byId.get(criterion.id);
        if (found) {
          result.status = found.status;
          if (found.quote) result.quote = found.quote;
          if (found.comment) result.comment = found.comment;
          if (found.draft) result.draft = found.draft;
        }
        const teacher: NonNullable<CriterionResult['teacher']> = { ...found?.teacher };
        if (criterion.reference?.length) teacher.reference = criterion.reference;
        if (Object.keys(teacher).length > 0) result.teacher = teacher;
        return result;
      }),
    }));

  return {
    lab: { id: lab.id, title: lab.title, number: lab.number, course: lab.course },
    handIn: { id: handIn.id, title: handIn.title },
    drafts: request.drafts.map((draft) => draft.id),
    chapters,
    rows: suggestRows(lab, MARK_ROWS, handIn.id, verdicts, draftVerdicts),
    reference: lab.teacherReference,
  };
}

/**
 * What a student is sent: each criterion's status, quote and sentence, and nothing else. Which
 * criteria the marking sheet counts is left out with the rest of the sheet.
 */
export function forStudent(assessment: Assessment): StudentAssessment {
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
