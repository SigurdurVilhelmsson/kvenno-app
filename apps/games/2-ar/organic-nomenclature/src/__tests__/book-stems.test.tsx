// @vitest-environment jsdom
import { cleanup, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CHAIN_STEMS } from '@shared/engine/organicStems';

import { Level1 } from '../components/Level1';
import { Level2 } from '../components/Level2';
import { StructureFromNameChallenge } from '../components/StructureFromNameChallenge';
import { begin, clockPastGuards } from './play';

/**
 * Part 1 taught the English roots (`meth-`, `eth-`, `prop-`, `but-`, `oct-`, `non-`, `dec-`)
 * and then spelled every name with the textbook's Icelandic stems, so `eth + an = etan` did not
 * add up; part 2's chips, hints and explanation and the menu's prefix table did the same.
 * Decision 89, option (a), 2026-10-23: the book's stems everywhere (efnafræði 2e, ch. 20,
 * m68846: etan, própan, bútan, … dekan, and `et-` for two carbons), which are the stems
 * `utils/naming.ts` already built the names from. The game's icelandic-text test bans the
 * English roots in source. Queries are scoped to the rendered container (vitest `retry: 2`).
 *
 * Since the move to the shared design (2026-12-23) part 1 teaches the ten prefixes in one
 * table, and the menu's own table of five is gone; Byggja sameindir keeps its `Minnisblað`.
 */

clockPastGuards();
afterEach(cleanup);

const BOOK = ['met-', 'et-', 'próp-', 'bút-', 'pent-', 'hex-', 'hept-', 'okt-', 'nón-', 'dek-'];

describe('the prefixes are the textbook stems', () => {
  it('part 1 teaches them, and each row’s prefix plus -an is its example', () => {
    const { container } = render(<Level1 onComplete={vi.fn()} onBack={vi.fn()} />);
    const rows = [...container.querySelectorAll('table tbody tr')].map((row) =>
      [...row.children].map((cell) => cell.textContent!.trim())
    );
    expect(rows).toHaveLength(BOOK.length);
    for (const [index, [carbons, prefix, example]] of rows.entries()) {
      expect(carbons).toBe(String(index + 1));
      expect(`${prefix.replace(/-$/, '')}an`, `row ${index + 1}`).toBe(example);
    }
    const shown = rows.map((row) => row[1]);
    expect(shown).toEqual(BOOK);
    expect(shown).toEqual(BOOK.map((_, i) => `${CHAIN_STEMS[i + 1]}-`));
  });

  it('part 2’s name builder offers them as its chips', () => {
    const { container } = render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    begin(within(container));
    const pool = container.querySelector('[data-drop-pool]') as HTMLElement;
    const chips = within(pool)
      .getAllByRole('button')
      .map((b) => b.textContent!.trim())
      .filter((label) => /^[^\d-].*-$/.test(label));
    expect(chips).toEqual(BOOK.slice(0, 6));
  });

  it('Byggja sameindir’s Minnisblað shows them', () => {
    const { container } = render(
      <StructureFromNameChallenge onComplete={vi.fn()} onBack={vi.fn()} />
    );
    begin(within(container));
    const heading = [...container.querySelectorAll('div')].find(
      (d) => d.textContent === 'Forskeyti (fjöldi kolefna)'
    )!;
    const table = heading.nextElementSibling as HTMLElement;
    expect([...table.children].map((c) => c.textContent!.replace(/\s+/g, ' ').trim())).toEqual(
      BOOK.slice(0, 8).map((p, i) => `${p} = ${i + 1}`)
    );
  });
});
