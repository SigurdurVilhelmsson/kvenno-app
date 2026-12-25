/**
 * An uploaded file as a PDF and its text. LibreOffice and pandoc are stood in for, so that the
 * tests run where neither is installed.
 */

import { mkdtemp, readdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { pdfOf, THEORY } from '../test-report.js';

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
      const docx = args[args.length - 1];
      await writeFile(path.join(outDir, `${path.basename(docx, '.docx')}.pdf`), converter.pdf);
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

const { DocumentError, MAX_PAGES, pdfText, readUpload } =
  await import('../../lab-reports/documents.js');

let report: Buffer;
let dir: string;
beforeAll(async () => {
  report = await pdfOf([THEORY, ['Önnur síða skýrslunnar.']]);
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

describe('pdfText', () => {
  it('reads the text of every page, Icelandic letters and all', async () => {
    const read = await pdfText(report);
    expect(read.pages).toBe(2);
    expect(read.text).toContain('Mólarleysnivarmi er varminn sem losnar');
    expect(read.text).toContain('Önnur síða skýrslunnar.');
  });

  it('refuses a document with more pages than a report has', async () => {
    const long = await pdfOf(
      Array.from({ length: MAX_PAGES + 1 }, (_, page) => [`Síða ${page + 1}`])
    );
    expect(await kindOf(pdfText(long))).toBe('too-long');
  });
});

describe('readUpload', () => {
  it('takes a PDF as it is, and deletes the upload', async () => {
    const file = await upload(report);
    const read = await readUpload(file, 'Skýrsla Nafn Nemanda.PDF');
    expect(read.pdf.equals(report)).toBe(true);
    expect(read.pages).toBe(2);
    expect(read.text).toContain('hvarfvarmi');
    expect(calls).toEqual([]);
    expect(await readdir(dir)).toEqual([]);
  });

  it('converts a Word document, and adds its text as pandoc reads it', async () => {
    converter.text = 'q = C_(s) ⋅ m ⋅ ΔT    (1)';
    const file = await upload('PK made-up docx bytes');
    const read = await readUpload(file, 'skýrsla.docx');
    expect(read.pdf.equals(report)).toBe(true);
    expect(read.text).toContain('hvarfvarmi');
    expect(read.text).toContain('q = C_(s) ⋅ m ⋅ ΔT');
    expect(calls.map((call) => call.file).sort()).toEqual(['libreoffice', 'pandoc']);
    expect(await readdir(dir)).toEqual([]);
  });

  it("never puts the uploaded file's name on a command line", async () => {
    const file = await upload('PK made-up docx bytes');
    await readUpload(file, 'Jón Jónsson; rm -rf $(HOME).docx');
    for (const call of calls) {
      expect(call.args.join(' ')).not.toMatch(/Jón|rm -rf|HOME/);
      expect(call.args[call.args.length - 1]).toMatch(/[/\\][0-9a-f]{32}\.docx$|^--/);
    }
  });

  it("gives the converters none of the server's secrets", async () => {
    process.env.CLAUDE_API_KEY = 'sk-ant-test-must-not-reach-converters';
    const file = await upload('PK made-up docx bytes');
    await readUpload(file, 'skýrsla.docx');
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
      await readUpload(await upload('PK made-up docx bytes'), 'skýrsla.docx');
      const office = calls.find((call) => call.file === 'libreoffice')!;
      profiles.add(office.args.find((arg) => arg.startsWith('-env:UserInstallation=file://'))!);
    }
    expect(profiles.size).toBe(3);
  });

  it('still reads a Word document when pandoc gives nothing', async () => {
    const file = await upload('PK made-up docx bytes');
    const read = await readUpload(file, 'skýrsla.docx');
    expect(read.text).toContain('hvarfvarmi');
  });

  it('refuses any other kind of file, by its name', async () => {
    for (const name of ['mynd.png', 'skýrsla.doc', 'skýrsla.pdf.exe', 'skýrsla', '']) {
      expect(await kindOf(readUpload(await upload(report), name)), name).toBe('type');
    }
    expect(await readdir(dir)).toEqual([]);
  });

  it('refuses a file that is not what its name says', async () => {
    expect(await kindOf(readUpload(await upload('<html>ekki PDF</html>'), 'skýrsla.pdf'))).toBe(
      'unreadable'
    );
    expect(await kindOf(readUpload(await upload('%PDF-1.7 og svo ekkert'), 'skýrsla.pdf'))).toBe(
      'unreadable'
    );
    expect(await readdir(dir)).toEqual([]);
  });

  it('refuses pages with no text on them, which is a scan or a photo', async () => {
    const scan = await pdfOf([['bls. 1']]);
    expect(await kindOf(readUpload(await upload(scan), 'skönnuð.pdf'))).toBe('no-text');
  });

  it('tells a broken Word document from a server with no LibreOffice', async () => {
    converter.fail = Object.assign(new Error('Command failed'), { code: 1 as unknown as string });
    expect(await kindOf(readUpload(await upload('PK brotið'), 'skýrsla.docx'))).toBe('unreadable');

    converter.fail = Object.assign(new Error('spawn libreoffice ENOENT'), { code: 'ENOENT' });
    expect(await kindOf(readUpload(await upload('PK heilt'), 'skýrsla.docx'))).toBe('no-converter');
    expect(await readdir(dir)).toEqual([]);
  });
});
