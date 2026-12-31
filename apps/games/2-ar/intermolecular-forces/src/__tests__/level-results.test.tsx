// @vitest-environment jsdom
import { fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { molecules } from '../components/Level1';
import { challenges } from '../components/Level3';
import { clockPastNextGuard } from './next-guard-clock';
import {
  FASAR,
  LAUSNIR,
  VETNISTENGI,
  button,
  kannaRight,
  passNaermyndPrediction,
  playFasar,
  playKanna,
  playLausnir,
  playLevel1,
  playLevel2,
  playLevel3,
  playLeysni,
  playVetnistengi,
  runLevel1,
  runLevel3,
  runPractice,
  runVetnistengi,
  sectionIn,
  type Pick,
} from './playthrough';

/**
 * No running score inside a section (mobile-pass decision 1 (b), ruled platform-wide), and one
 * result for every section (docs/game-ux-standard.md): `N af M rétt` on the shared result
 * screen, and the same words on the section's menu card, which keeps the best run. Every level
 * used to show `N stig` beside its question counter, and the menu and a closing screen showed
 * points and a `Heildarstig` total.
 *
 * There is no "all done" screen: a section ends on its result and the result returns to the
 * menu. The old one opened as the third level finished and told the student every level was
 * done, in place of that level's own result.
 *
 * The two practices beside the levels are counted like a level and show their best run on
 * their cards; they used to show nothing. Leysni is six predictions, never counted: its card
 * says `Lokið`.
 *
 * Queries are scoped to each rendered container (the repo runs vitest with `retry: 2` and no
 * RTL auto-cleanup).
 */

const RUNNING_SCORE = [/\bStig:\s*\d/, /\d+\s*stig\b/i, /Heildar ?stig/];
const KEY = 'imf-progress';
let unmount: (() => void) | null = null;

clockPastNextGuard();

beforeEach(() => {
  localStorage.clear();
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  unmount?.();
  unmount = null;
  localStorage.clear();
});

function expectNoScore(text: string) {
  for (const pattern of RUNNING_SCORE) expect(text).not.toMatch(pattern);
}

const PICKS: Pick[] = ['correct', 'wrong', 'second', 'twice'];
const mixed = (index: number) => PICKS[index % PICKS.length];

describe.each([
  ['1. Greina kraftana', playLevel1],
  ['2. Raða eftir eiginleikum', playLevel2],
  ['3. Skýra eiginleika efna', playLevel3],
  ['Fasabreytingar og fasarit', playFasar],
  ['Samþynningareiginleikar', playLausnir],
  ['Hvar verkar vetnistengið?', playVetnistengi],
] as const)('%s', (_, play) => {
  it('ends on the shared result screen with its count, reported once, and shows no score', () => {
    const run = play(mixed);
    expect(run.reports).toBe(1);
    expect(run.correct).toBeGreaterThan(0);
    expect(run.correct).toBeLessThan(run.total);
    expect(run.result).toContain(`${run.correct} af ${run.total} rétt`);
    expect(run.result).toContain('Til baka í valmynd');
    for (const text of [...run.prompts, ...run.verdicts.flat(), run.result]) expectNoScore(text);
  }, 20_000);
});

function startApp() {
  const rendered = render(<App />);
  unmount = rendered.unmount;
  return rendered.container;
}

const card = (container: HTMLElement, id: number | string) =>
  container.querySelector(`[data-level-card="${id}"]`) as HTMLElement;

const result = (container: HTMLElement) =>
  container.querySelector('[data-result]')?.textContent ?? null;

/** Part 3 through the menu, every answer picked the same way; back on the menu at the end. */
function playLevel3InApp(container: HTMLElement, pick: Pick) {
  fireEvent.click(card(container, 3));
  runLevel3(sectionIn(container), () => pick);
  const shown = result(container);
  fireEvent.click(button(container, 'Til baka í valmynd'));
  return shown;
}

describe('the menu', () => {
  it('shows "N af M rétt" per level and no total', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        level1Completed: true,
        level1Correct: 7,
        level1Total: 10,
        level2Completed: true,
        level2Correct: 9,
        level2Total: 10,
        level3Completed: false,
      })
    );
    const container = startApp();
    expect(card(container, 1).textContent).toContain('✓ 7 af 10 rétt');
    expect(card(container, 2).textContent).toContain('✓ 9 af 10 rétt');
    expect(card(container, 3).textContent).not.toContain('✓');
    expect(container.textContent).toContain('2 af 3 hlutum lokið');
    expectNoScore(container.textContent ?? '');
  });

  it('shows a level finished under the old points format as "Lokið", never as a count', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        level1Completed: true,
        level1Score: 90,
        level2Completed: false,
        level2Score: 0,
        level3Completed: false,
        level3Score: 0,
        totalGamesPlayed: 1,
      })
    );
    const container = startApp();
    expect(card(container, 1).textContent).toContain('✓ Lokið');
    expect(container.textContent).not.toMatch(/90/);
    expectNoScore(container.textContent ?? '');
  });

  it('gets the result of a level played, by way of its result screen', () => {
    const container = startApp();
    const n = challenges.length;
    expect(playLevel3InApp(container, 'correct')).toBe(`${n} af ${n} rétt`);
    expect(card(container, 3).textContent).toContain(`✓ ${n} af ${n} rétt`);
    // Two levels were never played: nothing says the game is finished.
    expect(container.textContent).toContain('1 af 3 hlutum lokið');
    expect(container.textContent).not.toContain('lokið öllum stigum');
    expect(JSON.parse(localStorage.getItem(KEY)!)).toMatchObject({
      level3Completed: true,
      level3Correct: n,
      level3Total: n,
    });
  });

  it('keeps the best run of a level, not the last', () => {
    const container = startApp();
    const n = challenges.length;
    playLevel3InApp(container, 'correct');
    expect(playLevel3InApp(container, 'wrong')).toBe(`0 af ${n} rétt`);
    expect(card(container, 3).textContent).toContain(`✓ ${n} af ${n} rétt`);
  });

  it('has no "all done" screen when the last level completes the set', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        level2Completed: true,
        level2Correct: 8,
        level2Total: 10,
        level3Completed: true,
        level3Score: 120,
      })
    );
    const container = startApp();
    fireEvent.click(card(container, 1));
    fireEvent.click(button(container, 'Byrja'));
    runLevel1(sectionIn(container), () => 'correct');
    const n = molecules.length;
    // The level's own result, not a screen about the whole game.
    expect(result(container)).toBe(`${n} af ${n} rétt`);
    expect(container.textContent).not.toMatch(/Til hamingju|lokið öllum stigum/);

    fireEvent.click(button(container, 'Til baka í valmynd'));
    expect(container.textContent).not.toMatch(/Til hamingju|lokið öllum stigum/);
    expect(card(container, 1).textContent).toContain(`✓ ${n} af ${n} rétt`);
    expect(card(container, 2).textContent).toContain('✓ 8 af 10 rétt');
    expect(card(container, 3).textContent).toContain('✓ Lokið');
    expect(container.textContent).toContain('3 af 3 hlutum lokið');
  }, 20_000);
});

