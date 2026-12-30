/**
 * The Íslenskubraut teaching-card PDF must render with no network access, in the
 * font it registers.
 *
 * Until 2026-10-06 the fonts were URLs on cdn.jsdelivr.net, fetched when the first
 * card was rendered, so a server that could not reach the CDN answered every download
 * with a 500. They were also the `latin-ext` subset, which holds no A–Z and no
 * Icelandic letter, so react-pdf set every card in Helvetica instead. Each test below
 * fails against one of those two.
 */

import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';
import { Document, Image, Page, Path, Text } from '@react-pdf/renderer';
import jsQR from 'jsqr';
import { createElement } from 'react';
import {
  CODE_QUIET,
  LEVELS,
  PICTURE_CARDS_INSTRUCTIONS,
  PICTURE_CARDS_PER_PAGE,
  PICTURE_CARDS_TITLE,
  PICTURE_SIZES,
  REVIEW_DAYS,
  CHECKLIST_ROWS,
  RATINGS,
  cardPictures,
  createEggetDocument,
  createGiskaleikurDocument,
  createMyndaspjoldDocument,
  createOrdalistiDocument,
  createSpjaldDocument,
  eggetFileName,
  generateEggetPdf,
  generateGiskaleikurPdf,
  generateMyndaspjoldPdf,
  generateOrdalistiPdf,
  generateTextiPdf,
  giskaleikurFileName,
  createTextiDocument,
  textiFileName,
  WRITE_LINES,
  SITE,
  cardAddress,
  generatePdf,
  myndaspjoldFileName,
  newWordsAt,
  ordalistiFileName,
  pdfPageCount as pageCount,
  pictureCardWords,
  qrCode,
  renderPdf,
  sheetPictures,
} from '../lib/islenskubraut-pdf.js';
import { categories } from '../lib/islenskubraut-data.js';
import { ARASAAC_CREDIT, myndir, myndirDrog } from '../lib/islenskubraut-myndir.js';
import { egget } from '../lib/islenskubraut-egget.js';
import { giskaleikur } from '../lib/islenskubraut-giskaleikur.js';
import { texti } from '../lib/islenskubraut-texti.js';
import { sheetHasPictures } from '../types/islenskubraut.js';
import type { ReactElement, ReactNode } from 'react';

const realFetch = globalThis.fetch;
const networkRequests: string[] = [];

// Installed before the first render: react-pdf loads a registered font lazily, on
// first use, and caches it for the life of the process. A `data:` URL is not network
// access (react-pdf's layout engine loads its own WebAssembly that way), so it passes.
beforeAll(() => {
  vi.stubGlobal('fetch', async (input: string | URL | Request, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input);
    if (url.startsWith('data:')) return realFetch(input, init);
    networkRequests.push(url);
    throw new Error(`Network access attempted while rendering a card: ${url}`);
  });
});

afterAll(() => {
  vi.unstubAllGlobals();
});

/** The PostScript names of the fonts a PDF embeds or references. */
function baseFonts(pdf: Buffer): Set<string> {
  const names = pdf.toString('latin1').matchAll(/\/BaseFont\s*\/(?:[A-Z]{6}\+)?([\w-]+)/g);
  return new Set([...names].map((m) => m[1]));
}

describe('Íslenskubraut teaching-card PDF', () => {
  it('renders without reaching the network', async () => {
    const pdf = await generatePdf(
      categories.find((c) => c.id === 'dyr')!,
      'A1'
    );

    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    expect(networkRequests).toEqual([]);
  });

  // Every category at every level, because a character the font lacks sends only that
  // glyph to the fallback, and any card could be the one carrying it.
  for (const category of categories) {
    for (const level of LEVELS) {
      it(`sets ${category.id} ${level} in Noto Sans alone`, async () => {
        const fonts = baseFonts(await generatePdf(category, level));

        expect(fonts).toContain('NotoSans-Regular');
        expect(fonts).toContain('NotoSans-Bold');
        expect([...fonts].filter((f) => !f.startsWith('NotoSans-'))).toEqual([]);
      });
    }
  }
});

/**
 * Every string a document element tree would print, in order. The renderer's own components
 * (QuestionBlock, ContextCard, …) are called, as React would; react-pdf's primitives are
 * strings and are walked into.
 */
