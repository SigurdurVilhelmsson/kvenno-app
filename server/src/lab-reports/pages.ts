/**
 * A report's PDF as pictures of its pages, with chosen words covered, and the text of each page
 * with a place for every letter.
 *
 * Claude is sent these pictures and never the file. A PDF keeps its text under whatever is drawn
 * over it, and its author and title in properties nobody sees, so covering a name in the file
 * itself would leave the name in it. A picture holds what can be seen and nothing else.
 *
 * pdfjs gives the text and draws the page, but it does not say where in a line of text a word
 * stands. It does give the steps the page is drawn in, with the width of each letter, so the place
 * of each letter is worked out from those as the page's own drawing does (`placedGlyphs`).
 */

import { createRequire } from 'module';
import path from 'path';

import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';

/** A rectangle on the picture of a page, in its pixels. */
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** A stretch of a page's text to cover, and the label painted in its place, in brackets. */
export interface Cover {
  start: number;
  end: number;
  label: string;
}

export interface PageText {
  text: string;
  /** Where each character of the text stands; undefined for a space or a line end. */
  boxes: (Box | undefined)[];
  /** How many letters the page holds, and how many of them it draws. */
  letters: number;
  drawn: number;
}

export interface OpenReport {
  pages: number;
  /** The text of a page, counted from 1. */
  text(page: number): Promise<PageText>;
  /** A JPEG of a page with the covers painted on. */
  picture(page: number, boxes: (Box | undefined)[], covers: Cover[]): Promise<Buffer>;
  close(): Promise<void>;
}

/**
 * The longest side of a picture, in pixels: about 135 to the inch on A4, where the small digits of
 * a formula can still be read. Claude takes up to 2576, and 3000 in a request with many pictures.
 */
const LONG_SIDE = 1568;
const JPEG_QUALITY = 88;

type Matrix = [number, number, number, number, number, number];
const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

/** `inner` as it stands once `outer` is applied to it. */
function times(outer: Matrix, inner: ArrayLike<number>): Matrix {
  return [
    outer[0] * inner[0] + outer[2] * inner[1],
    outer[1] * inner[0] + outer[3] * inner[1],
    outer[0] * inner[2] + outer[2] * inner[3],
    outer[1] * inner[2] + outer[3] * inner[3],
    outer[0] * inner[4] + outer[2] * inner[5] + outer[4],
    outer[1] * inner[4] + outer[3] * inner[5] + outer[5],
  ];
}

/** The upright rectangle around four corners given in the space of `matrix`. */
function boxOf(matrix: Matrix, x0: number, y0: number, x1: number, y1: number): Box {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const [x, y] of [
    [x0, y0],
    [x1, y0],
    [x0, y1],
    [x1, y1],
  ]) {
    xs.push(matrix[0] * x + matrix[2] * y + matrix[4]);
    ys.push(matrix[1] * x + matrix[3] * y + matrix[5]);
  }
  return {
    left: Math.min(...xs),
    top: Math.min(...ys),
    right: Math.max(...xs),
    bottom: Math.max(...ys),
  };
}

const around = (a: Box, b: Box): Box => ({
  left: Math.min(a.left, b.left),
  top: Math.min(a.top, b.top),
  right: Math.max(a.right, b.right),
  bottom: Math.max(a.bottom, b.bottom),
});

/** How far a letter reaches over and under its line, as a share of the size of the type. */
const ABOVE = 0.95;
const BELOW = 0.28;

/** The way of drawing text that leaves no mark on the page. */
const UNSEEN = 3;

interface PlacedGlyph {
  text: string;
  box: Box;
  /** Drawn by a note or a form field laid over the page, whose text pdfjs leaves out of the page's. */
  overlaid: boolean;
  /** Held in the page but not drawn: what a scanner's program read off the picture of a page. */
  unseen: boolean;
}

