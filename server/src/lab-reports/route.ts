/**
 * `POST /api/lab-reports/assess`: one hand-in of one lab, read against that lab's criteria.
 *
 * The request is a form (`multipart/form-data`):
 *   - `lab`     the lab's id, as in `content/lab-reports/tilraunir/`
 *   - `handIn`  the hand-in's id, as in `content/lab-reports/skyrsla.yaml`
 *   - `report`  the file handed in: `.docx`, `.odt` or `.pdf`
 *   - `names`   whose names to hide from the model, as JSON (`names-form.ts`)
 *   - `draft-<hand-in id>`  with the final report only, and optional: an earlier draft to read
 *     beside it, so that what was fixed after feedback can be counted
 *   - `view`    `student`, for a teacher who wants the answer a student gets
 *
 * People's names are taken out of the report before anything is sent (`documents.ts`), and put
 * back in the answer. If something in it still looks like it points to somebody, or a name the
 * sender gave is not to be found, nothing is sent and the answer is `422` with what to look at:
 *   {"error":"…","check":{"found":[{"kind":"name","text":"…","around":"…"}],"absent":["…"]}}
 * The sender says what each one is and tries again.
 *
 * A request that is refused gets an ordinary JSON answer with its status. One that is accepted
 * gets `200` and lines of JSON (`application/x-ndjson`), since the reading takes a minute or two
 * and a silent connection that long is cut off on the way:
 *   {"type":"queued","ahead":2}                 when it must wait: how many wait before it, sent
 *                                               again each time that number falls
 *   {"type":"started","pages":4}
 *   {"type":"waiting"}                          every fifteen seconds
 *   {"type":"result","view":"student","assessment":{…}}
 *   {"type":"error","status":504,"error":"…"}   in place of the result
 *
 * A student's assessment holds each criterion's status, the passage it rests on and a sentence on
 * what to improve. Levels, points and the teacher's reference are in a teacher's alone, and who is
 * a teacher is decided here (`roles.ts`), never by the request. Nothing is stored, and no name or
 * word of a report is logged.
 */

import { unlink } from 'fs/promises';
import { Router, type Request, type RequestHandler, type Response } from 'express';
import { ipKeyGenerator, MemoryStore, rateLimit } from 'express-rate-limit';
import { IncomingForm, errors as formErrors, type File } from 'formidable';

import { requireLogin, type VerifiedUser } from '../lib/auth.js';
import { HAND_INS, LABS, MARK_ROWS } from '../lib/lab-reports-data.js';
import { LineFull, Turns } from '../lib/turns.js';
import { assess, forStudent } from './assess.js';
import {
  DocumentError,
  MAX_PAGES,
  readable,
  readUpload,
  type ReportDocument,
} from './documents.js';
import { askClaude, ModelError, modelConfigured, type Ask } from './model.js';
import { readNames, type AskedNames } from './names-form.js';
import type { Leftover } from './names.js';
import { comparableDrafts } from './prompt.js';
import { isTeacher } from './roles.js';

/** The most one request may upload, in all. nginx refuses a larger body before it gets here. */
const MAX_BYTES = 10 * 1024 * 1024;

const MESSAGES = {
  tooMany: 'Of margar beiðnir. Reyndu aftur eftir smástund.',
  dayLimit: 'Þú hefur náð hámarki dagsins. Reyndu aftur á morgun.',
  notAForm: 'Beiðnin þarf að vera eyðublað með skrá.',
  unknownLab: 'Óþekkt tilraun.',
  unknownHandIn: 'Óþekkt skil.',
  noReport: 'Það vantar skrá með skýrslunni.',
  fileType: 'Skráin þarf að vera Word-skjal (.docx), OpenDocument-skjal (.odt) eða PDF.',
  pagesApp:
    'Ekki er hægt að lesa skjal úr Pages. Flyttu það út úr Pages sem Word eða PDF og sendu þá skrá.',
  noNames: 'Nafn höfundar vantar, eða nöfnin eru ekki rétt skráð.',
  check: 'Skoðaðu atriðin á listanum áður en skýrslan er send áfram.',
  noDraftHere: 'Með þessum skilum er ekki hægt að senda eldri drög.',
  tooLarge: 'Skráin er of stór (hámark 10 MB).',
  noText:
    'Það fannst enginn texti í skjalinu. Skilaðu skýrslunni sem Word-skjali eða PDF með texta, ekki sem mynd eða skönnuðu skjali.',
  tooLong: `Skjalið er of langt (hámark ${MAX_PAGES} blaðsíður).`,
  unreadable: 'Ekki tókst að vinna úr skjalinu. Reyndu aftur.',
  serverFault: 'Villa við vinnslu skjals.',
  notConfigured: 'Yfirferðin hefur ekki verið sett upp á þjóninum. Láttu kennarann þinn vita.',
  refused: 'Ekki tókst að fara yfir þessa skýrslu. Láttu kennarann þinn vita.',
  failed: 'Villa kom upp við yfirferðina. Reyndu aftur síðar.',
  tooSlow: 'Yfirferðin tók of langan tíma. Reyndu aftur síðar.',
} as const;