function printedText(node: ReactNode): string[] {
  if (typeof node === 'string' || typeof node === 'number') return [String(node)];
  if (Array.isArray(node)) return node.flatMap(printedText);
  if (node && typeof node === 'object' && 'props' in node) {
    const element = node as ReactElement<{ children?: ReactNode }>;
    if (typeof element.type === 'function') {
      return printedText((element.type as (props: unknown) => ReactNode)(element.props));
    }
    return printedText(element.props.children);
  }
  return [];
}

describe('questions on the printed card', () => {
  for (const category of categories) {
    for (const level of LEVELS) {
      it(`prints every ${category.id} ${level} question, with its label if it has one`, () => {
        const text = printedText(createSpjaldDocument(category, level));
        for (const q of category.guidingQuestions) {
          if (!q.answers.some((a) => a.level === level)) continue;
          expect(text).toContain(q.question);
          if (q.label) expect(text).toContain(q.label);
        }
        // The context boxes sit under their own heading, after every main question. The last
        // place a question stands is its box: a vocabulary group on the page before may carry
        // the same words (Staðir's `Hvað gerir maður þar?`).
        const heading = text.indexOf('Notagildi og samhengi');
        const contextQuestions = category.guidingQuestions.filter((q) => q.context);
        for (const q of contextQuestions)
          expect(text.lastIndexOf(q.question)).toBeGreaterThan(heading);
        for (const q of category.guidingQuestions.filter((x) => !x.context))
          expect(text.indexOf(q.question)).toBeLessThan(heading);
      });
    }
  }
});

describe('examples and teacher notes on the printed card', () => {
  for (const category of categories) {
    for (const level of LEVELS) {
      it(`prints ${category.id} ${level}'s example from the content, and no teacher note`, () => {
        const text = printedText(createSpjaldDocument(category, level));
        const example = category.examples.find((e) => e.level === level)?.text;
        const note = category.teacherNotes.find((n) => n.level === level)?.text;

        expect(example).toBeTruthy();
        expect(text).toContain(example);
        // Students handle the laminated card; the note belongs on the teacher's screen.
        expect(text.join(' ')).not.toContain('Fyrir kennara');
        expect(text).not.toContain(note);
      });
    }
  }
});

// A card is three sheets: vocabulary, sentence frames, questions. Until 2026-10-10, 10 of
// the 18 ran onto a fourth page, splitting the question card's coloured boxes from their
// words. Content grows, so every card at every level is held to it.
describe('three pages, no more', () => {
  for (const category of categories) {
    for (const level of LEVELS) {
      it(`fits ${category.id} ${level} on three A4 pages`, async () => {
        expect(pageCount(await generatePdf(category, level))).toBe(3);
      });
    }
  }
});

/** The pictures a document element tree would draw, in order: each `Image`'s file. */
function printedPictures(node: ReactNode): string[] {
  if (Array.isArray(node)) return node.flatMap(printedPictures);
  if (node && typeof node === 'object' && 'props' in node) {
    const element = node as ReactElement<{ children?: ReactNode; src?: string }>;
    if (element.type === Image) return [String(element.props.src)];
    if (typeof element.type === 'function') {
      return printedPictures((element.type as (props: unknown) => ReactNode)(element.props));
    }
    return printedPictures(element.props.children);
  }
  return [];
}

