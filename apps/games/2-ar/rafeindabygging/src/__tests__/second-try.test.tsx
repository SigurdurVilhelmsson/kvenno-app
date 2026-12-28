// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';

import { answerOf, explanation } from '../components/GildiScreen';
import { configPuzzles } from '../data/electron-configs';
import { GILDI_ITEMS } from '../data/gildi';
import { periodicPuzzles } from '../data/periodic-configs';
import { puzzles } from '../data/quantum-numbers';
import { sidesLabel, type Sides } from '../engine/gildi';
import { brokenRuleLines, combinationText, configSlip, quantumSlip } from '../utils/slips';
import { clockPastNextGuard } from './next-guard-clock';
import {
  WRONG_CONFIG,
  playGildi,
  playLevel1,
  playLevel2,
  playLevel3,
  wrongGildi,
  type Pick,
  type Playthrough,
} from './playthrough';

/**
 * The practice loop every game shares (docs/game-ux-standard.md, 2026-12-22), held in this
 * game's three levels and in Gildisrafeindir og jónir by playing them through the real buttons:
 *
 * - a wrong first try gets `Reyna aftur` beside `Næsta`, and its verdict says what is wrong
 *   without printing the answer;
 * - a right second try counts;
 * - a second wrong try prints the answer and offers no third;
 * - the section reports its count once, when its result screen opens.
 */

// The row after a check ignores a press within 400 ms of appearing; these tests press at once.
clockPastNextGuard();

const mixed = (i: number): Pick => (['correct', 'second', 'twice', 'wrong'] as const)[i % 4];
const counted = (n: number) =>
  Array.from({ length: n }, (_, i) => mixed(i)).filter((p) => p === 'correct' || p === 'second')
    .length;

const sections: {
  name: string;
  play: (picks: Pick | ((i: number) => Pick)) => Playthrough;
  total: number;
}[] = [
  { name: '1. Skammtatölur', play: playLevel1, total: puzzles.length },
  { name: '2. Rafeindaskipan', play: playLevel2, total: configPuzzles.length },
  { name: '3. Lotukerfi og rafeindir', play: playLevel3, total: periodicPuzzles.length },
  { name: 'Gildisrafeindir og jónir', play: playGildi, total: GILDI_ITEMS.length },
];

describe.each(sections)('$name: the second try', ({ play, total }) => {
  it('counts every item when each is right on the second try', () => {
    const run = play('second');
    expect(run).toMatchObject({ correct: total, total, reports: 1 });
    expect(run.result).toContain(`${total} af ${total} rétt`);
    for (const [first, second] of run.verdicts) {
      expect(first).toContain('Rangt');
      expect(first).toContain('Reyna aftur');
      expect(first).not.toContain('Rétt svar');
      expect(second).toContain('Rétt!');
      expect(second).not.toContain('Reyna aftur');
    }
  });

  it('counts none when each is wrong twice, prints the answer and offers no third try', () => {
    const run = play('twice');
    expect(run).toMatchObject({ correct: 0, total, reports: 1 });
    expect(run.result).toContain(`0 af ${total} rétt`);
    for (const [first, second] of run.verdicts) {
      expect(first).toContain('Reyna aftur');
      expect(second).toContain('Rangt');
      expect(second).toContain('Rétt svar');
      expect(second).not.toContain('Reyna aftur');
    }
  });

  it('counts first and second tries that are right, and nothing else', () => {
    const run = play(mixed);
    expect(run).toMatchObject({ correct: counted(total), total, reports: 1 });
  });

  it('ends on the shared result screen, with the way back and a way to run it again', () => {
    const run = play('correct');
    expect(run.result).toContain('Til baka í valmynd');
    expect(run.result).toContain('Æfa aftur');
    expect(run.result).not.toMatch(/Til hamingju|Ljúka/);
  });
});

/** What a verdict added to the screen: the screen after the check, less the prompt before it. */
const added = (verdict: string) => verdict.slice(verdict.indexOf('Rangt'));