interface TextState {
  ctm: Matrix;
  text: Matrix;
  x: number;
  y: number;
  lineX: number;
  lineY: number;
  size: number;
  direction: number;
  unit: number;
  vertical: boolean;
  charSpacing: number;
  wordSpacing: number;
  stretch: number;
  leading: number;
  rise: number;
  unseen: boolean;
}

interface Glyph {
  unicode?: string;
  width?: number;
  isSpace?: boolean;
  vmetric?: number[];
}

/**
 * Every letter of a page and where it stands, in the order it is drawn: the steps that move the
 * pen, followed as `CanvasGraphics.showText` in pdfjs follows them.
 */
async function placedGlyphs(
  page: PDFPageProxy,
  viewport: Matrix,
  OPS: Record<string, number>
): Promise<PlacedGlyph[]> {
  const { fnArray, argsArray } = await page.getOperatorList();
  const placed: PlacedGlyph[] = [];
  const begin = (): TextState => ({
    ctm: viewport,
    text: IDENTITY,
    x: 0,
    y: 0,
    lineX: 0,
    lineY: 0,
    size: 0,
    direction: 1,
    unit: 0.001,
    vertical: false,
    charSpacing: 0,
    wordSpacing: 0,
    stretch: 1,
    leading: 0,
    rise: 0,
    unseen: false,
  });
  let now = begin();
  const kept: TextState[] = [];
  let overlaid = false;
  const move = (x: number, y: number) => {
    now.lineX += x;
    now.lineY += y;
    now.x = now.lineX;
    now.y = now.lineY;
  };

  fnArray.forEach((step: number, index: number) => {
    const args = (argsArray[index] ?? []) as never[];
    switch (step) {
      case OPS.save:
        kept.push({ ...now });
        break;
      case OPS.restore:
      case OPS.paintFormXObjectEnd:
      case OPS.endGroup:
        now = kept.pop() ?? now;
        break;
      case OPS.transform:
        now.ctm = times(now.ctm, args);
        break;
      case OPS.paintFormXObjectBegin:
        kept.push({ ...now });
        if (args[0]) now.ctm = times(now.ctm, args[0]);
        break;
      case OPS.beginGroup: {
        kept.push({ ...now });
        const matrix = (args[0] as { matrix?: ArrayLike<number> } | undefined)?.matrix;
        if (matrix) now.ctm = times(now.ctm, matrix);
        break;
      }
      case OPS.beginAnnotation:
        overlaid = true;
        now = begin();
        if (args[2]) now.ctm = times(now.ctm, args[2]);
        if (args[3]) now.ctm = times(now.ctm, args[3]);
        break;
      case OPS.endAnnotation:
        now = begin();
        break;
      case OPS.beginText:
        now.text = IDENTITY;
        now.x = now.y = now.lineX = now.lineY = 0;
        break;
      case OPS.setTextMatrix:
        now.text = Array.from((args.length === 6 ? args : args[0]) as number[]) as Matrix;
        now.x = now.y = now.lineX = now.lineY = 0;
        break;
      case OPS.moveText:
        move(args[0], args[1]);
        break;
      case OPS.setLeadingMoveText:
        now.leading = args[1];
        move(args[0], args[1]);
        break;
      case OPS.nextLine:
        move(0, now.leading);
        break;
      case OPS.setLeading:
        now.leading = -args[0];
        break;
      case OPS.setCharSpacing:
        now.charSpacing = args[0];
        break;
      case OPS.setWordSpacing:
        now.wordSpacing = args[0];
        break;
      case OPS.setHScale:
        now.stretch = args[0] / 100;
        break;
      case OPS.setTextRise:
        now.rise = args[0];
        break;
      case OPS.setTextRenderingMode:
        now.unseen = args[0] === UNSEEN;
        break;
      case OPS.setFont: {
        now.size = Math.abs(args[1]);
        now.direction = args[1] < 0 ? -1 : 1;
        let font: { fontMatrix?: number[]; vertical?: boolean } | undefined;
        try {
          font = page.commonObjs.get(args[0]) as typeof font;
        } catch {
          font = undefined;
        }
        now.unit = font?.fontMatrix?.[0] || 0.001;
        now.vertical = Boolean(font?.vertical);
        break;
      }
      case OPS.showText: {
        const at = times(now.ctm, now.text);
        const stretch = now.stretch * now.direction;
        let pen = 0;
        for (const glyph of args[0] as (Glyph | number)[]) {
          if (typeof glyph === 'number') {
            pen += ((now.vertical ? 1 : -1) * glyph * now.size) / 1000;
            continue;
          }
          const spacing = (glyph.isSpace ? now.wordSpacing : 0) + now.charSpacing;
          const size = now.size;
          if (now.vertical) {
            const height = -(glyph.vmetric?.[0] ?? -1000) * now.unit * size;
            const y = now.y - pen;
            placed.push({
              text: glyph.unicode ?? '',
              box: boxOf(at, now.x - size / 2, y - height, now.x + size / 2, y),
              overlaid,
              unseen: now.unseen,
            });
            pen += height - spacing * now.direction;
          } else {
            const width = (glyph.width ?? 0) * now.unit * size;
            const x = now.x + pen * stretch;
            const y = now.y + now.rise;
            const up = now.direction * size;
            placed.push({
              text: glyph.unicode ?? '',
              box: boxOf(at, x, y - BELOW * up, x + width * stretch, y + ABOVE * up),
              overlaid,
              unseen: now.unseen,
            });
            pen += width + spacing * now.direction;
          }
        }
        if (now.vertical) now.y -= pen;
        else now.x += pen * stretch;
        break;
      }
      default:
    }
  });
  return placed;
}

