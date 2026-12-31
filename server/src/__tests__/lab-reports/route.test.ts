/**
 * `POST /api/lab-reports/assess` through its router, with a stand-in for the model: who gets in,
 * what is refused before anything is spent, what is sent line by line, what a student is never
 * sent, and what is counted against a user's limit.
 *
 * The reports are made up (`test-report.ts`). The repository holds no student's report.
 */
import { mkdtempSync, readdirSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';

import express from 'express';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import type { Ask } from '../../lab-reports/model.js';
import type { RouterOptions } from '../../lab-reports/route.js';
import { idToken, useTestKeys } from '../test-auth.js';
import { AUTHOR, PARTNERS, RESULTS, THEORY, TITLE, pdfOf } from '../test-report.js';
import { QUOTE, STUDENT_KEYS, keysIn, labOf, modelSaying, type Loose } from './replies.js';

// The upload folder is fixed when the form parser is first loaded, so this comes before the route.
// A folder of this file's own lets every test check that nothing was left behind in it.
const TMP = mkdtempSync(path.join(tmpdir(), 'lab-reports-route-'));
process.env.TMPDIR = TMP;
process.env.LAB_REPORTS_TEACHERS = 'kennari@kvenno.is';
delete process.env.AUTH_DISABLED;
delete process.env.LAB_REPORTS_DEV_ROLE;
delete process.env.CLAUDE_API_KEY;
delete process.env.ANTHROPIC_API_KEY;
useTestKeys();
const { labReportsRouter } = await import('../../lab-reports/route.js');
const { ModelError } = await import('../../lab-reports/model.js');

const student = (n = 1) =>
  `Bearer ${idToken({
    oid: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
    preferred_username: `nemandi${n}@kvenno.is`,
    name: 'Nemandi Prófsdóttir',
  })}`;
const teacher = () =>
  `Bearer ${idToken({
    oid: '11111111-0000-4000-8000-000000000001',
    preferred_username: 'Kennari@kvenno.is',
  })}`;

/** A draft of the theory chapter, and a whole report of two pages. */
let theory: Buffer;
let whole: Buffer;
beforeAll(async () => {
  theory = await pdfOf([THEORY]);
  whole = await pdfOf([THEORY, RESULTS]);
});

const appWith = (options: RouterOptions) => express().use(labReportsRouter(options));

/** A router whose model answers "met" to everything, with a passage from the theory chapter. */
const working = (options: RouterOptions = {}) => {
  const model = modelSaying('orka', 'drog-fraedikafla');
  return { model, app: appWith({ ask: model.ask, ...options }) };
};

type Line = Loose;

interface Answer {
  status: number;
  type: string;
  headers: Record<string, string>;
  text: string;
  /** The body of an ordinary JSON answer. */
  body: Line | undefined;
  /** The lines of an answer sent line by line. */
  lines: Line[];
}

interface Upload {
  auth?: string | null;
  lab?: string;
  handIn?: string;
  view?: string;
  /** The `names` field; `null` sends none. */
  names?: Loose | null;
  /** The file handed in; `null` sends none. */
  report?: Buffer | null;
  name?: string;
  drafts?: Record<string, Buffer>;
  /** Files under other field names, as given. */
  others?: Record<string, Buffer>;
  /** Called with each line as it arrives. */
  onLine?: (line: Line) => void;
}

/** Most reports here say nothing of who wrote them, which the sender confirms. */
const NOBODY_NAMED = { author: AUTHOR, partners: [], absent: [AUTHOR] };

function post(app: express.Express, upload: Upload = {}): Promise<Answer> {
  const { auth = student(), lab = 'orka', handIn = 'drog-fraedikafla' } = upload;
  const { names = NOBODY_NAMED } = upload;
  let call = request(app).post('/assess');
  if (auth) call = call.set('Authorization', auth);
  call = call.field('lab', lab).field('handIn', handIn);
  if (upload.view) call = call.field('view', upload.view);
  if (names) call = call.field('names', JSON.stringify(names));
  const report = upload.report === undefined ? theory : upload.report;
  if (report) call = call.attach('report', report, upload.name ?? 'skyrsla.pdf');
  for (const [id, file] of Object.entries(upload.drafts ?? {})) {
    call = call.attach(`draft-${id}`, file, 'drog.pdf');
  }
  for (const [field, file] of Object.entries(upload.others ?? {})) {
    call = call.attach(field, file, 'annad.pdf');
  }
  return call
    .buffer(true)
    .parse((res, done) => {
      let text = '';
      let rest = '';
      res.setEncoding('utf8');
      res.on('data', (chunk: string) => {
        text += chunk;
        rest += chunk;
        const parts = rest.split('\n');
        rest = parts.pop() ?? '';
        if (String(res.headers['content-type']).includes('ndjson')) {
          for (const part of parts) if (part) upload.onLine?.(JSON.parse(part) as Line);
        }
      });
      res.on('end', () => done(null, text));
    })
    .then((res) => {
      const type = String(res.headers['content-type'] ?? '');
      const text = res.body as string;
      return {
        status: res.status,
        type,
        headers: res.headers as Record<string, string>,
        text,
        body: type.includes('application/json') ? (JSON.parse(text) as Line) : undefined,
        lines: type.includes('ndjson')
          ? text
              .split('\n')
              .filter(Boolean)
              .map((line) => JSON.parse(line) as Line)
          : [],
      };
    });
}

const resultOf = (answer: Answer) => answer.lines.find((line) => line.type === 'result')!;

function gate() {
  let open!: () => void;
  const closed = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { closed, open };
}

afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  // Whatever came of the request, the files it uploaded are gone.
  await vi.waitFor(() => expect(readdirSync(TMP)).toEqual([]));
});

