/**
 * The generated TypeScript, written from what load.mjs returns: the module the server reads, and
 * the part of it a student may read, for the page.
 */
import { format, resolveConfig } from 'prettier';

const WARNING = `// AUTO-GENERATED FILE — DO NOT EDIT BY HAND.
//
// Source:     content/lab-reports/
// Regenerate: pnpm lab-reports:build
//
// Edit the YAML, not this file. CI fails if this file drifts from it.`;

const TYPES = `/** Who judges a criterion: the tool reads the report for it, or it is the teacher's alone. */
export type JudgedBy = 'tool' | 'teacher';

/** One statement that is met, partly met or missing in a report. It carries no points. */
export interface Criterion {
  /** \`kafli/atridi\`, or \`kafli/atridi/lidur\` for one of a lab's own entries under a rule. */
  id: string;
  chapter: string;
  text: string;
  /** A clarification that students may read too. */
  note?: string;
  judgedBy: JudgedBy;
  /** Judged for the student's sake only: no row of the marking sheet rests on it. */
  feedbackOnly: boolean;
  /** The rule of the standard that one of a lab's own entries belongs under. */
  rule?: { id: string; text: string; note?: string };
  /** The lab's list that the report is compared with, such as its tools and chemicals. */
  reference?: string[];
  source: 'standard' | 'lab';
}

export interface ReportChapter {
  id: string;
  title: string;
  items: Criterion[];
}

/** One of the three things a student hands in, and the chapters it holds. */
export interface HandIn {
  id: string;
  title: string;
  chapters: string[];
}

export interface MarkLevel {
  title: string;
  points: number;
  /** The share of the row's criteria this level needs. Left out: anything above none. */
  threshold?: number;
}

/** One row of the school's marking sheet. The teacher picks one of its levels. */
export interface MarkRow {
  id: string;
  title: string;
  /** The hand-in the row is set at, or null for a row only the teacher can set. */
  handIn: string | null;
  teacherOnly: boolean;
  /** The earlier hand-in whose unmet criteria this row is about. */
  comparedWith?: string;
  levels: MarkLevel[];
}

export interface Lab {
  id: string;
  year: number;
  course: string;
  /** The lab's number in its course, as on the worksheet. */
  number: number;
  title: string;
  /** The worksheet's name, which a report cites under Framkvæmd. */
  worksheet: string;
  chapters: ReportChapter[];
  /** For each row of the marking sheet, the ids of the criteria it rests on in this lab. */
  rows: { id: string; items: string[] }[];
  /** Reference for the teacher and the model. It never reaches a student. */
  teacherReference: string[];
}`;

const literal = (value) => JSON.stringify(value, null, 2);

/** `server/src/lib/lab-reports-data.ts`: the hand-ins, the marking sheet's rows and every lab. */
export function renderServerModule({ standard, labs }) {
  const rows = standard.rows.map(({ restsOn: _restsOn, ...row }) => row);
  return `${WARNING}

${TYPES}

export const HAND_INS: HandIn[] = ${literal(standard.handIns)};

export const MARK_ROWS: MarkRow[] = ${literal(rows)};

export const LABS: Lab[] = ${literal(labs)};
`;
}

const APP_TYPES = `/** Who judges a criterion: the tool reads the report for it, or it is the teacher's alone. */
export type JudgedBy = 'tool' | 'teacher';

/** One line of the checklist a student is handed with the worksheet. */
export interface ChecklistItem {
  id: string;
  text: string;
  note?: string;
  judgedBy: JudgedBy;
  /** The rule of the standard that one of a lab's own entries belongs under. */
  rule?: { id: string; text: string; note?: string };
  /** The worksheet's own list that the report is compared with, such as its tools and chemicals. */
  reference?: string[];
}

export interface ChecklistChapter {
  id: string;
  title: string;
  items: ChecklistItem[];
}

/** One of the three things a student hands in, and the chapters it holds. */
export interface HandIn {
  id: string;
  title: string;
  chapters: string[];
}

export interface Lab {
  id: string;
  year: number;
  course: string;
  /** The lab's number in its course, as on the worksheet. */
  number: number;
  title: string;
  worksheet: string;
  chapters: ChecklistChapter[];
}`;

/** What of a criterion the printed checklist shows a student, and nothing else of it. */
function publicItem(item) {
  const out = { id: item.id, text: item.text };
  if (item.note) out.note = item.note;
  out.judgedBy = item.judgedBy;
  if (item.rule) out.rule = item.rule;
  if (item.reference) out.reference = item.reference;
  return out;
}

/**
 * `apps/lab-reports/src/data/labs.ts`: the labs, the hand-ins and each lab's checklist, for the
 * page. It is sent to every browser, so it holds what the printed checklist holds and no more:
 * no row of the marking sheet, no level or point, nothing of `kennari.vidmid`, and not which
 * criteria are counted.
 */
export function renderAppModule({ standard, labs }) {
  const publicLabs = labs.map((lab) => ({
    id: lab.id,
    year: lab.year,
    course: lab.course,
    number: lab.number,
    title: lab.title,
    worksheet: lab.worksheet,
    chapters: lab.chapters.map((chapter) => ({
      id: chapter.id,
      title: chapter.title,
      items: chapter.items.map(publicItem),
    })),
  }));
  const handIns = standard.handIns.map(({ id, title, chapters }) => ({ id, title, chapters }));
  return `${WARNING}

${APP_TYPES}

export const HAND_INS: HandIn[] = ${literal(handIns)};

export const LABS: Lab[] = ${literal(publicLabs)};
`;
}

export async function prettify(source, filepath) {
  const options = (await resolveConfig(filepath)) ?? {};
  return format(source, { ...options, filepath });
}
