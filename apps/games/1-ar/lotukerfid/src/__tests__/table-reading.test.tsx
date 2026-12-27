import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

import { render, screen, within } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

import { Level3 } from '../components/Level3';
import { CATEGORY_ABBR, PeriodicTable } from '../components/PeriodicTable';
import { CATEGORY_LABELS, getClassification } from '../data/elements';

/**
 * The text that teaches a student to read a table cell describes the cell the
 * game draws.
 *
 * Until 2026-09-23 Stig 3's intro said the atomic number is at the bottom of a
 * cell and the mass at the top. Every cell this game draws — and every
 * periodic table in the textbook — has them the other way round, and the
 * game's own misconception text (`utils/misconceptions.ts`) already said so.
 */

describe('reading a cell', () => {
  it('the table puts the sætistala above the symbol and the mass below it', () => {
    render(<PeriodicTable interactive={false} />);
    const text = screen.getByRole('button', { name: /\(C\), sætistala 6,/ }).textContent ?? '';
    // The cell is a flex column, so source order is top-to-bottom order.
    expect(text.indexOf('6')).toBeLessThan(text.indexOf('C'));
    expect(text.indexOf('C')).toBeLessThan(text.indexOf('12,0'));
  });

  it('numbers the lotur beside the rows as it numbers the flokkar above them', () => {
    const { container } = render(<PeriodicTable interactive={false} />);
    const numbers = [...container.querySelectorAll('[data-period]')].map((e) => e.textContent);
    // Lota 7 is not in the table, so it has no number either.
    expect(numbers).toEqual(['1', '2', '3', '4', '5', '6']);
  });

  it('is a labelled group of buttons, not a grid without rows', () => {
    // role="grid" promised rows and cells the markup never had (decisions D1, 2026-10-02).
    const { container } = render(<PeriodicTable interactive={false} />);
    expect(within(container).queryByRole('grid')).toBeNull();
    expect(within(container).getByRole('group', { name: 'Lotukerfið' })).toBeTruthy();
  });

  it('Stig 3 teaches the same layout', () => {
    render(<Level3 onBack={() => {}} onComplete={() => {}} />);
    const heading = screen.getByRole('heading', { name: /Hvar finn ég upplýsingarnar/ });
    const text = heading.nextElementSibling?.textContent ?? '';
    expect(text).toMatch(/sætistalan er efst/);
    expect(text).toMatch(/meðalatómmassinn er neðst/);
  });
});

/**
 * The legend agrees with what Stig 2 grades.
 *
 * Stig 2 counts halogens and noble gases as málmleysingjar (`getClassification`), while the
 * legend set them beside a swatch called plain `Málmleysingjar`, as if they were not. Ruled
 * 2026-10-02 (decisions item 35): that swatch is `Aðrir málmleysingjar`. Item 21 named the
 * post-transition metals `tregir málmar` and the f-block `lantaníð` and `aktiníð`.
 */
describe('the legend', () => {
  it('calls the plain nonmetals the other ones, since Stig 2 counts halogens and noble gases too', () => {
    expect(getClassification('halogen')).toBe('málmleysingi');
    expect(getClassification('noble-gas')).toBe('málmleysingi');
    const { container } = render(<PeriodicTable interactive={false} />);
    const text = container.textContent ?? '';
    expect(text).toContain('Ml Aðrir málmleysingjar');
    expect(text).toContain('Tr Tregir málmar');
    expect(text).not.toMatch(/P-málm/);
  });

  it('gives no kind a code that is the symbol of an element', () => {
    // `Al`, `Tm`, `La` and `Ac` were, and `Al` stood in the corner of Na's cell. Every
    // element's symbol, so that a code cannot be read as one that the table leaves out either.
    const symbols =
      'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(
        ' '
      );
    expect(symbols).toHaveLength(118);
    const codes = Object.values(CATEGORY_ABBR);
    expect(new Set(codes).size).toBe(codes.length);
    expect(codes.filter((code) => symbols.includes(code))).toEqual([]);
  });

  it('labels each category with the ruled word', () => {
    expect(CATEGORY_LABELS['post-transition-metal']).toBe('Tregur málmur');
    expect(CATEGORY_LABELS.lanthanide).toBe('Lantaníð');
    expect(CATEGORY_LABELS.actinide).toBe('Aktiníð');
  });
});

/**
 * A border is given a colour.
 *
 * Tailwind v4 draws a bare `border` in `currentColor`, so the four boxes of
 * Stig 3's particle breakdown came out with near-black outlines among the
 * game's warm greys. Static class lists only; one built from a colour variable
 * is left to whoever wrote the variable.
 */
describe('borders', () => {
  const root = join(__dirname, '..');
  const files = (function walk(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const full = join(dir, e.name);
      if (e.isDirectory()) return e.name === '__tests__' ? [] : walk(full);
      return e.name.endsWith('.tsx') ? [full] : [];
    });
  })(root);

  const WIDTH = /^border(-[xytrbl])?(-\d+)?$/;
  const NOT_A_COLOUR = /^border-(\d+|[xytrbl](-\d+)?|solid|dashed|dotted|double|none)$/;

  it('scans the components', () => {
    expect(files.length).toBeGreaterThanOrEqual(5);
  });

  it('every static class list with a border width also names a border colour', () => {
    const offences: string[] = [];
    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      for (const m of source.matchAll(/className=(?:"([^"]*)"|\{`([^`]*)`\})/g)) {
        const list = m[1] ?? m[2];
        if (list.includes('${')) continue;
        const bases = list.split(/\s+/).map((t) => t.split(':').pop()!);
        const hasWidth = bases.some((b) => WIDTH.test(b));
        const hasColour = bases.some((b) => b.startsWith('border-') && !NOT_A_COLOUR.test(b));
        if (hasWidth && !hasColour) {
          const line = source.slice(0, m.index).split('\n').length;
          offences.push(`${relative(root, file)}:${line} — ${list}`);
        }
      }
    }
    expect(offences).toEqual([]);
  });
});