export interface RouterOptions {
  /** The call to the model; replaced in tests. */
  ask?: Ask;
  /** How often a line is sent while the model reads, so that the connection is not cut as idle. */
  heartbeatMs?: number;
  /** How long the model may take over one report. */
  deadlineMs?: number;
  /** How many reports the model reads at once; the rest wait in line. */
  atOnce?: number;
  /** How many may wait; one more is turned away. */
  longestLine?: number;
}

const first = (value: unknown): unknown => (Array.isArray(value) ? value[0] : value);

/** What the sender has to answer for before a report goes on. */
interface Check {
  found: Leftover[];
  /** Names the sender gave that are not in the report. */
  absent: string[];
}

type Refusal = { status: number; error: string; check?: Check };

/** What a failure while reading the model's answer is to the one who asked. */
function refusalFor(error: unknown): Refusal {
  if (error instanceof LineFull) return { status: 503, error: MESSAGES.tooMany };
  if (error instanceof ModelError) {
    switch (error.kind) {
      case 'not-configured':
        return { status: 503, error: MESSAGES.notConfigured };
      case 'refused':
        return { status: 422, error: MESSAGES.refused };
      case 'too-slow':
        return { status: 504, error: MESSAGES.tooSlow };
      case 'busy':
        return { status: 503, error: MESSAGES.failed };
      default:
        return { status: 502, error: MESSAGES.failed };
    }
  }
  console.error('[lab-reports] Unexpected error:', error);
  return { status: 500, error: MESSAGES.failed };
}

/** What a file that cannot be read is to the one who sent it. */
function refusalForDocument(error: DocumentError): Refusal {
  switch (error.kind) {
    case 'type':
      return { status: 400, error: MESSAGES.fileType };
    case 'pages-app':
      return { status: 400, error: MESSAGES.pagesApp };
    case 'no-text':
      return { status: 422, error: MESSAGES.noText };
    case 'too-long':
      return { status: 422, error: MESSAGES.tooLong };
    case 'no-converter':
      return { status: 500, error: MESSAGES.serverFault };
    default:
      return { status: 422, error: MESSAGES.unreadable };
  }
}

/** What the sender has to look at first, or undefined when the report can go on. */
function toCheck(
  names: AskedNames,
  report: ReportDocument,
  drafts: ReportDocument[]
): Check | undefined {
  const found = new Map<string, Leftover>();
  for (const one of [report, ...drafts].flatMap((document) => document.left)) {
    if (!found.has(one.text)) found.set(one.text, one);
  }
  // A name that was not found may be misspelled above, and stand in the report untouched.
  const hidden = new Set(report.places.map((place) => place.label));
  const absent = names.expected
    .filter((person) => !hidden.has(person.label) && !names.absent.has(person.label))
    .map((person) => person.names[0]);
  if (found.size === 0 && absent.length === 0) return undefined;
  return { found: [...found.values()], absent };
}

/** The form's fields and files, with every file it saved noted in `saved` as soon as it begins. */
function parseUpload(
  req: Request,
  saved: string[]
): Promise<{ fields: Record<string, unknown>; files: Record<string, File[] | undefined> }> {
  return new Promise((resolve, reject) => {
    const form = new IncomingForm({
      maxFiles: 3,
      maxFileSize: MAX_BYTES,
      maxTotalFileSize: MAX_BYTES,
      maxFields: 5,
      maxFieldsSize: 32 * 1024,
      allowEmptyFiles: false,
      // Saved under a random name with no extension. The uploaded name is read for its extension
      // and goes no further: it often holds the student's name.
      keepExtensions: false,
    });
    form.on('fileBegin', (_name, file) => {
      saved.push(file.filepath);
    });
    form.parse(req, (error, fields, files) => {
      if (error) reject(error);
      else resolve({ fields, files });
    });
  });
}

