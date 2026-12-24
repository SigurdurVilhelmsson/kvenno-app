/**
 * Turning an uploaded Word document into a PDF with LibreOffice, and into plain text with pandoc.
 *
 * Moved out of `index.ts` in December 2026, when the lab-report endpoint
 * (`lab-reports/route.ts`) began to convert uploads as well.
 */

import { execFile } from 'child_process';
import { randomBytes } from 'crypto';
import { readFile, rm } from 'fs/promises';
import { tmpdir } from 'os';
import path from 'path';
import { pathToFileURL } from 'url';
import { promisify } from 'util';

import { Turns } from './turns.js';

const execFileAsync = promisify(execFile);

/** LibreOffice processes that run at once; a class hands in together, and each takes memory. */
const conversions = new Turns(3);

// LibreOffice and pandoc read files anyone can upload. They get only the
// environment they need, not the server's: the Claude API key lives there, and
// a converter exploited by a crafted document should not find it.
const CONVERTER_ENV_KEYS = ['PATH', 'HOME', 'TMPDIR', 'LANG', 'LC_ALL'];
export function converterEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {};
  for (const key of CONVERTER_ENV_KEYS) {
    if (process.env[key] !== undefined) env[key] = process.env[key];
  }
  return env;
}

/**
 * Check if LibreOffice is available
 */
export async function isLibreOfficeAvailable(): Promise<boolean> {
  try {
    await execFileAsync('libreoffice', ['--version'], { env: converterEnv() });
    return true;
  } catch {
    return false;
  }
}

/**
 * Convert .docx to PDF using LibreOffice (headless mode)
 */
export async function convertDocxToPdf(docxPath: string): Promise<string> {
  const outputDir = path.dirname(docxPath);
  const baseName = path.basename(docxPath, '.docx');

  // LibreOffice may handle filenames with multiple dots differently
  // Expected output, but LibreOffice might create a different filename
  const expectedPdfPath = path.join(outputDir, `${baseName}.pdf`);

  console.log('[LibreOffice] Converting DOCX to PDF:', {
    input: docxPath,
    expectedOutput: expectedPdfPath,
    baseName,
  });

  // Each conversion gets a LibreOffice profile of its own. Two that share one fail when they run
  // at the same moment, and a class hands in at the same moment.
  const profile = path.join(tmpdir(), `lo-profile-${randomBytes(8).toString('hex')}`);
  const release = await conversions.take();
  try {
    const { stderr } = await execFileAsync(
      'libreoffice',
      [
        `-env:UserInstallation=${pathToFileURL(profile).href}`,
        '--headless',
        '--convert-to',
        'pdf',
        '--outdir',
        outputDir,
        docxPath,
      ],
      { timeout: 30000, env: converterEnv() }
    );

    if (stderr && !stderr.includes('Warning')) {
      console.error('LibreOffice stderr:', stderr);
    }

    // Check if expected PDF exists
    try {
      await readFile(expectedPdfPath);
      console.log('[LibreOffice] Conversion complete (expected path):', expectedPdfPath);
      return expectedPdfPath;
    } catch {
      // Expected path doesn't exist - LibreOffice might have created a different filename
      // This can happen with filenames containing dots (e.g., "file.25.docx" -> "file.pdf")
      console.warn('[LibreOffice] Expected PDF not found, searching for created file...');

      // Try to find the PDF by looking for recently created PDF files
      // LibreOffice might strip dots from filename: "file.25.docx" -> "file.pdf"
      const { readdirSync } = await import('fs');
      const files = readdirSync(outputDir);

      // Look for PDF files that match the base name pattern
      // Try multiple patterns to handle LibreOffice's filename handling
      const baseNameFirstPart = baseName.split('.')[0];
      const possibleNames = [
        `${baseName}.pdf`, // Full name with dots
        `${baseNameFirstPart}.pdf`, // First part only (dots stripped)
      ];

      console.log('[LibreOffice] Searching for PDF in:', outputDir);
      console.log('[LibreOffice] Possible names:', possibleNames);
      console.log(
        '[LibreOffice] Found files:',
        files.filter((f: string) => f.endsWith('.pdf'))
      );

      for (const possibleName of possibleNames) {
        if (files.includes(possibleName)) {
          const actualPdfPath = path.join(outputDir, possibleName);
          console.log('[LibreOffice] Found PDF:', actualPdfPath);
          return actualPdfPath;
        }
      }

      throw new Error(
        `PDF not found after conversion. Expected one of: ${possibleNames.join(', ')}`
      );
    }
  } catch (error: unknown) {
    console.error('LibreOffice conversion error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to convert DOCX to PDF: ${message}`, { cause: error });
  } finally {
    release();
    await rm(profile, { recursive: true, force: true }).catch(() => undefined);
  }
}

/**
 * The text of a Word document, as pandoc reads it: with the equations of Word's equation editor
 * written out, and each subscript where it stands. LibreOffice's PDF draws an equation without
 * putting its text in the page, so the PDF alone cannot say whether a quoted equation is there.
 *
 * Empty when pandoc is missing or cannot read the file; the caller then has the PDF's text alone.
 */
export async function docxText(docxPath: string): Promise<string> {
  try {
    const { stdout } = await execFileAsync(
      'pandoc',
      [docxPath, '--from=docx', '--to=plain', '--wrap=none'],
      { timeout: 30000, env: converterEnv(), maxBuffer: 20 * 1024 * 1024 }
    );
    return stdout;
  } catch (error) {
    console.error(
      '[pandoc] No text from the document:',
      error instanceof Error ? error.message : error
    );
    return '';
  }
}