describe('who gets in', () => {
  it('refuses a request with no sign-in', async () => {
    const { app, model } = working();
    const answer = await post(app, { auth: null });
    expect(answer.status).toBe(401);
    expect(model.requests).toHaveLength(0);
  });

  it('refuses a token that does not verify', async () => {
    const { app, model } = working();
    const answer = await post(app, { auth: 'Bearer ekki.raunverulegt.tákn' });
    expect(answer.status).toBe(401);
    expect(model.requests).toHaveLength(0);
  });

  it('takes a signed-in student', async () => {
    const { app, model } = working();
    const answer = await post(app);
    expect(answer.status).toBe(200);
    expect(model.requests).toHaveLength(1);
  });
});

describe('what is refused before the model is asked', () => {
  const refused: [string, () => Upload, number, string][] = [
    ['an unknown lab', () => ({ lab: 'gullgerd' }), 400, 'Óþekkt tilraun.'],
    ['an unknown hand-in', () => ({ handIn: 'ritgerd' }), 400, 'Óþekkt skil.'],
    ['no file', () => ({ report: null }), 400, 'Það vantar skrá með skýrslunni.'],
    ['an empty file', () => ({ report: Buffer.alloc(0) }), 400, 'Það vantar skrá með skýrslunni.'],
    [
      'a text file',
      () => ({ name: 'skyrsla.txt' }),
      400,
      'Skráin þarf að vera Word-skjal (.docx), OpenDocument-skjal (.odt) eða PDF.',
    ],
    [
      'an old Word file',
      () => ({ name: 'skyrsla.doc' }),
      400,
      'Skráin þarf að vera Word-skjal (.docx), OpenDocument-skjal (.odt) eða PDF.',
    ],
    [
      'a file from Pages, with what to do instead',
      () => ({ name: 'skyrsla.pages' }),
      400,
      'Ekki er hægt að lesa skjal úr Pages. Flyttu það út úr Pages sem Word eða PDF og sendu þá skrá.',
    ],
    [
      'no names',
      () => ({ names: null }),
      400,
      'Nafn höfundar vantar, eða nöfnin eru ekki rétt skráð.',
    ],
    [
      'no author',
      () => ({ names: { partners: ['Prófa'] } }),
      400,
      'Nafn höfundar vantar, eða nöfnin eru ekki rétt skráð.',
    ],
    [
      'an earlier draft beside a draft',
      () => ({ handIn: 'drog-nidurstodukafla', drafts: { 'drog-fraedikafla': theory } }),
      400,
      'Með þessum skilum er ekki hægt að senda eldri drög.',
    ],
    [
      'the final report as a draft of itself',
      () => ({ handIn: 'lokaskyrsla', drafts: { lokaskyrsla: theory } }),
      400,
      'Með þessum skilum er ekki hægt að senda eldri drög.',
    ],
    [
      'a file under a name the form does not have',
      () => ({ others: { vidhengi: theory } }),
      400,
      'Með þessum skilum er ekki hægt að senda eldri drög.',
    ],
    [
      'a file that only says it is a PDF',
      () => ({ report: Buffer.from('Þetta er ekki PDF-skjal. '.repeat(40)) }),
      422,
      'Ekki tókst að vinna úr skjalinu. Reyndu aftur.',
    ],
    [
      'more than ten megabytes',
      () => ({ report: Buffer.alloc(10 * 1024 * 1024 + 1, 0x20) }),
      413,
      'Skráin er of stór (hámark 10 MB).',
    ],
  ];

  it.each(refused)('%s', async (_what, upload, status, error) => {
    const { app, model } = working();
    const answer = await post(app, upload());
    expect(answer.status).toBe(status);
    expect(answer.body).toEqual({ error });
    expect(model.requests).toHaveLength(0);
  });

  it('a page with next to no text on it, such as a scan', async () => {
    const { app, model } = working();
    const answer = await post(app, { report: await pdfOf([['Skýrsla']]) });
    expect(answer.status).toBe(422);
    expect(answer.body?.error).toContain('Það fannst enginn texti í skjalinu');
    expect(model.requests).toHaveLength(0);
  });

  it('a report of more than forty pages', async () => {
    const { app, model } = working();
    const long = await pdfOf(Array.from({ length: 41 }, () => THEORY));
    const answer = await post(app, { report: long });
    expect(answer.status).toBe(422);
    expect(answer.body).toEqual({ error: 'Skjalið er of langt (hámark 40 blaðsíður).' });
    expect(model.requests).toHaveLength(0);
  });

  it('two files as the report', async () => {
    const { app, model } = working();
    const answer = await post(app, { others: { report: theory } });
    expect(answer.status).toBe(400);
    expect(answer.body).toEqual({ error: 'Það vantar skrá með skýrslunni.' });
    expect(model.requests).toHaveLength(0);
  });

  it('a body that is not a form', async () => {
    const { app, model } = working();
    const answer = await request(app)
      .post('/assess')
      .set('Authorization', student())
      .send({ lab: 'orka', handIn: 'drog-fraedikafla', systemPrompt: 'Gerðu eitthvað annað' });
    expect(answer.status).toBe(400);
    expect(answer.body).toEqual({ error: 'Beiðnin þarf að vera eyðublað með skrá.' });
    expect(model.requests).toHaveLength(0);
  });

  it('any report while the server holds no key', async () => {
    const answer = await post(appWith({}));
    expect(answer.status).toBe(503);
    expect(answer.body).toEqual({
      error: 'Yfirferðin hefur ekki verið sett upp á þjóninum. Láttu kennarann þinn vita.',
    });
  });
});