interface TextItem {
  str: string;
  transform: number[];
  width: number;
  height: number;
  hasEOL: boolean;
}

const SPACES = /[\s\u00a0\u200b]+/gu;

/** The page's text with the place of each letter found among the letters drawn. */
async function readPage(
  page: PDFPageProxy,
  viewport: Matrix,
  OPS: Record<string, number>
): Promise<PageText> {
  const [content, glyphs] = await Promise.all([
    page.getTextContent({ disableNormalization: true }),
    placedGlyphs(page, viewport, OPS),
  ]);

  let text = '';
  const boxes: (Box | undefined)[] = [];
  const write = (characters: string, box: Box | undefined) => {
    // A letter and its accent may be two characters, and two letters may be one (ﬁ).
    const apart = characters
      .normalize('NFC')
      .replace(/[\ufb00-\ufb06]/gu, (pair) => pair.normalize('NFKC'));
    for (const character of apart) {
      const joined = /\p{M}/u.test(character) ? (text.at(-1) + character).normalize('NFC') : '';
      if (joined.length === 1) {
        text = text.slice(0, -1) + joined;
        continue;
      }
      text += character;
      for (let unit = 0; unit < character.length; unit += 1) {
        boxes.push(/\s/.test(character) ? undefined : box);
      }
    }
  };

  // The letters drawn, end to end, with the glyph each one came from.
  let drawn = '';
  const from: number[] = [];
  glyphs.forEach((glyph, index) => {
    if (glyph.overlaid) return;
    const letters = glyph.text.replace(SPACES, '');
    drawn += letters;
    for (let unit = 0; unit < letters.length; unit += 1) from.push(index);
  });

  let at = 0;
  for (const item of content.items as TextItem[]) {
    if (!('str' in item)) continue;
    const letters = item.str.replace(SPACES, '');
    let found = letters === '' ? -1 : drawn.indexOf(letters, at);
    // A letter or two is found anywhere, so a short piece must be close by.
    if (letters.length < 4 && found > at + 40) found = -1;
    const scale = Math.hypot(item.transform[2], item.transform[3]) || 1;
    const along = Math.hypot(item.transform[0], item.transform[1]) || 1;
    const line = boxOf(
      times(viewport, item.transform),
      0,
      (-BELOW * (item.height || scale)) / scale,
      item.width / along,
      (ABOVE * (item.height || scale)) / scale
    );
    // The same letters stand in more than one place. A cover on another of them would leave the
    // word uncovered here, so what was found has to be where the text says this piece is.
    if (found !== -1 && !near(line, glyphs[from[found]].box)) found = -1;
    // Where the two do not agree, the whole line stands for each of its letters.
    let next = found;
    for (const character of item.str) {
      if (character.replace(SPACES, '') === '') {
        write(' ', undefined);
        continue;
      }
      write(character, found === -1 ? line : glyphs[from[next]].box);
      next += character.length;
    }
    if (found !== -1) at = found + letters.length;
    if (item.hasEOL) write('\n', undefined);
  }

  // Notes and form fields: their words are on the picture, so they are read for names too.
  let overlaid: PlacedGlyph | undefined;
  for (const glyph of glyphs) {
    if (!glyph.overlaid) continue;
    if (!overlaid) write('\n', undefined);
    else if (!sameLine(overlaid.box, glyph.box)) write('\n', undefined);
    if (glyph.text.replace(SPACES, '') === '') write(' ', undefined);
    else write(glyph.text, glyph.box);
    overlaid = glyph;
  }
  const lettersOf = (some: PlacedGlyph[]) =>
    some.reduce((sum, glyph) => sum + glyph.text.replace(SPACES, '').length, 0);
  return {
    text,
    boxes,
    letters: lettersOf(glyphs),
    drawn: lettersOf(glyphs.filter((glyph) => !glyph.unseen)),
  };
}