// ARASAAC's pictograms on the A1 card's question page (Siggi's ruling, 2026-12-24: fetch, show,
// print once approved). The site shows every chosen picture while the drafts are live; paper
// prints the approved ones, and the page that prints one carries ARASAAC's credit.
describe('pictograms on the printed A1 card', () => {
  const answersOn = (category: (typeof categories)[number]) =>
    category.guidingQuestions.flatMap(
      (q) => q.answers.find((a) => a.level === 'A1')?.options ?? []
    );

  for (const category of categories) {
    // Every chosen picture, approved or not: approving one must never push a card onto a
    // fourth page, so the cards are held to three with all of them.
    it(`fits ${category.id} A1 on three pages with every chosen picture`, async () => {
      const pictures = cardPictures(category.id, 'A1', myndirDrog);
      expect(pictures).toBeDefined();
      for (const file of Object.values(pictures!.files)) expect(existsSync(file), file).toBe(true);
      expect(pageCount(await generatePdf(category, 'A1', pictures))).toBe(3);
    }, 120_000);

    it(`draws ${category.id} A1's pictures beside the answers that have one, and no other`, () => {
      const pictures = cardPictures(category.id, 'A1', myndirDrog)!;
      const drawn = printedPictures(createSpjaldDocument(category, 'A1', pictures));
      const expected = answersOn(category)
        .filter((answer) => pictures.files[answer])
        .map((answer) => pictures.files[answer]);
      expect(expected.length).toBeGreaterThan(0);
      expect(drawn).toEqual(expected);
    });
  }

  it('prints only approved pictures unless told otherwise', () => {
    for (const category of categories) {
      const approved = Object.keys(myndir[category.id] ?? {});
      expect(Object.keys(cardPictures(category.id, 'A1')?.files ?? {})).toEqual(approved);
    }
  });

  it('has pictures for the A1 card alone', () => {
    for (const category of categories) {
      expect(cardPictures(category.id, 'A2', myndirDrog)).toBeUndefined();
      expect(cardPictures(category.id, 'B1', myndirDrog)).toBeUndefined();
    }
  });

  it("carries ARASAAC's credit where a picture is printed, and nowhere else", () => {
    const category = categories[0];
    const pictures = cardPictures(category.id, 'A1', myndirDrog)!;
    expect(printedText(createSpjaldDocument(category, 'A1', pictures))).toContain(ARASAAC_CREDIT);
    expect(printedText(createSpjaldDocument(category, 'A1'))).not.toContain(ARASAAC_CREDIT);
    // A picture for a word this card does not print is not a picture on this card.
    const elsewhere = { files: { 'ekki á spjaldinu': 'x.png' }, credit: ARASAAC_CREDIT };
    expect(printedPictures(createSpjaldDocument(category, 'A1', elsewhere))).toEqual([]);
    expect(printedText(createSpjaldDocument(category, 'A1', elsewhere))).not.toContain(
      ARASAAC_CREDIT
    );
  });

  it('holds the picture files in the PDF', async () => {
    const category = categories[0];
    const pictures = cardPictures(category.id, 'A1', myndirDrog)!;
    const drawn = new Set(printedPictures(createSpjaldDocument(category, 'A1', pictures)));
    const images = (pdf: Buffer) => pdf.toString('latin1').match(/\/Subtype\s*\/Image/g) ?? [];
    expect(images(await generatePdf(category, 'A1'))).toHaveLength(0);
    expect(images(await generatePdf(category, 'A1', pictures)).length).toBeGreaterThanOrEqual(
      drawn.size
    );
  }, 120_000);

  it('takes the largest picture size the three pages hold', async () => {
    // A size named by the caller is used as given; left out, the sizes are tried largest first.
    const sizes = [...PICTURE_SIZES];
    expect(sizes).toEqual([...sizes].sort((a, b) => b - a));
    for (const category of categories) {
      const pictures = cardPictures(category.id, 'A1', myndirDrog)!;
      let largest: Buffer | undefined;
      for (const size of sizes) {
        const pdf = await generatePdf(category, 'A1', { ...pictures, size });
        if (pageCount(pdf) === 3) {
          largest = pdf;
          break;
        }
      }
      expect(largest, category.id).toBeDefined();
      expect((await generatePdf(category, 'A1', pictures)).length, category.id).toBe(
        largest!.length
      );
    }
  }, 120_000);
});

/** The `d` of every `Path` a document element tree would draw on each of its pages. */
function drawnPaths(node: ReactNode): string[][] {
  const within = (n: ReactNode): string[] => {
    if (Array.isArray(n)) return n.flatMap(within);
    if (n && typeof n === 'object' && 'props' in n) {
      const element = n as ReactElement<{ children?: ReactNode; d?: string }>;
      if (element.type === Path) return [String(element.props.d)];
      if (typeof element.type === 'function') {
        return within((element.type as (props: unknown) => ReactNode)(element.props));
      }
      return within(element.props.children);
    }
    return [];
  };
  const pages = (n: ReactNode): string[][] => {
    if (Array.isArray(n)) return n.flatMap(pages);
    if (n && typeof n === 'object' && 'props' in n) {
      const element = n as ReactElement<{ children?: ReactNode }>;
      if (element.type === Page) return [within(element.props.children)];
      return pages(element.props.children);
    }
    return [];
  };
  return pages(node);
}

/**
 * What a phone reads off a code's path: the path's rectangles painted black on white, four
 * pixels a module and the white edge the card gives it, then decoded.
 */