describe('what a wrong try prints', () => {
  it('part 1: first the rules broken and how many are missing, then the combinations', () => {
    const run = playLevel1('twice');
    for (const [i, [first, second]] of run.verdicts.entries()) {
      const puzzle = puzzles[i];
      const valid = puzzle.options.filter((o) => o.isValid);
      const invalid = puzzle.options.filter((o) => !o.isValid);
      // Every invalid combination was ticked and no valid one. The first verdict counts the
      // ticks that break each rule and the valid ones missing, and points at no option: a
      // tick is either there or not, so naming a wrong one would be the answer.
      for (const line of brokenRuleLines(puzzle.n, invalid)) {
        expect(added(first)).toContain(line);
      }
      expect(added(first)).toMatch(/Það vantar líka (eina|tvær|þrjár) gild/);
      expect(added(first)).not.toMatch(/er ógilt/);
      for (const option of puzzle.options) {
        expect(added(first)).not.toContain(combinationText(option));
      }
      expect(added(first)).not.toContain(puzzle.explanation_is);
      // The second names the valid combinations, and each invalid tick with its own numbers.
      for (const option of valid) expect(added(second)).toContain(combinationText(option));
      for (const option of invalid) {
        expect(added(second)).toContain(quantumSlip(puzzle.n, option));
      }
      expect(added(second)).toContain(puzzle.explanation_is);
    }
  });

  it('part 2: first what is wrong with what was typed, then the configuration', () => {
    const run = playLevel2('twice');
    for (const [i, [first, second]] of run.verdicts.entries()) {
      const puzzle = configPuzzles[i];
      const slip = configSlip(WRONG_CONFIG, puzzle.correctConfig);
      expect(first).toContain(slip);
      expect(first).not.toContain(puzzle.correctConfig);
      expect(first).not.toContain('Svigrúmsmynd');
      expect(second).toContain(`Rétt svar: ${puzzle.correctConfig}`);
      expect(second).toContain(puzzle.explanation_is);
      // The orbital diagram draws the answer, so it comes with the answer.
      expect(second).toContain('Svigrúmsmynd');
    }
  });

  it('part 3: first the reason the chosen shorthand is wrong, then the answer', () => {
    const run = playLevel3('twice');
    for (const [i, [first, second]] of run.verdicts.entries()) {
      const puzzle = periodicPuzzles[i];
      // The options stay on screen, so only what the verdict added is read.
      expect(added(first)).not.toContain(puzzle.fullShorthand);
      expect(added(first)).not.toContain('Gildisrafeindir');
      expect(added(second)).toContain(`Rétt svar: ${puzzle.fullShorthand}`);
      expect(added(second)).toContain('Gildisrafeindirnar');
    }
  });

  it('Gildisrafeindir og jónir: first the slip of the option chosen, then the working', () => {
    const run = playGildi('twice');
    for (const [i, [first, second]] of run.verdicts.entries()) {
      const item = GILDI_ITEMS[i];
      const key = answerOf(item);
      const answer =
        item.kind === 'gildi'
          ? `${key} gildisrafeindir`
          : item.kind === 'lewis'
            ? sidesLabel(key as Sides)
            : String(key);
      expect(added(first)).toContain(wrongGildi(item).slip);
      expect(added(first)).not.toContain('Rétt svar');
      expect(added(second)).toContain(`Rétt svar: ${answer}.`);
      for (const line of explanation(item)) expect(added(second)).toContain(line);
    }
  });
});

describe('a right first try', () => {
  it('gets no second try and shows the explanation at once', () => {
    const run = playLevel2('correct');
    for (const [i, [only]] of run.verdicts.entries()) {
      expect(only).toContain('Rétt!');
      expect(only).not.toContain('Reyna aftur');
      expect(only).toContain(configPuzzles[i].explanation_is);
      expect(only).toContain('Svigrúmsmynd');
    }
  });
});
