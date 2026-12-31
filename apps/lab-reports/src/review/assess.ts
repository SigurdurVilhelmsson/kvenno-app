/**
 * One report sent to the server and its answer read back.
 *
 * The request is a form with the file itself and the names to take out of it (`names.ts`): the
 * browser reads nothing out of the report. A request the server refuses comes back as ordinary
 * JSON with its status, and with a `check` where something in the report has to be looked at
 * first. One it accepts comes back as lines of JSON while the report is read: where it stands in line, that reading began,
 * a line every fifteen seconds so the connection is kept, then the result or an error.
 */
import { authHeaders } from '../utils/authToken';
import { readCheck, type Check, type Names } from './names';
import type { Assessment, Progress, StreamLine, View } from './types';

/** The file types the server takes. */
export const ACCEPTED = ['.docx', '.odt', '.pdf'] as const;
export const MAX_BYTES = 10 * 1024 * 1024;

export const MESSAGES = {
  fileType: 'Skráin þarf að vera Word-skjal (.docx), OpenDocument-skjal (.odt) eða PDF.',
  pagesApp:
    'Ekki er hægt að lesa skjal úr Pages. Flyttu það út úr Pages sem Word eða PDF og sendu þá skrá.',
  tooLarge: 'Skrárnar eru of stórar. Þær mega mest vera 10 MB samtals.',
  offline: 'Ekki náðist samband við þjóninn. Athugaðu nettenginguna og reyndu aftur.',
  cutOff: 'Sambandið slitnaði áður en svarið barst. Reyndu aftur.',
  unexpected: 'Þjónninn svaraði á óvæntan hátt. Reyndu aftur síðar.',
} as const;

export interface ReviewRequest {
  lab: string;
  handIn: string;
  report: File;
  names: Names;
  /** Earlier drafts to read beside a final report, by hand-in id. */
  drafts?: Record<string, File | undefined>;
}

export interface Review {
  view: View;
  assessment: Assessment;
}

/** A review that did not end in a result, with the sentence to show. */
export class ReviewError extends Error {
  readonly status?: number;
  /** What has to be looked at first, where that is why the report was not sent on. */
  readonly check?: Check;

  constructor(message: string, status?: number, options?: ErrorOptions & { check?: Check }) {
    super(message, options);
    this.name = 'ReviewError';
    this.status = status;
    this.check = options?.check;
  }
}

/** `.docx`, `.odt` or `.pdf`, or nothing for a file of another kind. */
export function extensionOf(file: Pick<File, 'name'>): (typeof ACCEPTED)[number] | undefined {
  const name = file.name.toLowerCase();
  return ACCEPTED.find((extension) => name.endsWith(extension));
}

/** What is wrong with the chosen files, in a sentence, before anything is sent. */
export function problemWith(files: File[]): string | undefined {
  if (files.some((file) => file.name.toLowerCase().endsWith('.pages'))) return MESSAGES.pagesApp;
  if (files.some((file) => !extensionOf(file))) return MESSAGES.fileType;
  if (files.reduce((sum, file) => sum + file.size, 0) > MAX_BYTES) return MESSAGES.tooLarge;
  return undefined;
}

/**
 * The form the server reads. A file goes under a name of its kind alone (`report.docx`): the name
 * a student gave it often holds their own, and the server has no use for it.
 */
export function formFor(request: ReviewRequest): FormData {
  const form = new FormData();
  form.append('lab', request.lab);
  form.append('handIn', request.handIn);
  form.append('names', JSON.stringify(request.names));
  form.append('report', request.report, `report${extensionOf(request.report) ?? ''}`);
  for (const [handIn, file] of Object.entries(request.drafts ?? {})) {
    if (file) form.append(`draft-${handIn}`, file, `draft${extensionOf(file) ?? ''}`);
  }
  return form;
}

function isLine(value: unknown): value is StreamLine {
  return (
    typeof value === 'object' && value !== null && typeof (value as StreamLine).type === 'string'
  );
}

/**
 * Reads the answer's lines as they come and returns the last word: a result, or a `ReviewError`.
 * A line may arrive in pieces and several may arrive at once, so the text is cut at line ends.
 */
export async function readLines(
  body: ReadableStream<Uint8Array>,
  onProgress: (progress: Progress) => void
): Promise<Review> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let rest = '';
  let review: Review | undefined;

  const take = (text: string) => {
    if (!text.trim()) return;
    let line: unknown;
    try {
      line = JSON.parse(text);
    } catch (error) {
      throw new ReviewError(MESSAGES.unexpected, undefined, { cause: error });
    }
    if (!isLine(line)) throw new ReviewError(MESSAGES.unexpected);
    if (line.type === 'queued') onProgress({ stage: 'queued', ahead: line.ahead });
    else if (line.type === 'started') onProgress({ stage: 'reading', pages: line.pages });
    else if (line.type === 'error') throw new ReviewError(line.error, line.status);
    else if (line.type === 'result') review = { view: line.view, assessment: line.assessment };
  };

  for (;;) {
    let chunk: ReadableStreamReadResult<Uint8Array>;
    try {
      chunk = await reader.read();
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') throw error;
      throw new ReviewError(MESSAGES.cutOff, undefined, { cause: error });
    }
    rest += decoder.decode(chunk.value ?? new Uint8Array(), { stream: !chunk.done });
    const lines = rest.split('\n');
    rest = lines.pop() ?? '';
    for (const line of lines) take(line);
    if (chunk.done) break;
  }
  take(rest);

  if (!review) throw new ReviewError(MESSAGES.cutOff);
  return review;
}

/** The sentence of a refusal: the server's own where it sent one, ours where something else answered. */
async function refusal(response: Response): Promise<ReviewError> {
  let message: string | undefined;
  let check: Check | undefined;
  try {
    const answer: unknown = await response.json();
    if (typeof answer === 'object' && answer !== null) {
      const said = answer as { error?: unknown; check?: unknown };
      if (typeof said.error === 'string' && said.error) message = said.error;
      check = readCheck(said.check);
    }
  } catch {
    // Not JSON: the proxy in front of the server answered, in its own words.
  }
  if (!message) message = response.status === 413 ? MESSAGES.tooLarge : MESSAGES.unexpected;
  return new ReviewError(message, response.status, { check });
}

/**
 * Sends one report and resolves with its result. Rejects with a `ReviewError` that carries the
 * sentence to show, or with the `AbortError` of a review the reader called off.
 */
export async function review(
  request: ReviewRequest,
  onProgress: (progress: Progress) => void,
  signal?: AbortSignal
): Promise<Review> {
  const files = [request.report, ...Object.values(request.drafts ?? {})].filter(
    (file): file is File => file !== undefined
  );
  const problem = problemWith(files);
  if (problem) throw new ReviewError(problem);

  let headers: Record<string, string>;
  try {
    headers = await authHeaders();
  } catch (error) {
    throw new ReviewError(error instanceof Error ? error.message : MESSAGES.unexpected, 401, {
      cause: error,
    });
  }

  onProgress({ stage: 'sending' });
  const endpoint = import.meta.env.VITE_API_ENDPOINT || '/api';
  let response: Response;
  try {
    response = await fetch(`${endpoint}/lab-reports/assess`, {
      method: 'POST',
      headers,
      body: formFor(request),
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ReviewError(MESSAGES.offline, undefined, { cause: error });
  }

  if (!response.ok) throw await refusal(response);
  if (!response.body) throw new ReviewError(MESSAGES.unexpected);
  return readLines(response.body, onProgress);
}
