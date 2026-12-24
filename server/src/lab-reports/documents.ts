/**
 * An uploaded report as the two things the endpoint needs: a PDF for the model to read, and the
 * report's text for the quote check.
 *
 * A Word document is converted with LibreOffice first, so both kinds of upload reach the model the
 * same way. Its text is taken twice: from the PDF's pages, and from the document itself with
 * pandoc, which is the only one of the two that holds the equations.
 */

import { randomBytes } from 'crypto';
import { readFile, rename, unlink } from 'fs/promises';
import path from 'path';

import { convertDocxToPdf, docxText } from '../lib/convert.js';

export interface ReportDocument {
  pdf: Buffer;
  /** Everything a quote may be found in: the text of the pages, then pandoc's reading of a Word document. */
  text: string;
  pages: number;
}

/** Why an upload cannot be read, in a form the route turns into an answer. */
export class DocumentError extends Error {
  constructor(
    public readonly kind:
      | 'type' // neither a Word document nor a PDF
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
/** Less text than this in a whole document means its pages are pictures: a scan or a photo. */
const MIN_TEXT = 200;

/** The text of a PDF, page by page, as its own text layer holds it. */
export async function pdfText(pdf: Buffer): Promise<{ text: string; pages: number }> {
  // The legacy build is the one that runs in Node. It is loaded on first use, since it is large
  // and only this endpoint needs it.
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task = getDocument({
    // pdfjs takes over the array it is given, so it gets a copy.
    data: new Uint8Array(pdf),
    useSystemFonts: false,
    disableFontFace: true,
    verbosity: 0,
  });
  try {
    const document = await task.promise;
    if (document.numPages > MAX_PAGES) throw new DocumentError('too-long');
    const pages: string[] = [];
    for (let number = 1; number <= document.numPages; number += 1) {
      const page = await document.getPage(number);
      const content = await page.getTextContent();
      pages.push(
        content.items
          .map((item) => ('str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : ''))
          .join('')
      );
    }
    return { text: pages.join('\n'), pages: document.numPages };
  } finally {
    await task.destroy();
  }
}

/**
 * Read one uploaded file, and delete it and anything made from it.
 *
 * @param filepath     where the upload was saved
 * @param originalName the name it was uploaded under, used only for its extension
 */
export async function readUpload(filepath: string, originalName: string): Promise<ReportDocument> {
  const made: string[] = [filepath];
  try {
    const extension = path.extname(originalName).toLowerCase();
    let pdf: Buffer;
    let fromWord = '';
    if (extension === '.pdf') {
      pdf = await readFile(filepath);
    } else if (extension === '.docx') {
      // A random name: the uploaded one never reaches a command line.
      const docx = path.join(path.dirname(filepath), `${randomBytes(16).toString('hex')}.docx`);
      await rename(filepath, docx);
      made[0] = docx;
      made.push(docx.replace(/\.docx$/, '.pdf'));
      let converted: string;
      try {
        [converted, fromWord] = await Promise.all([convertDocxToPdf(docx), docxText(docx)]);
      } catch (error) {
        const cause = error instanceof Error ? (error.cause as NodeJS.ErrnoException) : undefined;
        throw new DocumentError(cause?.code === 'ENOENT' ? 'no-converter' : 'unreadable');
      }
      pdf = await readFile(converted);
    } else {
      throw new DocumentError('type');
    }
    if (pdf.subarray(0, 5).toString('latin1') !== '%PDF-') throw new DocumentError('unreadable');

    let read: { text: string; pages: number };
    try {
      read = await pdfText(pdf);
    } catch (error) {
      if (error instanceof DocumentError) throw error;
      throw new DocumentError('unreadable');
    }
    if (read.text.replace(/\s+/g, '').length < MIN_TEXT) throw new DocumentError('no-text');
    return { pdf, pages: read.pages, text: fromWord ? `${read.text}\n\n${fromWord}` : read.text };
  } finally {
    await Promise.all(made.map((file) => unlink(file).catch(() => undefined)));
  }
}