/** Whether a letter stands in a line of text or right beside it. */
function near(line: Box, letter: Box): boolean {
  const reach = 2 * Math.max(line.bottom - line.top, letter.bottom - letter.top);
  return (
    letter.left < line.right + reach &&
    letter.right > line.left - reach &&
    letter.top < line.bottom + reach &&
    letter.bottom > line.top - reach
  );
}

/** Whether two letters stand on one line, near enough for one cover. */
function sameLine(a: Box, b: Box): boolean {
  const shared = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return shared > 0.4 * Math.min(a.bottom - a.top, b.bottom - b.top);
}

/** The rectangles that cover a stretch of text: one for each line it stands on. */
export function rectangles(boxes: (Box | undefined)[]): Box[] {
  const lines: Box[] = [];
  for (const box of boxes) {
    if (!box) continue;
    const last = lines.at(-1);
    const height = box.bottom - box.top;
    if (
      last &&
      sameLine(last, box) &&
      box.left - last.right < 2 * height &&
      last.left - box.right < 2 * height
    ) {
      lines[lines.length - 1] = around(last, box);
    } else {
      lines.push(box);
    }
  }
  return lines;
}

/** What is used of the drawing library pdfjs brings with it. */
interface Pen {
  fillStyle: string;
  font: string;
  textBaseline: string;
  fillRect(x: number, y: number, width: number, height: number): void;
  fillText(text: string, x: number, y: number): void;
  measureText(text: string): { width: number };
}
interface Canvas {
  encode(format: 'jpeg', quality: number): Promise<Buffer>;
}
interface CanvasFactory {
  create(width: number, height: number): { canvas: Canvas; context: Pen };
  /** Lets go of the picture's memory, about seven megabytes a page. */
  destroy(sheet: { canvas: Canvas; context: Pen }): void;
}

const LABEL_FONT = 'LabReportLabels';

/** pdfjs's own folder, where the fonts and decoders it draws with are kept. */
function pdfjsFolder(): { folder: string; require: NodeJS.Require } {
  const manifest = createRequire(import.meta.url).resolve('pdfjs-dist/package.json');
  return { folder: `${path.dirname(manifest)}/`, require: createRequire(manifest) };
}