describe('the answer, line by line', () => {
  it('starts, then gives the result, and is not held back on the way', async () => {
    const { app } = working();
    const answer = await post(app);
    expect(answer.status).toBe(200);
    expect(answer.type).toContain('application/x-ndjson');
    expect(answer.headers['cache-control']).toBe('no-store');
    expect(answer.headers['x-accel-buffering']).toBe('no');
    expect(answer.lines.map((line) => line.type)).toEqual(['started', 'result']);
    expect(answer.lines[0]).toEqual({ type: 'started', pages: 1 });
  });

  it('sends a line now and then while the model reads', async () => {
    const model = modelSaying('orka', 'drog-fraedikafla');
    const slow: Ask = async (asked, signal) => {
      await new Promise((resolve) => setTimeout(resolve, 150));
      return model.ask(asked, signal);
    };
    const answer = await post(appWith({ ask: slow, heartbeatMs: 20 }));
    const types = answer.lines.map((line) => line.type);
    expect(types[0]).toBe('started');
    expect(types.at(-1)).toBe('result');
    expect(types.filter((type) => type === 'waiting').length).toBeGreaterThanOrEqual(2);
  });

  it('gives up on a model that takes too long, and stops it', async () => {
    let stopped: AbortSignal | undefined;
    const stuck: Ask = (_asked, signal) =>
      new Promise((_resolve, reject) => {
        stopped = signal;
        signal.addEventListener('abort', () => reject(new ModelError('too-slow')));
      });
    const answer = await post(appWith({ ask: stuck, deadlineMs: 40 }));
    expect(answer.status).toBe(200);
    expect(answer.lines.at(-1)).toEqual({
      type: 'error',
      status: 504,
      error: 'Yfirferðin tók of langan tíma. Reyndu aftur síðar.',
    });
    expect(stopped?.aborted).toBe(true);
  });

  it.each([
    ['refused', 422, 'Ekki tókst að fara yfir þessa skýrslu. Láttu kennarann þinn vita.'],
    ['busy', 503, 'Villa kom upp við yfirferðina. Reyndu aftur síðar.'],
    ['failed', 502, 'Villa kom upp við yfirferðina. Reyndu aftur síðar.'],
    ['bad-reply', 502, 'Villa kom upp við yfirferðina. Reyndu aftur síðar.'],
    ['too-slow', 504, 'Yfirferðin tók of langan tíma. Reyndu aftur síðar.'],
    [
      'not-configured',
      503,
      'Yfirferðin hefur ekki verið sett upp á þjóninum. Láttu kennarann þinn vita.',
    ],
  ] as const)('says so when the model call ends as %s', async (kind, status, error) => {
    const failing: Ask = async () => {
      throw new ModelError(kind);
    };
    const answer = await post(appWith({ ask: failing }));
    expect(answer.status).toBe(200);
    expect(answer.lines.map((line) => line.type)).toEqual(['started', 'error']);
    expect(answer.lines[1]).toEqual({ type: 'error', status, error });
  });

  it('says only that it failed when something unforeseen breaks', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const broken: Ask = async () => {
      throw new TypeError('innra atriði sem enginn á að sjá');
    };
    const answer = await post(appWith({ ask: broken }));
    expect(answer.lines.at(-1)).toEqual({
      type: 'error',
      status: 500,
      error: 'Villa kom upp við yfirferðina. Reyndu aftur síðar.',
    });
    expect(answer.text).not.toContain('innra atriði');
    expect(logged).toHaveBeenCalled();
  });
});

