// @vitest-environment jsdom
import { fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { configPuzzles } from '../data/electron-configs';
import { GILDI_ITEMS } from '../data/gildi';
import { periodicPuzzles } from '../data/periodic-configs';
import { puzzles } from '../data/quantum-numbers';
import { clockPastNextGuard } from './next-guard-clock';
import {
  playGildi,
  playLevel1,
  playLevel2,
  playLevel3,
  radios,
  type Pick,
  type Playthrough,
} from './playthrough';

/**
 * No running score inside a level, and `N af M rétt` at its end (mobile-pass
 * decision 1 (b), ruled platform-wide). Every level used to carry
 * `Spurning x / y • Stig: N` above the question, and the menu and a summary
 * screen showed points and a `Heildarstig` total.
 *
 * Each section is played through the real component with some answers wrong,
 * and must report exactly the right answers out of the questions posed.
 * `second-try.test.tsx` holds what a second try counts for.
 *
 * Queries are scoped to each render's container: vitest runs with `retry: 2`
 * and no RTL auto-cleanup, so a failed attempt leaves its DOM behind.
 */

clockPastNextGuard();

beforeEach(() => {
  localStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
});

afterEach(() => {
  delete (Element.prototype as Partial<Element>).scrollIntoView;
  vi.restoreAllMocks();
  localStorage.clear();
  document.body.innerHTML = '';
});

const RUNNING_SCORE = [/\bStig:\s*\d/, /\d+\s*stig\b/i, /Heildarstig/];

function expectNoScore(text: string) {
  for (const pattern of RUNNING_SCORE) expect(text).not.toMatch(pattern);
}

/** Wrong on every third question (0, 3, 6, …), right on the rest. */
const picks = (i: number): Pick => (i % 3 === 0 ? 'wrong' : 'correct');
const expectedRight = (n: number) =>
  Array.from({ length: n }, (_, i) => i).filter((i) => i % 3 !== 0).length;

const sections: { name: string; play: (p: (i: number) => Pick) => Playthrough; total: number }[] = [
  { name: '1. Skammtatölur', play: playLevel1, total: puzzles.length },
  { name: '2. Rafeindaskipan', play: playLevel2, total: configPuzzles.length },
  { name: '3. Lotukerfi og rafeindir', play: playLevel3, total: periodicPuzzles.length },
  { name: 'Gildisrafeindir og jónir', play: playGildi, total: GILDI_ITEMS.length },
];

describe.each(sections)('$name', ({ play, total }) => {
  it('shows no score while playing and reports the right answers out of the questions posed', () => {
    const run = play(picks);
    for (const screen of [...run.prompts, ...run.verdicts.flat(), run.result])
      expectNoScore(screen);
    expect(run).toMatchObject({ correct: expectedRight(total), total, reports: 1 });
    expect(run.result).toContain(`${expectedRight(total)} af ${total} rétt`);
  });
});

describe('the menu', () => {
  const KEY = 'rafeindabygging-progress';

  it('shows each level as "N af M rétt", with no points and no total', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        level1Completed: true,
        level1Correct: 6,
        level1Total: 8,
        level2Completed: true,
        level2Correct: 7,
        level2Total: 10,
        level3Completed: false,
      })
    );
    const { container } = render(<App />);
    expect(container.textContent).toContain('✓ 6 af 8 rétt');
    expect(container.textContent).toContain('✓ 7 af 10 rétt');
    expect(container.textContent).toContain('2 af 3 hlutum lokið');
    expectNoScore(container.textContent!);
  });

  it('shows a level finished under the old points format as "Lokið", never as a count', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        level1Completed: true,
        level1Score: 5,
        level2Completed: false,
        level2Score: 0,
        level3Completed: false,
        level3Score: 0,
        totalGamesPlayed: 1,
      })
    );
    const { container } = render(<App />);
    expect(container.textContent).toContain('✓ Lokið');
    expect(container.textContent).not.toMatch(/5 af/);
    expectNoScore(container.textContent!);
  });

  it('keeps the best count of a level, and of the practice beside the levels', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        level1Completed: false,
        level2Completed: false,
        level3Completed: true,
        level3Correct: 7,
        level3Total: 8,
        gildiCorrect: 9,
        gildiTotal: 10,
      })
    );
    const { container } = render(<App />);
    const ui = within(container);
    expect(container.textContent).toContain('✓ 9 af 10 rétt');

    // A worse run of part 3: every answer wrong, no second try used.
    fireEvent.click(ui.getByRole('button', { name: /3\. Lotukerfi og rafeindir/ }));
    fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
    for (const puzzle of periodicPuzzles) {
      fireEvent.click(radios(container).find((b) => b.textContent !== puzzle.fullShorthand)!);
      fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
      fireEvent.click(
        ui.queryByRole('button', { name: 'Næsta' }) ??
          ui.getByRole('button', { name: 'Sjá niðurstöður' })
      );
    }
    expect(container.textContent).toContain('0 af 8 rétt');
    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(container.textContent).toContain('✓ 7 af 8 rétt');
    expect(container.textContent).toContain('1 af 3 hlutum lokið');
  });
});
