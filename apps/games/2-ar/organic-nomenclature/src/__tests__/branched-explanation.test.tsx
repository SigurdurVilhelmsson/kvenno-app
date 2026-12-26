// @vitest-environment jsdom
import { cleanup, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { advance, begin, check, clockPastGuards, press, typeName, verdictText } from './play';
import { Level2, molecules } from '../components/Level2';

/**
 * Stig 2's explanation built a name from the chain length and the bond type only, so for the
 * three branched molecules it explained a different, unbranched one: 2-metýlprópan read
 * `prop (3 kolefni) + an` (decisions item 92). It now adds each branch and its position, and
 * says the prefix counts the longest chain rather than every carbon. The group is a
 * `metýlhópur`, the book's word (Siggi, 2026-10-01). Queries are scoped to the
 * rendered container (vitest `retry: 2`, no RTL auto-cleanup).
 */

clockPastGuards();
afterEach(cleanup);

const BRANCHED: [name: string, branch: string, chain: number, total: number][] = [
  ['2-metýlprópan', '+ metýlhópur á kolefni 2', 3, 4],
  ['2-metýlbútan', '+ metýlhópur á kolefni 2', 4, 5],
  ['3-metýlpentan', '+ metýlhópur á kolefni 3', 5, 6],
];

describe('Stig 2 explains a branched name with its branch', () => {
  it('names the branch, its carbon, and which chain the prefix counts', () => {
    const { container } = render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    begin(ui);
    // Every name is typed: the branched ones can only be.
    press(ui, 'Skrifa nafnið í staðinn');
    const seen: string[] = [];
    for (const molecule of molecules) {
      typeName(container, molecule.correctName);
      check(ui);
      const text = verdictText(container);
      expect(text, molecule.correctName).toMatch(/^✓\s*Rétt!/);
      const branched = BRANCHED.find(([name]) => name === molecule.correctName);
      if (branched) {
        const [name, branch, chain, total] = branched;
        expect(text, name).toContain(branch);
        expect(text, name).toContain(
          `Forskeytið telur kolefnin í lengstu keðjunni, ${chain}, ekki öll ${total} kolefnin í sameindinni.`
        );
        seen.push(name);
      } else {
        expect(text, molecule.correctName).not.toMatch(/hópur|lengstu/);
      }
      advance(ui);
    }
    expect(seen).toEqual(BRANCHED.map(([name]) => name));
  });
});
