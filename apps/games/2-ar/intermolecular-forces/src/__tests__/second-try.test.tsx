// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';

import { molecules } from '../components/Level1';
import { problems } from '../components/Level2';
import { challenges } from '../components/Level3';
import { clockPastNextGuard } from './next-guard-clock';
import {
  FASAR,
  LAUSNIR,
  playFasar,
  playLausnir,
  playLevel1,
  playLevel2,
  playLevel3,
  type Picks,
  type Playthrough,
} from './playthrough';

/**
 * Every practice in the game runs the same loop (docs/game-ux-standard.md): a wrong first try
 * gets `Reyna aftur` beside `Næsta` and keeps the answer back, a right second try counts, and
 * a second wrong try prints the answer. An item with two options has one try.
 */

clockPastNextGuard();

/** Items with one try only: an ordering of two compounds. */
const ONE_TRY_2 = problems.filter((p) => p.compounds.length <= 2).length;

const SECTIONS: {
  name: string;
  play: (picks: Picks) => Playthrough;
  total: number;
  oneTry: number;
  /** What must not be on screen after a first wrong try at item `index`. */
  keptBack: (index: number) => string[];
}[] = [
  {
    name: '1. Greina kraftana',
    play: playLevel1,
    total: molecules.length,
    oneTry: 0,
    keptBack: (i) => [molecules[i].explanation, 'Skautuð sameind', 'Óskautuð sameind'],
  },
  {
    name: '2. Raða eftir eiginleikum',
    play: playLevel2,
    total: problems.length,
    oneTry: ONE_TRY_2,
    keptBack: (i) => [problems[i].explanation, 'Mæld suðumörk'],
  },
  {
    name: '3. Skýra eiginleika efna',
    play: playLevel3,
    total: challenges.length,
    oneTry: 0,
    keptBack: (i) => [
      challenges[i].options.find((o) => o.correct)!.explanation,
      challenges[i].conceptNote,
      'Dýpri skilningur',
    ],
  },
  {
    name: 'Fasabreytingar og fasarit',
    play: playFasar,
    total: FASAR.length,
    oneTry: 0,
    keptBack: () => ['Heimild:'],
  },
  {
    name: 'Samþynningareiginleikar',
    play: playLausnir,
    total: LAUSNIR.length,
    oneTry: 0,
    keptBack: () => ['Heimild:'],
  },
];

describe.each(SECTIONS)('$name', ({ play, total, oneTry, keptBack }) => {
  it('counts a right second try, and keeps the answer back after the first wrong one', () => {
    const run = play('second');
    expect(run.reports).toBe(1);
    expect(run.total).toBe(total);
    expect(run.correct).toBe(total - oneTry);
    expect(run.result).toContain(`${total - oneTry} af ${total} rétt`);

    run.verdicts.forEach((seen, index) => {
      const [first, second] = seen;
      expect(first, `item ${index + 1}`).toContain('Rangt');
      if (seen.length === 1) return; // one try only: its first verdict is its last
      expect(first, `item ${index + 1}`).toContain('Reyna aftur');
      expect(first, `item ${index + 1}`).not.toContain('Rétt svar:');
      for (const text of keptBack(index)) {
        expect(first, `item ${index + 1}: "${text.slice(0, 40)}"`).not.toContain(text);
      }
      expect(second, `item ${index + 1}`).toContain('Rétt!');
      expect(second, `item ${index + 1}`).not.toContain('Reyna aftur');
    });
  });

  it('prints the answer after a second wrong try, with no third', () => {
    const run = play('twice');
    expect(run.correct).toBe(0);
    expect(run.result).toContain(`0 af ${total} rétt`);
    run.verdicts.forEach((seen, index) => {
      const last = seen[seen.length - 1];
      expect(last, `item ${index + 1}`).toContain('Rangt');
      expect(last, `item ${index + 1}`).toContain('Rétt svar:');
      expect(last, `item ${index + 1}`).not.toContain('Reyna aftur');
    });
  });

  it('lets a wrong first try be left with Næsta, uncounted', () => {
    const run = play('wrong');
    expect(run.correct).toBe(0);
    expect(run.verdicts.every((seen) => seen.length === 1)).toBe(true);
  });

  it('counts every right first try, and mixes', () => {
    expect(play('correct').correct).toBe(total);
    // Right, wrong, second try, twice wrong, and round again.
    const picks = ['correct', 'wrong', 'second', 'twice'] as const;
    const mixed = play((index) => picks[index % 4]);
    const expected = Array.from({ length: total }, (_, i) => picks[i % 4]).filter(
      (pick, i) => pick === 'correct' || (pick === 'second' && !(oneTry > 0 && isOneTry(i)))
    ).length;
    expect(mixed.correct).toBe(expected);
  });
});

/** Part 2 is the only section with a one-try item. */
function isOneTry(index: number): boolean {
  return problems[index].compounds.length <= 2;
}
