// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * Text can be read: 4,5:1 against its ground, as WCAG AA asks.
 *
 * White on the brand orange is 3,0:1 and the old lightest text grey 2,7:1, and between them they
 * were on nearly every button and menu until 2026-12-30. The brand orange stays for the site's
 * name, borders and marks; a ground under white text is `-600`, and its hover `-700`.
 */

const root = join(__dirname, '..', '..', '..', '..');
const theme = readFileSync(join(root, 'packages/shared/styles/theme.css'), 'utf8');
const token = (name: string) => theme.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6})`))![1];

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const part = parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory())
      return ['node_modules', 'dist', '__tests__'].includes(entry.name) ? [] : sources(full);
    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}
const lines = ['apps', 'packages/shared'].flatMap((part) =>
  sources(join(root, part)).flatMap((file) =>
    readFileSync(file, 'utf8')
      .split('\n')
      .map((text, i) => ({ at: `${file.slice(root.length + 1)}:${i + 1}`, text }))
  )
);

// Put together at run time, so Tailwind reads no class out of this file.
const ORANGE = ['kvenno', 'orange'].join('-');
const FAINT = ['warm', '400'].join('-');

describe('text that can be read', () => {
  it('white on a button, and on the same button under the pointer', () => {
    for (const shade of ['600', '700'])
      expect(contrast('#ffffff', token(`${ORANGE}-${shade}`))).toBeGreaterThanOrEqual(4.5);
  });

  it('the lightest grey for text, on white and on every ground a menu has', () => {
    // White, warm-50, orange-50, amber-100, warm-100.
    for (const ground of ['#ffffff', '#faf9f7', '#fff7ed', '#fef3c7', '#f5f3f0'])
      expect(contrast(token('warm-500'), ground)).toBeGreaterThanOrEqual(4.5);
  });

  it('no white text on the brand orange itself', () => {
    const ground = new RegExp(`(?<![\\w-])bg-${ORANGE}(?![-/\\w])`);
    const found = lines.filter(({ text }) => ground.test(text) && /text-white/.test(text));
    expect(found.map(({ at }) => at)).toEqual([]);
  });

  it('nothing written in the grey of a disabled button, except one', () => {
    const grey = new RegExp(`(?<![:\\w-])text-${FAINT}\\b`);
    const found = lines.filter(({ text }) => grey.test(text) && !/cursor-/.test(text));
    expect(found.map(({ at }) => at)).toEqual([]);
  });
});