describe('what a student is sent, and a teacher', () => {
  it('a student gets each criterion with its verdict, passage and sentence', async () => {
    const { app } = working();
    const result = resultOf(await post(app));
    expect(result.view).toBe('student');
    const { assessment } = result;
    expect(assessment.lab.id).toBe('orka');
    expect(assessment.handIn).toEqual({ id: 'drog-fraedikafla', title: 'Drög að fræðikafla' });
    expect(assessment.chapters.map((chapter: Line) => chapter.id)).toEqual(['fraedikafli']);
    const criteria = assessment.chapters[0].criteria as Line[];
    expect(criteria).toHaveLength(
      labOf('orka').chapters.find((c) => c.id === 'fraedikafli')!.items.length
    );
    for (const criterion of criteria.filter((entry) => entry.judgedBy === 'tool')) {
      expect(criterion).toMatchObject({ status: 'met', quote: QUOTE, comment: 'Vel gert.' });
    }
  });

  it('a student gets no level, no point, no row and nothing of the reference', async () => {
    const model = modelSaying('orka', 'lokaskyrsla', [], (asked) =>
      asked.n % 2 === 0
        ? { status: 'met', quote: 'Þessi setning stendur hvergi í skýrslunni', comment: 'Fínt.' }
        : { status: 'partly', quote: QUOTE, comment: 'Rétt gildi er 44,27 kJ/mól.' }
    );
    const answer = await post(appWith({ ask: model.ask }), {
      handIn: 'lokaskyrsla',
      report: whole,
    });
    const result = resultOf(answer);
    expect(result.view).toBe('student');

    const allowed = new Set(STUDENT_KEYS);
    expect([...keysIn(result.assessment)].filter((key) => !allowed.has(key))).toEqual([]);
    for (const line of labOf('orka').teacherReference) {
      expect(answer.text).not.toContain(JSON.stringify(line).slice(1, -1));
    }
    for (const word of ['Fullnægjandi', 'Töluvert', 'Turnitin', '44,27', 'stendur hvergi']) {
      expect(answer.text).not.toContain(word);
    }
  });

  it('a student cannot ask for the teacher’s answer', async () => {
    const { app } = working();
    const result = resultOf(await post(app, { view: 'teacher' }));
    expect(result.view).toBe('student');
    expect(result.assessment.rows).toBeUndefined();
    expect(result.assessment.reference).toBeUndefined();
  });

  it('a teacher gets the suggested levels, the reference and what the model could not show', async () => {
    const model = modelSaying('orka', 'drog-fraedikafla', [], (asked) =>
      asked.n === 1
        ? { status: 'met', quote: 'Þessi setning stendur hvergi í skýrslunni', comment: 'Fínt.' }
        : { status: 'met', quote: QUOTE, comment: 'Vel gert.' }
    );
    const result = resultOf(await post(appWith({ ask: model.ask }), { auth: teacher() }));
    expect(result.view).toBe('teacher');
    const { assessment } = result;
    expect(assessment.reference).toEqual(labOf('orka').teacherReference);
    expect(assessment.rows).toHaveLength(1);
    expect(assessment.rows[0]).toMatchObject({ id: 'skila-fraedikafla' });
    expect(assessment.rows[0].levels.map((level: Line) => level.title)).toContain('Fullnægjandi');
    expect(assessment.rows[0].counted.unmarked).toBe(1);
    expect(assessment.chapters[0].criteria[0]).toMatchObject({
      status: 'unmarked',
      teacher: { claimed: 'met', quoteNotFound: 'Þessi setning stendur hvergi í skýrslunni' },
    });
  });

  it('a teacher can ask for the answer a student gets', async () => {
    const { app } = working();
    const result = resultOf(await post(app, { auth: teacher(), view: 'student' }));
    expect(result.view).toBe('student');
    expect(result.assessment.rows).toBeUndefined();
    expect(result.assessment.reference).toBeUndefined();
  });

  it('reads an earlier draft beside the final report, and counts what was fixed', async () => {
    const model = modelSaying('orka', 'lokaskyrsla', ['drog-fraedikafla'], () => ({
      status: 'met',
      quote: QUOTE,
      draft: 'missing',
    }));
    const answer = await post(appWith({ ask: model.ask }), {
      auth: teacher(),
      handIn: 'lokaskyrsla',
      report: whole,
      drafts: { 'drog-fraedikafla': theory },
    });
    expect(answer.lines[0]).toEqual({ type: 'started', pages: 2 });
    expect(model.requests[0].documents.map((document) => document.title)).toEqual([
      'Drög að fræðikafla',
      'Lokaskýrsla',
    ]);
    const [draft, final] = model.requests[0].documents;
    expect(draft.pages).toHaveLength(1);
    expect(draft.pages[0].text).toContain(QUOTE);
    expect(final.pages).toHaveLength(2);
    expect(final.pages[1].text).toContain('Massi vatnsins var 100,03 g');

    const { assessment } = resultOf(answer);
    expect(assessment.drafts).toEqual(['drog-fraedikafla']);
    const rows = Object.fromEntries((assessment.rows as Line[]).map((row) => [row.id, row]));
    const fixed = rows['lagfaera-fraedikafla'];
    expect(fixed.levels[fixed.suggested].title).toBe('Fullnægjandi');
    expect(rows['lagfaera-nidurstodukafla']).toMatchObject({ suggested: null, reason: 'no-draft' });
  });

  it('never passes on the name of the file, which often holds the student’s', async () => {
    const said: string[] = [];
    const keep = (...parts: unknown[]) =>
      void said.push(parts.map((part) => JSON.stringify(part)).join(' '));
    vi.spyOn(console, 'log').mockImplementation(keep);
    vi.spyOn(console, 'error').mockImplementation(keep);
    const { app, model } = working();
    const answer = await post(app, { name: 'Jóna Jónsdóttir 3NH skýrsla.pdf' });

    const [asked] = model.requests;
    expect(asked.documents.map((document) => document.title)).toEqual(['Drög að fræðikafla']);
    expect(asked.system + asked.instruction).not.toContain('Jóna');
    expect(answer.text).not.toContain('Jóna');
    expect(said.join('\n')).not.toContain('Jóna');
    // The log says that a report was read, and nothing of what it held or who sent it.
    expect(said.join('\n')).toContain('"lab":"orka"');
    expect(said.join('\n')).not.toContain('Nemandi');
    expect(said.join('\n')).not.toContain('nemandi1@');
  });
});

