/**
 * An uploaded report as what the endpoint needs: pictures of its pages and their text for the
 * model to read, both with people's names hidden, and the report's text for the quote check.
 *
 * A Word or OpenDocument file is made into a PDF with LibreOffice first, so every kind of upload
 * goes the same way from there. Its text is taken twice: from the PDF's pages, and from the
 * document itself with pandoc, which is the only one of the two that holds the equations.
 *
 * Nothing that leaves this file for the model holds a name it was told to hide (`names.ts`): not
 * the pictures, where each name is painted over (`pages.ts`), not the text, and not the file
 * itself, whose hidden properties hold the author's name, because the file is never sent.
 */

import { randomBytes } from 'crypto';
import { readFile, rename, unlink } from 'fs/promises';
import path from 'path';

import { convertToPdf, documentText } from '../lib/convert.js';
import { hide, leftovers, marksIn, type Hiding, type Leftover, type Place } from './names.js';
import { openReport, type OpenReport, type PageText } from './pages.js';

export interface ReportPage {
  /** A JPEG, with every hidden name painted over. */
  picture: Buffer;
  /** The text of the page, with a label in place of every hidden name. */
  text: string;
}

export interface ReportDocument {
  /** Empty while something is left in the report that the student has to answer for. */
  pages: ReportPage[];
  length: number;
  /**
   * Everything a quote may be found in, with labels in place of names: the text of the pages, then
   * pandoc's reading of a Word document.
   */
  text: string;
  /** Where the labels stand, and what each one hides. Never sent, stored or logged. */
  places: Place[];
  /** What still looks like it points to somebody. */
  left: Leftover[];
}

/** Why an upload cannot be read, in a form the route turns into an answer. */
export class DocumentError extends Error {
  constructor(
    public readonly kind:
      | 'type' // not a Word document, an OpenDocument file or a PDF
      | 'pages-app' // a file from Apple's Pages, which nothing here can read
      | 'no-text' // pages of pictures: a scan or a photo
      | 'too-long'
      | 'unreadable' // a broken file, or one that is not what its name says
      | 'no-converter' // LibreOffice is not installed on the server
  ) {
    super(kind);
    this.name = 'DocumentError';
  }
}

/** A lab report runs to a handful of pages. Past this, something else was uploaded. */
export const MAX_PAGES = 40;
/** Fewer letters than this in a whole document mean its pages are pictures: a scan or a photo. */
const MIN_TEXT = 200;

/** Whether a file of this name can be read, going by its extension. */
export function readable(originalName: string): DocumentError | undefined {
  const extension = path.extname(originalName).toLowerCase();
  if (['.pdf', '.docx', '.odt'].includes(extension)) return undefined;
  return new DocumentError(extension === '.pages' ? 'pages-app' : 'type');
}

/**
 * Whether the text can be searched for names at all.
 *
 * A scanned page may hold what a program read off its picture, misread names among it, and some
 * PDFs hold letters under other letters' numbers, so that the page looks right and its text is
 * noise. In neither would a name be found, and it would be sent.
 */
function searchable(pages: PageText[]): boolean {
  const letters = pages.reduce((sum, page) => sum + page.letters, 0);
  const drawn = pages.reduce((sum, page) => sum + page.drawn, 0);
  if (drawn < MIN_TEXT || drawn < letters / 2) return false;
  const words = new Set(
    pages
      .map((page) => page.text)
      .join('\n')
      .toLocaleLowerCase('is')
      .match(/\p{L}+/gu)
  );
  return COMMON_WORDS.filter((word) => words.has(word)).length >= 3;
}

/** Some of these are in any page of Icelandic, or of English. */
const COMMON_WORDS =
  'og að er í á sem til var við um með af ekki the and of is to in a was with'.split(' ');

/** The pages of a PDF: their text, and their pictures once nothing is left to ask about. */
async function readPages(
  pdf: Buffer,
  hiding: Hiding
): Promise<Pick<ReportDocument, 'pages' | 'length' | 'places' | 'left' | 'text'>> {
  let report: OpenReport | undefined;
  try {
    report = await openReport(pdf);
    if (report.pages > MAX_PAGES) throw new DocumentError('too-long');
    const read: PageText[] = [];
    for (let number = 1; number <= report.pages; number += 1) read.push(await report.text(number));
    if (!searchable(read)) throw new DocumentError('no-text');

    const marks = read.map((page) => marksIn(page.text, hiding));
    const hidden = read.map((page, index) => hide(page.text, marks[index]));
    const left = new Map<string, Leftover>();
    read.forEach((page, index) => {
      for (const one of leftovers(page.text, marks[index], hiding.fine)) {
        if (!left.has(one.text)) left.set(one.text, one);
      }
    });

    const pages: ReportPage[] = [];
    if (left.size === 0) {
      for (const [index, page] of read.entries()) {
        pages.push({
          picture: await report.picture(index + 1, page.boxes, marks[index]),
          text: hidden[index].text,
        });
      }
    }
    return {
      pages,
      length: read.length,
      text: hidden.map((page) => page.text).join('\n'),
      places: hidden.flatMap((page) => page.places),
      left: [...left.values()],
    };
  } catch (error) {
    if (error instanceof DocumentError) throw error;
    throw new DocumentError('unreadable');
  } finally {
    await report?.close();
  }
}

/**
 * Read one uploaded file, and delete it and anything made from it.
 *
 * @param filepath     where the upload was saved
 * @param originalName the name it was uploaded under, used only for its extension
 * @param hiding       the names to take out of it
 */
export async function readUpload(
  filepath: string,
  originalName: string,
  hiding: Hiding
): Promise<ReportDocument> {
  const made: string[] = [filepath];
  try {
    const wrong = readable(originalName);
    if (wrong) throw wrong;
    const extension = path.extname(originalName).toLowerCase();
    let pdf: Buffer;
    let written = '';
    if (extension === '.pdf') {
      pdf = await readFile(filepath);
    } else {
      // A random name: the uploaded one never reaches a command line.
      const base = path.join(path.dirname(filepath), randomBytes(16).toString('hex'));
      const document = `${base}${extension}`;
      await rename(filepath, document);
      made[0] = document;
      made.push(`${base}.pdf`);
      let converted: string;
      try {
        [converted, written] = await Promise.all([convertToPdf(document), documentText(document)]);
      } catch (error) {
        const cause = error instanceof Error ? (error.cause as NodeJS.ErrnoException) : undefined;
        throw new DocumentError(cause?.code === 'ENOENT' ? 'no-converter' : 'unreadable');
      }
      pdf = await readFile(converted);
    }
    if (pdf.subarray(0, 5).toString('latin1') !== '%PDF-') throw new DocumentError('unreadable');

    const read = await readPages(pdf, hiding);
    if (!written) return read;
    const besides = hide(written.normalize('NFC'), marksIn(written.normalize('NFC'), hiding));
    return {
      ...read,
      text: `${read.text}\n\n${besides.text}`,
      places: [...read.places, ...besides.places],
    };
  } finally {
    await Promise.all(made.map((file) => unlink(file).catch(() => undefined)));
  }
}