const TOO_LARGE: number[] = [
  formErrors.biggerThanMaxFileSize,
  formErrors.biggerThanTotalMaxFileSize,
  formErrors.maxFieldsSizeExceeded,
];

const userOf = (res: Response): VerifiedUser | undefined =>
  res.locals.user as VerifiedUser | undefined;

/** One bucket for each signed-in user; for local work with sign-in switched off, one per address. */
const userKey = (req: Request, res: Response): string => {
  const user = userOf(res);
  return user?.oid ? `user:${user.oid}` : ipKeyGenerator(req.ip ?? '');
};

export function labReportsRouter(options: RouterOptions = {}): Router {
  const ask = options.ask ?? askClaude;
  const heartbeatMs = options.heartbeatMs ?? 15_000;
  const deadlineMs = options.deadlineMs ?? 240_000;
  const reading = new Turns(
    options.atOnce ?? (Number(process.env.LAB_REPORTS_AT_ONCE) || 4),
    options.longestLine ?? 40
  );

  // A whole class sits behind one address at school, so the limit on an address is wide. It is
  // there to stop a flood before any token is verified. The limits that matter are per user.
  const addressLimiter = rateLimit({
    windowMs: 60_000,
    limit: 120,
    standardHeaders: false,
    legacyHeaders: false,
    message: { error: MESSAGES.tooMany },
  });
  // Each request is counted as it comes in, and one that is refused before it reaches the model is
  // taken off the count again (`uncount`, below): a wrong file should not use up a student's
  // tries. One that reaches the model stays counted, whatever comes of it and also when the reader
  // goes away half-way, which is why this is not the limiter's own `skipFailedRequests`: that
  // forgets a request whose connection closed early.
  const minuteStore = new MemoryStore();
  const dayStore = new MemoryStore();
  const minuteLimiter = rateLimit({
    windowMs: 60_000,
    limit: (_req, res) => (isTeacher(userOf(res)) ? 30 : 6),
    keyGenerator: userKey,
    store: minuteStore,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: MESSAGES.tooMany },
  });
  const dayLimiter = rateLimit({
    windowMs: 24 * 60 * 60_000,
    limit: (_req, res) => (isTeacher(userOf(res)) ? 600 : 30),
    keyGenerator: userKey,
    store: dayStore,
    standardHeaders: false,
    legacyHeaders: false,
    message: { error: MESSAGES.dayLimit },
  });
  const uncount = (req: Request, res: Response) => {
    const key = userKey(req, res);
    return Promise.all([minuteStore.decrement(key), dayStore.decrement(key)]);
  };

  /** What a request that was taken in is read against, and with what. */
  interface Taken {
    lab: (typeof LABS)[number];
    handIn: (typeof HAND_INS)[number];
    view: 'teacher' | 'student';
    report: ReportDocument;
    drafts: Map<string, ReportDocument>;
    names: AskedNames;
  }

  /** Read the form and its files. Anything wrong with them is a refusal, and nothing is spent. */
  async function takeIn(req: Request, res: Response, saved: string[]): Promise<Taken | Refusal> {
    if (!req.is('multipart/form-data')) return { status: 400, error: MESSAGES.notAForm };
    let form: Awaited<ReturnType<typeof parseUpload>>;
    try {
      form = await parseUpload(req, saved);
    } catch (error) {
      const code = (error as { code?: number }).code;
      if (typeof code === 'number' && TOO_LARGE.includes(code)) {
        return { status: 413, error: MESSAGES.tooLarge };
      }
      if (code === formErrors.noEmptyFiles) return { status: 400, error: MESSAGES.noReport };
      return { status: 400, error: MESSAGES.notAForm };
    }

    const lab = LABS.find((entry) => entry.id === first(form.fields.lab));
    if (!lab) return { status: 400, error: MESSAGES.unknownLab };
    const handIn = HAND_INS.find((entry) => entry.id === first(form.fields.handIn));
    if (!handIn) return { status: 400, error: MESSAGES.unknownHandIn };
    // A teacher gets the teacher's answer unless they ask for the student's. What a student asks
    // for changes nothing.
    const view =
      isTeacher(userOf(res)) && first(form.fields.view) !== 'student' ? 'teacher' : 'student';

    const reportFiles = form.files.report ?? [];
    if (reportFiles.length !== 1) return { status: 400, error: MESSAGES.noReport };
    const draftFiles = new Map<string, File>();
    const comparable = new Set(comparableDrafts(handIn, MARK_ROWS, HAND_INS).map((d) => d.id));
    for (const [field, files] of Object.entries(form.files)) {
      if (field === 'report' || !files?.length) continue;
      const id = field.startsWith('draft-') ? field.slice('draft-'.length) : '';
      if (!comparable.has(id) || files.length !== 1) {
        return { status: 400, error: MESSAGES.noDraftHere };
      }
      draftFiles.set(id, files[0]);
    }
    for (const file of [reportFiles[0], ...draftFiles.values()]) {
      const wrong = readable(file.originalFilename ?? '');
      if (wrong) return refusalForDocument(wrong);
    }
    const names = readNames(first(form.fields.names), userOf(res), isTeacher(userOf(res)));
    if (!names) return { status: 400, error: MESSAGES.noNames };
    if (!modelConfigured() && !options.ask) return { status: 503, error: MESSAGES.notConfigured };
    if (reading.full) return { status: 503, error: MESSAGES.tooMany };

    try {
      const read = (file: File) =>
        readUpload(file.filepath, file.originalFilename ?? '', names.hiding);
      const report = await read(reportFiles[0]);
      const drafts = new Map<string, ReportDocument>();
      for (const [id, file] of draftFiles) drafts.set(id, await read(file));

      const check = toCheck(names, report, [...drafts.values()]);
      if (check) return { status: 422, error: MESSAGES.check, check };
      return { lab, handIn, view, report, drafts, names };
    } catch (error) {
      if (error instanceof DocumentError) return refusalForDocument(error);
      throw error;
    }
  }

  const handler: RequestHandler = async (req, res) => {
    const saved: string[] = [];
    let taken: Taken | Refusal;
    try {
      taken = await takeIn(req, res, saved);
    } catch (error) {
      console.error('[lab-reports] Could not take the request:', error);
      taken = { status: 500, error: MESSAGES.serverFault };
    } finally {
      // Whatever came of it, the uploaded files are deleted before anything is answered.
      await Promise.all(saved.map((file) => unlink(file).catch(() => undefined)));
    }
    if ('error' in taken) {
      await uncount(req, res);
      res.status(taken.status).json({ error: taken.error, check: taken.check });
      return;
    }
    // A reader who left while the files were read gets nothing, and nothing is spent on them.
    if (res.destroyed) {
      await uncount(req, res);
      return;
    }
    const { lab, handIn, view, report, drafts, names } = taken;

    // From here the request is accepted, and what follows is sent line by line.
    res.status(200);
    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    // nginx passes each line on as it comes, in place of holding the answer until it is whole.
    res.setHeader('X-Accel-Buffering', 'no');
    const send = (line: Record<string, unknown>) => {
      if (!res.writableEnded && !res.destroyed) res.write(`${JSON.stringify(line)}\n`);
    };

    const started = Date.now();
    const controller = new AbortController();
    let done = false;
    // The reader went away: stop the model's work, which nobody will see.
    res.on('close', () => {
      if (!done) controller.abort();
    });
    const beat = setInterval(() => send({ type: 'waiting' }), heartbeatMs);
    let deadline: ReturnType<typeof setTimeout> | undefined;
    let release: (() => void) | undefined;
    try {
      release = await reading.take(controller.signal, (ahead) => send({ type: 'queued', ahead }));
      send({ type: 'started', pages: report.length });
      deadline = setTimeout(() => controller.abort(), deadlineMs);

      const assessment = await assess(
        { lab, handIn, report, drafts, people: names.hiding.people },
        ask,
        controller.signal
      );
      send({
        type: 'result',
        view,
        assessment: view === 'teacher' ? assessment : forStudent(assessment),
      });
      console.log('[lab-reports] Assessed:', {
        lab: lab.id,
        handIn: handIn.id,
        view,
        pages: report.length,
        drafts: drafts.size,
        seconds: Math.round((Date.now() - started) / 1000),
      });
    } catch (error) {
      // A reader who went away gets no answer, and their leaving is no fault to log.
      const refusal = controller.signal.aborted
        ? { status: 504, error: MESSAGES.tooSlow }
        : refusalFor(error);
      send({ type: 'error', ...refusal });
    } finally {
      done = true;
      clearInterval(beat);
      clearTimeout(deadline);
      release?.();
      res.end();
    }
  };

  const router = Router();
  router.post('/assess', addressLimiter, requireLogin, minuteLimiter, dayLimiter, handler);
  return router;
}