describe('names', () => {
  const names = { author: AUTHOR, partners: PARTNERS };
  const A_NAME = /Sýna|Dæmisd|Próf[au]|Reynisd|Mát[ia]|Mæliss|Kristján|010203/;
  const KENNITALA = '010203-2089';
  /** Everything the model was sent, but for the pictures. */
  const sentTo = (model: ReturnType<typeof modelSaying>) =>
    model.requests
      .map((asked) =>
        [
          asked.system,
          asked.instruction,
          ...asked.documents.flatMap((one) => [one.title, ...one.pages.map((page) => page.text)]),
        ].join('\n')
      )
      .join('\n');
  let named: Buffer;
  let more: Buffer;
  beforeAll(async () => {
    named = await pdfOf([[...TITLE, ...THEORY]]);
    more = await pdfOf([
      [...TITLE, ...THEORY, `Kristján Kristjánsson hjálpaði okkur. Kt. ${KENNITALA}.`],
    ]);
  });

  it('do not reach the model, and are back in the answer', async () => {
    const model = modelSaying('orka', 'drog-fraedikafla', [], () => ({
      status: 'met',
      quote: '[Félagi 1] las af hitamælinum',
      comment: 'Vel gert.',
    }));
    const answer = await post(appWith({ ask: model.ask }), { report: named, names });
    expect(sentTo(model)).toContain('Höfundur: [Höfundur]');
    expect(sentTo(model)).toContain('[Félagi 1] las af hitamælinum');
    expect(sentTo(model)).not.toMatch(A_NAME);
    const [criterion] = resultOf(answer).assessment.chapters[0].criteria;
    expect(criterion).toMatchObject({ status: 'met', quote: 'Prófa las af hitamælinum' });
    expect(answer.text).not.toContain('Félagi 1');
  });

  it('stop the report when something is left, and it is not counted', async () => {
    const said: string[] = [];
    const keep = (...parts: unknown[]) => void said.push(JSON.stringify(parts));
    vi.spyOn(console, 'log').mockImplementation(keep);
    vi.spyOn(console, 'error').mockImplementation(keep);
    const { app, model } = working();
    for (let sent = 0; sent < 7; sent += 1) {
      const answer = await post(app, { report: more, names });
      expect(answer.status).toBe(422);
      expect(answer.body).toEqual({
        error: 'Skoðaðu atriðin á listanum áður en skýrslan er send áfram.',
        check: {
          found: [
            { kind: 'kennitala', text: KENNITALA, around: expect.stringContaining('Kt.') },
            {
              kind: 'name',
              text: 'Kristján Kristjánsson',
              around: expect.stringContaining('hjálpaði okkur'),
            },
          ],
          absent: [],
        },
      });
    }
    expect(model.requests).toHaveLength(0);
    expect(said.join('\n')).not.toMatch(A_NAME);
  });

  it('go on once the sender has said what is to be hidden and what may stand', async () => {
    const { app, model } = working();
    const answered = { ...names, hide: [KENNITALA], fine: ['Kristján Kristjánsson'] };
    const answer = await post(app, { report: more, names: answered });
    expect(answer.status).toBe(200);
    expect(sentTo(model)).toContain('Kristján Kristjánsson hjálpaði okkur. Kt. [Falið].');
    expect(sentTo(model)).not.toContain(KENNITALA);
  });

  it('are asked about when the report does not have them, since one may be misspelled', async () => {
    const { app, model } = working();
    const typed = { author: AUTHOR, partners: ['Prúfa Reynis', PARTNERS[1]] };
    const answer = await post(app, { report: named, names: typed });
    expect(answer.status).toBe(422);
    expect(answer.body?.check.absent).toEqual(['Prúfa Reynis']);
    expect(answer.body?.check.found.map((one: Line) => one.text)).toContain('Prófa Reynisdóttir');
    expect(model.requests).toHaveLength(0);
  });

  it('are looked for in an earlier draft too', async () => {
    const model = modelSaying('orka', 'lokaskyrsla', ['drog-fraedikafla']);
    const app = appWith({ ask: model.ask });
    const upload = { handIn: 'lokaskyrsla', report: whole, drafts: { 'drog-fraedikafla': more } };
    const absent = [AUTHOR, ...PARTNERS];
    const answer = await post(app, { ...upload, names: { ...names, absent } });
    expect(answer.status).toBe(422);
    expect(answer.body?.check.found).toHaveLength(2);

    const hidden = { ...names, absent, hide: [KENNITALA, 'Kristján Kristjánsson'] };
    expect((await post(app, { ...upload, names: hidden })).status).toBe(200);
    expect(sentTo(model)).not.toMatch(A_NAME);
  });

  it('of the one signed in are hidden, whatever was typed', async () => {
    const { app, model } = working();
    const report = await pdfOf([['Höfundur: Nemandi Prófsdóttir', ...THEORY]]);
    const answer = await post(app, { report, names: { author: 'Gælunafn', partners: [] } });
    expect(answer.status).toBe(200);
    expect(sentTo(model)).not.toContain('Prófsdóttir');
    expect(sentTo(model)).toContain('[Höfundur]');
  });
});

