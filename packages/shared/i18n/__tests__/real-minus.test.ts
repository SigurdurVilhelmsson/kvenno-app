import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

import ts from 'typescript';
import { describe, expect, it } from 'vitest';

/**
 * Two things a Year 2 game does not print, the first of them in Year 3 either (Siggi, 2026-12-25).
 *
 * **A hyphen where a minus belongs.** Lögmál Hess wrote `ΔH = -286 kJ` on its cards and
 * `−286 kJ` in the sentences beside them, and three other games mixed the two the same way. A
 * number worked out by the game goes through `printDecimal`; this reads the ones typed into the
 * text.
 *
 * **The textbook's module id.** `Heimild` lines ended on `(m68791)`, which names a file in the
 * book's repository and means nothing in the printed book. Chapter and section stay.
 *
 * It reads the parsed source, so comments, class names and drawing coordinates are left out by what
 * they are and not by how they look. It cannot see a raw number put into a sentence, `{deltaH} kJ`:
 * each game's own tests hold those.
 */

const repoRoot = join(__dirname, '..', '..', '..', '..');
const YEAR_2 = join(repoRoot, 'apps/games/2-ar');
const YEAR_3 = join(repoRoot, 'apps/games/3-ar');

/** Attributes that hold classes, geometry or a value never read as text. */
const NOT_TEXT = /^(className|d|points|viewBox|transform|style|id|key|value|x|y|x1|y1|x2|y2)$/;
/** English text kept in a data file, which no screen has read since the games became Icelandic only. */
const NOT_SHOWN = /_en$|^solutionSteps$/;
/** An SVG or CSS transform written as a string in a variable. */
const GEOMETRY = /\b(rotate|translate|scale)[XYZ3d]*\(|^M ?-?\d/;

/** A number, a charge or a variable after a hyphen that stands for minus; not `-2-`, a piece of a name. */
const HYPHEN_MINUS = /(^|[\s(=→≈,+×/~])-\s?\d(?!-)|δ-|\^\(-|\(-Ea/;
const MODULE_ID = /\bm\d{5}\b/;

/** Ids, compared and never shown. An option with such an id is written with a real minus. */
const IDS: Record<string, string[]> = {
  'apps/games/2-ar/lewis-structures/src/data/level3.ts': ['-1'],
  'apps/games/2-ar/lewis-structures/src/utils/lewisConverter.ts': ['-0', '-1'],
};

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === 'node_modules' || entry.name === '__tests__') return [];
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

/** Every piece of text in a file: string literals, the parts of templates, and JSX text. */
function texts(name: string, source: string): { text: string; line: number }[] {
  const file = ts.createSourceFile(name, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const found: { text: string; line: number }[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isJsxAttribute(node) && NOT_TEXT.test(node.name.getText(file))) return;
    if (ts.isImportDeclaration(node) || ts.isLiteralTypeNode(node)) return;
    if (ts.isPropertyAssignment(node) && NOT_SHOWN.test(node.name.getText(file))) return;
    if (
      ts.isStringLiteral(node) ||
      ts.isNoSubstitutionTemplateLiteral(node) ||
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddle(node) ||
      ts.isTemplateTail(node) ||
      ts.isJsxText(node)
    ) {
      const { line } = file.getLineAndCharacterOfPosition(node.getStart(file));
      found.push({ text: node.text, line: line + 1 });
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}

function hits(pattern: RegExp, year: string): string[] {
  return sourceFiles(year).flatMap((path) => {
    const name = relative(repoRoot, path);
    return texts(name, readFileSync(path, 'utf8'))
      .filter(({ text }) => pattern.test(text) && !GEOMETRY.test(text))
      .filter(({ text }) => !IDS[name]?.includes(text))
      .map(({ text, line }) => `${name}:${line}: ${text.trim().slice(0, 100)}`);
  });
}

describe('the numbers and sources a Year 2 or Year 3 game prints', () => {
  it.each([
    ['Year 2', YEAR_2],
    ['Year 3', YEAR_3],
  ])('writes a minus as − and not as a hyphen in %s', (_, year) => {
    expect(hits(HYPHEN_MINUS, year)).toEqual([]);
  });

  // Year 3's data names the module a constant comes from, in fields no screen reads.
  it("does not print the book's module ids in Year 2", () => {
    expect(hits(MODULE_ID, YEAR_2)).toEqual([]);
  });

  it('catches the forms that shipped, and leaves the ones beside them alone', () => {
    const bad = ['ΔH = -286 kJ', '-20 °C', '(-394 + 283)', 'δ-', 'e^(-kt)', 'Ae^(-Ea/RT)'];
    for (const text of bad) expect(text).toMatch(HYPHEN_MINUS);
    const good = ['ΔH = −286 kJ', '5-25 kJ/mól', '2-metýlprópan', 'própan-1-ól', 'Alkóhól (-OH)'];
    for (const text of good) expect(text).not.toMatch(HYPHEN_MINUS);
    expect('kafli 12 (m68791)').toMatch(MODULE_ID);
    expect(texts('a.tsx', "const a = <p className='-1'>ΔH = -5 {'x'}</p>; // -7")).toEqual([
      { text: 'ΔH = -5 ', line: 1 },
      { text: 'x', line: 1 },
    ]);
  });
});
