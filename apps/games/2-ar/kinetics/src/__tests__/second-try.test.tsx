// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';

import { challenges as level1 } from '../data/level1-questions';
import { challenges as level2, rateConstantOf } from '../data/level2-questions';
import { challenges as level3 } from '../data/level3-questions';
import { formatSignificant } from '../utils/format';
import { clockPastNextGuard } from './next-guard-clock';
import { playLevel1, playLevel2, playLevel3, type Pick, type Playthrough } from './playthrough';

/**
 * The practice loop every game shares (docs/game-ux-standard.md, 2026-12-22), held in this
 * game's three levels by playing them through the real buttons:
 *
 * - a wrong first try gets `Reyna aftur` beside `Næsta`, and its verdict says what is wrong
 *   without printing the answer;
 * - a right second try counts;
 * - a second wrong try prints the answer and offers no third;
 * - the level reports its count once, when its result screen opens.
 *
 * `heildun-screen.test.tsx` holds the same for Heildað hraðalögmál og Arrhenius.
 */

// The row after a check ignores a press within 400 ms of appearing; these tests press at once.
clockPastNextGuard();

const mixed = (i: number): Pick => (['correct', 'second', 'twice', 'wrong'] as const)[i % 4];
const counted = (n: number) =>
  Array.from({ length: n }, (_, i) => mixed(i)).filter((p) => p === 'correct' || p === 'second')
    .length;

const levels: {
  name: string;
  play: (picks: Pick | ((i: number) => Pick)) => Playthrough;
  total: number;
}[] = [
  { name: '1. Áhrif á hvarfhraða', play: (p) => playLevel1(p), total: level1.length },
  { name: '2. Hraðalögmál', play: (p) => playLevel2(p), total: level2.length },
  { name: '3. Hvarfgangur', play: (p) => playLevel3(p), total: level3.length },
];

describe.each(levels)('$name: the second try', ({ play, total }) => {
  it('counts every item when each is right on the second try', () => {
    const run = play('second');
    expect(run).toMatchObject({ correct: total, total, reports: 1 });
    expect(run.result).toContain(`${total} af ${total} rétt`);
    for (const [first, second] of run.verdicts) {
      expect(first).toContain('Rangt');
      expect(first).toContain('Reyna aftur');
      expect(second).toContain('Rétt!');
      expect(second).not.toContain('Reyna aftur');
    }
  });

  it('counts none when each is wrong twice, and offers no third try', () => {
    const run = play('twice');
    expect(run).toMatchObject({ correct: 0, total, reports: 1 });
    expect(run.result).toContain(`0 af ${total} rétt`);
    for (const [first, second] of run.verdicts) {
      expect(first).toContain('Reyna aftur');
      expect(second).toContain('Rangt');
      expect(second).not.toContain('Reyna aftur');
    }
  });

  it('counts first and second tries that are right, and nothing else', () => {
    const run = play(mixed);
    expect(run).toMatchObject({ correct: counted(total), total, reports: 1 });
  });
});

describe('what a wrong try prints', () => {
  it('parts 1 and 3: first the reason the chosen option is wrong, then the answer', () => {
    for (const [run, challenges] of [
      [playLevel1('twice'), level1],
      [playLevel3('twice'), level3],
    ] as const) {
      for (const [i, [first, second]] of run.verdicts.entries()) {
        const options = challenges[i].options!;
        const wrong = options.find((o) => !o.correct)!;
        const right = options.find((o) => o.correct)!;
        expect(first).toContain(wrong.explanation);
        expect(first).not.toContain('Rétt svar');
        expect(first).not.toContain('Hugtak:');
        expect(first).not.toContain(right.explanation);
        expect(second).toContain('Rétt svar');
        expect(second).toContain(right.explanation);
        expect(second).toContain('Hugtak:');
      }
    }
  });

  it('part 2: first which part to look at again, then the rate law', () => {
    const run = playLevel2('twice');
    for (const [i, [first, second]] of run.verdicts.entries()) {
      const challenge = level2[i];
      expect(first).toContain('Skoðaðu aftur');
      expect(first).not.toContain('(rétt:');
      expect(first).not.toContain('Hraðalögmál:');
      expect(first).not.toContain('Hraðafasti:');
      expect(first).not.toContain(challenge.explanation);
      expect(second).toContain(`(rétt: ${challenge.correctOrderA})`);
      expect(second).toContain('Hraðalögmál:');
      expect(second).toContain(challenge.explanation);
      if (challenge.asksForRateConstant) {
        expect(second).toContain(`(rétt: ${formatSignificant(rateConstantOf(challenge))})`);
      }
    }
  });

  it('a right answer gets the whole explanation at once', () => {
    const run = playLevel2('correct');
    for (const [i, [only]] of run.verdicts.entries()) {
      expect(only).toContain('Rétt!');
      expect(only).toContain(level2[i].explanation);
      expect(only).toContain('Hraðalögmál:');
    }
  });
});