function scan({ size, path }: { size: number; path: string }): string | undefined {
  const scale = 4;
  const side = (size + 2 * CODE_QUIET) * scale;
  const pixels = new Uint8ClampedArray(side * side * 4).fill(255);
  for (const [, col, row, run] of path.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)) {
    for (let y = 0; y < scale; y++) {
      for (let x = 0; x < Number(run) * scale; x++) {
        const at =
          ((Number(row) + CODE_QUIET) * scale + y) * side + (Number(col) + CODE_QUIET) * scale + x;
        pixels[at * 4] = pixels[at * 4 + 1] = pixels[at * 4 + 2] = 0;
      }
    }
  }
  return jsQR(pixels, side, side)?.data;
}

// A code on the printed card that opens the card's own page, where every word, frame and
// example has a play button (Siggi's ruling, 2026-12-24: build what adds no new text). A
// student who cannot read the card yet scans it and hears it.
describe("the printed card's code", () => {
  const app = (file: string) =>
    readFileSync(
      fileURLToPath(new URL(`../../../apps/islenskubraut/${file}`, import.meta.url)),
      'utf8'
    );

  it("is the address of the card's page at its level, as the app routes it", () => {
    expect(cardAddress('dyr', 'A2')).toBe('https://kvenno.app/islenskubraut/spjald/dyr?stig=A2');
    // Each part of the address is the app's own: its base path, its route and its parameter.
    expect(app('vite.config.ts')).toContain("base: '/islenskubraut/'");
    expect(app('src/App.tsx')).toContain('path="/spjald/:flokkur"');
    expect(app('src/pages/SpjaldPage.tsx')).toContain("searchParams.get('stig')");
    const nginx = readFileSync(
      fileURLToPath(new URL('../../nginx-site.conf', import.meta.url)),
      'utf8'
    );
    expect(nginx).toMatch(
      new RegExp(`server_name[^;]*\\b${new URL(SITE).host.replace('.', '\\.')};`)
    );
  });

  for (const category of categories) {
    for (const level of LEVELS) {
      it(`reads back as ${category.id} ${level}'s address`, () => {
        expect(scan(qrCode(cardAddress(category.id, level)))).toBe(cardAddress(category.id, level));
      });
    }
  }

  it('stands on the first two pages, and not on the question page', () => {
    for (const category of categories) {
      for (const level of LEVELS) {
        const code = qrCode(cardAddress(category.id, level)).path;
        const pages = drawnPaths(createSpjaldDocument(category, level));
        expect(pages).toHaveLength(3);
        expect(
          pages[0].filter((d) => d === code),
          `${category.id} ${level}`
        ).toHaveLength(1);
        expect(
          pages[1].filter((d) => d === code),
          `${category.id} ${level}`
        ).toHaveLength(1);
        // The question page's header is too low for a code that scans well.
        expect(pages[2]).toEqual([]);
      }
    }
  });

  it('is a code of its own for each card and level', () => {
    const codes = categories.flatMap((c) => LEVELS.map((l) => qrCode(cardAddress(c.id, l)).path));
    expect(new Set(codes).size).toBe(categories.length * LEVELS.length);
  });

  it('covers every dark module once, with nothing outside the grid', () => {
    const { size, path } = qrCode(cardAddress('farartaeki', 'B1'));
    // 33 modules a side: the longest address still fits version 4, which the 56 pt box was
    // sized for. A longer address grows the grid and shrinks each module on paper.
    expect(size).toBe(33);
    const seen = new Set<string>();
    for (const [, col, row, run] of path.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)) {
      for (let x = Number(col); x < Number(col) + Number(run); x++) {
        expect(x).toBeLessThan(size);
        expect(Number(row)).toBeLessThan(size);
        expect(seen.has(`${x},${row}`)).toBe(false);
        seen.add(`${x},${row}`);
      }
    }
    expect(path.replace(/M\d+ \d+h\d+v1h-\d+z/g, '')).toBe('');
  });
});

