// @vitest-environment jsdom
import { fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { answerOf, numberSlip, working } from '../components/KerspennaScreen';
import { problems as balancing, STEPS } from '../data/half-reactions';
import { KER_ITEMS } from '../data/kerspenna';
import { problems as numbers } from '../data/oxidation-numbers';
import { questionTypes, reactions } from '../data/redox-reactions';
import {
  electronSlip,
  identifySlip,
  multiplierSlip,
  reactionReason,
  signed,
  sumSlip,
  sumWorked,
} from '../utils/slips';
import { volts } from '../utils/volts';
import { clockPastNextGuard } from './next-guard-clock';
import {
  LEVEL2_TOTAL,
  LEVEL3_TOTAL,
  answerKerspenna,
  check,
  hasSecondTry,
  level2Answer,
  playKerspenna,
  playLevel1,
  playLevel2,
  playLevel3,
  radios,
  startKerspenna,
  startLevel1,
  startLevel3,
  typeNumber,
  verdictText,
  wrongNumber,
  type Pick,
  type Playthrough,
} from './playthrough';

/**
 * The practice loop every game shares (docs/game-ux-standard.md, 2026-12-22), held in this
 * game's three levels and in Kerspenna by playing them through the real buttons:
 *
 * - a wrong first try gets `Reyna aftur` beside `Næsta`, and its verdict says what is wrong
 *   without printing the answer;
 * - a right second try counts;
 * - a second wrong try prints the answer and offers no third;
 * - a question with two options has no second try, since the other option is the answer: a
 *   wrong pick prints the answer at once (all of part 2, and Kerspenna's Já/Nei items);
 * - the section reports its count once, when its result screen opens.
 */

// The row after a check ignores a press within 400 ms of appearing; these tests press at once.
clockPastNextGuard();

const mixed = (i: number): Pick => (['correct', 'second', 'twice', 'wrong'] as const)[i % 4];

const sections: {
  name: string;
  play: (picks: Pick | ((i: number) => Pick)) => Playthrough;
  total: number;
  /** Whether item `i` has a second try. */
  retried: (i: number) => boolean;
}[] = [
  { name: '1. Oxunartölur', play: playLevel1, total: numbers.length, retried: () => true },
  { name: '2. Greina redox-hvörf', play: playLevel2, total: LEVEL2_TOTAL, retried: () => false },
  { name: '3. Stilla redox-jöfnur', play: playLevel3, total: LEVEL3_TOTAL, retried: () => true },
  {
    name: 'Kerspenna',
    play: playKerspenna,
    total: KER_ITEMS.length,
    retried: (i) => hasSecondTry(KER_ITEMS[i]),
  },
];

const count = (total: number, keep: (i: number) => boolean) =>
  Array.from({ length: total }, (_, i) => i).filter(keep).length;

describe.each(sections)('$name: the second try', ({ play, total, retried }) => {
  it('counts every item with a second try when each is right on it', () => {
    const run = play('second');
    const withTry = count(total, retried);
    expect(run).toMatchObject({ correct: withTry, total, reports: 1 });
    expect(run.result).toContain(`${withTry} af ${total} rétt`);
    for (const [i, verdicts] of run.verdicts.entries()) {
      if (!retried(i)) continue;
      const [first, second] = verdicts;
      expect(first).toContain('Rangt');
      expect(first).toContain('Reyna aftur');
      expect(first).not.toContain('Rétt svar');
      expect(second).toContain('Rétt!');
      expect(second).not.toContain('Reyna aftur');
    }
  });

  it('counts none when each is wrong to the end, prints the answer and offers no more tries', () => {
    const run = play('twice');
    expect(run).toMatchObject({ correct: 0, total, reports: 1 });
    expect(run.result).toContain(`0 af ${total} rétt`);
    for (const [i, verdicts] of run.verdicts.entries()) {
      expect(verdicts).toHaveLength(retried(i) ? 2 : 1);
      const last = verdicts[verdicts.length - 1];
      expect(last).toContain('Rangt');
      expect(last).toContain('Rétt svar');
      expect(last).not.toContain('Reyna aftur');
    }
  });

  it('counts first and second tries that are right, and nothing else', () => {
    const run = play(mixed);
    const counted = count(
      total,
      (i) => mixed(i) === 'correct' || (mixed(i) === 'second' && retried(i))
    );
    expect(run).toMatchObject({ correct: counted, total, reports: 1 });
  });

  it('gives a right first try no second one', () => {
    const run = play('correct');
    expect(run).toMatchObject({ correct: total, total, reports: 1 });
    for (const [only] of run.verdicts) {
      expect(only).toContain('Rétt!');
      expect(only).not.toContain('Reyna aftur');
    }
  });

  it('ends on the shared result screen, with the way back and a way to run it again', () => {
    const run = play('correct');
    expect(run.result).toContain(`${total} af ${total} rétt`);
    expect(run.result).toContain('Til baka í valmynd');
    expect(run.result).toContain('Æfa aftur');
    expect(run.result).not.toMatch(/Til hamingju|Ljúka/);
  });
});

describe('what a wrong try prints', () => {
  it('part 1: first the sum the answer makes, then the oxidation number and its sum', () => {
    const run = playLevel1('twice');
    for (const [i, [first, second]] of run.verdicts.entries()) {
      const problem = numbers[i];
      expect(first).toContain(sumSlip(problem, wrongNumber(i)));
      expect(first).not.toContain(sumWorked(problem));
      expect(second).toContain(`Rétt svar: ${signed(problem.correctAnswer)}`);
      expect(second).toContain(sumWorked(problem));
    }
  });

  it('part 2: the answer at once, with the reason for that question only', () => {
    const run = playLevel2('wrong');
    for (const [i, [only]] of run.verdicts.entries()) {
      const reaction = reactions[Math.floor(i / questionTypes.length)];
      const { type } = questionTypes[i % questionTypes.length];
      expect(only).toContain(`Rétt svar: ${level2Answer(i)}`);
      expect(only).toContain(reactionReason(reaction, type));
    }
  });

  it('part 3: first what does not add up, then the answer', () => {
    const run = playLevel3('twice');
    for (const [i, [first, second]] of run.verdicts.entries()) {
      const problem = balancing[Math.floor(i / STEPS.length)];
      const step = STEPS[i % STEPS.length];
      const { oxidationHalf: ox, reductionHalf: red } = problem;
      if (step === 'identify') {
        // The helper swaps the two species, so neither answer stands.
        expect(first).toContain(identifySlip(false, false));
        expect(second).toContain(
          `Rétt svar: ${ox.speciesDisplay} oxast (gefur e⁻) og ${red.speciesDisplay} afoxast (tekur e⁻).`
        );
      } else if (step === 'balance') {
        expect(first).toContain(
          multiplierSlip(problem, problem.multiplierOx + 1, problem.multiplierRed)
        );
        expect(second).toContain(
          `Rétt svar: ${problem.multiplierOx} fyrir oxun og ${problem.multiplierRed} fyrir afoxun.`
        );
      } else {
        const half = step === 'write-ox' ? ox : red;
        expect(first).toContain(electronSlip(half, half.electrons + 1));
        expect(second).toContain(`Rétt svar: ${half.electrons} e⁻`);
      }
    }
  });

  it('part 3: the balanced equation comes with the last verdict of the last step', () => {
    const run = playLevel3('twice');
    for (const [i, [first, second]] of run.verdicts.entries()) {
      const balance = STEPS[i % STEPS.length] === 'balance';
      expect(first).not.toContain('Stillt efnajafna');
      expect(second.includes('Stillt efnajafna')).toBe(balance);
      if (balance) {
        expect(second).toContain(balancing[Math.floor(i / STEPS.length)].finalDisplay);
      }
    }
    for (const [i, [only]] of playLevel3('correct').verdicts.entries()) {
      expect(only.includes('Stillt efnajafna')).toBe(STEPS[i % STEPS.length] === 'balance');
    }
  });

  it('Kerspenna: first the slip, then the answer and the working', () => {
    const run = playKerspenna('twice');
    for (const [i, verdicts] of run.verdicts.entries()) {
      const item = KER_ITEMS[i];
      const key = answerOf(item);
      const last = verdicts[verdicts.length - 1];
      const answer =
        typeof key === 'string'
          ? key
          : item.kind === 'ecell'
            ? `${volts(key, 2)} V`
            : `${volts(key, 0)} kJ`;
      expect(last).toContain(`Rétt svar: ${answer}`);
      for (const line of working(item)) expect(last).toContain(line);
      if (!hasSecondTry(item)) continue;
      const [first] = verdicts;
      if (typeof key === 'number') {
        // The helper types the answer with its sign reversed.
        expect(first).toContain(numberSlip(item, -key));
      } else if (item.kind === 'halfhvarf') {
        const slips = item.options.map((option) => option.slip).filter(Boolean) as string[];
        expect(slips.some((slip) => first.includes(slip))).toBe(true);
      }
      for (const line of working(item).slice(1)) expect(first).not.toContain(line);
    }
  });
});

describe('what the second try starts from', () => {
  it('part 1 keeps the number typed, to be corrected', () => {
    const { ui, unmount } = startLevel1();
    typeNumber(ui, wrongNumber(0));
    check(ui);
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    const field = ui.getByRole('spinbutton', { name: 'Oxunartala' }) as HTMLInputElement;
    expect(field.value).toBe(String(wrongNumber(0)));
    expect(field.disabled).toBe(false);
    unmount();
  });

  it('part 3 keeps both species typed', () => {
    const { ui, unmount } = startLevel3();
    fireEvent.change(ui.getByLabelText('Hvað oxast?'), { target: { value: 'Cu' } });
    fireEvent.change(ui.getByLabelText('Hvað afoxast?'), { target: { value: 'Zn' } });
    check(ui);
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    expect((ui.getByLabelText('Hvað oxast?') as HTMLInputElement).value).toBe('Cu');
    expect((ui.getByLabelText('Hvað afoxast?') as HTMLInputElement).value).toBe('Zn');
    unmount();
  });

  it('Kerspenna keeps a typed number and clears a choice', () => {
    const section = startKerspenna();
    const { container, ui } = section;
    for (const item of KER_ITEMS) {
      if (hasSecondTry(item)) {
        answerKerspenna(section, item, false);
        check(ui);
        fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
        if (typeof answerOf(item) === 'number') {
          expect((ui.getByLabelText(/^Svar í/) as HTMLInputElement).value).not.toBe('');
        } else {
          expect(radios(container).every((o) => o.getAttribute('aria-checked') === 'false')).toBe(
            true
          );
        }
      }
      answerKerspenna(section, item, true);
      check(ui);
      expect(verdictText(container)).toContain('Rétt!');
      const next = ui.queryByRole('button', { name: 'Næsta' });
      fireEvent.click(next ?? ui.getByRole('button', { name: 'Sjá niðurstöður' }));
    }
    section.unmount();
  });
});

describe('text the game cannot read', () => {
  it('Kerspenna asks for a number again and uses no try', () => {
    const section = startKerspenna();
    const { container, ui } = section;
    fireEvent.change(ui.getByLabelText(/^Svar í/), { target: { value: 'abc' } });
    check(ui);
    expect(container.querySelector('p[role="alert"]')?.textContent).toMatch(
      /^Skrifaðu svarið sem tölu í V/
    );
    expect(container.querySelector('.feedback-panel')).toBeNull();
    // The first real answer is still the first try.
    answerKerspenna(section, KER_ITEMS[0], false);
    check(ui);
    expect(ui.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
    expect(container.querySelector('p[role="alert"]')).toBeNull();
    section.unmount();
  });

  it('part 3 asks for a whole number of electrons again and uses no try', () => {
    const section = startLevel3();
    const { container, ui } = section;
    fireEvent.change(ui.getByLabelText('Hvað oxast?'), { target: { value: 'Zn' } });
    fireEvent.change(ui.getByLabelText('Hvað afoxast?'), { target: { value: 'Cu' } });
    check(ui);
    fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));
    for (const value of ['2.5', '2.9']) {
      fireEvent.change(ui.getByRole('spinbutton'), { target: { value } });
      check(ui);
      expect(container.querySelector('p[role="alert"]')?.textContent).toBe(
        'Skrifaðu heila tölu, t.d. 2.'
      );
      expect(container.querySelector('.feedback-panel')).toBeNull();
    }
    fireEvent.change(ui.getByRole('spinbutton'), { target: { value: '3' } });
    check(ui);
    expect(verdictText(container)).toContain('Rangt');
    expect(ui.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
    section.unmount();
  });
});
