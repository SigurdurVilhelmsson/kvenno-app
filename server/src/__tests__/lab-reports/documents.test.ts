/**
 * An uploaded file as pictures and text with the names taken out. LibreOffice and pandoc are stood
 * in for, so that the tests run where neither is installed. The names are made up.
 */

import { mkdtemp, readdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { hidingFor } from '../../lab-reports/names.js';
import { AUTHOR, PARTNERS, pdfOf, THEORY, TITLE } from '../test-report.js';

type Call = { file: string; args: string[]; options: { env?: NodeJS.ProcessEnv } };
const calls: Call[] = [];
const converter = {
  /** What LibreOffice writes as the PDF. */
  pdf: Buffer.from('') as Buffer,
  /** What pandoc prints. */
  text: '',
  fail: undefined as NodeJS.ErrnoException | undefined,
};

vi.mock('child_process', async (importOriginal) => {
  const actual = await importOriginal<typeof import('child_process')>();
  const run = async (file: string, args: string[], options: Call['options'] = {}) => {
    calls.push({ file, args, options });
    if (file === 'libreoffice') {
      if (converter.fail) throw converter.fail;
      const outDir = args[args.indexOf('--outdir') + 1];
      const { name } = path.parse(args[args.length - 1]);
      await writeFile(path.join(outDir, `${name}.pdf`), converter.pdf);
      return { stdout: '', stderr: '' };
    }
    if (file === 'pandoc') return { stdout: converter.text, stderr: '' };
    return { stdout: '', stderr: '' };
  };
  const execFile = Object.assign(
    () => {
      throw new Error('only the promisified form is used');
    },
    { [promisify.custom]: run }
  );
  return { ...actual, execFile };
});

const { DocumentError, MAX_PAGES, readUpload } = await import('../../lab-reports/documents.js');

const people = [
  { label: 'Höfundur', names: [AUTHOR] },
  { label: 'Félagi 1', names: [PARTNERS[0]] },
  { label: 'Félagi 2', names: [PARTNERS[1]] },
];
const hiding = hidingFor(people);
/** Any part of anybody's name, in any case it is written in here. */
const A_NAME = /Sýna|Dæmisd|Prófu?a?(?=[ ,.])|Reynisd|Mát[ia]|Mæliss/;

let report: Buffer;
let dir: string;
beforeAll(async () => {
  report = await pdfOf([[...TITLE, ...THEORY], ['Önnur síða skýrslunnar.']]);
});
beforeEach(async () => {
  calls.length = 0;
  converter.pdf = report;
  converter.text = '';
  converter.fail = undefined;
  dir = await mkdtemp(path.join(tmpdir(), 'lab-reports-test-'));
});

/** Save bytes as formidable would: under a random name with no extension. */
async function upload(bytes: Buffer | string): Promise<string> {
  const file = path.join(dir, 'upload');
  await writeFile(file, bytes);
  return file;
}

const kindOf = async (promise: Promise<unknown>) =>
  promise.then(
    () => 'no error',
    (error: unknown) => (error instanceof DocumentError ? error.kind : `other: ${String(error)}`)
  );

describe('readUpload', () => {
  it('reads every page of a PDF as a picture and text, and deletes the upload', async () => {
    const file = await upload(report);
    const read = await readUpload(file, 'Skýrsla Nafn Nemanda.PDF', hiding);
    expect(read.length).toBe(2);
    expect(read.pages).toHaveLength(2);
    for (const page of read.pages) {
      expect(page.picture.subarray(0, 2).toString('hex')).toBe('ffd8');
    }
    expect(read.pages[0].text).toContain('Mólarleysnivarmi er varminn sem losnar');
    expect(read.pages[1].text).toContain('Önnur síða skýrslunnar.');
    expect(read.text).toContain('Önnur síða skýrslunnar.');
    expect(calls).toEqual([]);
    expect(await readdir(dir)).toEqual([]);
  });

  it('has a label where each name stood, and what it hid beside it', async () => {
    const read = await readUpload(await upload(report), 'skýrsla.pdf', hiding);
    expect(read.pages[0].text).toContain('Höfundur: [Höfundur]');
    expect(read.pages[0].text).toContain('Samstarfsfólk: [Félagi 1], [Félagi 2]');
    expect(read.pages[0].text).toContain('gerð með [Félagi 1] og [Félagi 2]. [Félagi 1] las af');
    expect(read.text).not.toMatch(A_NAME);
    for (const page of read.pages) expect(page.text).not.toMatch(A_NAME);
    expect(read.places.map((place) => [place.label, place.written])).toEqual([
      ['Höfundur', AUTHOR],
      ['Félagi 1', PARTNERS[0]],
      ['Félagi 2', PARTNERS[1]],
      ['Félagi 1', 'Prófu'],
      ['Félagi 2', 'Máta'],
      ['Félagi 1', 'Prófa'],
    ]);
    expect(read.left).toEqual([]);
  });

  it('makes no picture while something is left to ask about', async () => {
    const more = await pdfOf([
      [...TITLE, ...THEORY, 'Kristján Kristjánsson hjálpaði okkur. Kt. 010203-2089.'],
    ]);
    const read = await readUpload(await upload(more), 'skýrsla.pdf', hiding);
    expect(read.left.map((one) => one.text)).toEqual(['010203-2089', 'Kristján Kristjánsson']);
    expect(read.pages).toEqual([]);

    const answered = hidingFor(people, ['Kristján Kristjánsson', '010203-2089']);
    const again = await readUpload(await upload(more), 'skýrsla.pdf', answered);
    expect(again.left).toEqual([]);
    expect(again.pages[0].text).toContain('[Nafn] hjálpaði okkur. Kt. [Falið].');
  });

  it.each(['docx', 'odt'])(
    'converts a .%s document, and adds its text as pandoc reads it, names taken out too',
    async (kind) => {
      converter.text = `${AUTHOR} reiknaði q = C_(s) ⋅ m ⋅ ΔT    (1)`;
      const file = await upload('PK made-up bytes');
      const read = await readUpload(file, `skýrsla.${kind}`, hiding);
      expect(read.length).toBe(2);
      expect(read.text).toContain('hvarfvarmi');
      expect(read.text).toContain('[Höfundur] reiknaði q = C_(s) ⋅ m ⋅ ΔT');
      expect(read.text).not.toMatch(A_NAME);
      expect(calls.map((call) => call.file).sort()).toEqual(['libreoffice', 'pandoc']);
      expect(calls.find((call) => call.file === 'pandoc')!.args).toContain(`--from=${kind}`);
      expect(await readdir(dir)).toEqual([]);
    }
  );

  it("never puts the uploaded file's name on a command line", async () => {
    const file = await upload('PK made-up docx bytes');
    await readUpload(file, 'Jón Jónsson; rm -rf $(HOME).docx', hiding);
    for (const call of calls) {
      expect(call.args.join(' ')).not.toMatch(/Jón|rm -rf|HOME/);
      expect(call.args[call.args.length - 1]).toMatch(/[/\\][0-9a-f]{32}\.docx$|^--/);
    }
  });

  it("gives the converters none of the server's secrets", async () => {
    process.env.CLAUDE_API_KEY = 'sk-ant-test-must-not-reach-converters';
    const file = await upload('PK made-up docx bytes');
    await readUpload(file, 'skýrsla.docx', hiding);
    expect(calls.length).toBe(2);
    for (const call of calls) {
      expect(Object.values(call.options.env ?? { leaked: 'no env given' }).join(' ')).not.toContain(
        'sk-ant-test'
      );
      expect(call.options.env).toBeDefined();
    }
  });

  it('gives each conversion a LibreOffice profile of its own', async () => {
    const profiles = new Set<string>();
    for (let round = 0; round < 3; round += 1) {
      calls.length = 0;
      await readUpload(await upload('PK made-up docx bytes'), 'skýrsla.docx', hiding);
      const office = calls.find((call) => call.file === 'libreoffice')!;
      profiles.add(office.args.find((arg) => arg.startsWith('-env:UserInstallation=file://'))!);
    }
    expect(profiles.size).toBe(3);
  });

  it('still reads a Word document when pandoc gives nothing', async () => {
    const file = await upload('PK made-up docx bytes');
    const read = await readUpload(file, 'skýrsla.docx', hiding);
    expect(read.text).toContain('hvarfvarmi');
  });

  it('refuses any other kind of file, by its name', async () => {
    for (const name of ['mynd.png', 'skýrsla.doc', 'skýrsla.pdf.exe', 'skýrsla', '']) {
      expect(await kindOf(readUpload(await upload(report), name, hiding)), name).toBe('type');
    }
    expect(await readdir(dir)).toEqual([]);
  });

  it('says what to do with a file from Pages', async () => {
    const file = await upload('PK a Pages document');
    expect(await kindOf(readUpload(file, 'skýrsla.pages', hiding))).toBe('pages-app');
    expect(await readdir(dir)).toEqual([]);
  });

  it('refuses a document with more pages than a report has', async () => {
    const long = await pdfOf(Array.from({ length: MAX_PAGES + 1 }, () => ['Ein síða enn.']));
    expect(await kindOf(readUpload(await upload(long), 'skýrsla.pdf', hiding))).toBe('too-long');
  });

  it('refuses a file that is not what its name says', async () => {
    expect(
      await kindOf(readUpload(await upload('<html>ekki PDF</html>'), 'skýrsla.pdf', hiding))
    ).toBe('unreadable');
    expect(
      await kindOf(readUpload(await upload('%PDF-1.7 og svo ekkert'), 'skýrsla.pdf', hiding))
    ).toBe('unreadable');
    expect(await readdir(dir)).toEqual([]);
  });

  it('refuses pages with no text on them, which is a scan or a photo', async () => {
    const scan = await pdfOf([['bls. 1']]);
    expect(await kindOf(readUpload(await upload(scan), 'skönnuð.pdf', hiding))).toBe('no-text');
  });

  it('refuses text that cannot be searched for a name, though the page looks right', async () => {
    // Some PDFs hold letters under other letters' numbers. Nothing in them would be found.
    const noise = THEORY.map((line) =>
      line.replace(/[a-z]/g, (letter) =>
        String.fromCharCode(((letter.charCodeAt(0) - 84) % 26) + 97)
      )
    );
    const garbled = await pdfOf([noise]);
    expect(await kindOf(readUpload(await upload(garbled), 'skýrsla.pdf', hiding))).toBe('no-text');
  });

  it('tells a broken Word document from a server with no LibreOffice', async () => {
    converter.fail = Object.assign(new Error('Command failed'), { code: 1 as unknown as string });
    expect(await kindOf(readUpload(await upload('PK brotið'), 'skýrsla.docx', hiding))).toBe(
      'unreadable'
    );

    converter.fail = Object.assign(new Error('spawn libreoffice ENOENT'), { code: 'ENOENT' });
    expect(await kindOf(readUpload(await upload('PK heilt'), 'skýrsla.docx', hiding))).toBe(
      'no-converter'
    );
    expect(await readdir(dir)).toEqual([]);
  });
});