// The word list beside each card: the words new at its level, a line for the student's own
// language, and four review boxes. One page, so it prints on one sheet.
describe('word lists', () => {
  const dyr = categories.find((c) => c.id === 'dyr')!;
  const answersAt = (level: (typeof LEVELS)[number]) =>
    dyr.guidingQuestions.flatMap((q) => q.answers.find((a) => a.level === level)?.options ?? []);

  it('lists every answer at A1, and at A2 and B1 only what the level below does not print', () => {
    const words = (level: (typeof LEVELS)[number]) =>
      newWordsAt(dyr, level).flatMap((g) => g.words);
    expect(new Set(words('A1'))).toEqual(new Set(answersAt('A1')));
    expect(words('A2').filter((w) => answersAt('A1').includes(w))).toEqual([]);
    expect(words('B1').filter((w) => answersAt('A2').includes(w))).toEqual([]);
    expect(words('B1')).toContain('skriðdýr');
    for (const level of LEVELS) expect(new Set(words(level)).size).toBe(words(level).length);
  });

  it('counts one word written in two orders once', () => {
    const manneskja = categories.find((c) => c.id === 'manneskja')!;
    const words = newWordsAt(manneskja, 'A1').flatMap((g) => g.words);
    expect(words.filter((w) => w === 'gamall/gömul' || w === 'gömul/gamall')).toHaveLength(1);
  });

  it('keeps each word under the first question that offers it', () => {
    const groups = newWordsAt(dyr, 'A1');
    expect(groups.map((g) => g.question)).toEqual(
      dyr.guidingQuestions
        .filter((q) => groups.some((g) => g.question === q.question))
        .map((q) => q.question)
    );
  });

  it('prints the title, every word and a review column per day', () => {
    const text = printedText(createOrdalistiDocument(dyr, 'B1'));
    expect(text).toContain('Orðalisti');
    expect(text).toContain('Á mínu tungumáli');
    for (const w of newWordsAt(dyr, 'B1').flatMap((g) => g.words)) expect(text).toContain(w);
    for (const d of REVIEW_DAYS) expect(text).toContain(`${d}.`);
  });

  it('is saved beside the cards under its own name', () => {
    expect(ordalistiFileName('dyr', 'A2')).toBe('ordalisti-dyr-A2.pdf');
  });

  for (const category of categories) {
    for (const level of LEVELS) {
      it(`fits ${category.id} ${level}'s word list on one page, in Noto Sans`, async () => {
        const pdf = await generateOrdalistiPdf(category, level);
        expect(pageCount(pdf)).toBe(1);
        expect([...baseFonts(pdf)].filter((f) => !f.startsWith('NotoSans-'))).toEqual([]);
      });
    }
  }
});

/** The words on a category's A1 card, each once. */
function a1Words(category: (typeof categories)[number]): string[] {
  return [
    ...new Set(
      category.guidingQuestions.flatMap(
        (q) => q.answers.find((a) => a.level === 'A1')?.options ?? []
      )
    ),
  ];
}

// Pictures on the A1 word list and the picture cards (Siggi's ruling, 2026-12-24: pictures on the
// A1 word lists, and picture cards to cut out). Paper prints approved pictures only, and a sheet
// with a picture here and there reads as unfinished, so a category's sheets print none until at
// least half of its A1 words have an approved one.
describe('which sheets print pictures', () => {
  const dyr = categories.find((c) => c.id === 'dyr')!;
  const words = a1Words(dyr);
  const approved = (n: number) => Object.fromEntries(words.slice(0, n).map((w, i) => [w, i + 1]));

  it('is none until half of the A1 words have an approved picture', () => {
    const half = Math.ceil(words.length / 2);
    expect(sheetHasPictures(dyr, undefined)).toBe(false);
    expect(sheetHasPictures(dyr, {})).toBe(false);
    expect(sheetHasPictures(dyr, approved(half - 1))).toBe(false);
    expect(sheetHasPictures(dyr, approved(half))).toBe(true);
    expect(sheetHasPictures(dyr, approved(words.length))).toBe(true);
    // A picture for a word the card does not print counts for nothing.
    expect(sheetHasPictures(dyr, { 'ekki á spjaldinu': 1, 'ekki heldur': 2 })).toBe(false);
  });

  it('gives a sheet the approved pictures and no other', () => {
    const half = Math.ceil(words.length / 2);
    expect(sheetPictures(dyr, 'A1', { dyr: approved(half - 1) })).toBeUndefined();
    const pictures = sheetPictures(dyr, 'A1', { dyr: approved(half) });
    expect(Object.keys(pictures!.files)).toEqual(words.slice(0, half));
    expect(pictures!.credit).toBe(ARASAAC_CREDIT);
  });

  it('is the A1 sheets alone', () => {
    for (const category of categories) {
      expect(sheetPictures(category, 'A1', myndirDrog)).toBeDefined();
      expect(sheetPictures(category, 'A2', myndirDrog)).toBeUndefined();
      expect(sheetPictures(category, 'B1', myndirDrog)).toBeUndefined();
    }
  });

  it('goes by the approved pictures unless told otherwise', () => {
    for (const category of categories) {
      const pictures = sheetPictures(category, 'A1');
      expect(pictures !== undefined).toBe(sheetHasPictures(category, myndir[category.id]));
      if (pictures) {
        expect(Object.keys(pictures.files)).toEqual(Object.keys(myndir[category.id]));
      }
    }
  });
});

