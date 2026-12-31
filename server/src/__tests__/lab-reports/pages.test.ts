/**
 * Pages as pictures with words covered. The names are made up.
 */
import { createRequire } from 'node:module';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { openReport, rectangles, type Box, type OpenReport } from '../../lab-reports/pages.js';
import { pdfOf, THEORY } from '../test-report.js';

interface Pixels {
  width: number;
  height: number;
  /** The darkest and the lightest of a rectangle, 0 to 255. */
  range(box: Box): [number, number];
}

/** The drawing library pdfjs brings, to look at a picture the server made. */
const manifest = createRequire(import.meta.url).resolve('pdfjs-dist/package.json');
const { createCanvas, loadImage } = createRequire(manifest)('@napi-rs/canvas') as {
  createCanvas(
    width: number,
    height: number
  ): {
    getContext(kind: '2d'): {
      drawImage(image: unknown, x: number, y: number): void;
      getImageData(x: number, y: number, w: number, h: number): { data: Uint8ClampedArray };
    };
  };
  loadImage(data: Buffer): Promise<{ width: number; height: number }>;
};
async function look(picture: Buffer): Promise<Pixels> {
  const image = await loadImage(picture);
  const pen = createCanvas(image.width, image.height).getContext('2d');
  pen.drawImage(image, 0, 0);
  return {
    width: image.width,
    height: image.height,
    range({ left, top, right, bottom }) {
      const { data } = pen.getImageData(
        Math.ceil(left),
        Math.ceil(top),
        Math.floor(right - left),
        Math.floor(bottom - top)
      );
      let low = 255;
      let high = 0;
      for (let at = 0; at < data.length; at += 4) {
        const light = (data[at] + data[at + 1] + data[at + 2]) / 3;
        low = Math.min(low, light);
        high = Math.max(high, light);
      }
      return [low, high];
    },
  };
}

const NAME = 'Sýna Dæmisdóttir';
let report: OpenReport;
beforeAll(async () => {
  report = await openReport(await pdfOf([[`Höfundur: ${NAME}`, ...THEORY], ['Önnur síða.']]));
});
afterAll(() => report.close());

describe('the text of a page', () => {
  it('is what the page says, with a place for every letter and none for a space', async () => {
    expect(report.pages).toBe(2);
    const page = await report.text(1);
    expect(page.text).toContain(`Höfundur: ${NAME}`);
    expect(page.text).toContain('Mólarleysnivarmi er varminn sem losnar');
    expect(page.boxes).toHaveLength(page.text.length);
    for (let at = 0; at < page.text.length; at += 1) {
      expect(page.boxes[at] === undefined, `${at}: ${page.text[at]}`).toBe(
        /\s/.test(page.text[at])
      );
    }
    expect(page.drawn).toBe(page.letters);
    expect((await report.text(2)).text.trim()).toBe('Önnur síða.');
  });
});

describe('the picture of a page', () => {
  it('is a JPEG with its long side at the size Claude reads well', async () => {
    const picture = await report.picture(1, [], []);
    expect(picture.subarray(0, 2).toString('hex')).toBe('ffd8');
    const { width, height } = await look(picture);
    expect(height).toBe(1568);
    expect(width).toBeGreaterThan(1100);
    expect(width).toBeLessThan(1112);
  });

  it('has nothing left of a word that was covered, and all of the word beside it', async () => {
    const { text, boxes } = await report.text(1);
    const start = text.indexOf(NAME);
    const end = start + NAME.length;
    const [place] = rectangles(boxes.slice(start, end));
    // The label is in the middle of the cover, so its ends hold the cover alone.
    const third = (place.right - place.left) / 3;
    const ends = [
      { ...place, right: place.left + third },
      { ...place, left: place.right - third },
    ];
    const [before] = rectangles(boxes.slice(text.indexOf('Höfundur'), start));

    const open = await look(await report.picture(1, boxes, []));
    const covered = await look(await report.picture(1, boxes, [{ start, end, label: '' }]));
    for (const part of ends) {
      expect(open.range(part)[0]).toBeLessThan(60);
      const [low, high] = covered.range(part);
      expect(low).toBeGreaterThan(200);
      expect(high).toBeLessThan(235);
    }
    expect(covered.range(before)[0]).toBeLessThan(60);
  });

  it('writes the label on the cover', async () => {
    const { text, boxes } = await report.text(1);
    const start = text.indexOf(NAME);
    const end = start + NAME.length;
    const [place] = rectangles(boxes.slice(start, end));
    const covered = await look(await report.picture(1, boxes, [{ start, end, label: 'Höfundur' }]));
    const [low, high] = covered.range(place);
    expect(low).toBeLessThan(90);
    expect(high).toBeLessThan(235);
  });

  it('is not made at all when a word to cover has no place', async () => {
    const { text, boxes } = await report.text(1);
    await expect(
      report.picture(1, Array(boxes.length).fill(undefined), [
        { start: 0, end: text.length, label: 'Höfundur' },
      ])
    ).rejects.toThrow();
  });
});

describe('rectangles', () => {
  const letter = (left: number, top: number): Box => ({
    left,
    top,
    right: left + 8,
    bottom: top + 16,
  });

  it('is one for each line the words stand on', () => {
    expect(
      rectangles([letter(500, 100), letter(508, 100), undefined, letter(40, 120), letter(48, 120)])
    ).toEqual([
      { left: 500, top: 100, right: 516, bottom: 116 },
      { left: 40, top: 120, right: 56, bottom: 136 },
    ]);
  });

  it('is two where a line has the words far apart, so that nothing between them is covered', () => {
    expect(rectangles([letter(40, 100), letter(400, 100)])).toHaveLength(2);
  });
});
