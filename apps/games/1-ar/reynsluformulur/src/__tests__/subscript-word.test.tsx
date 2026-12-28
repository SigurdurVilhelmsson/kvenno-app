import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { cleanup, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { AEFA_ITEMS } from '../components/aefaItems';
import { AefaScreen } from '../components/AefaScreen';
import { BeitaScreen } from '../components/BeitaScreen';
import { SkiljaScreen } from '../components/SkiljaScreen';
import { clockPastNextGuard } from './next-guard-clock';
import { fillColumn, press } from './play';

/**
 * The subscript is a `lágstafur` (decisions item 13, option a), the word the textbook's
 * empirical-formula module uses (ch03/m68702). The game called its fourth column
 * `Vísitala` in part 1, part 2, the menu and the aria-labels; `vísitala` is feminine and
 * `lágstafur` masculine, so the hint and the verdict's compound were rewritten, not swapped.
 *
 * And the menu's "Lykilskref" box used `n` for the moles and, two lines down, for the
 * molecular multiplier (decisions item 47, option a). The box went when the menu took the
 * platform's one shape; its `n` line is on the page part 3 opens with, where `n` still means
 * one thing.
 *
 * Queries are scoped to the rendered container (vitest `retry: 2`, no RTL auto-cleanup).
 */

clockPastNextGuard();
beforeEach(() => {
  localStorage.clear();
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});
afterEach(cleanup);

const SRC = join(__dirname, '..');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === '__tests__' ? [] : sourceFiles(full);
    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

describe('the subscript is a lágstafur', () => {
  it.each(sourceFiles(SRC).map((f) => [f.slice(SRC.length + 1), f]))(
    '%s does not call it vísitala',
    (_name, file) => {
      expect(readFileSync(file, 'utf8')).not.toMatch(/vísit[aö]l/i);
    }
  );

  it('part 1 heads the fourth column Lágstafur', () => {
    const { container } = render(<SkiljaScreen onComplete={() => {}} onBack={() => {}} />);
    const ui = within(container);
    for (let i = 0; i < 3; i++) press(container, 'Áfram');
    expect(ui.getByRole('columnheader', { name: 'Lágstafur' })).toBeTruthy();
    expect(container.textContent).toContain('Það eru lágstafirnir, litlu tölurnar');
  });

  it('part 2 labels the fields Lágstafur and names the step by it', () => {
    const { container } = render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    const ui = within(container);
    const item = AEFA_ITEMS.find((x) => x.part === 'empirical')!;
    press(container, 'Beint í reynsluformúluna');
    for (const index of [0, 1]) {
      fillColumn(container, item, index);
      press(container, 'Athuga');
    }

    expect(container.textContent).toContain('dálkur 3 af 3: Lágstafur');
    for (const element of item.rows) {
      expect(ui.getByLabelText(`Lágstafur fyrir ${element}`)).toBeTruthy();
    }
    fillColumn(container, item, 2, '0');
    press(container, 'Athuga');
    expect(container.textContent).toMatch(/Lágstafirnir eru hlutföllin sjálf/);
    expect(container.textContent).not.toMatch(/vísit[aö]l/i);
  });

  it('the menu does not use the word before the game explains it', () => {
    const { container } = render(<App />);
    expect(container.textContent).not.toMatch(/vísit[aö]l/i);
    expect(container.textContent).not.toContain('lágstaf');
  });

  it("n means one thing on part 3's teaching page", () => {
    const { container } = render(<BeitaScreen onComplete={() => {}} onBack={() => {}} />);
    expect(container.textContent).toContain('n = mólmassi efnisins / mólmassi reynsluformúlunnar');
    // The rule and its worked example.
    expect(container.textContent!.match(/\bn = (mólmassi|2\b)/g)).toHaveLength(2);
    expect(container.textContent!.match(/\bn =/g)).toHaveLength(2);
    expect(container.textContent).toContain('mól, hlutfall, lágstafur');
  });
});