describe('pictures on the A1 word list', () => {
  for (const category of categories) {
    const pictures = sheetPictures(category, 'A1', myndirDrog)!;
    const listed = newWordsAt(category, 'A1').flatMap((g) => g.words);

    // Every chosen picture, approved or not: approving one must never push a list past the two
    // sides of its sheet.
    it(`fits ${category.id}'s list on one sheet with every chosen picture`, async () => {
      const pdf = await generateOrdalistiPdf(category, 'A1', pictures);
      expect(pageCount(pdf)).toBeLessThanOrEqual(2);
      expect([...baseFonts(pdf)].filter((f) => !f.startsWith('NotoSans-'))).toEqual([]);
    }, 120_000);

    it(`draws ${category.id}'s pictures before the words that have one, and no other`, () => {
      const document = createOrdalistiDocument(category, 'A1', pictures);
      const expected = listed.filter((w) => pictures.files[w]).map((w) => pictures.files[w]);
      expect(expected.length).toBeGreaterThan(0);
      expect(printedPictures(document)).toEqual(expected);
      // The list is the same list: every word, with or without a picture.
      for (const w of listed) expect(printedText(document)).toContain(w);
    });
  }

  it("carries ARASAAC's credit where a picture is printed, and nowhere else", () => {
    const category = categories[0];
    const pictures = sheetPictures(category, 'A1', myndirDrog)!;
    expect(printedText(createOrdalistiDocument(category, 'A1', pictures))).toContain(
      ARASAAC_CREDIT
    );
    expect(printedText(createOrdalistiDocument(category, 'A1'))).not.toContain(ARASAAC_CREDIT);
    expect(printedPictures(createOrdalistiDocument(category, 'A1'))).toEqual([]);
    // Pictures for words this list does not print leave it the plain list.
    const elsewhere = { files: { 'ekki á listanum': 'x.png' }, credit: ARASAAC_CREDIT };
    expect(printedPictures(createOrdalistiDocument(category, 'A1', elsewhere))).toEqual([]);
    expect(printedText(createOrdalistiDocument(category, 'A1', elsewhere))).not.toContain(
      ARASAAC_CREDIT
    );
  });
});

// Myndaspjöld: a category's A1 words as cards to cut out, a picture with its word under a dotted
// line. Twelve to a page, and a word with no picture has no card.
describe('picture cards', () => {
  for (const category of categories) {
    const pictures = sheetPictures(category, 'A1', myndirDrog)!;
    const words = pictureCardWords(category, pictures);

    it(`prints ${category.id}'s cards twelve to a page`, async () => {
      const pdf = await generateMyndaspjoldPdf(category, pictures);
      expect(pageCount(pdf)).toBe(Math.ceil(words.length / PICTURE_CARDS_PER_PAGE));
      expect([...baseFonts(pdf)].filter((f) => !f.startsWith('NotoSans-'))).toEqual([]);
    }, 120_000);

    it(`has a card for each of ${category.id}'s A1 words with a picture, in list order`, () => {
      const listed = newWordsAt(category, 'A1').flatMap((g) => g.words);
      expect(words).toEqual(listed.filter((w) => pictures.files[w]));
      expect(words.length).toBeGreaterThan(0);
      const document = createMyndaspjoldDocument(category, pictures);
      expect(printedPictures(document)).toEqual(words.map((w) => pictures.files[w]));
      const text = printedText(document);
      for (const w of words) expect(text.filter((t) => t === w)).toHaveLength(1);
      // A word with no picture has no card.
      for (const w of listed.filter((w) => !pictures.files[w])) expect(text).not.toContain(w);
    });
  }

  it("prints the title and the instruction once, and ARASAAC's credit on every page", () => {
    const category = categories.find((c) => c.id === 'klaednadur')!;
    const pictures = sheetPictures(category, 'A1', myndirDrog)!;
    const document = createMyndaspjoldDocument(category, pictures) as ReactElement<{
      children: ReactNode[];
    }>;
    const pages = document.props.children;
    expect(pages.length).toBeGreaterThan(1);
    const whole = printedText(document);
    expect(whole.filter((t) => t === PICTURE_CARDS_TITLE)).toHaveLength(1);
    expect(whole.filter((t) => t === PICTURE_CARDS_INSTRUCTIONS)).toHaveLength(1);
    expect(printedText(pages[0])).toContain(PICTURE_CARDS_TITLE);
    for (const page of pages) expect(printedText(page)).toContain(ARASAAC_CREDIT);
  });

  it('is saved beside the cards under its own name', () => {
    expect(myndaspjoldFileName('dyr')).toBe('myndaspjold-dyr-A1.pdf');
  });
});

