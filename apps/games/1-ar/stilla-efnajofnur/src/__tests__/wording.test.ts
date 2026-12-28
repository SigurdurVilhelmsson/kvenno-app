import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

import { describe, expect, it } from 'vitest';

import { LEVEL1_CONFIG, LEVEL2_CONFIG, LEVEL3_CONFIG } from '../components/levelConfigs';
import { REACTIONS } from '../data/reactions';

/**
 * Wording defects the platform-wide guards could not see in this game.
 *
 * `governed-terms.test.ts` bans the verb `jafna` only in the forms it lists,
 * so the conjugated question on part 1's intro and the bare infinitive at the
 * head of the menu's part 1 description both shipped past it — in the very game
 * whose title the `stilla` ruling renamed. The rest are one-off misspellings and
 * a coined word, each caught here by the shape it actually had.
 *
 * The scan skips `__tests__`, so this file can name what it bans. Word edges
 * are `\p{L}` lookarounds rather than `\b`, which is ASCII-only and treats
 * `ð` and `þ` as non-letters.
 */

const gameRoot = join(__dirname, '..', '..');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return entry.name === 'node_modules' || entry.name === '__tests__' ? [] : sourceFiles(path);
    }
    return /\.(tsx?|html|json)$/.test(entry.name) ? [path] : [];
  });
}

const BANNED: { pattern: RegExp; why: string }[] = [
  {
    pattern: /(?<!\p{L})jöfnum við(?!\p{L})/iu,
    why: 'the verb is stilla (ruled 2026-08-26): "Af hverju stillum við efnajöfnur?"',
  },
  {
    pattern: /(?<!\p{L})jafna\s+(einfaldar|flóknar|þessar)(?!\p{L})/iu,
    why: 'the verb is stilla (ruled 2026-08-26): "Stilla einfaldar efnajöfnur"',
  },
  { pattern: /(?<!\p{L})að jafna efnajöfn/iu, why: 'the verb is stilla: "að stilla efnajöfnur"' },
  { pattern: /óstillð/i, why: 'not a word — the neuter participle is óstillt' },
  {
    pattern: /tvíbót/i,
    why: 'not a word; ordabok.md: single displacement;einfalt skiptihvarf',
  },
  {
    pattern: /viðbrögð/i,
    why: 'viðbrögð are responses; a chemical reaction is an efnahvarf',
  },
  {
    // ordabok.md: bare skiptihvarf is substitution; only the qualified forms
    // name the displacement reactions (Siggi, 2026-08-29).
    // Any inflection of the qualifier counts: einfalt, einföld, einfalds, einföldum, …
    pattern: /(?<!(?:einf|tvöf)\p{L}*\s)skiptihv/iu,
    why: 'displacement takes its qualifier: einfalt / tvöfalt skiptihvarf',
  },
  {
    // Year-1 audit, 2026-11-15: a bond is tengi; tengsl is a relationship.
    pattern: /breyta bara um tengsl/iu,
    why: 'bond sense is tengi; the atoms "raðast bara saman á nýjan hátt"',
  },
  {
    pattern: /(?<!\p{L})þeir eru auðveldastir(?!\p{L})/iu,
    why: 'K and Cl (kalíum, klór) are neuter: "þau eru auðveldust"',
  },
];

describe('stilla-efnajofnur wording', () => {
  const files = sourceFiles(gameRoot);

  it('scans the source it means to', () => {
    const names = files.map((f) => relative(gameRoot, f));
    expect(names).toEqual(
      expect.arrayContaining([
        'index.html',
        'package.json',
        'src/App.tsx',
        'src/components/levelConfigs.tsx',
        'src/components/Level.tsx',
        'src/data/reactions.ts',
      ])
    );
  });

  it.each(BANNED.map((b) => [b.pattern.source, b] as const))(
    'bans %s',
    (_source, { pattern, why }) => {
      const hits = files.flatMap((file) =>
        readFileSync(file, 'utf8')
          .split('\n')
          .map((line, i) => ({ line, at: `${relative(gameRoot, file)}:${i + 1}` }))
          .filter(({ line }) => pattern.test(line))
          .map(({ at, line }) => `${at}  ${line.trim()}`)
      );
      expect(hits, why).toEqual([]);
    }
  );
});

describe("the menu's part 3 description matches part 3", () => {
  // It said double displacement. No part 3 equation is one; two are single
  // displacements, an element taking another's place in a compound.
  const hard = REACTIONS.filter((r) => r.difficulty === 'hard');
  const isElement = (m: { elements: Record<string, number> }) =>
    Object.keys(m.elements).length === 1;

  const singleDisplacements = hard.filter(
    (r) =>
      r.reactants.length === 2 &&
      r.products.length === 2 &&
      r.reactants.filter(isElement).length === 1 &&
      r.products.filter(isElement).length === 1 &&
      Object.keys(r.reactants.find(isElement)!.elements)[0] !==
        Object.keys(r.products.find(isElement)!.elements)[0]
  );

  it('has single displacements to describe', () => {
    expect(singleDisplacements.map((r) => r.id).sort()).toEqual([17, 18]);
  });

  it('does not name a kind of reaction this course does not teach', () => {
    // `Einföld skiptihvörf` stood here, right about ids 17 and 18 and unknown to the student:
    // Tegundir efnahvarfa teaches samruni, niðurbrot and bruni (2026-12-26).
    expect(LEVEL3_CONFIG.menuDescription).not.toMatch(/skiptihv/i);
  });

  // A double displacement swaps partners between two compounds, AB + CD → AD + CB,
  // so all four species are compounds. No part 3 equation has that shape, and
  // the card may not say it does.
  const doubleDisplacements = hard.filter(
    (r) =>
      r.reactants.length === 2 &&
      r.products.length === 2 &&
      [...r.reactants, ...r.products].every((m) => !isElement(m))
  );

  it('does not claim a double displacement', () => {
    expect(doubleDisplacements).toEqual([]);
    expect(LEVEL3_CONFIG.menuDescription).not.toMatch(/tvöf|tvíb/i);
  });
});

describe('Parts 2 and 3 state the lowest-whole-number rule before grading it', () => {
  // Both levels mark a balanced but unreduced answer wrong (B12), and only part 1's
  // banner said so. Levels are not gated, so a student could start at part 2 and
  // meet the rule first as a mark against them. The menu cards now carry part 1's
  // sentence (decisions item 49, option b), which costs the level screens nothing.
  const RULE = 'Notaðu lægstu heilu tölurnar sem ganga upp.';

  it('is the sentence part 1 already shows', () => {
    expect(LEVEL1_CONFIG.instructions).toContain(RULE);
  });

  it.each([
    ['2. Fleiri frumefni í jöfnu', LEVEL2_CONFIG],
    ['3. Brunajöfnur og lengri jöfnur', LEVEL3_CONFIG],
  ] as const)("%s's menu card", (_name, config) => {
    expect(config.menuDescription).toContain(RULE);
  });
});

describe('the hints', () => {
  it('name only substances and elements of their own equation', () => {
    // The hint for Al + HCl counted the chlorine in Cl₂, which is not in that equation.
    for (const { id, hint = '', reactants, products } of REACTIONS) {
      const molecules = [...reactants, ...products];
      const known = new Set(molecules.flatMap((m) => [m.formula, ...Object.keys(m.elements)]));
      const named = hint.split(/[\s:,.]+/).filter((word) => /^(?:[A-Z][a-z]?[₀-₉]*)+$/.test(word));
      for (const formula of named) expect(known, `reaction ${id}: "${hint}"`).toContain(formula);
    }
  });
});