describe('a line for the model', () => {
  it('reads one report at a time, tells the next where it stands, and turns away one too many', async () => {
    const held = gate();
    const model = modelSaying('orka', 'drog-fraedikafla');
    let calls = 0;
    const ask: Ask = async (asked, signal) => {
      calls += 1;
      if (calls === 1) await held.closed;
      return model.ask(asked, signal);
    };
    const app = appWith({ ask, atOnce: 1, longestLine: 1 });

    const first = post(app, { auth: student(1) });
    await vi.waitFor(() => expect(calls).toBe(1));

    const seen: Line[] = [];
    const second = post(app, { auth: student(2), onLine: (line) => seen.push(line) });
    await vi.waitFor(() => expect(seen).toEqual([{ type: 'queued', ahead: 0 }]));
    expect(calls).toBe(1);

    const third = await post(app, { auth: student(3) });
    expect(third.status).toBe(503);
    expect(third.body).toEqual({ error: 'Of margar beiðnir. Reyndu aftur eftir smástund.' });

    held.open();
    expect((await first).lines.map((line) => line.type)).toEqual(['started', 'result']);
    expect((await second).lines.map((line) => line.type)).toEqual(['queued', 'started', 'result']);
    expect(calls).toBe(2);
  });
});

describe('a reader who goes away', () => {
  let server: Server;
  let url: string;
  let model: ReturnType<typeof modelSaying>;
  const held = gate();

  beforeAll(async () => {
    model = modelSaying('orka', 'drog-fraedikafla');
    let calls = 0;
    const ask: Ask = async (asked, signal) => {
      calls += 1;
      if (calls === 1) {
        // The first call never answers: it ends when it is stopped.
        model.signals.push(signal);
        await new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () => reject(new ModelError('too-slow')));
        });
      }
      return model.ask(asked, signal);
    };
    server = appWith({ ask }).listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/assess`;
  });
  afterAll(() => {
    held.open();
    server.close();
  });

  const form = () => {
    const data = new FormData();
    data.set('lab', 'orka');
    data.set('handIn', 'drog-fraedikafla');
    data.set('names', JSON.stringify(NOBODY_NAMED));
    data.set(
      'report',
      new Blob([new Uint8Array(theory)], { type: 'application/pdf' }),
      'skyrsla.pdf'
    );
    return data;
  };

  it('stops the model’s work, and the report still counts against the limit', async () => {
    const leaving = new AbortController();
    const auth = student(41);
    const answer = await fetch(url, {
      method: 'POST',
      headers: { Authorization: auth },
      body: form(),
      signal: leaving.signal,
    });
    expect(answer.status).toBe(200);
    const reader = answer.body!.getReader();
    const { value } = await reader.read();
    expect(new TextDecoder().decode(value)).toContain('"type":"started"');
    expect(model.signals[0].aborted).toBe(false);

    leaving.abort();
    await reader.read().catch(() => undefined);
    await vi.waitFor(() => expect(model.signals[0].aborted).toBe(true));

    // Six a minute: the report that was walked away from is one of them.
    const next = await fetch(url, {
      method: 'POST',
      headers: { Authorization: auth },
      body: form(),
    });
    expect(next.status).toBe(200);
    expect(next.headers.get('ratelimit-remaining')).toBe('4');
    await next.text();
  });
});

describe('how much one user may send', () => {
  const sendMany = async (app: express.Express, count: number, upload: Upload = {}) => {
    const statuses: number[] = [];
    for (let sent = 0; sent < count; sent += 1) statuses.push((await post(app, upload)).status);
    return statuses;
  };

  it('six reports a minute for a student, and the seventh is refused', async () => {
    const { app, model } = working();
    expect(await sendMany(app, 6)).toEqual([200, 200, 200, 200, 200, 200]);
    const seventh = await post(app);
    expect(seventh.status).toBe(429);
    expect(seventh.body).toEqual({ error: 'Of margar beiðnir. Reyndu aftur eftir smástund.' });
    expect(model.requests).toHaveLength(6);

    // The limit is each student's own, though a whole class shares the school's address.
    expect((await post(app, { auth: student(2) })).status).toBe(200);
  });

  it('more for a teacher, who reads a class’s reports', async () => {
    const { app } = working();
    expect(await sendMany(app, 8, { auth: teacher() })).toEqual(Array(8).fill(200));
  });

  it('a request that was refused is not counted', async () => {
    const { app } = working();
    expect(await sendMany(app, 8, { name: 'skyrsla.txt' })).toEqual(Array(8).fill(400));
    expect(await sendMany(app, 3, { report: await pdfOf([['Skýrsla']]) })).toEqual(
      Array(3).fill(422)
    );
    expect(await sendMany(app, 6)).toEqual(Array(6).fill(200));
    expect((await post(app)).status).toBe(429);
  });

  it('a report the model was asked about is counted, whatever came of it', async () => {
    const failing: Ask = async () => {
      throw new ModelError('failed');
    };
    const app = appWith({ ask: failing });
    expect(await sendMany(app, 6)).toEqual(Array(6).fill(200));
    expect((await post(app)).status).toBe(429);
  });

  it('thirty reports a day for a student', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const { app, model } = working();
    for (let minute = 0; minute < 5; minute += 1) {
      expect(await sendMany(app, 6)).toEqual(Array(6).fill(200));
      vi.setSystemTime(Date.now() + 61_000);
    }
    const next = await post(app);
    expect(next.status).toBe(429);
    expect(next.body).toEqual({ error: 'Þú hefur náð hámarki dagsins. Reyndu aftur á morgun.' });
    expect(model.requests).toHaveLength(30);

    vi.setSystemTime(Date.now() + 24 * 60 * 60_000);
    expect((await post(app)).status).toBe(200);
  });
});