// "Hvað er þetta?": cut-out cards describing things in the card's own words, and a question sheet
// for the student who guesses. Two pages, so it prints on one sheet, both sides.
describe('guessing games', () => {
  const dyr = categories.find((c) => c.id === 'dyr')!;

  // Skólinn's game came off on 2026-12-29 (Siggi): the card's words could not tell its people
  // and things apart. A card with no game file has no game sheets.
  const withGame = categories.filter((c) => c.id !== 'skolinn');

  it('has a game for every category but Skólinn', () => {
    expect(Object.keys(giskaleikur)).toEqual(withGame.map((c) => c.id));
  });

  it('prints every thing, every question and every chip on the cards, and the frames', () => {
    const items = giskaleikur.dyr.levels.A2;
    const text = printedText(createGiskaleikurDocument(dyr, 'A2', items)).join('\n');
    expect(text).toContain('Hvað er þetta?');
    for (const item of items) {
      expect(text).toContain(item.name);
      for (const a of item.answers) {
        expect(text).toContain(a.question);
        for (const chip of a.chips) expect(text).toContain(chip);
      }
    }
    const frames = dyr.sentenceFrames.find((f) => f.level === 'A2')!.frames;
    for (const frame of frames) expect(text).toContain(frame);
  });

  it('is saved beside the cards under its own name', () => {
    expect(giskaleikurFileName('dyr', 'B1')).toBe('giskaleikur-dyr-B1.pdf');
  });

  for (const category of withGame) {
    for (const level of LEVELS) {
      it(`fits ${category.id} ${level}'s game on two pages, in Noto Sans`, async () => {
        const pdf = await generateGiskaleikurPdf(
          category,
          level,
          giskaleikur[category.id].levels[level]
        );
        expect(pageCount(pdf)).toBe(2);
        expect([...baseFonts(pdf)].filter((f) => !f.startsWith('NotoSans-'))).toEqual([]);
      });
    }
  }
});

// "Frá tali til texta": say it with the frames, read the model text, fill its gaps, write your own.
// One page.
describe('talk-to-write sheets', () => {
  const klaednadur = categories.find((c) => c.id === 'klaednadur')!;

  it('has a sheet for every category', () => {
    expect(Object.keys(texti)).toEqual(categories.map((c) => c.id));
  });

  it('prints the frames, the text twice, the stages, every word in the box, and the gaps', () => {
    const sheet = texti.klaednadur.levels.B1;
    const printed = printedText(createTextiDocument(klaednadur, 'B1', sheet));
    const text = printed.join('\n');
    for (const f of klaednadur.sentenceFrames.find((x) => x.level === 'B1')!.frames) {
      expect(text).toContain(f);
    }
    const whole = sheet.stages.map((s) =>
      s.parts.map((p) => ('gap' in p ? p.gap : p.text)).join('')
    );
    // A stage prints as several runs, so it is whole only with them run together.
    for (const s of whole) expect(printed.join('')).toContain(s);
    for (const s of sheet.stages) expect(text).toContain(s.name);
    for (const w of sheet.bank) expect(text).toContain(w.replace(/ /g, '\u00a0'));
    // Each gap once, numbered in order, and nothing of the gapped word left in its place.
    expect(text.match(/\(\d+\) _+/g)).toHaveLength(sheet.bank.length);
    expect(text).toContain(`(${sheet.bank.length}) ____`);
  });

  it('leaves the student room to write', () => {
    expect(WRITE_LINES).toBeGreaterThanOrEqual(5);
  });

  it('is saved beside the cards under its own name', () => {
    expect(textiFileName('dyr', 'B1')).toBe('texti-dyr-B1.pdf');
  });

  for (const category of categories) {
    for (const level of LEVELS) {
      it(`fits ${category.id} ${level}'s sheet on one page, in Noto Sans`, async () => {
        const pdf = await generateTextiPdf(category, level, texti[category.id].levels[level]);
        expect(pageCount(pdf)).toBe(1);
        expect([...baseFonts(pdf)].filter((f) => !f.startsWith('NotoSans-'))).toEqual([]);
      });
    }
  }
});