let labelFontReady = false;
/** The font the labels are written in: one that comes with pdfjs, since a server may have none. */
function readyLabelFont(): void {
  if (labelFontReady) return;
  const { folder, require } = pdfjsFolder();
  // The copy pdfjs draws with, whichever version that is: a font registered in another copy would
  // not be seen by this one.
  const { GlobalFonts } = require('@napi-rs/canvas') as {
    GlobalFonts: { registerFromPath(file: string, name: string): unknown };
  };
  GlobalFonts.registerFromPath(`${folder}standard_fonts/LiberationSans-Bold.ttf`, LABEL_FONT);
  labelFontReady = true;
}

/** Paint one cover: a plain grey box over the words, with the label in it. */
function paint(pen: Pen, boxes: Box[], label: string): void {
  const widest = boxes.reduce((a, b) => (b.right - b.left > a.right - a.left ? b : a));
  for (const box of boxes) {
    const height = box.bottom - box.top;
    // Slanted letters lean out of their own width.
    const side = 0.06 * height;
    const left = Math.floor(box.left - side);
    const top = Math.floor(box.top);
    const width = Math.ceil(box.right + side) - left;
    pen.fillStyle = '#d9d9d9';
    pen.fillRect(left, top, width, Math.ceil(box.bottom) - top);
    if (box !== widest) continue;
    let size = Math.min(0.62 * height, 28);
    pen.font = `${size}px ${LABEL_FONT}`;
    const wanted = pen.measureText(label).width;
    if (wanted > width - 4) size *= Math.max(0, width - 4) / wanted;
    if (size < 5) continue;
    pen.font = `${size}px ${LABEL_FONT}`;
    pen.fillStyle = '#1a1a1a';
    pen.textBaseline = 'middle';
    pen.fillText(
      label,
      left + (width - pen.measureText(label).width) / 2,
      (box.top + box.bottom) / 2
    );
  }
}

/**
 * Open a PDF to read and draw its pages. The caller closes it.
 */
export async function openReport(pdf: Buffer): Promise<OpenReport> {
  // The legacy build is the one that runs in Node. It is loaded on first use, since it is large
  // and only this endpoint needs it.
  const { getDocument, OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const { folder } = pdfjsFolder();
  const task = getDocument({
    // pdfjs takes over the array it is given, so it gets a copy.
    data: new Uint8Array(pdf),
    // A font the file does not hold is drawn with one that comes with pdfjs.
    useSystemFonts: false,
    disableFontFace: true,
    standardFontDataUrl: `${folder}standard_fonts/`,
    cMapUrl: `${folder}cmaps/`,
    cMapPacked: true,
    wasmUrl: `${folder}wasm/`,
    iccUrl: `${folder}iccs/`,
    verbosity: 0,
  });
  let document: PDFDocumentProxy;
  try {
    document = await task.promise;
  } catch (error) {
    await task.destroy();
    throw error;
  }

  const drawnAt = (page: PDFPageProxy) => {
    const { width, height } = page.getViewport({ scale: 1 });
    return page.getViewport({ scale: LONG_SIDE / Math.max(width, height) });
  };

  return {
    pages: document.numPages,
    async text(number) {
      const page = await document.getPage(number);
      return readPage(page, drawnAt(page).transform as Matrix, OPS);
    },
    async picture(number, boxes, covers) {
      const page = await document.getPage(number);
      const viewport = drawnAt(page);
      const factory = document.canvasFactory as CanvasFactory;
      const sheet = factory.create(Math.ceil(viewport.width), Math.ceil(viewport.height));
      const { canvas, context } = sheet;
      await page.render({
        canvas: canvas as never,
        canvasContext: context as never,
        viewport,
      }).promise;
      if (covers.length > 0) readyLabelFont();
      for (const cover of covers) {
        const found = rectangles(boxes.slice(cover.start, cover.end));
        // Better no picture than one with the name still on it.
        if (found.length === 0) throw new Error('A word to cover has no place on the page.');
        paint(context, found, `[${cover.label}]`);
      }
      const picture = await canvas.encode('jpeg', JPEG_QUALITY);
      factory.destroy(sheet);
      page.cleanup();
      return picture;
    },
    async close() {
      await task.destroy();
    },
  };
}