describe('the cards beside the levels', () => {
  it.each([
    ['fasar', FASAR],
    ['lausnir', LAUSNIR],
  ] as const)(
    'the %s practice shows its best count on its card',
    (id, items) => {
      const container = startApp();
      expect(card(container, id).textContent).toContain('Æfing');
      expect(card(container, id).textContent).not.toContain('✓');

      const play = (pick: Pick) => {
        fireEvent.click(card(container, id));
        fireEvent.click(button(container, 'Byrja'));
        runPractice(sectionIn(container), items, () => pick);
        const shown = result(container);
        fireEvent.click(button(container, 'Til baka í valmynd'));
        return shown;
      };

      const n = items.length;
      expect(play('correct')).toBe(`${n} af ${n} rétt`);
      expect(card(container, id).textContent).toContain(`✓ ${n} af ${n} rétt`);
      expect(play('wrong')).toBe(`0 af ${n} rétt`);
      expect(card(container, id).textContent).toContain(`✓ ${n} af ${n} rétt`);
      // A practice is not one of the three levels.
      expect(container.textContent).not.toMatch(/[123] af 3 hlutum lokið/);
    },
    20_000
  );

  it('Leysni says "Lokið" once its six predictions are made, whatever was predicted', () => {
    const container = startApp();
    expect(card(container, 'leysni').textContent).not.toContain('✓');
    fireEvent.click(card(container, 'leysni'));
    // Every prediction "it dissolves": two of the six do not.
    playLeysni(container, () => true);
    expect(result(container)).toBe('Lokið');
    fireEvent.click(button(container, 'Til baka í valmynd'));
    expect(card(container, 'leysni').textContent).toContain('✓ Lokið');
    expect(JSON.parse(localStorage.getItem(KEY)!)).toMatchObject({ leysniDone: true });
  });

  it('Nærmynd carries no result, before or after its prediction is made', () => {
    const container = startApp();
    expect(card(container, 'naermynd').textContent).not.toContain('✓');
    fireEvent.click(card(container, 'naermynd'));
    passNaermyndPrediction(container, 'loft');
    fireEvent.click(button(container, '← Til baka'));
    expect(card(container, 'naermynd').textContent).not.toContain('✓');
    expect(localStorage.getItem(KEY) ?? '').not.toMatch(/naermynd/i);
  });

  it('Kanna says "Lokið" once its five predictions are made, whatever was predicted', () => {
    const container = startApp();
    expect(card(container, 'kanna').textContent).not.toContain('✓');
    fireEvent.click(card(container, 'kanna'));
    // Every prediction the first option: three of the five do not hold.
    playKanna(container, () => 0);
    expect(result(container)).toBe('Lokið');
    fireEvent.click(button(container, 'Til baka í valmynd'));
    expect(card(container, 'kanna').textContent).toContain('✓ Lokið');
    expect(JSON.parse(localStorage.getItem(KEY)!)).toMatchObject({ kannaDone: true });
    // A step to explore is not one of the three levels.
    expect(container.textContent).not.toMatch(/[123] af 3 hlutum lokið/);
  });

  it('Kanna is not done while a prediction is left', () => {
    const container = startApp();
    fireEvent.click(card(container, 'kanna'));
    fireEvent.click(button(container, '← Til baka'));
    expect(card(container, 'kanna').textContent).not.toContain('✓');
    expect(kannaRight(0)).toBe(0);
  });

  it('Hvar verkar vetnistengið? shows its best count on its card', () => {
    const container = startApp();
    expect(card(container, 'vetnistengi').textContent).toContain('Æfing');
    expect(card(container, 'vetnistengi').textContent).not.toContain('✓');
    const play = (pick: Pick) => {
      fireEvent.click(card(container, 'vetnistengi'));
      fireEvent.click(button(container, 'Byrja'));
      runVetnistengi(sectionIn(container), () => pick);
      const shown = result(container);
      fireEvent.click(button(container, 'Til baka í valmynd'));
      return shown;
    };
    const n = VETNISTENGI.length;
    expect(play('correct')).toBe(`${n} af ${n} rétt`);
    expect(card(container, 'vetnistengi').textContent).toContain(`✓ ${n} af ${n} rétt`);
    expect(play('wrong')).toBe(`0 af ${n} rétt`);
    expect(card(container, 'vetnistengi').textContent).toContain(`✓ ${n} af ${n} rétt`);
    expect(JSON.parse(localStorage.getItem(KEY)!)).toMatchObject({
      vetnistengiCorrect: n,
      vetnistengiTotal: n,
    });
    expect(container.textContent).not.toMatch(/[123] af 3 hlutum lokið/);
  }, 20_000);

  it('lists the cards as the topic builds: forces, order, reasons, then vapour, phases and solutions', () => {
    const container = startApp();
    expect(
      [...container.querySelectorAll('[data-level-card]')].map((el) =>
        el.getAttribute('data-level-card')
      )
    ).toEqual([
      'kanna',
      '1',
      'vetnistengi',
      '2',
      '3',
      'naermynd',
      'fasar',
      'leysni',
      'blad',
      'lausnir',
    ]);
  });
});