// "Ég get…": four strips for students to rate themselves, then the teacher's class checklist.
describe('can-do sheets', () => {
  const dyr = categories.find((c) => c.id === 'dyr')!;

  it('has statements for every category', () => {
    expect(Object.keys(egget)).toEqual(categories.map((c) => c.id));
  });

  it('prints each statement on every strip and on the checklist, with the ratings', () => {
    const statements = egget.dyr.levels.A2;
    const text = printedText(createEggetDocument(dyr, 'A2', statements));
    for (const st of statements) {
      // Four strips and the checklist's numbered list.
      expect(text.filter((t) => t === st)).toHaveLength(4);
      expect(text).toContain(`${statements.indexOf(st) + 1}. ${st}`);
    }
    for (const r of RATINGS) expect(text.filter((t) => t === r)).toHaveLength(4);
    expect(text.join(' ')).toContain('ekki til einkunnar');
    expect(CHECKLIST_ROWS).toBeGreaterThanOrEqual(20);
  });

  it('is saved beside the cards under its own name', () => {
    expect(eggetFileName('dyr', 'A1')).toBe('egget-dyr-A1.pdf');
  });

  for (const category of categories) {
    for (const level of LEVELS) {
      it(`fits ${category.id} ${level}'s sheet on two pages, in Noto Sans`, async () => {
        const pdf = await generateEggetPdf(category, level, egget[category.id].levels[level]);
        expect(pageCount(pdf)).toBe(2);
        expect([...baseFonts(pdf)].filter((f) => !f.startsWith('NotoSans-'))).toEqual([]);
      });
    }
  }
});

// react-pdf kept one font object per file for the life of the process, and a document set after
// another could lose a glyph: `Ullin` printed as `llin`, and the cards' `Efniviður` as `fniviður`.
// `renderPdf` reloads the fonts for each document. Words on a line each, so none wraps and every
// letter is one glyph drawn; without the reload, a card rendered first costs one or two of them.
describe('a document rendered after another', () => {
  /** Glyphs the page content draws: every code in its `Tj` strings and `TJ` arrays. */
  function drawnGlyphs(pdf: Buffer): number {
    let n = 0;
    for (const m of pdf.toString('latin1').matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) {
      let data: string;
      try {
        data = inflateSync(Buffer.from(m[1], 'latin1')).toString('latin1');
      } catch {
        continue;
      }
      if (data.includes('begincmap')) continue;
      for (const t of data.matchAll(/\[([^\]]*)\]\s*TJ|<([0-9a-f]*)>\s*Tj/gi)) {
        for (const x of (t[1] ?? `<${t[2]}>`).matchAll(/<([0-9a-f]*)>/gi)) n += x[1].length / 4;
      }
    }
    return n;
  }

  for (const id of ['dyr', 'farartaeki', 'stadir', 'klaednadur']) {
    it(`draws every letter after the ${id} B1 card`, async () => {
      const words = ['Ullin', 'Um', 'Efniviður', 'Uxi'];
      const doc = createElement(
        Document,
        null,
        createElement(
          Page,
          { size: 'A4', style: { fontFamily: 'NotoSans' } },
          ...words.map((w) => createElement(Text, { key: w }, w))
        )
      );
      await generatePdf(
        categories.find((c) => c.id === id)!,
        'B1'
      );
      expect(drawnGlyphs(await renderPdf(doc))).toBe(words.join('').length);
    });
  }
});
