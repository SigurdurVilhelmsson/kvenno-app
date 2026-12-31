/**
 * The request the page sends for one report, and the reading of the server's answer.
 *
 * The server stands behind a stubbed `fetch` here; its own tests are in `server/`.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  MAX_BYTES,
  MESSAGES,
  ReviewError,
  extensionOf,
  formFor,
  problemWith,
  readLines,
  review,
} from '../review/assess';
import type { Names } from '../review/names';
import type { Assessment, Progress, StreamLine } from '../review/types';

const authHeaders = vi.hoisted(() => vi.fn());
vi.mock('../utils/authToken', () => ({ authHeaders }));

const assessment: Assessment = {
  lab: { id: 'orka', title: 'Orka í efnahvörfum', number: 1, course: 'EFNA2EH05' },
  handIn: { id: 'drog-fraedikafla', title: 'Drög að fræðikafla' },
  drafts: [],
  chapters: [],
};

/** Made-up people. */
const names: Names = {
  author: 'Sýna Dæmisdóttir',
  partners: ['Prófa Reynisdóttir'],
  hide: [],
  fine: ['Berg'],
  absent: [],
};

const file = (name: string, bytes = 10) => new File([new Uint8Array(bytes)], name);

/** An answer body that arrives in the given pieces. */
function body(...pieces: (string | Uint8Array)[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const piece of pieces) {
        controller.enqueue(typeof piece === 'string' ? encoder.encode(piece) : piece);
      }
      controller.close();
    },
  });
}

const lines = (...all: StreamLine[]) => all.map((line) => `${JSON.stringify(line)}\n`).join('');

beforeEach(() => {
  authHeaders.mockReset();
  authHeaders.mockResolvedValue({ Authorization: 'Bearer token' });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('the files a review takes', () => {
  it('knows a Word document, an OpenDocument one and a PDF by the end of the name', () => {
    expect(extensionOf(file('Skýrsla.DOCX'))).toBe('.docx');
    expect(extensionOf(file('skyrsla.odt'))).toBe('.odt');
    expect(extensionOf(file('skyrsla.pdf'))).toBe('.pdf');
    expect(extensionOf(file('skyrsla.doc'))).toBeUndefined();
    expect(extensionOf(file('skyrsla.pdf.txt'))).toBeUndefined();
  });

  it('names a file of another kind before anything is sent', () => {
    expect(problemWith([file('a.docx'), file('mynd.png')])).toBe(MESSAGES.fileType);
  });

  it('tells somebody with a file from Pages what to do with it', () => {
    expect(problemWith([file('Skýrsla.pages')])).toBe(MESSAGES.pagesApp);
  });

  it('counts the size of all the files together', () => {
    const half = MAX_BYTES / 2;
    expect(problemWith([file('a.docx', half), file('b.pdf', half)])).toBeUndefined();
    expect(problemWith([file('a.docx', half), file('b.pdf', half + 1)])).toBe(MESSAGES.tooLarge);
  });
});

describe('the form that is sent', () => {
  const sent = formFor({
    lab: 'jafnvaegi',
    handIn: 'lokaskyrsla',
    names,
    report: file('Jóna Jónsdóttir 3NH jafnvægi.docx'),
    drafts: { 'drog-fraedikafla': file('Jóna drög.pdf'), 'drog-nidurstodukafla': undefined },
  });

  it('holds the lab, the hand-in, the report and the drafts that were chosen', () => {
    expect([...sent.keys()]).toEqual([
      'lab',
      'handIn',
      'names',
      'report',
      'draft-drog-fraedikafla',
    ]);
    expect(sent.get('lab')).toBe('jafnvaegi');
    expect(sent.get('handIn')).toBe('lokaskyrsla');
  });

  it('holds the names to hide, for the server to take out of the report', () => {
    expect(JSON.parse(sent.get('names') as string)).toEqual(names);
  });

  it('sends a file under the name of its kind, never the name it was given', () => {
    expect((sent.get('report') as File).name).toBe('report.docx');
    expect((sent.get('draft-drog-fraedikafla') as File).name).toBe('draft.pdf');
    const names = [...sent.values()].map((value) => (value instanceof File ? value.name : value));
    expect(names.join(' ')).not.toMatch(/Jón/);
  });

  it('never says who is asking: the server decides that from the sign-in', () => {
    expect([...sent.keys()].some((key) => /view|role|teacher|kennari/i.test(key))).toBe(false);
  });
});

describe('reading the answer as it comes', () => {
  it('reports each stage and returns the result', async () => {
    const seen: Progress[] = [];
    const answer = await readLines(
      body(
        lines(
          { type: 'queued', ahead: 3 },
          { type: 'queued', ahead: 1 },
          { type: 'queued', ahead: 0 },
          { type: 'started', pages: 7 },
          { type: 'waiting' },
          { type: 'waiting' },
          { type: 'result', view: 'student', assessment }
        )
      ),
      (progress) => seen.push(progress)
    );
    expect(seen).toEqual([
      { stage: 'queued', ahead: 3 },
      { stage: 'queued', ahead: 1 },
      { stage: 'queued', ahead: 0 },
      { stage: 'reading', pages: 7 },
    ]);
    expect(answer).toEqual({ view: 'student', assessment });
  });

  it('puts together a line that arrives in pieces, cut inside a letter', async () => {
    const whole = new TextEncoder().encode(
      lines({ type: 'started', pages: 2 }, { type: 'result', view: 'teacher', assessment })
    );
    // "Orka í efnahvörfum": the cut falls inside the two bytes of "í".
    const cut = whole.indexOf(0xc3) + 1;
    const seen: Progress[] = [];
    const answer = await readLines(
      body(whole.slice(0, 5), whole.slice(5, cut), whole.slice(cut)),
      (progress) => seen.push(progress)
    );
    expect(seen).toEqual([{ stage: 'reading', pages: 2 }]);
    expect(answer.assessment.lab.title).toBe('Orka í efnahvörfum');
    expect(answer.view).toBe('teacher');
  });

  it('reads a last line that has no line end', async () => {
    const text = JSON.stringify({ type: 'result', view: 'student', assessment });
    await expect(readLines(body(text), () => {})).resolves.toEqual({ view: 'student', assessment });
  });

  it("gives the server's sentence and status when the reading failed", async () => {
    const failed = readLines(
      body(lines({ type: 'started', pages: 2 }, { type: 'error', status: 502, error: 'Villa.' })),
      () => {}
    );
    await expect(failed).rejects.toMatchObject({
      name: 'ReviewError',
      message: 'Villa.',
      status: 502,
    });
  });

  it('says the connection was cut when the answer ends with no result', async () => {
    const cut = readLines(
      body(lines({ type: 'started', pages: 2 }, { type: 'waiting' })),
      () => {}
    );
    await expect(cut).rejects.toMatchObject({ message: MESSAGES.cutOff });
  });

  it('says so when a line is not what the server sends', async () => {
    await expect(readLines(body('<html>502</html>\n'), () => {})).rejects.toMatchObject({
      message: MESSAGES.unexpected,
    });
    await expect(readLines(body('"result"\n'), () => {})).rejects.toMatchObject({
      message: MESSAGES.unexpected,
    });
  });
});

describe('one review', () => {
  const request = { lab: 'orka', handIn: 'drog-fraedikafla', names, report: file('skyrsla.docx') };

  it('posts the form with the sign-in and resolves with the result', async () => {
    const fetched = vi.fn().mockResolvedValue(
      new Response(
        body(lines({ type: 'queued', ahead: 0 }, { type: 'result', view: 'student', assessment })),
        {
          status: 200,
          headers: { 'Content-Type': 'application/x-ndjson' },
        }
      )
    );
    vi.stubGlobal('fetch', fetched);
    const seen: Progress[] = [];

    await expect(review(request, (progress) => seen.push(progress))).resolves.toEqual({
      view: 'student',
      assessment,
    });
    expect(seen).toEqual([{ stage: 'sending' }, { stage: 'queued', ahead: 0 }]);

    const [address, options] = fetched.mock.calls[0];
    expect(address).toBe('/api/lab-reports/assess');
    expect(options.method).toBe('POST');
    expect(options.headers).toEqual({ Authorization: 'Bearer token' });
    expect(options.body).toBeInstanceOf(FormData);
    // The browser sets the form's own content type, with its boundary.
    expect(Object.keys(options.headers)).not.toContain('Content-Type');
  });

  it('sends nothing when a file is of the wrong kind', async () => {
    const fetched = vi.fn();
    vi.stubGlobal('fetch', fetched);
    await expect(
      review({ ...request, report: file('skyrsla.txt') }, () => {})
    ).rejects.toMatchObject({ message: MESSAGES.fileType });
    expect(fetched).not.toHaveBeenCalled();
    expect(authHeaders).not.toHaveBeenCalled();
  });

  it("shows the server's own sentence for a request it refuses", async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          Response.json(
            { error: 'Þú hefur náð hámarki dagsins. Reyndu aftur á morgun.' },
            { status: 429 }
          )
        )
    );
    const refused = review(request, () => {});
    await expect(refused).rejects.toBeInstanceOf(ReviewError);
    await expect(refused).rejects.toMatchObject({
      status: 429,
      message: 'Þú hefur náð hámarki dagsins. Reyndu aftur á morgun.',
    });
  });

  it('passes on what has to be looked at before the report is sent on', async () => {
    const check = {
      found: [{ kind: 'name', text: 'Kai Chen', around: 'Ég vann með Kai Chen.' }],
      absent: ['Prófa Reynisdóttir'],
    };
    const answer = (value: unknown) =>
      vi
        .fn()
        .mockResolvedValue(Response.json({ error: 'Skoðaðu.', check: value }, { status: 422 }));
    vi.stubGlobal('fetch', answer(check));
    await expect(review(request, () => {})).rejects.toMatchObject({ status: 422, check });

    // A list the page could not ask about is no check: the sentence alone is shown.
    for (const broken of [
      undefined,
      { found: [], absent: [] },
      { found: [{ kind: 'hvað', text: 'x', around: 'x' }], absent: [] },
      { found: [], absent: [1] },
    ]) {
      vi.stubGlobal('fetch', answer(broken));
      const error = await review(request, () => {}).catch((caught: unknown) => caught);
      expect(error).toMatchObject({ message: 'Skoðaðu.' });
      expect((error as ReviewError).check).toBeUndefined();
    }
  });

  it('words a refusal that is not JSON itself: the proxy answered, not the server', async () => {
    const html = (status: number) =>
      vi.fn().mockResolvedValue(new Response('<html><h1>Error</h1></html>', { status }));
    vi.stubGlobal('fetch', html(413));
    await expect(review(request, () => {})).rejects.toMatchObject({
      status: 413,
      message: MESSAGES.tooLarge,
    });
    vi.stubGlobal('fetch', html(502));
    await expect(review(request, () => {})).rejects.toMatchObject({
      status: 502,
      message: MESSAGES.unexpected,
    });
  });

  it('says the server was not reached when the request fails outright', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(review(request, () => {})).rejects.toMatchObject({ message: MESSAGES.offline });
  });

  it('passes on a review the reader called off, as it is', async () => {
    const controller = new AbortController();
    vi.stubGlobal(
      'fetch',
      vi.fn((_address: string, options: RequestInit) => {
        return new Promise((_resolve, reject) => {
          options.signal?.addEventListener('abort', () =>
            reject(new DOMException('The operation was aborted.', 'AbortError'))
          );
        });
      })
    );
    const seen: Progress[] = [];
    const running = review(request, (progress) => seen.push(progress), controller.signal);
    // Called off while the server reads, not before the request left.
    await vi.waitFor(() => expect(seen).toEqual([{ stage: 'sending' }]));
    await Promise.resolve();
    controller.abort();
    await expect(running).rejects.toMatchObject({ name: 'AbortError' });
    await expect(running).rejects.not.toBeInstanceOf(ReviewError);
  });

  it('shows the sign-in sentence and sends nothing when there is no sign-in', async () => {
    const fetched = vi.fn();
    vi.stubGlobal('fetch', fetched);
    authHeaders.mockRejectedValue(new Error('Innskráningin er útrunnin. Skráðu þig inn aftur.'));
    await expect(review(request, () => {})).rejects.toMatchObject({
      status: 401,
      message: 'Innskráningin er útrunnin. Skráðu þig inn aftur.',
    });
    expect(fetched).not.toHaveBeenCalled();
  });
});
